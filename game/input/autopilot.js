/**
 * @module input/autopilot
 * Responsibility: follow the current autopilot plan step by step and produce the intents of one logic step.
 * Owns state: none (pure function; its state lives in GameState.autopilot, standard 5.3).
 * Public API: planAutopilot(snapshot, data, { route }?) -> { intents, autopilot }
 * Depends on: rules/combat, rules/commissions, rules/constants, rules/enemy-behaviours, rules/enemy-turns, rules/fight-devices, rules/intents, rules/puzzles,
 *   rules/story
 *
 * The autopilot never changes coordinates, flags, events or quests: it only returns intents and its own
 * next state, which rules/step writes into GameState.autopilot. Every step is judged done from the real
 * state in the snapshot, never from "the intent was sent" (0031 section 4.4):
 * - walk: all waypoints reached, or rules have set progress.stage to untilStage, or moved the player through
 *   untilExit (0184);
 * - interact: the event is completed (it was started by rules after one interact intent);
 *   One marked optional is left out when rules would refuse it (0184);
 * - operate (0149): the part of a puzzle stands in the position "to"; until then one interact after another;
 * - combat (0036): the encounter's event is completed (rules completed it when the enemy fell);
 * - probe (0093): one interact was sent, its event did not start, and the short wait is over.
 * route (0093): "main" skips the steps marked detour; "full" follows them too, but not those marked mainOnly (0208: a
 * choice that can only be made once). The route is not part of
 * GameState: the same state is valid under either route.
 * When the last step is done and the plan names a next plan, the autopilot moves on to it only once
 * rules have put the player in that plan's area (0032); otherwise the run is completed.
 * No pathfinding and no re-planning: being stuck ends the run until a restart.
 */
import { ENCOUNTER_STATUS, ENEMY_PHASE, getActiveEncounter, isBodyInTelegraph, isEnemyInAttackRange, isPlayerAttacking } from "../rules/combat.js";
import { asksBeforeLeaving } from "../rules/commissions.js";
import { AUTOPILOT_PHASE, AUTOPILOT_ROUTE, EVENT_STATUS, STEP_SECONDS, STUCK_REASON } from "../rules/constants.js";
import { isExposed } from "../rules/enemy-behaviours.js";
import { isStanding } from "../rules/enemy-turns.js";
import { DEVICE_PHASE, findDeviceInReach, isDeviceReady, touches } from "../rules/fight-devices.js";
import { createAdvanceDialogueIntent, createAnswerIntent, createAttackIntent, createChooseIntent, createInteractIntent, createLeaveIntent, createMoveIntent } from "../rules/intents.js";
import { getPuzzlePlaces } from "../rules/puzzles.js";
import { explainExit, explainInteraction, isOfferWaiting } from "../rules/story.js";

const FLANK_GAP = 22;

/**
 * @param {object} snapshot Frozen GameState.
 * @param {object} data Frozen game data.
 * @param {{ route?: "main"|"full" }} [options] route defaults to the main line.
 * @returns {{ intents: object[], autopilot: object }}
 */
export function planAutopilot(snapshot, data, { route = AUTOPILOT_ROUTE.MAIN } = {}) {
  const autopilot = snapshot.autopilot;
  if (
    autopilot.phase === AUTOPILOT_PHASE.COMPLETED ||
    autopilot.phase === AUTOPILOT_PHASE.STUCK ||
    autopilot.phase === AUTOPILOT_PHASE.ARRIVED
  ) {
    return { intents: [], autopilot };
  }
  const plan = { ...data.autopilotPlans[autopilot.planId], route };
  const step = plan.steps[autopilot.stepIndex];
  if (step.kind === "walk") return walkStep(snapshot, autopilot, plan, step, data);
  if (step.kind === "combat") return combatStep(snapshot, autopilot, plan, step, data);
  if (step.kind === "operate") return operateStep(snapshot, autopilot, plan, step, data);
  if (step.kind === "probe") return probeStep(snapshot, autopilot, plan, step, data);
  return interactStep(snapshot, autopilot, plan, step, data);
}

