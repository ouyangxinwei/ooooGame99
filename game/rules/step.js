/**
 * @module rules/step
 * Responsibility: advance the game by one fixed logic step; the only producer of new GameState
 *   besides createInitialState and save/ deserialization (standard 4.4).
 * Owns state: none (pure function).
 * Public API: stepGame(state, { intents, autopilot }, data) -> { state, events }
 * Depends on: core/errors, rules/checkpoints, rules/combat, rules/constants, rules/fight-devices, rules/intents, rules/movement,
 *   rules/item-effects, rules/perception, rules/player-build, rules/player-stats, rules/puzzles, rules/rewards, rules/shops,
 *   rules/skill-tree, rules/state, rules/story, rules/weapon-upgrades
 *
 * Fixed order inside one logic step (0031 section 4.3, 0036 section 4 item 1):
 *   1. intents in production order (move, interact, advance_dialogue, attack, skills, choices in windows, use_item, perceive); a move is ignored while a
 *      dialogue is read, while the player's attack or dash runs, or after an encounter has failed;
 *   2. events, dialogue, quests and flags (area-enter events);
 *   3. the running encounter (rules/combat): player attack -> enemy behaviour -> hits -> result; a win
 *      completes the encounter's event, sets its flags and clears world here, before checkpoints;
 *   4. an encounter starts when the player's centre is in its trigger;
 *   5. checkpoints (not saveable while an event or an encounter, also a failed one, is in progress);
 *   6. exits, and the move into another area (0032: area, enteredAreaId, position and facing change
 *      together in this same step, then that area's entry events run);
 *   7. rewards of everything completed or defeated in this step (rules/rewards);
 *   8. autopilot events.
 * So a checkpoint touched on the step a dialogue ends or an enemy falls sees the completed, saveable
 * state. The move into another area never creates a save: progress.checkpointId keeps the last
 * checkpoint passed. Only the move into the next chapter (0186) arrives on a checkpoint, which is saved, and puts the
 * autopilot on that checkpoint's plan.
 */
import { FatalError } from "../core/errors.js";
import { findReachedCheckpoint } from "./checkpoints.js";
import { getActiveEncounter, isMovementLocked, startEncounterIfEntered, updateEncounter } from "./combat.js";
import { AUTOPILOT_PHASE, RULE_EVENT, STEP_SECONDS } from "./constants.js";
import { findDeviceInReach } from "./fight-devices.js";
import { INTENT_TYPE } from "./intents.js";
import { useItem } from "./item-effects.js";
import { facingFor, moveBody } from "./movement.js";
import { perceive, revealWaterways, updatePerception } from "./perception.js";
import { equip } from "./player-build.js";
import { getPlayerStats } from "./player-stats.js";
import { findPuzzleTarget, operatePuzzle, withPuzzleFlags } from "./puzzles.js";
import { grantRewards } from "./rewards.js";
import { getShopInReach, trade } from "./shops.js";
import { changeSkills, getFightSkills } from "./skill-tree.js";
import { createCheckpointAutopilot } from "./state.js";
import { advanceDialogue, answerOffer, checkExit, completeAreaEnterEvents, hasDialogueInProgress, hasChosen, hasEventInProgress, makeChoice, startInteraction } from "./story.js";
import { upgradeWeapon } from "./weapon-upgrades.js";

/**
 * @typedef {{ type: string, level: "DEBUG"|"INFO"|"WARN", context: object }} StepEvent
 */

/**
 * @param {object} state Current GameState held by app/ (deep-frozen; never mutated here).
 * @param {{ intents?: Array<object>, autopilot?: object }} input Intents in production order, and the
 *   new autopilot state returned by input/autopilot (written into state.autopilot by this function).
 * @param {object} data Frozen game data.
 * @returns {{ state: object, events: StepEvent[] }} A brand-new state object and the events of this step.
 * @throws {FatalError} On a missing area, missing input fields or an unknown intent type (programming errors).
 */
