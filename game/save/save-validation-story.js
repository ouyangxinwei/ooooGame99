/**
 * @module save/save-validation-story
 * Responsibility: validate the story parts of a schema 2 save: flags, events, quests, objective and
 *   stage, and that they agree with each other (0031 section 4.5).
 * Owns state: none.
 * Public API: validateStory(state, data, reject) -> void
 * Depends on: save/save-errors
 *
 * reject is save-errors' rejectSave, passed in so both validation modules raise the same errors.
 */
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

  // Every event result must be present, and every flag/quest result must come from a completed event.
  const completed = Object.values(data.events).filter((event) => events[event.id]?.status === "completed");
  for (const event of Object.values(data.events)) {
    if (event.kind === "area_enter" && (events[event.id] !== undefined) !== (progress.enteredAreaId === event.areaId)) {
      inconsistent("area_enter_event", event.id);
    }
  }
  for (const event of completed) {
    if ((event.onComplete?.setFlags ?? []).some((flagId) => flags[flagId] !== true)) inconsistent("event_flags", event.id);
    if ((event.onComplete?.completeQuests ?? []).some((questId) => progress.quests[questId] !== "completed")) {
      inconsistent("event_quests", event.id);
    }
  }
  for (const flagId of Object.keys(flags)) {
    if (!completed.some((event) => event.onComplete?.setFlags?.includes(flagId))) inconsistent("flag_without_event", flagId);
  }
  for (const [questId, status] of Object.entries(progress.quests)) {
    if (status === "completed" && !completed.some((event) => event.onComplete?.completeQuests?.includes(questId))) {
      inconsistent("quest_without_event", questId);
    }
  }

  // The stage and objective must be exactly what the completed events and reached exit produce.
  let expectedObjective = data.config.startObjectiveId;
  for (const event of completed) {
    if (event.onComplete?.objectiveId) expectedObjective = event.onComplete.objectiveId;
  }
  if (progress.stage !== data.stages[0]) {
    const exit = (data.areas[progress.areaId]?.exits ?? []).find((e) => e.onReach.stage === progress.stage);
    if (!exit || (exit.requiresFlags ?? []).some((flagId) => flags[flagId] !== true)) inconsistent("stage", progress.stage);
    expectedObjective = exit.onReach.objectiveId;
  }
  if (progress.objectiveId !== expectedObjective) inconsistent("objective", progress.objectiveId);
}