/**
 * 0093: try an interaction that rules should refuse, so its refusal (and hint) is seen; then wait as long
 * as a dialogue line is read and move on. Nothing to show (the event is done, or would now start, e.g.
 * restored from a save that already holds its requirement): the probe is skipped and never sent. Out of
 * reach or busy: stuck, the plan is wrong. Started after all: stuck.
 */
function probeStep(snapshot, autopilot, plan, step, data) {
  if (!autopilot.actionSent) {
    const problem = explainInteraction(snapshot, snapshot.player, step.targetId, data);
    if (!problem || problem.code === "already_completed") return nextStep(snapshot, autopilot, plan, data);
    if (problem.code !== "precondition") return stuck(autopilot, {}, `${STUCK_REASON.INTERACTION_REJECTED}:${problem.code} ${problem.detail}`.trim());
    return { intents: [createInteractIntent()], autopilot: { ...autopilot, phase: AUTOPILOT_PHASE.RUNNING, actionSent: true, waitSteps: 0 } };
  }
  if (snapshot.events[step.eventId]) return stuck(autopilot, {}, `${STUCK_REASON.PROBE_NOT_REFUSED}:${step.eventId}`);
  const waitSteps = autopilot.waitSteps + 1;
  if (waitSteps >= data.config.autopilot.dialogueReadSteps) return nextStep(snapshot, autopilot, plan, data);
  return { intents: [], autopilot: { ...autopilot, phase: AUTOPILOT_PHASE.RUNNING, waitSteps } };
}

/** One interact at a time, each followed by a pause in which its effect can be seen. */
function operateStep(snapshot, autopilot, plan, step, data) {
  const { puzzleId, partId } = data.interactables[step.targetId];
  const puzzle = data.puzzles[puzzleId];
  const { operatePauseSteps } = data.config.autopilot;
  const { waitSteps } = autopilot;
  const next = { ...autopilot, phase: AUTOPILOT_PHASE.RUNNING, waitSteps: waitSteps + 1 };
  if (waitSteps % operatePauseSteps !== 0) return { intents: [], autopilot: next };
  if (getPuzzlePlaces(puzzle, snapshot.puzzles)[partId] === step.to) return nextStep(snapshot, autopilot, plan, data);
  const problem = explainInteraction(snapshot, snapshot.player, step.targetId, data);
  if (problem) return stuck(autopilot, {}, `${STUCK_REASON.INTERACTION_REJECTED}:${problem.code} ${problem.detail}`.trim());
  if (waitSteps >= operatePauseSteps * puzzle.parts[partId].positions) return stuck(autopilot, {}, `${STUCK_REASON.PUZZLE_NOT_MOVING}:${puzzleId}/${partId}`);
  return { intents: [createInteractIntent()], autopilot: next };
}

/** The index of the next step to follow from fromIndex on; each route leaves out the steps of the other. */
function followingStep(plan, fromIndex) {
  let index = fromIndex;
  const skipped = plan.route === AUTOPILOT_ROUTE.FULL ? "mainOnly" : "detour";
  while (index < plan.steps.length && plan.steps[index][skipped]) index += 1;
  return index;
}

/**
 * The fixed fight of 0036 decision 5, decided only from the current snapshot (no look-ahead, no random):
 * - before the encounter: walk towards the enemy, which starts it when the player enters its trigger;
 * - enemy winding up or striking with the player in its telegraphed area: step straight out of it;
 * - enemy recovering: attack when an attack would hit now, otherwise close in;
 * - an enemy that guards its front (0183): round to its side while it cannot turn;
 * - otherwise: close in to config.autopilot.keepDistance and wait there.
 * With deviceStand (0182) it waits there, across a dry channel, lets the water go when an enemy will be in it, and
 * strikes once the water has run off; who only throws from afar never comes into the channel and is met as elsewhere.
 * stallSteps counts the steps spent on this step; past encounterStuckSteps the run is "stuck".
 */
