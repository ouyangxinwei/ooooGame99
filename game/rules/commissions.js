/**
 * @module rules/commissions
 * Responsibility: commissions (0184), the side quests someone asks for in person: which one is open and at which step,
 *   when it is over, and the question before a chapter is left with one unfinished.
 * Owns state: none (pure functions).
 * Public API: getOpenCommissions(story, data), isCommissionOver(event, story, data), asksBeforeLeaving(story, exit, data)
 * Depends on: rules/constants, rules/event-status
 *
 * A commission is a quest with commission: { from, steps: [{ eventId, label }] }; its first event (offers: true) starts
 * it once the player agrees, the last step's event completes it. It ends with its chapter, or before that with a stage that
 * says so (endsCommissions: true, 0208): that follows from the stage,
 * so a save needs nothing new.
 */
import { QUEST_STATUS } from "./constants.js";
import { isEventDone } from "./event-status.js";

const isResult = (stage, data) => data.stageInfo[stage]?.result === true;

/** Whether the chapter a commission belongs to is over, or as good as over: also in every later chapter (0194). */
function hasEnded({ commission }, { stage }, data) {
  const { areaId, targetId } = data.events[commission.steps[0].eventId];
  const at = data.stages.findIndex((id) => data.stageInfo[id].areaId === (areaId ?? data.interactables[targetId].areaId));
  const end = data.stages.findIndex((id, index) => index > at && (isResult(id, data) || data.stageInfo[id].endsCommissions === true));
  return end >= 0 && end <= data.stages.indexOf(stage);
}

/** @returns {Array<{ id: string, name: string, from: string, step: string }>} step is what is to be done now. */
export function getOpenCommissions({ progress, events }, data) {
  return Object.values(data.quests)
    .filter((quest) => quest.commission && progress.quests[quest.id] === QUEST_STATUS.ACTIVE && !hasEnded(quest, progress, data))
    .map(({ id, name, commission: { from, steps } }) => ({
      id,
      name,
      from,
      step: (steps.find(({ eventId }) => !isEventDone(events[eventId])) ?? steps.at(-1)).label,
    }));
}

/** Whether the event belongs to a commission that ended with the chapter, taken or not. */
export function isCommissionOver(event, { progress }, data) {
  const quests = [...(event.onComplete?.startQuests ?? []), ...(event.onComplete?.completeQuests ?? []), ...Object.keys(event.requires?.quests ?? {})];
  return quests.some((id) => data.quests[id]?.commission && progress.quests[id] !== QUEST_STATUS.COMPLETED && hasEnded(data.quests[id], progress, data));
}

/** Whether this exit ends the chapter while a commission is unfinished: then the player is asked first. */
export function asksBeforeLeaving(story, exit, data) {
  return exit.onReach.stage !== story.progress.stage && isResult(exit.onReach.stage, data) && getOpenCommissions(story, data).length > 0;
}
