/**
 * @module rules/queries
 * Responsibility: read-only accessors over GameState for input/, render/ and ui/ (standard 4.2.3).
 * Owns state: none.
 * Public API: getArea, getPlayer, getAutopilot, getCurrentTarget, getAutopilotStep, getQuestList,
 *   getObjective, getActiveDialogue, isResultStage, getObservedMarkerIds, isPickupThere, getEncounterView,
 *   isDecorShown, getPuzzleParts, getInteractionPrompt, getFightActions,
 *   getFightDevices, getNextChapter
 * Depends on: rules/combat, rules/constants, rules/enemy-behaviours, rules/enemy-turns, rules/event-status, rules/fight-devices, rules/item-effects, rules/player-stats, rules/puzzles, rules/shops,
 *   rules/skill-tree, rules/stamina, rules/story, rules/visibility
 */
import { ENEMY_PHASE, PLAYER_ATTACK_PHASE, getActionStats, playerAttackRect } from "./combat.js";
import { getForm, getPhaseSteps, isExposed } from "./enemy-behaviours.js";
import { DEVICE_PHASE, findDeviceInReach, isDeviceReady } from "./fight-devices.js";
import { isStanding } from "./enemy-turns.js";
import { isEventDone } from "./event-status.js";
import { AUTOPILOT_PHASE } from "./constants.js";
import { findUsableItem } from "./item-effects.js";
import { getPuzzlePlaces } from "./puzzles.js";
import { getShopInReach } from "./shops.js";
import { getFightSkills } from "./skill-tree.js";
import { getStamina } from "./stamina.js";
import { canReview, explainInteraction, findNearestInteractable, getDialogueInProgress, getNextChapterExit, getRefusalHint, getTargetEvent } from "./story.js";
import { isShown } from "./visibility.js";

/** @returns {object|null} Static data of the current area. */
export function getArea(state, data) {
  return data.areas[state.progress.areaId] ?? null;
}

/** @returns {{ x: number, y: number, facing: string, moving: boolean }} */
export function getPlayer(state) {
  return state.player;
}

/** @returns {object} The autopilot partition. */
export function getAutopilot(state) {
  return state.autopilot;
}

/** @returns {{ index: number, count: number, kind: string|null, completed: boolean }} Current plan step. */
export function getAutopilotStep(state, data) {
  const plan = data.autopilotPlans[state.autopilot.planId];
  const step = plan?.steps[state.autopilot.stepIndex] ?? null;
  return {
    index: state.autopilot.stepIndex,
    count: plan?.steps.length ?? 0,
    kind: step?.kind ?? null,
    completed: state.autopilot.phase === AUTOPILOT_PHASE.COMPLETED,
  };
}

/**
 * Where the autopilot is heading now: the current waypoint of a walk step, the NPC or observable thing of
 * an interact step, or, once the plan is completed, the final route's destination marker.
 * @returns {{ x: number, y: number, index: number, count: number, isFinal: boolean, arrived: boolean,
 *   label: string, kind: "waypoint"|"npc"|"observable"|"mechanism"|"puzzle"|"destination" } | null}
 */
export function getCurrentTarget(state, data) {
  const autopilot = state.autopilot;
  const plan = data.autopilotPlans[autopilot.planId];
  if (!plan) return null;
  const area = getArea(state, data);
  if (autopilot.phase === AUTOPILOT_PHASE.COMPLETED) {
    const lastWalk = [...plan.steps].reverse().find((s) => s.kind === "walk");
    const route = lastWalk ? data.autopilotRoutes[lastWalk.routeId] : null;
    const marker = route ? area?.markers.find((m) => m.id === route.targetMarkerId) : null;
    if (!marker) return null;
    return { x: marker.x, y: marker.y, index: 0, count: 1, isFinal: true, arrived: true, label: route.targetLabel, kind: "destination" };
  }
  const step = plan.steps[autopilot.stepIndex];
  if (step?.kind === "combat") {
    const view = getEncounterView(state, data);
    const enemy = view?.enemies[0];
    if (!enemy) return null;
    return { x: round(enemy.x), y: round(enemy.y), index: 0, count: 1, isFinal: true, arrived: false, label: enemy.name, kind: "enemy" };
  }
  if (step?.kind === "interact" || step?.kind === "operate") {
    const target = data.interactables[step.targetId];
    const marker = area?.markers.find((m) => m.id === target?.markerId);
    if (!marker) return null;
    return { x: marker.x, y: marker.y, index: 0, count: 1, isFinal: true, arrived: false, label: target.name, kind: target.kind };
  }
  const route = step ? data.autopilotRoutes[step.routeId] : null;
  if (!route) return null;
  const index = Math.min(autopilot.waypointIndex, route.waypoints.length - 1);
  const waypoint = route.waypoints[index];
  return {
    ...waypoint,
    index,
    count: route.waypoints.length,
    isFinal: index === route.waypoints.length - 1,
    arrived: false,
    label: route.targetLabel,
    kind: "waypoint",
  };
}