function combatStep(snapshot, autopilot, plan, step, data) {
  if (snapshot.events[step.eventId]?.status === EVENT_STATUS.COMPLETED) return nextStep(snapshot, autopilot, plan, data);
  const { encounterStuckSteps, dodgeMargin, keepDistance } = data.config.autopilot;
  const next = { ...autopilot, phase: AUTOPILOT_PHASE.RUNNING, stallSteps: autopilot.stallSteps + 1 };
  if (next.stallSteps > encounterStuckSteps) return stuck(next, {}, STUCK_REASON.ENCOUNTER_NOT_FINISHED);
  const player = snapshot.player;
  const running = getActiveEncounter(snapshot.world);
  if (!running) return { intents: [moveTowards(player, data.encounters[step.encounterId].enemies[0])], autopilot: next };
  // After a failure app/ restarts from the save; during an attack moves are ignored anyway.
  if (running.status === ENCOUNTER_STATUS.FAILED || isPlayerAttacking(snapshot.world)) return { intents: [], autopilot: next };
  const enemies = running.enemies.filter(isStanding);
  const threatens = ({ phase }) => phase === ENEMY_PHASE.WINDUP || phase === ENEMY_PHASE.STRIKE;
  const typeOf = (one) => data.enemyTypes[one.typeId];
  const danger = enemies.find((one) => threatens(one) && isBodyInTelegraph(player, data.config.playerHalfSize, one.telegraph, dodgeMargin));
  if (danger) return { intents: [danger.telegraph.length ? stepAside(player, danger.telegraph) : moveAway(player, danger.telegraph, danger)], autopilot: next };
  const { devices } = data.encounters[running.id];
  const flooding = (running.devices ?? []).findIndex(({ phase }) => phase === DEVICE_PHASE.WARNING || phase === DEVICE_PHASE.FLOWING);
  const comesClose = enemies.some((one) => !typeOf(one).aimsAtPlayer);
  if (step.deviceStand && comesClose && !enemies.some(({ phase }) => phase === ENEMY_PHASE.SWEPT || phase === ENEMY_PHASE.RECOVERY)) {
    if (distance(player, step.deviceStand) > 2) return { intents: [moveTowards(player, step.deviceStand)], autopilot: next };
    const index = findDeviceInReach({ running, player }, data);
    if (index >= 0 && isDeviceReady(running.devices[index])) {
      const { useSteps, warningSteps } = data.config.fightDevices;
      const { channel } = devices[index];
      const willBeIn = enemies.some((one) => {
        const { halfSize, speed } = data.enemyTypes[one.typeId];
        const way = Math.min(1, (speed * STEP_SECONDS * (useSteps + warningSteps)) / distance(player, one));
        return touches(one.x + (player.x - one.x) * way, one.y + (player.y - one.y) * way, halfSize, channel);
      });
      if (willBeIn) return { intents: [createInteractIntent()], autopilot: next };
    }
    return { intents: [], autopilot: next };
  }
  // Nobody walks into running water.
  if (flooding >= 0) return { intents: [], autopilot: next };
  // Of several, the one that is open, then the one attacking, then the nearest.
  const nearest = enemies.reduce((best, one) => (distance(player, one) < distance(player, best) ? one : best));
  const isOpen = ({ phase }) => phase === ENEMY_PHASE.RECOVERY || phase === ENEMY_PHASE.SWEPT;
  const enemy = enemies.find(isOpen) ?? enemies.find(threatens) ?? nearest;
  const threatened = threatens(enemy);
  if (typeOf(enemy).guardsFront && (threatened || isOpen(enemy))) {
    // It cannot turn now: round to the side it does not guard.
    if (!isExposed(enemy, typeOf(enemy), player)) return { intents: [moveTowards(player, getFlank(player, enemy, typeOf(enemy)))], autopilot: next };
    return { intents: [isEnemyInAttackRange(player, enemy, data) ? createAttackIntent() : moveTowards(player, enemy)], autopilot: next };
  }
  if (isOpen(enemy)) {
    if (isEnemyInAttackRange(player, enemy, data)) return { intents: [createAttackIntent()], autopilot: next };
    return { intents: [moveTowards(player, enemy)], autopilot: next };
  }
  if (!threatened && distance(player, enemy) > (typeOf(enemy).autopilotDistance ?? keepDistance)) return { intents: [moveTowards(player, enemy)], autopilot: next };
  return { intents: [], autopilot: next };
}

function moveTowards(from, to) {
  const length = distance(from, to);
  return length > 0 ? createMoveIntent((to.x - from.x) / length, (to.y - from.y) / length) : createMoveIntent(0, 0);
}

