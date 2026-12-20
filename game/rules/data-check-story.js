/**
 * @module rules/data-check-story
 * Responsibility: consistency checks for story data: NPCs, flags, quests, objectives, events,
 *   dialogues, exits and autopilot plans (split from rules/data-check to keep files small).
 * Owns state: none.
 * Public API: checkStoryData(data, routeCrosses) -> string[] problems
 * Depends on: rules/checkpoints
 */
import { isInsideRect } from "./checkpoints.js";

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

  for (const npc of Object.values(data.npcs ?? {})) {
    const area = data.areas?.[npc.areaId];
    if (!area?.markers.some((m) => m.id === npc.markerId)) problems.push(`npc ${npc.id}: marker ${npc.markerId} is missing`);
    if (!(npc.interactRadius > 0)) problems.push(`npc ${npc.id}: interactRadius must be positive`);
    if (data.events?.[npc.eventId]?.kind !== "npc_dialogue") problems.push(`npc ${npc.id}: event ${npc.eventId} is not an npc_dialogue event`);
  }

  for (const event of Object.values(data.events ?? {})) {
    if (event.kind === "area_enter") {
      if (!data.areas?.[event.areaId]) problems.push(`event ${event.id}: area ${event.areaId} is missing`);
    } else if (event.kind === "npc_dialogue") {
      if (!has("npcs", event.npcId)) problems.push(`event ${event.id}: npc ${event.npcId} is missing`);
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
        const npc = data.npcs?.[step.npcId];
        if (!npc || npc.areaId !== plan.areaId) problems.push(`${where}: npc ${step.npcId} is missing or in another area`);
        if (npc && npc.eventId !== step.eventId) problems.push(`${where}: event ${step.eventId} is not the npc's event`);
        // The interact step starts where the previous walk ended: that point must be within reach.
        const previous = plan.steps[index - 1];
        const route = previous?.kind === "walk" ? data.autopilotRoutes?.[previous.routeId] : null;
        const marker = npc ? area.markers.find((m) => m.id === npc.markerId) : null;
        const end = route?.waypoints.at(-1);
        if (!end || !marker) {
          problems.push(`${where}: must follow a walk step ending near the npc`);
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