/** @returns {Array<{ id: string, name: string, status: string }>} Started quests in data order. */
export function getQuestList(state, data) {
  return Object.values(data.quests)
    .filter((quest) => Object.hasOwn(state.progress.quests, quest.id))
    .map((quest) => ({ id: quest.id, name: quest.name, status: state.progress.quests[quest.id] }));
}

/** @returns {{ id: string, label: string } | null} */
export function getObjective(state, data) {
  const objective = data.objectives[state.progress.objectiveId];
  return objective ? { id: objective.id, label: objective.label } : null;
}

/** @returns {{ eventId, dialogueId, style, lineIndex, lineCount, speaker, text } | null} */
export function getActiveDialogue(state, data) {
  return getDialogueInProgress(state.events, data);
}

/**
 * What an interact intent would act on now, by the same rule that applies it; also when it would only
 * show a hint. Null when nothing would happen.
 * @returns {{ targetId: string, name: string, kind: "npc"|"observable"|"mechanism"|"puzzle"|"shop"|"review", action?: string } | null}
 *   action: what this very thing does now, in place of the word for its kind (0200).
 */
export function getInteractionPrompt(state, data) {
  const target = findNearestInteractable(state.progress.areaId, state.player, data, state.flags)?.target;
  if (!target) return null;
  if (getShopInReach({ story: state, world: state.world, player: state.player }, data)) return { targetId: target.id, name: target.name, kind: "shop" };
  const problem = explainInteraction(state, state.player, target.id, data);
  if (problem?.code === "already_completed" && canReview(state, target, data)) return { targetId: target.id, name: target.name, kind: target.kind === "npc" ? "npc" : "review" };
  if (problem && !(problem.code === "precondition" && getRefusalHint(state, getTargetEvent(target, data)))) return null;
  const action = target.action ?? (target.actions ? target.actions[getSeenPosition(data.puzzles[target.puzzleId], target.partId, state)] : undefined);
  return { targetId: target.id, name: target.name, kind: target.kind, ...(action ? { action } : {}) };
}

/**
 * The skills and item the player could use in the running encounter (0137, 0140, 0152); null outside one. problem is
 * why a skill cannot be used now: "too_soon", "no_stamina" or null.
 * @returns {null | { skill: { name: string, problem: string|null }|null, carried: { name: string, problem: string|null }|null,
 *   device: { problem: string|null }|null, item: { name: string, count: number }|null }} device is the valve in reach
 *   (0182), its problem "empty" while the water gathers.
 */
export function getFightActions(state, data) {
  const encounter = state.world.encounter;
  if (encounter?.status !== "active") return null;
  const { weapon, carried } = getFightSkills(state.player, data);
  const deviceIndex = findDeviceInReach({ running: encounter, player: state.player }, data);
  const describe = (skill) => skill && {
    name: skill.name,
    problem: getStamina(encounter.player, data) < skill.staminaCost ? "no_stamina" : encounter.player.skillCooldown > 0 ? "too_soon" : null,
  };
  const itemId = findUsableItem(state.player, data, encounter.player);
  return {
    skill: describe(weapon),
    carried: describe(carried),
    device: deviceIndex < 0 ? null : { problem: isDeviceReady(encounter.devices[deviceIndex]) ? null : "empty" },
    item: itemId ? { name: data.items[itemId].name, count: state.player.items[itemId] } : null,
  };
}

/** @returns {string|null} The chapter the player could go on to now (0186). */
export function getNextChapter(state, data) {
  const exit = state.world.encounter ? null : getNextChapterExit(state, data);
  return exit ? data.checkpoints[exit.onReach.transition.checkpointId].chapterId : null;
}

/**
 * @returns {boolean} Whether a chapter is over and the player is where it ends: its objective is the result text. Who walks
 *   back into the chapter from there leaves the box behind (0193); as the objective the text stays, for the way on.
 */
