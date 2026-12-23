/**
 * @module rules/data-check-story
 * Responsibility: consistency checks for story data: interactable objects, flags, quests, objectives,
 *   events, dialogues and clues, stages, exits and area transitions, and autopilot plans (split from
 *   rules/data-check to keep files small).
 * Owns state: none.
 * Public API: checkStoryData(data, routeCrosses, growByBody) -> string[] problems
 * Depends on: rules/checkpoints, rules/data-check-choices, rules/data-check-puzzles, rules/geometry, rules/movement, rules/perception, rules/puzzles, rules/story
 *
 * Longer than 400 lines on purpose (standard 3.3): a list of separate checks, each in a function of its own.
 */
import { isInsideRect } from "./checkpoints.js";
import { checkChoice, getSetFlags } from "./data-check-choices.js";
import { createPlanFlags } from "./data-check-puzzles.js";
import { rectsOverlap } from "./geometry.js";
import { isBodyBlocked } from "./movement.js";
import { PATH_END } from "./perception.js";
import { isPuzzleFlag } from "./puzzles.js";
import { findNearestInteractable } from "./story.js";

const TARGET_EVENT_KIND = Object.freeze({ npc: "npc_dialogue", observable: "observe", mechanism: "operate" });
const DIALOGUE_STYLES = new Set(["dialogue", "observation"]);

/**
 * @param {object} data Assembled game data.
 * @param {(route: object, rect: object) => boolean} routeCrosses Segment test shared with data-check.
 * @param {(rect: object) => object} growByBody The rect grown by the player's half size.
 * @returns {string[]}
 */
