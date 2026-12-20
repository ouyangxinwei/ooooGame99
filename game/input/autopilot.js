/**
 * @module input/autopilot
 * Responsibility: follow the current autopilot plan step by step and produce the intents of one logic step.
 * Owns state: none (pure function; its state lives in GameState.autopilot, standard 5.3).
 * Public API: planAutopilot(snapshot, data) -> { intents, autopilot }
 * Depends on: rules/constants, rules/intents, rules/story
 *
 * The autopilot never changes coordinates, flags, events or quests: it only returns intents and its own
 * next state, which rules/step writes into GameState.autopilot. Every step is judged done from the real
 * state in the snapshot, never from "the intent was sent" (0031 section 4.4):
 * - walk: all waypoints reached, or rules have set progress.stage to untilStage;
 * - interact: the event is completed (it was started by rules after one interact intent).
 * When the last step is done and the plan names a next plan, the autopilot moves on to it only once
 * rules have put the player in that plan's area (0032); otherwise the run is completed.
 * No pathfinding and no re-planning: being stuck ends the run until a restart.
 */
import { AUTOPILOT_PHASE, EVENT_STATUS, STUCK_REASON } from "../rules/constants.js";
import { createAdvanceDialogueIntent, createInteractIntent, createMoveIntent } from "../rules/intents.js";
import { explainExit, explainInteraction } from "../rules/story.js";

/**
 * @param {object} snapshot Frozen GameState.
 * @param {object} data Frozen game data.
 * @returns {{ intents: object[], autopilot: object }}
 */
export function planAutopilot(snapshot, data) {
  const autopilot = snapshot.autopilot;
  if (
    autopilot.phase === AUTOPILOT_PHASE.COMPLETED ||
    autopilot.phase === AUTOPILOT_PHASE.STUCK ||
    autopilot.phase === AUTOPILOT_PHASE.ARRIVED
  ) {
    return { intents: [], autopilot };
  }
  const plan = data.autopilotPlans[autopilot.planId];
  const step = plan.steps[autopilot.stepIndex];
  if (step.kind === "walk") return walkStep(snapshot, autopilot, plan, step, data);
  return interactStep(snapshot, autopilot, plan, step, data);
}

function walkStep(snapshot, autopilot, plan, step, data) {
  if (step.untilStage && snapshot.progress.stage === step.untilStage) return nextStep(snapshot, autopilot, plan, data);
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
    if (!step.untilStage) return nextStep(snapshot, autopilot, plan, data);
    // At the route's end but rules have not confirmed the stage (e.g. the exit is not open): wait,
    // then report why.
    const last = route.waypoints.length - 1;
    const waited = autopilot.waypointIndex === last && autopilot.bestDistance === null ? autopilot.stallSteps + 1 : 0;
    if (waited > stallStepLimit) {
      return stuck(autopilot, { waypointIndex: last, bestDistance: null, stallSteps: waited }, exitReason(snapshot, step, data));
    }
    return {
      intents: [],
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
    return { intents: waitSteps === dialogueReadSteps ? [createAdvanceDialogueIntent()] : [], autopilot: next };
  }
  if (!autopilot.actionSent) {
    return {
      intents: [createInteractIntent()],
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
  let stepIndex = autopilot.stepIndex + 1;
  if (stepIndex >= plan.steps.length) {
    if (!plan.next) return { intents: [], autopilot: { ...autopilot, phase: AUTOPILOT_PHASE.COMPLETED } };
    const nextPlan = data.autopilotPlans[plan.next];
    if (snapshot.progress.areaId !== nextPlan.areaId) {
      return stuck(autopilot, {}, `${STUCK_REASON.PLAN_AREA_MISMATCH}:${snapshot.progress.areaId} != ${nextPlan.areaId}`);
    }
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

function exitReason(snapshot, step, data) {
  const exit = (data.areas[snapshot.progress.areaId].exits ?? []).find((e) => e.onReach.stage === step.untilStage);
  const problem = exit ? explainExit(snapshot, exit) : null;
  return `${STUCK_REASON.EXIT_BLOCKED}:${problem ? `${problem.code} ${problem.detail}` : "not_reached"}`;
}

function distance(a, b) {
  return Math.hypot(b.x - a.x, b.y - a.y);
}
