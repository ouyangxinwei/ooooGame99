/**
 * @module save/save-validation-story
 * Responsibility: validate the story parts of a schema 2 save: flags, events, quests, objective and
 *   stage, areas visited and started quests, and that they agree with each other (0031 section 4.5,
 *   0032 section 4.7, 0035 section 4 item 9, 0036 section 4 item 9).
 * Owns state: none.
 * Public API: validateStory(state, data, reject) -> void
 * Depends on: rules/puzzles, save/save-errors
 *
 * reject is save-errors' rejectSave, passed in so both validation modules raise the same errors.
 */
import { isPuzzleFlag } from "../rules/puzzles.js";
import { SAVE_ERROR } from "./save-errors.js";

/**
 * @param {object} state Saved GameState (structure of every partition already checked).
 * @param {object} data Frozen game data.
 * @param {(code: string, message: string, context?: object) => never} reject
 */
export function validateStory(state, data, reject) {
  const { progress, flags, events } = state;
  const invalid = (field) => reject(SAVE_ERROR.STORY_INVALID, `Invalid story field ${field}`, { field });
  const inconsistent = (what, id) => reject(SAVE_ERROR.STORY_INCONSISTENT, `Story state is inconsistent: ${what}`, { what, id });

  for (const [flagId, value] of Object.entries(flags)) {
    if (!Object.hasOwn(data.flags, flagId) || value !== true) invalid(`flags.${flagId}`);
  }
  for (const [eventId, entry] of Object.entries(events)) {
    if (!Object.hasOwn(data.events, eventId) || entry === null || typeof entry !== "object") invalid(`events.${eventId}`);
    if (entry.status === "in_progress") {
      reject(SAVE_ERROR.EVENT_IN_PROGRESS, "A save may not hold an event in progress", { eventId });
    }
    // 0208: the game never saves after a choice, so that its other end can still be seen.
    if (data.events[eventId].kind === "choice") inconsistent("choice_made", eventId);
    if (entry.status !== "completed" || Object.keys(entry).length !== 1) invalid(`events.${eventId}`);
  }
  if (progress.quests === null || typeof progress.quests !== "object" || Array.isArray(progress.quests)) invalid("progress.quests");
  for (const [questId, status] of Object.entries(progress.quests)) {
    if (!Object.hasOwn(data.quests, questId) || (status !== "active" && status !== "completed")) invalid(`progress.quests.${questId}`);
  }
  for (const quest of Object.values(data.quests)) {
    if (quest.initialStatus === "active" && !Object.hasOwn(progress.quests, quest.id)) inconsistent("quest_missing", quest.id);
  }
  if (typeof progress.objectiveId !== "string" || !Object.hasOwn(data.objectives, progress.objectiveId)) invalid("progress.objectiveId");
  if (!data.stages.includes(progress.stage)) invalid("progress.stage");

  // Stage, area and visited areas. Stages are passed in order; each later stage was set by one exit.
  const stageIndex = data.stages.indexOf(progress.stage);
  // 0184: with ways back a stage may be spent in more than one area.
  const { areaId: stageAreaId, alsoAreaIds = [] } = data.stageInfo[progress.stage];
  if (stageAreaId !== progress.areaId && !alsoAreaIds.includes(progress.areaId)) inconsistent("stage_area", progress.stage);
  // After the first move between areas the player has entered the current area (it was entered on arrival).
  if (stageIndex > 0 && progress.enteredAreaId !== progress.areaId) inconsistent("entered_area", progress.enteredAreaId);
  const reachedExits = [];
  for (let index = 1; index <= stageIndex; index += 1) {
    const exit = findExitForStage(data, data.stages[index]);
    if (!exit) inconsistent("stage", data.stages[index]);
    reachedExits.push(exit);
  }
  const visited = new Set(data.stages.slice(0, stageIndex + (alsoAreaIds.length > 0 ? 1 : 0)).map((stageId) => data.stageInfo[stageId].areaId));
  if (progress.enteredAreaId !== null) visited.add(progress.enteredAreaId);

  // Every event result must be present, and every flag/quest result must come from a completed event.
  const completed = Object.values(data.events).filter((event) => events[event.id]?.status === "completed");
  for (const event of Object.values(data.events)) {
    if (event.kind === "area_enter" && (events[event.id] !== undefined) !== visited.has(event.areaId)) {
      inconsistent("area_enter_event", event.id);
    }
  }
  for (const event of completed) {
    if (!visited.has(eventAreaId(event, data))) inconsistent("event_area_not_visited", event.id);
    for (const flagId of event.requires?.flags ?? []) {
      if (flags[flagId] !== true) inconsistent("event_requirement_flag", event.id);
    }
    for (const [questId, status] of Object.entries(event.requires?.quests ?? {})) {
      const current = progress.quests[questId];
      if (current !== status && !(status === "active" && current === "completed")) {
        inconsistent("event_requirement_quest", event.id);
      }
    }
    if ((event.onComplete?.setFlags ?? []).some((flagId) => flags[flagId] !== true)) inconsistent("event_flags", event.id);
    if ((event.onComplete?.completeQuests ?? []).some((questId) => progress.quests[questId] !== "completed")) {
      inconsistent("event_quests", event.id);
    }
  }
  for (const { eventId, solvedWhen } of Object.values(data.puzzles)) {
    if (solvedWhen && (flags[solvedWhen] === true) !== (events[eventId]?.status === "completed")) inconsistent("puzzle_solved", eventId);
  }
  for (const flagId of Object.keys(flags)) {
    if (isPuzzleFlag(flagId, data)) continue;
    if (!completed.some((event) => event.onComplete?.setFlags?.includes(flagId))) inconsistent("flag_without_event", flagId);
  }
  for (const [questId, status] of Object.entries(progress.quests)) {
    if (status === "completed" && !completed.some((event) => event.onComplete?.completeQuests?.includes(questId))) {
      inconsistent("quest_without_event", questId);
    }
  }
  // Quests not active in a new game exist exactly when a reached exit (0032) or a completed event (0035)
  // started them.
  const started = new Set([
    ...reachedExits.flatMap((exit) => exit.onReach.startQuests ?? []),
    ...completed.flatMap((event) => event.onComplete?.startQuests ?? []),
  ]);
  for (const quest of Object.values(data.quests)) {
    if (quest.initialStatus === "active") continue;
    if (Object.hasOwn(progress.quests, quest.id) !== started.has(quest.id)) inconsistent("quest_source", quest.id);
  }
  // Every reached exit's requirements still hold (flags stay true; required quests are at least that far).
  for (const exit of reachedExits) {
    if ((exit.requiresFlags ?? []).some((flagId) => flags[flagId] !== true)) inconsistent("stage", exit.onReach.stage);
    for (const [questId, status] of Object.entries(exit.requiresQuests ?? {})) {
      const now = progress.quests[questId];
      if (!(now === status || (status === "active" && now === "completed"))) inconsistent("stage", exit.onReach.stage);
    }
  }

  // The objective is what the run produced, in order: for each stage passed, the exit that set it, then
  // the completed events of an area entered for the first time in that stage (data order), and those of an earlier
  // area that only happen after it (laterStage, 0200).
  let expectedObjective = data.config.startObjectiveId;
  const seenAreas = new Set();
  for (let index = 0; index <= stageIndex; index += 1) {
    const stageArea = data.stageInfo[data.stages[index]].areaId;
    if (index > 0) expectedObjective = reachedExits[index - 1].onReach.objectiveId;
    if (seenAreas.has(stageArea)) continue;
    seenAreas.add(stageArea);
    for (const event of completed) {
      if ((event.laterStage ? event.laterStage === data.stages[index] : eventAreaId(event, data) === stageArea) && event.onComplete?.objectiveId) expectedObjective = event.onComplete.objectiveId;
    }
  }
  if (progress.objectiveId !== expectedObjective) inconsistent("objective", progress.objectiveId);

  // 0036 decision 6: a checkpoint may require flags (CH01-CP05: the forest encounter is done). Only these
  // are required; any other progress is accepted as long as it agrees with the rules above.
  const checkpoint = Object.hasOwn(data.checkpoints, progress.checkpointId) ? data.checkpoints[progress.checkpointId] : null;
  for (const flagId of checkpoint?.requiresFlags ?? []) {
    if (flags[flagId] !== true) inconsistent("checkpoint_flags", flagId);
  }
}

function findExitForStage(data, stageId) {
  for (const area of Object.values(data.areas)) {
    const exit = (area.exits ?? []).find((e) => e.onReach.stage === stageId);
    if (exit) return exit;
  }
  return null;
}

/** The area an event happens in: its own areaId, or the area of the object it is started from. */
function eventAreaId(event, data) {
  return event.areaId ?? data.interactables[event.targetId]?.areaId ?? null;
}
