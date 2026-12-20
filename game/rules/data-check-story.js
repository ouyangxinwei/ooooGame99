/**
 * @module rules/data-check-story
 * Responsibility: consistency checks for story data: interactable objects, flags, quests, objectives,
 *   events, dialogues and clues, stages, exits and area transitions, and autopilot plans (split from
 *   rules/data-check to keep files small).
 * Owns state: none.
 * Public API: checkStoryData(data, routeCrosses) -> string[] problems
 * Depends on: rules/checkpoints
 */
import { isInsideRect } from "./checkpoints.js";
import { isBodyBlocked } from "./movement.js";

const TARGET_EVENT_KIND = Object.freeze({ npc: "npc_dialogue", observable: "observe" });
const DIALOGUE_STYLES = new Set(["dialogue", "observation"]);

/**
 * @param {object} data Assembled game data.
 * @param {(route: object, rect: object) => boolean} routeCrosses Segment test shared with data-check.
 * @returns {string[]}
 */
export function checkStoryData(data, routeCrosses) {
  const problems = [];
  const has = (table, id) => typeof id === "string" && Object.hasOwn(data[table] ?? {}, id);
  const config = data.config ?? {};
  if (!has("objectives", config.startObjectiveId)) problems.push(`start objective ${config.startObjectiveId} is missing`);
  if (!Array.isArray(data.stages) || data.stages.length === 0) problems.push("stages must be a non-empty list");
  problems.push(...checkStages(data));

  for (const target of Object.values(data.interactables ?? {})) {
    const area = data.areas?.[target.areaId];
    const kind = TARGET_EVENT_KIND[target.kind];
    if (!kind) problems.push(`interactable ${target.id}: unknown kind ${target.kind}`);
    if (!area?.markers.some((m) => m.id === target.markerId)) problems.push(`interactable ${target.id}: marker ${target.markerId} is missing`);
    if (!(target.interactRadius > 0)) problems.push(`interactable ${target.id}: interactRadius must be positive`);
    if (kind && data.events?.[target.eventId]?.kind !== kind) problems.push(`interactable ${target.id}: event ${target.eventId} is not a ${kind} event`);
  }

  for (const event of Object.values(data.events ?? {})) {
    if (event.kind === "area_enter") {
      if (!data.areas?.[event.areaId]) problems.push(`event ${event.id}: area ${event.areaId} is missing`);
    } else if (event.kind === "npc_dialogue" || event.kind === "observe") {
      const target = has("interactables", event.targetId) ? data.interactables[event.targetId] : null;
      if (!target || target.eventId !== event.id) problems.push(`event ${event.id}: target ${event.targetId} is missing or not linked to it`);
      const lines = data.dialogues?.[event.dialogueId]?.lines;
      if (!Array.isArray(lines) || lines.length === 0) problems.push(`event ${event.id}: dialogue ${event.dialogueId} is missing or empty`);
      const requires = event.requires ?? {};
      for (const questId of Object.keys(requires.quests ?? {})) {
        if (!has("quests", questId)) problems.push(`event ${event.id}: required quest ${questId} is missing`);
      }
      for (const flagId of [...(requires.flags ?? []), ...(requires.flagsNot ?? [])]) {
        if (!has("flags", flagId)) problems.push(`event ${event.id}: required flag ${flagId} is missing`);
      }
    } else {
      problems.push(`event ${event.id}: unknown kind ${event.kind}`);
    }
    const result = event.onComplete ?? {};
    for (const flagId of result.setFlags ?? []) {
      if (!has("flags", flagId)) problems.push(`event ${event.id}: flag ${flagId} is missing`);
    }
    for (const questId of result.completeQuests ?? []) {
      if (!has("quests", questId)) problems.push(`event ${event.id}: quest ${questId} is missing`);
    }
    if (result.objectiveId !== undefined && !has("objectives", result.objectiveId)) {
      problems.push(`event ${event.id}: objective ${result.objectiveId} is missing`);
    }
  }

  for (const dialogue of Object.values(data.dialogues ?? {})) {
    if (!dialogue.lines?.every((line) => typeof line.speaker === "string" && typeof line.text === "string" && line.text)) {
      problems.push(`dialogue ${dialogue.id}: every line needs a speaker and text`);
    }
    if (!DIALOGUE_STYLES.has(dialogue.style)) problems.push(`dialogue ${dialogue.id}: unknown style ${dialogue.style}`);
  }

  for (const area of Object.values(data.areas ?? {})) {
    for (const exit of area.exits ?? []) {
      const t = exit.trigger;
      if (!area.markers.some((m) => m.id === exit.markerId)) problems.push(`exit ${exit.id}: marker ${exit.markerId} is missing`);
      if (!t || !(t.w > 0 && t.h > 0) || t.x < 0 || t.y < 0 || t.x + t.w > area.width || t.y + t.h > area.height) {
        problems.push(`exit ${exit.id}: trigger must be a non-empty rect inside the area`);
      }
      for (const flagId of exit.requiresFlags ?? []) {
        if (!has("flags", flagId)) problems.push(`exit ${exit.id}: flag ${flagId} is missing`);
      }
      for (const questId of Object.keys(exit.requiresQuests ?? {})) {
        if (!has("quests", questId)) problems.push(`exit ${exit.id}: required quest ${questId} is missing`);
      }
      for (const questId of exit.onReach?.startQuests ?? []) {
        if (!has("quests", questId) || data.quests[questId].initialStatus === "active") {
          problems.push(`exit ${exit.id}: started quest ${questId} is missing or already active in a new game`);
        }
      }
      problems.push(...checkTransition(exit, area.id, data));
      if (!data.stages?.includes(exit.onReach?.stage)) problems.push(`exit ${exit.id}: stage ${exit.onReach?.stage} is unknown`);
      if (!has("objectives", exit.onReach?.objectiveId)) problems.push(`exit ${exit.id}: objective is missing`);
    }
  }

  for (const plan of Object.values(data.autopilotPlans ?? {})) {
    const area = data.areas?.[plan.areaId];
    if (!area) {
      problems.push(`plan ${plan.id}: area ${plan.areaId} is missing`);
      continue;
    }
    if (!Array.isArray(plan.steps) || plan.steps.length === 0) problems.push(`plan ${plan.id}: has no steps`);
    problems.push(...checkPlanNext(plan, area, data));
    (plan.steps ?? []).forEach((step, index) => {
      const where = `plan ${plan.id} step ${index}`;
      if (step.kind === "walk") {
        const route = data.autopilotRoutes?.[step.routeId];
        if (!route || route.areaId !== plan.areaId) {
          problems.push(`${where}: route ${step.routeId} is missing or in another area`);
          return;
        }
        if (step.untilStage !== undefined) {
          const exit = (area.exits ?? []).find((e) => e.onReach?.stage === step.untilStage);
          const last = route.waypoints.at(-1);
          if (!exit) problems.push(`${where}: no exit reaches stage ${step.untilStage}`);
          else if (!isInsideRect(last.x, last.y, exit.trigger)) problems.push(`${where}: route ${route.id} must end inside exit ${exit.id}`);
          else if (!routeCrosses(route, exit.trigger)) problems.push(`${where}: route ${route.id} does not cross exit ${exit.id}`);
        }
      } else if (step.kind === "interact") {
        const npc = has("interactables", step.targetId) ? data.interactables[step.targetId] : null;
        if (!npc || npc.areaId !== plan.areaId) problems.push(`${where}: target ${step.targetId} is missing or in another area`);
        if (npc && npc.eventId !== step.eventId) problems.push(`${where}: event ${step.eventId} is not the target's event`);
        // The interact step starts where the previous walk ended: that point must be within reach.
        const previous = plan.steps[index - 1];
        const route = previous?.kind === "walk" ? data.autopilotRoutes?.[previous.routeId] : null;
        const marker = npc ? area.markers.find((m) => m.id === npc.markerId) : null;
        const end = route?.waypoints.at(-1);
        if (!end || !marker) {
          problems.push(`${where}: must follow a walk step ending near the target`);
        } else if (Math.hypot(marker.x - end.x, marker.y - end.y) + end.tolerance > npc.interactRadius) {
          problems.push(`${where}: route ${route.id} ends outside the interaction radius of ${npc.id}`);
        }
      } else {
        problems.push(`${where}: unknown kind ${step.kind}`);
      }
    });
  }
  return problems;
}