/** Out of a lane by its nearer side. */
function stepAside(player, { x, y, front }) {
  const side = (player.y - y) * front.dx - (player.x - x) * front.dy < 0 ? -1 : 1;
  return createMoveIntent(-front.dy * side, front.dx * side);
}

/** The nearer place beside an enemy, from where the player's weapon reaches it. */
function getFlank(player, enemy, { halfSize }) {
  const reach = halfSize + FLANK_GAP;
  const across = enemy.facing === "east" || enemy.facing === "west";
  const side = (across ? player.y - enemy.y : player.x - enemy.x) < 0 ? -1 : 1;
  return across ? { x: enemy.x, y: enemy.y + side * reach } : { x: enemy.x + side * reach, y: enemy.y };
}

/** Away from the telegraph's centre; from the enemy when standing exactly on that centre. Out of a ring by the shorter way. */
function moveAway(player, telegraph, enemy) {
  if (telegraph.innerRadius && distance(player, telegraph) < (telegraph.innerRadius + telegraph.radius) / 2) return moveTowards(player, telegraph);
  const from = distance(player, telegraph) > 0 ? telegraph : enemy;
  const length = distance(player, from);
  return length > 0 ? createMoveIntent((player.x - from.x) / length, (player.y - from.y) / length) : createMoveIntent(-1, 0);
}

function walkStep(snapshot, autopilot, plan, step, data) {
  if (step.untilStage && snapshot.progress.stage === step.untilStage) return nextStep(snapshot, autopilot, plan, data);
  if (step.untilExit && snapshot.progress.areaId !== plan.areaId) return nextStep(snapshot, autopilot, plan, data);
  const route = data.autopilotRoutes[step.routeId];
  const player = snapshot.player;
  const { stallStepLimit, progressEpsilon } = data.config.autopilot;

  let index = autopilot.waypointIndex;
  let bestDistance = autopilot.bestDistance;
  let stallSteps = autopilot.stallSteps;

  // Skip every waypoint already within its tolerance.
  while (index < route.waypoints.length) {
    const waypoint = route.waypoints[index];
    if (distance(player, waypoint) > waypoint.tolerance) break;
    index += 1;
    bestDistance = null;
    stallSteps = 0;
  }

  if (index >= route.waypoints.length) {
    if (!step.untilStage && !step.untilExit) return nextStep(snapshot, autopilot, plan, data);
    // At the route's end but rules have not confirmed the stage (e.g. the exit is not open): wait,
    // then report why.
    const last = route.waypoints.length - 1;
    const waited = autopilot.waypointIndex === last && autopilot.bestDistance === null ? autopilot.stallSteps + 1 : 0;
    if (waited > stallStepLimit) {
      return stuck(autopilot, { waypointIndex: last, bestDistance: null, stallSteps: waited }, exitReason(snapshot, step, data));
    }
    const exit = findStepExit(snapshot, step, data);
    return {
      intents: exit && asksBeforeLeaving(snapshot, exit, data) ? [createLeaveIntent()] : [],
      autopilot: { ...autopilot, phase: AUTOPILOT_PHASE.RUNNING, waypointIndex: last, bestDistance: null, stallSteps: waited },
    };
  }

  const waypoint = route.waypoints[index];
  const remaining = distance(player, waypoint);
  if (bestDistance === null || remaining < bestDistance - progressEpsilon) {
    bestDistance = remaining;
    stallSteps = 0;
  } else {
    stallSteps += 1;
  }
  if (stallSteps > stallStepLimit) {
    return stuck(autopilot, { waypointIndex: index, bestDistance, stallSteps }, STUCK_REASON.NO_PROGRESS);
  }
  return {
    intents: [createMoveIntent((waypoint.x - player.x) / remaining, (waypoint.y - player.y) / remaining)],
    autopilot: { ...autopilot, phase: AUTOPILOT_PHASE.RUNNING, waypointIndex: index, bestDistance, stallSteps },
  };
}