export function isResultStage(state, data) {
  const stage = data.stageInfo[state.progress.stage];
  return stage?.result === true && (!stage.areaId || stage.areaId === state.progress.areaId);
}

/**
 * @returns {Set<string>} Markers of observable things whose observation event is completed, and of
 *   mechanisms whose operate event is completed (drawn as used).
 */
export function getObservedMarkerIds(state, data) {
  const ids = new Set();
  for (const target of Object.values(data.interactables)) {
    if (target.kind === "npc") continue;
    const entry = state.events[target.eventId];
    if (isEventDone(entry)) ids.add(target.markerId);
  }
  return ids;
}

/**
 * Whether a thing of an area's pickups still lies there (0148): until its event, which gives it, is done.
 * So a save never needs to say it.
 * @param {{ eventId: string }} thing
 */
export function isPickupThere({ eventId }, state) {
  return !isEventDone(state.events[eventId]);
}

/** Where a part is seen to stand: before its puzzle has begun it may be drawn elsewhere (seenBefore, 0207). */
function getSeenPosition({ seenBefore, ...puzzle }, partId, state) {
  const before = seenBefore && state.flags[seenBefore.flag] !== true ? seenBefore.places[partId] : undefined;
  return before ?? getPuzzlePlaces(puzzle, state.puzzles)[partId];
}

/**
 * How the parts of the puzzles stand (0149), by marker. The thing that puts a puzzle back has the one position 0.
 * @returns {Map<string, { key: string, position: number, positions: number }>}
 */
export function getPuzzleParts(state, data) {
  const parts = new Map();
  for (const { kind, areaId, markerId, puzzleId, partId } of Object.values(data.interactables)) {
    if (kind !== "puzzle" || areaId !== state.progress.areaId) continue;
    const puzzle = data.puzzles[puzzleId];
    const position = getSeenPosition(puzzle, partId, state);
    parts.set(markerId, partId === undefined ? { key: puzzleId, position: 0, positions: 1 } : { key: `${puzzleId}/${partId}`, position, positions: puzzle.parts[partId].positions });
  }
  return parts;
}

/**
 * Whether an area decor item is drawn with the current flags (0037 item 4): showWhenFlag draws it only
 * while that flag is true, hideWhenFlag only while it is not. Read-only; decor never affects rules.
 * @param {{ showWhenFlag?: string, hideWhenFlag?: string }} item
 * @param {Record<string, boolean>} flags
 * @returns {boolean}
 */
export function isDecorShown(item, flags) {
  return isShown(item, flags);
}

/**
 * What the encounter of the current area looks like now, for drawing and the debug panel (0036).
 * status: "idle" (enemy waiting, not started), "active", "failed" or "completed"; null when the area has
 * no encounter. enemies holds those still standing, none once the encounter is completed (world is cleared). The player part
 * exists only while the encounter runs.
 * @returns {null | { id: string, status: string, enemies: object[], player: object|null }}
 */
export function getEncounterView(state, data) {
  const { running, isDone, encounter } = findEncounter(state, data);
  if (!encounter) return null;
  if (!running) {
    if (isDone(encounter)) return { id: encounter.id, status: "completed", enemies: [], player: null };
    const idle = encounter.enemies.map((place, index) => {
      const type = getForm({}, data.enemyTypes[place.typeId]);
      return { ...enemyStatic(type), index, form: 0, x: place.x, y: place.y, facing: place.facing, hp: type.hp, phase: ENEMY_PHASE.IDLE, telegraph: null, phaseProgress: 0, windupProgress: 0, flashing: false, exposed: isExposed({ phase: ENEMY_PHASE.IDLE }, type), guarding: false, late: false, attackId: null };
    });
    return { id: encounter.id, status: "idle", enemies: idle, player: null };
  }
  const combat = data.config.combat;
  const fighter = running.player;
  const stats = getActionStats(state.player, fighter, data);
  return {
    id: running.id,
    status: running.status,
    enemies: running.enemies.map((enemy, index) => describeEnemy(enemy, index, data, state.player)).filter(isStanding),
    player: {
      hp: fighter.hp,
      maxHp: stats.maxHp,
      attackPhase: fighter.attackPhase,
      attackProgress: Math.min(1, fighter.attackSteps / (fighter.attackPhase === PLAYER_ATTACK_PHASE.WINDUP ? stats.attackWindupSteps : stats.attackRecoverySteps)),
      invulnerable: fighter.invulnSteps > 0,
      // The attack area while attacking; "striking" on the steps right after the hit step.
      attackRect: fighter.attackPhase === PLAYER_ATTACK_PHASE.NONE ? null : playerAttackRect(state.player, stats),
      striking: fighter.attackPhase === PLAYER_ATTACK_PHASE.RECOVERY && fighter.attackSteps < combat.hitFlashSteps,
      flashing: fighter.flashSteps > 0,
      // Only for a player with a skill that uses it (0152).
      stamina: Object.values(getFightSkills(state.player, data)).some(Boolean) ? { value: getStamina(fighter, data), max: combat.staminaMax } : null,
      // 1 when just braced, falling to 0; and whether damage was stopped just now.
      braced: fighter.braceSteps > 0 ? fighter.braceSteps / fighter.braceTotal : 0,
      blocking: fighter.blockSteps > 0,
    },
  };
}