export function stepGame(state, input, data) {
  const { intents, autopilot: nextAutopilot } = input;
  if (!Array.isArray(intents) || !nextAutopilot) {
    throw new FatalError("stepGame needs an intents array and the next autopilot state", {
      code: "step.input.invalid",
    });
  }
  const areaId = state.progress.areaId;
  const area = data.areas[areaId];
  if (!area) {
    throw new FatalError(`State refers to missing area ${areaId}`, {
      code: "state.area.missing",
      context: { areaId },
    });
  }

  const events = [];
  let newlyEntered = null;
  let story = { progress: state.progress, flags: state.flags, events: state.events };
  if (story.progress.enteredAreaId !== areaId) {
    story = { ...story, progress: { ...story.progress, enteredAreaId: areaId } };
    newlyEntered = areaId;
    events.push({ type: RULE_EVENT.AREA_ENTERED, level: "INFO", context: { areaId } });
  }

  // 1. Intents, in production order.
  let player = { ...state.player, moving: false };
  let world = updatePerception(state.world);
  let puzzles = state.puzzles;
  let action = null;
  let direction = null;
  let leaving = false;
  let nextChapter = false;
  for (const intent of intents) {
    if (intent.type === INTENT_TYPE.MOVE) {
      // Also of a step in which the player cannot walk: a dash goes where they are pushing.
      if (intent.dx !== 0 || intent.dy !== 0) direction = intent;
      // The player stands still while a dialogue is read, during an attack, and after a failed encounter.
      if (hasDialogueInProgress(story.events) || isMovementLocked(world)) continue;
      player = applyMove(player, intent, area, story.flags, getWalkSpeed(player, world, data), data);
    } else if (intent.type === INTENT_TYPE.ATTACK) {
      // Resolved in the encounter update below, after every move of this step.
      action ??= "attack";
    } else if (intent.type === INTENT_TYPE.SKILL) {
      // Without such a skill the key does nothing, also not to an attack asked for in the same step.
      if (getFightSkills(player, data).weapon) action = "skill";
    } else if (intent.type === INTENT_TYPE.CARRIED_SKILL) {
      if (getFightSkills(player, data).carried) action = "carried_skill";
    } else if (intent.type === INTENT_TYPE.USE_ITEM) {
      ({ player, world } = collect(useItem({ player, world }, intent.itemId, data), events));
    } else if (intent.type === INTENT_TYPE.TRADE) {
      ({ player } = collect(trade({ story, world, player }, intent, data), events));
    } else if (intent.type === INTENT_TYPE.EQUIP) {
      ({ player } = collect(equip(player, intent, { fighting: getActiveEncounter(world) !== null }, data), events));
    } else if (intent.type === INTENT_TYPE.UPGRADE) {
      ({ player } = collect(upgradeWeapon(player, intent.weaponId, { fighting: getActiveEncounter(world) !== null }, data), events));
    } else if (intent.type === INTENT_TYPE.SKILL_TREE) {
      ({ player } = collect(changeSkills(player, intent, { fighting: getActiveEncounter(world) !== null }, data), events));
    } else if (intent.type === INTENT_TYPE.INTERACT) {
      const fight = getActiveEncounter(world);
      if (fight && findDeviceInReach({ running: fight, player }, data) >= 0) {
        action ??= "operate";
        continue;
      }
      const shop = getShopInReach({ story, world, player }, data);
      const part = findPuzzleTarget({ story, player }, data);
      if (shop) events.push({ type: RULE_EVENT.SHOP_OPENED, level: "INFO", context: { areaId, shopId: shop.id } });
      else if (part) ({ story, puzzles } = collect(operatePuzzle({ story, player, puzzles }, part, data), events));
      else {
        ({ story } = collect(startInteraction(story, player, data), events));
        const started = events.find((event) => event.type === RULE_EVENT.EVENT_STARTED);
        if (started && data.events[started.context.eventId].revealsWaterways) world = revealWaterways(world, areaId, data);
      }
    } else if (intent.type === INTENT_TYPE.PERCEIVE) {
      ({ world } = collect(perceive({ story, world, player }, data), events));
    } else if (intent.type === INTENT_TYPE.ADVANCE_DIALOGUE) {
      ({ story } = collect(advanceDialogue(story, data), events));
    } else if (intent.type === INTENT_TYPE.ANSWER) {
      ({ story } = collect(answerOffer(story, intent.accepted === true, data), events));
    } else if (intent.type === INTENT_TYPE.CHOOSE) {
      ({ story } = collect(makeChoice(story, player, intent.targetId, data), events));
    } else if (intent.type === INTENT_TYPE.LEAVE) {
      leaving = true;
    } else if (intent.type === INTENT_TYPE.NEXT_CHAPTER) {
      nextChapter = getActiveEncounter(world) === null;
    } else {
      throw new FatalError(`Unknown intent type: ${intent.type}`, {
        code: "intent.unknown",
        context: { type: intent.type },
      });
    }
  }

  // 2. Events driven by entering the area.
  if (newlyEntered) ({ story } = collect(completeAreaEnterEvents(story, newlyEntered, data), events));

  // 3. The running encounter; 4. an encounter starting at the player's position.
  ({ story, world, player } = collect(updateEncounter({ story, world, player, direction }, action, data), events));
  ({ story, world } = collect(startEncounterIfEntered({ story, world, player }, data), events));

  // 5. Checkpoints, on the position at the end of this step. A checkpoint whose requiresFlags are not set
  // is not reached at all (0036 decision 6). A checkpoint touched during an event or an encounter (also a
  // failed one) still becomes current, but this occurrence is not saveable (standard 7.6), so app/ does
  // not save.
  // Once something is chosen for good (0208) nothing is saved any more: the save from before it leads back to the choice.
  const reached = hasChosen(story.events, data) ? null : findReachedCheckpoint({ progress: story.progress, flags: story.flags }, state.player, player, data);
  if (reached) {
    story = { ...story, progress: { ...story.progress, checkpointId: reached.id } };
    const eventInProgress = hasEventInProgress(story.events) !== null || getActiveEncounter(world) !== null;
    events.push({
      type: RULE_EVENT.CHECKPOINT_REACHED,
      level: "INFO",
      context: {
        checkpointId: reached.id,
        areaId,
        saveable: reached.saveable === true && !eventInProgress,
        checkpointSaveable: reached.saveable === true,
      },
    });
  }

  // 6. Exits. A move into another area takes effect in this step, with its own entry report and events.
  const exitResult = collect(checkExit(story, state.player, player, data, { leaving, nextChapter, fighting: getActiveEncounter(world) !== null }), events);
  story = exitResult.story;
  const transition = exitResult.transition;
  let autopilot = nextAutopilot;
  if (transition) {
    player = transition.player;
    // What was perceived belongs to the area just left.
    const { perception: _left, ...rest } = world;
    world = rest;
    story = { ...story, progress: { ...story.progress, areaId: transition.areaId, enteredAreaId: transition.areaId } };
    events.push({
      type: RULE_EVENT.AREA_EXITED,
      level: "INFO",
      context: { areaId: transition.fromAreaId, toAreaId: transition.areaId, exitId: transition.exitId },
    });
    events.push({
      type: RULE_EVENT.AREA_ENTERED,
      level: "INFO",
      context: { areaId: transition.areaId, fromAreaId: transition.fromAreaId, exitId: transition.exitId },
    });
    ({ story } = collect(completeAreaEnterEvents(story, transition.areaId, data), events));
    if (transition.checkpointId) {
      const checkpoint = data.checkpoints[transition.checkpointId];
      story = { ...story, progress: { ...story.progress, chapterId: checkpoint.chapterId, checkpointId: checkpoint.id }, flags: withPuzzleFlags(story.flags, puzzles, data, checkpoint.chapterId) };
      autopilot = { ...createCheckpointAutopilot(checkpoint, data), waypointIndex: 0 };
      events.push({ type: RULE_EVENT.CHECKPOINT_REACHED, level: "INFO", context: { checkpointId: checkpoint.id, areaId: checkpoint.areaId, saveable: checkpoint.saveable, checkpointSaveable: checkpoint.saveable } });
    }
  }

  // 7. Rewards. app/ saves a checkpoint after the whole step, so its save holds them too.
  ({ player } = collect(grantRewards(player, events, data), events));

  // 8. Autopilot.
  events.push(...autopilotEvents(state.autopilot, autopilot, areaId, data));

  return {
    state: {
      ...state,
      progress: story.progress,
      player,
      flags: story.flags,
      events: story.events,
      world,
      puzzles,
      autopilot: { ...autopilot },
    },
    events,
  };
}