function interactStep(snapshot, autopilot, plan, step, data) {
  const entry = snapshot.events[step.eventId];
  if (entry?.status === EVENT_STATUS.COMPLETED) return nextStep(snapshot, autopilot, plan, data);
  if (entry?.status === EVENT_STATUS.IN_PROGRESS) {
    const { dialogueReadSteps, dialogueStuckSteps } = data.config.autopilot;
    // Count the steps the current line has been on screen; a new line starts the count again.
    const waitSteps = autopilot.seenLineIndex === entry.lineIndex ? autopilot.waitSteps + 1 : 1;
    const next = { ...autopilot, phase: AUTOPILOT_PHASE.RUNNING, seenLineIndex: entry.lineIndex, waitSteps };
    if (waitSteps > dialogueStuckSteps) {
      return stuck(next, {}, STUCK_REASON.DIALOGUE_NOT_ADVANCING);
    }
    // Sent once per line, when its reading time is up; if rules ignore it, the stuck limit above reports it.
    const goOn = isOfferWaiting({ eventId: step.eventId, entry }, data) ? createAnswerIntent(true) : createAdvanceDialogueIntent();
    return { intents: waitSteps === dialogueReadSteps ? [goOn] : [], autopilot: next };
  }
  if (!autopilot.actionSent) {
    if (step.optional && ["precondition", "no_target"].includes(explainInteraction(snapshot, snapshot.player, step.targetId, data)?.code)) return nextStep(snapshot, autopilot, plan, data);
    // Nobody is there to answer the question of a choice, so the answer is given at once.
    const choice = data.events[step.eventId].kind === "choice";
    return {
      intents: [choice ? createChooseIntent(step.targetId) : createInteractIntent()],
      autopilot: { ...autopilot, phase: AUTOPILOT_PHASE.RUNNING, actionSent: true },
    };
  }
  // One interact was sent and the event still has not started: rules rejected it. Never retry.
  const problem = explainInteraction(snapshot, snapshot.player, step.targetId, data);
  const detail = problem ? `${problem.code}${problem.detail ? ` ${problem.detail}` : ""}` : "unknown";
  return stuck(autopilot, {}, `${STUCK_REASON.INTERACTION_REJECTED}:${detail}`);
}

function nextStep(snapshot, autopilot, plan, data) {
  let planId = autopilot.planId;
  let stepIndex = followingStep(plan, autopilot.stepIndex + 1);
  if (stepIndex >= plan.steps.length) {
    if (!plan.next) return { intents: [], autopilot: { ...autopilot, phase: AUTOPILOT_PHASE.COMPLETED } };
    const nextPlan = data.autopilotPlans[plan.next];
    if (snapshot.progress.areaId !== nextPlan.areaId) {
      return stuck(autopilot, {}, `${STUCK_REASON.PLAN_AREA_MISMATCH}:${snapshot.progress.areaId} != ${nextPlan.areaId}`);
    }
    // A plan's first step is never a detour (data-check), so step 0 holds on either route.
    plan = nextPlan;
    planId = nextPlan.id;
    stepIndex = 0;
  }
  return {
    intents: [],
    autopilot: {
      ...autopilot,
      planId,
      stepIndex,
      phase: AUTOPILOT_PHASE.RUNNING,
      routeId: plan.steps[stepIndex].routeId ?? null,
      waypointIndex: 0,
      bestDistance: null,
      stallSteps: 0,
      stuckReason: null,
      actionSent: false,
      waitSteps: 0,
      seenLineIndex: null,
    },
  };
}

function stuck(autopilot, fields, reason) {
  return { intents: [], autopilot: { ...autopilot, ...fields, phase: AUTOPILOT_PHASE.STUCK, stuckReason: reason } };
}

function findStepExit(snapshot, { untilStage, untilExit }, data) {
  return (data.areas[snapshot.progress.areaId].exits ?? []).find((e) => (untilExit ? e.id === untilExit : e.onReach.stage === untilStage));
}

function exitReason(snapshot, step, data) {
  const exit = findStepExit(snapshot, step, data);
  const problem = exit ? explainExit(snapshot, exit) : null;
  return `${STUCK_REASON.EXIT_BLOCKED}:${problem ? `${problem.code} ${problem.detail}` : "not_reached"}`;
}

function distance(a, b) {
  return Math.hypot(b.x - a.x, b.y - a.y);
}
