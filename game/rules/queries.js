/**
 * @module rules/queries
 * Responsibility: read-only accessors over GameState for input/, render/ and ui/ (standard 4.2.3).
 * Owns state: none.
 * Public API: getArea, getPlayer, getAutopilot, getCurrentTarget, getAutopilotStep, getQuestList,
 *   getObjective, getActiveDialogue, getStage, isResultStage, getObservedMarkerIds
 * Depends on: rules/constants, rules/story
 */
import { AUTOPILOT_PHASE, EVENT_STATUS } from "./constants.js";
import { getDialogueInProgress } from "./story.js";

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
 *   label: string, kind: "waypoint"|"npc"|"observable"|"mechanism"|"destination" } | null}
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
  if (step?.kind === "interact") {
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

/** @returns {string} progress.stage. */
export function getStage(state) {
  return state.progress.stage;
}

/** @returns {boolean} Whether the current stage ends this build's flow (its objective is the result text). */
export function isResultStage(state, data) {
  return data.stageInfo[state.progress.stage]?.result === true;
}

/**
 * @returns {Set<string>} Markers of observable things whose observation event is completed, and of
 *   mechanisms whose operate event is completed (drawn as used).
 */
export function getObservedMarkerIds(state, data) {
  const ids = new Set();
  for (const target of Object.values(data.interactables)) {
    if (target.kind === "npc") continue;
    if (state.events[target.eventId]?.status === EVENT_STATUS.COMPLETED) ids.add(target.markerId);
  }
  return ids;
}