/**
 * The devices of all fights of this area, for drawing (0182); full while theirs is not running. level: how much water stands ready, 0..1.
 * @returns {Array<{ id: string, marker: object, channel: object, basin: object, flow: string, phase: string, progress: number, level: number }>}
 */
export function getFightDevices(state, data) {
  const running = state.world.encounter;
  const devices = Object.values(data.encounters).filter(({ areaId }) => areaId === state.progress.areaId)
    .flatMap(({ id, devices: list = [] }) => list.map((device, index) => ({ ...device, now: running?.id === id ? running.devices[index] : undefined })));
  const { warningSteps, flowSteps, refillSteps } = data.config.fightDevices;
  const lengths = { [DEVICE_PHASE.READY]: 1, [DEVICE_PHASE.WARNING]: warningSteps, [DEVICE_PHASE.FLOWING]: flowSteps, [DEVICE_PHASE.REFILLING]: refillSteps };
  return devices.map(({ id, markerId, channel, basin, flow, now }) => {
    const { phase, steps } = now ?? { phase: DEVICE_PHASE.READY, steps: 0 };
    const progress = steps / lengths[phase];
    const level = phase === DEVICE_PHASE.FLOWING ? 1 - progress : phase === DEVICE_PHASE.REFILLING ? progress : 1;
    return { id, marker: getArea(state, data).markers.find((marker) => marker.id === markerId), channel, basin, flow, phase, progress, level };
  });
}

/** The running encounter, or of several in one area the next to be fought. */
function findEncounter(state, data) {
  const running = state.world.encounter ?? null;
  const here = Object.values(data.encounters).filter((e) => e.areaId === state.progress.areaId);
  const isDone = (e) => isEventDone(state.events[e.eventId]);
  return { running, isDone, encounter: running ? data.encounters[running.id] : here.find((e) => !isDone(e)) ?? here.at(-1) };
}

function describeEnemy(enemy, index, data, player) {
  const type = getForm(enemy, data.enemyTypes[enemy.typeId]);
  return {
    ...enemyStatic(type),
    // Its place in the encounter's list, the same through the whole fight.
    index,
    form: enemy.form ?? 0,
    x: enemy.x,
    y: enemy.y,
    facing: enemy.facing,
    hp: enemy.hp,
    phase: enemy.phase,
    telegraph: enemy.telegraph,
    // 0..1 through the current phase where it has a fixed length; the picture's poses follow it.
    phaseProgress: Math.min(1, enemy.phaseSteps / getPhaseSteps(enemy, type)),
    // 0..1 through the windup; 1 while striking (the area is drawn solid).
    windupProgress: enemy.phase === ENEMY_PHASE.WINDUP ? enemy.phaseSteps / getPhaseSteps(enemy, type) : enemy.phase === ENEMY_PHASE.STRIKE ? 1 : 0,
    flashing: enemy.flashSteps > 0,
    // Whether a blow would hurt it, whether it just blocked one, and its second round of attacks.
    exposed: isExposed(enemy, type, player),
    guarding: enemy.guardSteps > 0,
    late: enemy.late === true,
    attackId: enemy.attackId ?? null,
  };
}

function enemyStatic(type) {
  return { typeId: type.id, name: type.name, halfSize: type.halfSize, maxHp: type.hp, figure: type.figure ?? null, sprite: type.sprite ?? null, forms: type.forms?.length ?? 1 };
}

function round(value) {
  return Math.round(value * 10) / 10;
}