/** Every stage names an existing area; every later stage is set by exactly one exit that leads there. */
function checkStages(data) {
  const problems = [];
  const exits = Object.values(data.areas ?? {}).flatMap((area) => (area.exits ?? []).map((exit) => ({ area, exit })));
  (data.stages ?? []).forEach((stageId, index) => {
    const info = data.stageInfo?.[stageId];
    if (!info || !data.areas?.[info.areaId]) {
      problems.push(`stage ${stageId}: area is missing`);
      return;
    }
    if (index === 0) {
      const start = data.checkpoints?.[data.config?.startCheckpointId];
      if (start && start.areaId !== info.areaId) problems.push(`stage ${stageId}: must be in the start checkpoint's area`);
      return;
    }
    const producers = exits.filter(({ exit }) => exit.onReach?.stage === stageId);
    if (producers.length !== 1) {
      problems.push(`stage ${stageId}: must be set by exactly one exit (found ${producers.length})`);
      return;
    }
    const { area, exit } = producers[0];
    const arrivesIn = exit.onReach.transition?.areaId ?? area.id;
    if (arrivesIn !== info.areaId) problems.push(`stage ${stageId}: exit ${exit.id} leads to ${arrivesIn}, not ${info.areaId}`);
    const previous = data.stageInfo?.[data.stages[index - 1]];
    if (previous && previous.areaId !== area.id) problems.push(`stage ${stageId}: exit ${exit.id} is not in the previous stage's area`);
  });
  return problems;
}