export function checkStoryData(data, routeCrosses, growByBody) {
  const problems = [];
  const has = (table, id) => typeof id === "string" && Object.hasOwn(data[table] ?? {}, id);
  const config = data.config ?? {};
  if (!has("objectives", config.startObjectiveId)) problems.push(`start objective ${config.startObjectiveId} is missing`);
  if (!has("flags", config.perception?.learnedFlag) || !(config.perception.showSteps > 0)) problems.push("config.perception needs a known learnedFlag and positive showSteps");
  if (!Array.isArray(data.stages) || data.stages.length === 0) problems.push("stages must be a non-empty list");
  problems.push(...checkStages(data), ...checkCommissions(data));

  for (const target of Object.values(data.interactables ?? {})) {
    const area = data.areas?.[target.areaId];
    const kind = TARGET_EVENT_KIND[target.kind];
    // The parts of puzzles: rules/data-check-puzzles.
    if (!kind && target.kind !== "puzzle") problems.push(`interactable ${target.id}: unknown kind ${target.kind}`);
    if (!area?.markers.some((m) => m.id === target.markerId)) problems.push(`interactable ${target.id}: marker ${target.markerId} is missing`);
    if (!(target.interactRadius > 0)) problems.push(`interactable ${target.id}: interactRadius must be positive`);
    if (target.reviewUntilFlag !== undefined && !has("flags", target.reviewUntilFlag)) problems.push(`interactable ${target.id}: reviewUntilFlag ${target.reviewUntilFlag} is missing`);
    if (kind && target.option === undefined && data.events?.[target.eventId]?.kind !== kind) problems.push(`interactable ${target.id}: event ${target.eventId} is not a ${kind} event`);
  }

  for (const event of Object.values(data.events ?? {})) {
    if (event.kind === "area_enter") {
      if (!data.areas?.[event.areaId]) problems.push(`event ${event.id}: area ${event.areaId} is missing`);
    } else if (event.kind === "encounter" || event.kind === "puzzle") {
      // Linked in rules/data-check-combat (0036) and rules/data-check-puzzles (0149); it happens in its own area.
      if (!data.areas?.[event.areaId]) problems.push(`event ${event.id}: area ${event.areaId} is missing`);
    } else if (event.kind === "npc_dialogue" || event.kind === "observe" || event.kind === "operate") {
      const target = has("interactables", event.targetId) ? data.interactables[event.targetId] : null;
      if (!target || target.eventId !== event.id) problems.push(`event ${event.id}: target ${event.targetId} is missing or not linked to it`);
      if (event.kind === "operate") {
        // Completed in the step it is operated: no lines to read (0035 section 4 item 8).
        if (target && target.kind !== "mechanism") problems.push(`event ${event.id}: an operate event needs a mechanism target`);
        if (event.dialogueId !== undefined) problems.push(`event ${event.id}: an operate event has no dialogue`);
      } else {
        const lines = data.dialogues?.[event.dialogueId]?.lines;
        if (!Array.isArray(lines) || lines.length === 0) problems.push(`event ${event.id}: dialogue ${event.dialogueId} is missing or empty`);
        for (const { flag, dialogueId } of event.dialogueVariants ?? []) {
          if (!has("flags", flag) || !has("dialogues", dialogueId)) problems.push(`event ${event.id}: dialogue variant ${flag} -> ${dialogueId} is missing`);
        }
        if (event.replies) {
          const { afterLine, groups } = event.replies;
          if (!(Number.isInteger(afterLine) && afterLine > 0 && afterLine <= (lines?.length ?? 0))) problems.push(`event ${event.id}: replies need afterLine within its dialogue`);
          const wellFormed = Array.isArray(groups) && groups.length > 0 && groups.every((group) => Array.isArray(group) && group.length > 0);
          if (!wellFormed) problems.push(`event ${event.id}: replies need groups, each a list`);
          for (const { eventId, flag, dialogueId } of wellFormed ? groups.flat() : []) {
            const known = flag === undefined ? has("events", eventId) : eventId === undefined && has("flags", flag);
            if (!known || !has("dialogues", dialogueId)) problems.push(`event ${event.id}: reply ${eventId ?? flag} -> ${dialogueId} is missing`);
          }
        }
      }
      problems.push(...checkRequires(event, data), ...checkRefusalHints(`event ${event.id}`, event, data));
    } else if (event.kind === "choice") {
      problems.push(...checkChoice(event, data), ...checkRequires(event, data), ...checkRefusalHints(`event ${event.id}`, event, data));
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
    for (const questId of result.startQuests ?? []) {
      if (!has("quests", questId) || data.quests[questId].initialStatus === "active") {
        problems.push(`event ${event.id}: started quest ${questId} is missing or already active in a new game`);
      }
    }
    // The goal of a save is worked out from the areas in order, so it cannot change after walking back (0184).
    problems.push(...checkLaterStage(event, data));
    const eventArea = data.stageInfo?.[event.laterStage]?.areaId ?? event.areaId ?? data.interactables?.[event.targetId]?.areaId;
    if (result.objectiveId !== undefined && Object.values(data.stageInfo ?? {}).some(({ alsoAreaIds }) => alsoAreaIds?.includes(eventArea)) && !isDoneBeforeLeaving(event, eventArea, data)) {
      problems.push(`event ${event.id}: cannot set an objective in an area the player walks back to`);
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

  problems.push(...checkQuestSources(data));
  for (const area of Object.values(data.areas ?? {})) {
    problems.push(...checkConditionalObstacles(area, data), ...checkConditionalDecor(area, data), ...checkReservedSpaces(area, data), ...checkPickups(area, data), ...checkClosedWays(area, data));
    for (const exit of area.exits ?? []) {
      const t = exit.trigger;
      if (exit.nextChapter) problems.push(...checkNextChapter(exit, data));
      else if (exit.afterEvent !== undefined) problems.push(...checkAfterEvent(exit, area.id, data));
      else if (!area.markers.some((m) => m.id === exit.markerId)) problems.push(`exit ${exit.id}: marker ${exit.markerId} is missing`);
      if (isWalkedTo(exit) && (!t || !(t.w > 0 && t.h > 0) || t.x < 0 || t.y < 0 || t.x + t.w > area.width || t.y + t.h > area.height)) {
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
      problems.push(...checkTransition(exit, area.id, data), ...checkRefusalHints(`exit ${exit.id}`, exit, data));
      // Without a stage it is a way between two areas (0184).
      if (exit.onReach?.stage === undefined && exit.onReach?.transition) {
        if (exit.onReach.objectiveId !== undefined || exit.onReach.startQuests !== undefined) problems.push(`exit ${exit.id}: a way without a stage only moves the player`);
        continue;
      }
      if (!data.stages?.includes(exit.onReach?.stage)) problems.push(`exit ${exit.id}: stage ${exit.onReach?.stage} is unknown`);
      if (!has("objectives", exit.onReach?.objectiveId)) problems.push(`exit ${exit.id}: objective is missing`);
      for (const { flag, objectiveId } of exit.onReach?.objectiveVariants ?? []) {
        if (!has("flags", flag) || !has("objectives", objectiveId)) problems.push(`exit ${exit.id}: objective variant ${flag} -> ${objectiveId} is missing`);
        // A save is checked against the objective of the exits passed, which would then depend on more than them.
        if (!Object.values(data.events ?? {}).some((event) => event.kind === "choice" && getSetFlags(event).includes(flag))) problems.push(`exit ${exit.id}: objective variant ${flag} is not set by a choice`);
      }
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
    // 0093: a detour step never starts or ends a plan, never reaches a stage, and a probe is always one.
    const steps = plan.steps ?? [];
    if (steps[0]?.detour) problems.push(`plan ${plan.id}: the first step must not be a detour`);
    if (steps[0]?.mainOnly || steps.some((step) => step.mainOnly && step.detour)) problems.push(`plan ${plan.id}: mainOnly is for a later step of the main route alone`);
    // Each route may end on its own choice (0208).
    if (steps.at(-1)?.detour && !steps.some((step) => step.mainOnly)) problems.push(`plan ${plan.id}: the last step must not be a detour`);
    steps.forEach((step, index) => {
      if (step.detour && step.untilStage !== undefined) problems.push(`plan ${plan.id} step ${index}: a detour must not reach a stage`);
      if (step.kind === "probe" && !step.detour) problems.push(`plan ${plan.id} step ${index}: a probe must be a detour`);
    });
    // Both routes must work: the full one with every detour, and the main line without them.
    for (const route of [steps.filter((step) => !step.mainOnly), steps.filter((step) => !step.detour)]) {
      for (const problem of checkPlanRoute(plan, area, route, data, routeCrosses, growByBody)) if (!problems.includes(problem)) problems.push(problem);
    }
  }
  return problems;
}

/** Whether the way out of an area into the next stage needs this event, itself or through what it asks for (0188). */
function isDoneBeforeLeaving(event, areaId, data) {
  const stages = data.stages ?? [];
  const nextStage = stages[stages.findIndex((id) => data.stageInfo?.[id]?.areaId === areaId) + 1];
  const exit = Object.values(data.areas ?? {}).flatMap(({ exits }) => exits ?? []).find(({ onReach }) => nextStage !== undefined && onReach?.stage === nextStage);
  const needed = new Set(exit?.requiresFlags ?? []);
  for (const flagId of needed) {
    const sources = Object.values(data.events ?? {}).filter(({ onComplete }) => onComplete?.setFlags?.includes(flagId));
    if (sources.length === 1) for (const before of sources[0].requires?.flags ?? []) needed.add(before);
  }
  return (event.onComplete?.setFlags ?? []).some((flagId) => needed.has(flagId));
}

/** An event of a later visit (0200) must need something that is only done in the area of the stage it names. */
function checkLaterStage(event, data) {
  if (event.laterStage === undefined) return [];
  const areaId = data.stageInfo?.[event.laterStage]?.areaId;
  const needed = new Set(event.requires?.flags ?? []);
  for (const flagId of needed) {
    for (const source of Object.values(data.events ?? {}).filter(({ onComplete }) => onComplete?.setFlags?.includes(flagId))) {
      if (areaId !== undefined && (source.areaId ?? data.interactables?.[source.targetId]?.areaId) === areaId) return [];
      for (const before of source.requires?.flags ?? []) needed.add(before);
    }
  }
  return [`event ${event.id}: nothing it needs is done in the area of its later stage ${event.laterStage}`];
}

/** Every refusal hint names an existing flag and has text to show. */
function checkRefusalHints(where, { refusalHints = [] }, data) {
  return refusalHints.flatMap(({ flag, text }) => [
    ...(Object.hasOwn(data.flags ?? {}, String(flag)) ? [] : [`${where}: refusal hint flag ${flag} is missing`]),
    ...(typeof text === "string" && text.trim() !== "" ? [] : [`${where}: refusal hint has no text`]),
  ]);
}

/** The steps of one route of a plan, in order; messages name each step by its index in the plan. */
function checkPlanRoute(plan, area, route, data, routeCrosses, growByBody) {
  const problems = [];
  const has = (kind, id) => Object.hasOwn(data[kind] ?? {}, id);
  // Flags set by the route's interact steps so far: a walk may cross an obstacle only once it is open.
  const { flags: flagsSoFar, follow } = createPlanFlags(data, plan);
  route.forEach((step, position) => {
    const where = `plan ${plan.id} step ${plan.steps.indexOf(step)}`;
    follow(step);
    if (step.kind === "walk") {
      const walk = data.autopilotRoutes?.[step.routeId];
      if (!walk || walk.areaId !== plan.areaId) {
        problems.push(`${where}: route ${step.routeId} is missing or in another area`);
        return;
      }
      for (const obstacle of area.obstacles) {
        if (obstacle.openWhenFlag === undefined || flagsSoFar[obstacle.openWhenFlag] === true) continue;
        if (routeCrosses(walk, growByBody(obstacle))) {
          problems.push(`${where}: route ${walk.id} crosses ${obstacle.id} before ${obstacle.openWhenFlag} is set`);
        }
      }
      if (step.untilStage !== undefined || step.untilExit !== undefined) {
        const exit = findStepExit(area, step);
        const last = walk.waypoints.at(-1);
        if (!exit) problems.push(`${where}: no exit reaches ${step.untilExit ?? `stage ${step.untilStage}`}`);
        else if (!isInsideRect(last.x, last.y, exit.trigger)) problems.push(`${where}: route ${walk.id} must end inside exit ${exit.id}`);
        else if (!routeCrosses(walk, exit.trigger)) problems.push(`${where}: route ${walk.id} does not cross exit ${exit.id}`);
      }
    } else if (step.kind === "interact" || step.kind === "probe" || step.kind === "operate") {
      const npc = has("interactables", step.targetId) ? data.interactables[step.targetId] : null;
      if (!npc || npc.areaId !== plan.areaId) problems.push(`${where}: target ${step.targetId} is missing or in another area`);
      if (npc && npc.eventId !== step.eventId) problems.push(`${where}: event ${step.eventId} is not the target's event`);
      // The step starts where the previous walk of this route ended: that point must be within reach.
      const previous = route[position - 1];
      const walk = previous?.kind === "walk" ? data.autopilotRoutes?.[previous.routeId] : null;
      const marker = npc ? area.markers.find((m) => m.id === npc.markerId) : null;
      const end = walk?.waypoints.at(-1);
      if (!end || !marker) {
        problems.push(`${where}: must follow a walk step ending near the target`);
      } else if (Math.hypot(marker.x - end.x, marker.y - end.y) + end.tolerance > npc.interactRadius) {
        problems.push(`${where}: route ${walk.id} ends outside the interaction radius of ${npc.id}`);
      }
      if (npc?.kind === "puzzle" && step.kind !== "operate") problems.push(`${where}: ${step.targetId} is part of a puzzle and needs an operate step`);
      if (step.kind === "operate") {
        const part = Object.hasOwn(data.puzzles ?? {}, String(npc?.puzzleId)) ? data.puzzles[npc.puzzleId].parts[npc.partId] : null;
        if (!part || part.fallsBack || !(npc.cycle ?? [...Array(part.positions).keys()]).includes(step.to)) problems.push(`${where}: ${step.targetId} cannot be brought to ${step.to}`);
        const allPlaced = Object.values(data.interactables).every((one) => one.areaId !== plan.areaId || area.markers.some((m) => m.id === one.markerId));
        if (end && allPlaced && findNearestInteractable(plan.areaId, end, data, flagsSoFar)?.target.id !== step.targetId) problems.push(`${where}: something else is nearer than ${step.targetId}`);
      }
    } else if (step.kind !== "combat") {
      // combat steps (0036) are checked in rules/data-check-combat.
      problems.push(`${where}: unknown kind ${step.kind}`);
    }
  });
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
    for (const areaId of info.alsoAreaIds ?? []) if (!data.areas[areaId]) problems.push(`stage ${stageId}: area ${areaId} is missing`);
    // Where ways and exits already passed lead during the stage (0184): elsewhere no save would be accepted.
    const walked = getWalkedAreas(info.areaId, index, data);
    for (const areaId of walked) if (areaId !== info.areaId && !info.alsoAreaIds?.includes(areaId)) problems.push(`stage ${stageId}: alsoAreaIds needs ${areaId}, which can be walked to`);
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
    // The way on may start in an area walked back to (0191: down from the quarter, after the station north of it).
    if (previous && previous.areaId !== area.id && !previous.alsoAreaIds?.includes(area.id)) problems.push(`stage ${stageId}: exit ${exit.id} is not in an area of the previous stage`);
  });
  return problems;
}

/** Areas within reach during a stage. A way whose flag is only set in an area out of reach is still shut. */
function getWalkedAreas(startAreaId, stageIndex, data) {
  const walked = new Set([startAreaId]);
  const areaOf = (event) => event.areaId ?? data.interactables?.[event.targetId]?.areaId;
  const canBeOpen = (flagId) => {
    const sources = Object.values(data.events ?? {}).filter((event) => event.onComplete?.setFlags?.includes(flagId));
    return sources.length === 0 || sources.some((event) => walked.has(areaOf(event)));
  };
  let before = 0;
  while (walked.size > before) {
    before = walked.size;
    for (const areaId of [...walked]) {
      for (const { onReach, requiresFlags = [] } of data.areas[areaId]?.exits ?? []) {
        const passed = onReach?.stage === undefined || data.stages.indexOf(onReach.stage) <= stageIndex;
        if (passed && onReach?.transition && requiresFlags.every(canBeOpen)) walked.add(onReach.transition.areaId);
      }
    }
  }
  return walked;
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
    if (isWalkedTo(exit) && checkpoint.trigger && checkpoint.areaId === exitAreaId && rectsOverlap(checkpoint.trigger, exit.trigger)) {
      problems.push(`exit ${exit.id}: trigger overlaps checkpoint ${checkpoint.id}`);
    }
  }
  for (const checkpoint of Object.values(data.checkpoints ?? {})) {
    if (checkpoint.areaId === area.id && checkpoint.trigger && isInsideRect(x, y, checkpoint.trigger)) {
      problems.push(`exit ${exit.id}: transition position is inside checkpoint ${checkpoint.id}`);
    }
  }
  for (const other of area.exits ?? []) {
    if (isWalkedTo(other) && isInsideRect(x, y, other.trigger)) problems.push(`exit ${exit.id}: transition position is inside exit ${other.id}`);
  }
  return problems;
}

const isWalkedTo = ({ nextChapter, afterEvent }) => !nextChapter && afterEvent === undefined;

/** What an event waits for is there. */
function checkRequires({ id, requires = {} }, data) {
  const isMissing = (table) => (key) => !Object.hasOwn(data[table] ?? {}, String(key));
  return [
    ...Object.keys(requires.quests ?? {}).filter(isMissing("quests")).map((questId) => `event ${id}: required quest ${questId} is missing`),
    ...[...(requires.flags ?? []), ...(requires.flagsNot ?? [])].filter(isMissing("flags")).map((flagId) => `event ${id}: required flag ${flagId} is missing`),
  ];
}

/** Taken when an event of this area is done (0208): no trigger to walk into, nothing more to wait for, and somewhere else or to the end (0209). */
function checkAfterEvent({ id, trigger, requiresFlags, requiresQuests, afterEvent, onReach }, areaId, data) {
  const event = data.events?.[afterEvent];
  const eventArea = event?.areaId ?? data.interactables?.[event?.targetId]?.areaId;
  const leads = onReach?.stage !== undefined && (onReach.transition || data.stageInfo?.[onReach.stage]?.result === true);
  return eventArea === areaId && [trigger, requiresFlags, requiresQuests].every((one) => one === undefined) && leads ? [] : [`exit ${id}: needs an event of its area, a stage with another place or a result, and no trigger or condition`];
}

/** The way into the next chapter (0186) arrives exactly on a checkpoint of another chapter, which can be saved. */
function checkNextChapter({ id, trigger, requiresFlags = [], onReach }, data) {
  const { checkpointId, areaId, position, facing } = onReach?.transition ?? {};
  const checkpoint = data.checkpoints?.[checkpointId];
  if (!checkpoint || trigger !== undefined || requiresFlags.length === 0) return [`exit ${id}: the way into the next chapter needs a checkpoint and flags, and no trigger`];
  const same = checkpoint.areaId === areaId && checkpoint.facing === facing && checkpoint.position.x === position?.x && checkpoint.position.y === position?.y;
  return same && checkpoint.saveable === true ? [] : [`exit ${id}: does not arrive on checkpoint ${checkpointId}, or it cannot be saved`];
}

function findStepExit(area, { untilStage, untilExit }) {
  return (area.exits ?? []).find((e) => (untilExit ? e.id === untilExit && e.onReach?.transition : e.onReach?.stage === untilStage));
}

/** A closed way (0194) stands at an obstacle that opens with the same flag, and says why it is closed. first: what comes before (0203). */
function checkClosedWays(area, data) {
  return (area.closedWays ?? []).flatMap(({ id, trigger, flag, text, first = [] }) => {
    const opens = Object.hasOwn(data.flags ?? {}, String(flag)) && area.obstacles.some(({ openWhenFlag }) => openWhenFlag === flag);
    return [
      ...(opens ? [] : [`closed way ${id}: nothing opens with flag ${flag}`]),
      ...(trigger?.w > 0 && trigger?.h > 0 ? [] : [`closed way ${id}: trigger must be a non-empty rect`]),
      ...[{ text }, ...first].filter((one) => typeof one.text !== "string" || one.text.trim() === "").map(() => `closed way ${id}: has no text`),
      ...first.filter((one) => one.flag === flag || !Object.hasOwn(data.flags ?? {}, String(one.flag))).map((one) => `closed way ${id}: flag ${one.flag} is missing, or the way's own`),
    ];
  });
}

/** A plan with a next plan must end on a walk whose stage is reached by moving into the next plan's area. */
function checkPlanNext(plan, area, data) {
  if (plan.next === undefined) return [];
  const next = data.autopilotPlans?.[plan.next];
  if (!next) return [`plan ${plan.id}: next plan ${plan.next} is missing`];
  const ends = ["mainOnly", "detour"].map((skipped) => (plan.steps ?? []).filter((step) => !step[skipped]).at(-1));
  const [exit, other] = ends.map((last) => {
    if (last?.kind === "walk" && (last.untilStage || last.untilExit)) return findStepExit(area, last);
    return last?.kind === "interact" ? area.exits.find(({ afterEvent }) => afterEvent === last.eventId) : null;
  });
  if (!exit?.onReach.transition || exit !== other) return [`plan ${plan.id}: must end on a walk to an exit that moves into the next plan's area`];
  if (exit.onReach.transition.areaId !== next.areaId) return [`plan ${plan.id}: next plan ${next.id} is not in ${exit.onReach.transition.areaId}`];
  return [];
}

/** A commission (0184) is offered by one event, has one to three steps, and its last one completes it. */
function checkCommissions(data) {
  const problems = [];
  const events = Object.values(data.events ?? {});
  for (const { id, initialStatus, commission } of Object.values(data.quests ?? {})) {
    if (!commission) continue;
    const { from, steps } = commission;
    if (initialStatus === "active") problems.push(`commission ${id}: must not be active in a new game`);
    if (typeof from !== "string" || !Array.isArray(steps) || steps.length < 1 || steps.length > 3) {
      problems.push(`commission ${id}: needs from and one to three steps`);
      continue;
    }
    for (const { eventId, label } of steps) if (!Object.hasOwn(data.events, String(eventId)) || !label) problems.push(`commission ${id}: step ${eventId} needs an event and a label`);
    if (!data.events[steps.at(-1).eventId]?.onComplete?.completeQuests?.includes(id)) problems.push(`commission ${id}: its last step does not complete it`);
    if (!events.some(({ offers, onComplete }) => offers === true && onComplete?.startQuests?.includes(id))) problems.push(`commission ${id}: nobody offers it`);
  }
  for (const { id, kind, flagsFirst, onComplete } of events) {
    if (flagsFirst !== undefined && !(flagsFirst === true && kind === "observe" && onComplete?.setFlags?.length > 0)) problems.push(`event ${id}: flagsFirst is for looking at something that sets a flag`);
  }
  for (const { id, kind, offers, onComplete } of events) {
    if (offers === undefined) continue;
    const started = onComplete?.startQuests ?? [];
    if (offers !== true || kind !== "npc_dialogue" || started.length !== 1 || !data.quests?.[started[0]]?.commission) problems.push(`event ${id}: an offer is a talk that starts one commission`);
  }
  for (const { id, kind, repeats } of Object.values(data.interactables ?? {})) if (repeats !== undefined && kind !== "npc") problems.push(`interactable ${id}: only a person repeats`);
  return problems;
}

/** A quest that is not active in a new game is started by exactly one exit or event (0035 item 8). */
function checkQuestSources(data) {
  const sources = new Map();
  const add = (questId, source) => sources.set(questId, [...(sources.get(questId) ?? []), source]);
  for (const area of Object.values(data.areas ?? {})) {
    for (const exit of area.exits ?? []) for (const questId of exit.onReach?.startQuests ?? []) add(questId, exit.id);
  }
  for (const event of Object.values(data.events ?? {})) {
    for (const questId of event.onComplete?.startQuests ?? []) add(questId, event.id);
  }
  return [...sources].filter(([, list]) => list.length > 1).map(([questId, list]) => `quest ${questId}: started by more than one source (${list.join(", ")})`);
}

/** A pickup disappears with an event of its own area that really gives that thing. */
function checkPickups(area, data) {
  const problems = [];
  const here = new Set(Object.values(data.interactables ?? {}).filter((target) => target.areaId === area.id).map((target) => target.eventId));
  for (const { id, itemId, eventId, x, y } of area.pickups ?? []) {
    if (!here.has(eventId)) problems.push(`pickup ${id}: event ${eventId} is not looked at in this area`);
    if (!(data.rewards?.[eventId]?.items?.[itemId] > 0)) problems.push(`pickup ${id}: event ${eventId} does not give ${itemId}`);
    if (!(x >= 0 && x <= area.width && y >= 0 && y <= area.height)) problems.push(`pickup ${id}: is outside the area`);
  }
  return problems;
}

/** By an event, or by the parts of a puzzle. */
function canBeSet(flagId, data) {
  return Object.values(data.events ?? {}).some((event) => getSetFlags(event).includes(flagId)) || isPuzzleFlag(flagId, data);
}

/** openWhenFlag names a flag that some event sets; otherwise the obstacle could never open. */
function checkConditionalObstacles(area, data) {
  const problems = [];
  for (const obstacle of area.obstacles ?? []) {
    if (obstacle.openWhenFlag === undefined) continue;
    const flagId = obstacle.openWhenFlag;
    if (typeof flagId !== "string" || !Object.hasOwn(data.flags ?? {}, flagId)) {
      problems.push(`obstacle ${area.id}/${obstacle.id}: flag ${flagId} is missing`);
    } else if (!canBeSet(flagId, data)) {
      problems.push(`obstacle ${area.id}/${obstacle.id}: no event sets flag ${flagId}`);
    }
  }
  return problems;
}

/**
 * decor showWhenFlag / hideWhenFlag (0037 item 4) name a flag that some event sets; otherwise the item
 * could never change. With both, the item is there from the one until the other (0190). The renderer only reads them: they change nothing
 * about movement or rules.
 */
function checkConditionalDecor(area, data) {
  const problems = [];
  for (const { eventId } of area.refusalFlows ?? []) {
    if (!data.events?.[eventId]?.refusalHints) problems.push(`refusal flow ${area.id}: event ${eventId} is missing or never explains a refusal`);
  }
  const ends = Object.values(PATH_END);
  for (const { points, end, showWhenFlag, showWhenAlso, hideWhenFlag } of area.waterways?.paths ?? []) {
    if (!ends.includes(end) || !(points?.length >= 2)) problems.push(`waterway ${area.id}: a path needs two points and an end of ${ends}`);
    for (const flagId of [showWhenFlag, showWhenAlso, hideWhenFlag]) {
      if (flagId !== undefined && !Object.hasOwn(data.flags ?? {}, flagId)) problems.push(`waterway ${area.id}: flag ${flagId} is missing`);
    }
  }
  [...(area.decor ?? []), ...(area.backdropDecor ?? []), ...area.markers].forEach((item, index) => {
    if (item.showWhenFlag !== undefined && item.showWhenFlag === item.hideWhenFlag) {
      problems.push(`decor ${area.id}#${index}: showWhenFlag and hideWhenFlag are the same, so it is never shown`);
    }
    for (const field of ["showWhenFlag", "showWhenAlso", "hideWhenFlag"]) {
      if (item[field] === undefined) continue;
      const flagId = item[field];
      if (typeof flagId !== "string" || !Object.hasOwn(data.flags ?? {}, flagId)) {
        problems.push(`decor ${area.id}#${index}: ${field} flag ${flagId} is missing`);
      } else if (!canBeSet(flagId, data)) {
        problems.push(`decor ${area.id}#${index}: no event sets ${field} flag ${flagId}`);
      }
    }
  });
  return problems;
}

/**
 * A space kept free for a later task (0035 decision 3): inside the area, with no obstacle, marker or
 * checkpoint in it.
 */
function checkReservedSpaces(area, data) {
  const problems = [];
  for (const space of area.reservedSpaces ?? []) {
    const where = `reserved space ${area.id}/${space.id}`;
    if (!(space.w > 0 && space.h > 0) || space.x < 0 || space.y < 0 || space.x + space.w > area.width || space.y + space.h > area.height) {
      problems.push(`${where}: must be a non-empty rect inside the area`);
    }
    for (const obstacle of area.obstacles ?? []) {
      if (rectsOverlap(space, obstacle)) problems.push(`${where}: overlaps obstacle ${obstacle.id}`);
    }
    // Only what is used in the fight itself may stand there (0182).
    const valves = new Set(Object.values(data.encounters ?? {}).flatMap(({ devices }) => (Array.isArray(devices) ? devices : [])).map(({ markerId }) => markerId));
    for (const marker of area.markers ?? []) {
      if (!valves.has(marker.id) && isInsideRect(marker.x, marker.y, space)) problems.push(`${where}: contains marker ${marker.id}`);
    }
    for (const checkpoint of Object.values(data.checkpoints ?? {})) {
      if (checkpoint.areaId !== area.id) continue;
      if ((checkpoint.trigger && rectsOverlap(space, checkpoint.trigger)) || isInsideRect(checkpoint.position.x, checkpoint.position.y, space)) {
        problems.push(`${where}: contains checkpoint ${checkpoint.id}`);
      }
    }
  }
  return problems;
}