function collect(result, events) {
  events.push(...result.events);
  return result;
}

function getWalkSpeed(player, world, data) {
  const bonus = getActiveEncounter(world) ? getPlayerStats(player, data).fightSpeedBonus : 0;
  return (data.config.playerSpeed * (100 + bonus)) / 100;
}

function applyMove(player, intent, area, flags, speed, data) {
  const moved = moveBody(player, intent, {
    speed,
    stepSeconds: STEP_SECONDS,
    halfSize: data.config.playerHalfSize,
    area,
    flags,
  });
  return {
    ...player,
    x: moved.x,
    y: moved.y,
    moving: player.moving || moved.moved,
    facing: facingFor(intent.dx, intent.dy, player.facing),
  };
}

function autopilotEvents(previous, next, areaId, data) {
  const events = [];
  if (next.stepIndex !== previous.stepIndex || next.planId !== previous.planId) {
    const step = data.autopilotPlans[next.planId]?.steps[next.stepIndex];
    events.push({
      type: RULE_EVENT.AUTOPILOT_STEP_CHANGED,
      level: "INFO",
      context: {
        areaId,
        planId: next.planId,
        fromPlanId: previous.planId,
        from: previous.stepIndex,
        to: next.stepIndex,
        kind: step?.kind ?? null,
      },
    });
  }
  if (next.waypointIndex !== previous.waypointIndex && next.routeId === previous.routeId) {
    events.push({
      type: RULE_EVENT.AUTOPILOT_WAYPOINT_REACHED,
      level: "DEBUG",
      context: { areaId, routeId: next.routeId, fromIndex: previous.waypointIndex, toIndex: next.waypointIndex },
    });
  }
  if (next.phase !== previous.phase) {
    events.push({
      type: RULE_EVENT.AUTOPILOT_PHASE_CHANGED,
      level: "INFO",
      context: { areaId, planId: next.planId, stepIndex: next.stepIndex, from: previous.phase, to: next.phase },
    });
    if (next.phase === AUTOPILOT_PHASE.STUCK) {
      const waypoint = next.routeId ? data.autopilotRoutes[next.routeId]?.waypoints[next.waypointIndex] ?? null : null;
      events.push({
        type: RULE_EVENT.AUTOPILOT_STUCK,
        level: "WARN",
        context: {
          areaId,
          planId: next.planId,
          stepIndex: next.stepIndex,
          routeId: next.routeId,
          waypointIndex: next.waypointIndex,
          target: waypoint ? { x: waypoint.x, y: waypoint.y } : null,
          reason: next.stuckReason,
        },
      });
    }
  }
  return events;
}