/** A move into another area must land on a free spot that does not sit on a checkpoint trigger. */
function checkTransition(exit, exitAreaId, data) {
  const transition = exit.onReach?.transition;
  if (!transition) return [];
  const area = data.areas?.[transition.areaId];
  if (!area) return [`exit ${exit.id}: transition area ${transition.areaId} is missing`];
  const { x, y } = transition.position ?? {};
  const problems = [];
  if (!["east", "west", "north", "south"].includes(transition.facing)) problems.push(`exit ${exit.id}: transition facing is invalid`);
  if (!Number.isFinite(x) || !Number.isFinite(y) || isBodyBlocked(x, y, data.config.playerHalfSize, area)) {
    problems.push(`exit ${exit.id}: transition position is blocked or invalid`);
    return problems;
  }
  // A checkpoint passed in the exit's own trigger would be saved after the move, in the other area.
  for (const checkpoint of Object.values(data.checkpoints ?? {})) {
    if (checkpoint.trigger && checkpoint.areaId === exitAreaId && rectsOverlap(checkpoint.trigger, exit.trigger)) {
      problems.push(`exit ${exit.id}: trigger overlaps checkpoint ${checkpoint.id}`);
    }
  }
  for (const checkpoint of Object.values(data.checkpoints ?? {})) {
    if (checkpoint.areaId === area.id && checkpoint.trigger && isInsideRect(x, y, checkpoint.trigger)) {
      problems.push(`exit ${exit.id}: transition position is inside checkpoint ${checkpoint.id}`);
    }
  }
  for (const other of area.exits ?? []) {
    if (isInsideRect(x, y, other.trigger)) problems.push(`exit ${exit.id}: transition position is inside exit ${other.id}`);
  }
  return problems;
}

/** A plan with a next plan must end on a walk whose stage is reached by moving into the next plan's area. */
function checkPlanNext(plan, area, data) {
  if (plan.next === undefined) return [];
  const next = data.autopilotPlans?.[plan.next];
  if (!next) return [`plan ${plan.id}: next plan ${plan.next} is missing`];
  const last = plan.steps?.at(-1);
  const exit = last?.kind === "walk" && last.untilStage ? (area.exits ?? []).find((e) => e.onReach?.stage === last.untilStage) : null;
  if (!exit?.onReach.transition) return [`plan ${plan.id}: must end on a walk to an exit that moves into the next plan's area`];
  if (exit.onReach.transition.areaId !== next.areaId) return [`plan ${plan.id}: next plan ${next.id} is not in ${exit.onReach.transition.areaId}`];
  return [];
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}
