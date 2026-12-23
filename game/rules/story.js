/**
 * @module rules/story
 * Responsibility: interaction (NPCs, observable things and mechanisms), events, dialogue and clues,
 *   quests, flags and exits, including the move into another area (pure state transitions).
 * Owns state: none (pure functions over plain state parts).
 * Public API: findNearestInteractable, explainInteraction, canReview, getRefusalHint, getTargetEvent, startInteraction, advanceDialogue, answerOffer, isOfferWaiting,
 *   completeAreaEnterEvents, completeEvent, hasEventInProgress, hasDialogueInProgress,
 *   getDialogueInProgress, checkExit, explainExit, getNextChapterExit
 * Depends on: rules/checkpoints, rules/commissions, rules/constants, rules/event-status, rules/visibility
 *
 * Every function takes a "story" object { progress, flags, events } and returns a new one plus the
 * rule events produced; rules/step threads it through one logic step.
 *
 * Longer than 400 lines on purpose (standard 3.3): how an event starts, is read and ends belongs together.
 */
import { isInsideRect } from "./checkpoints.js";
import { asksBeforeLeaving, getOpenCommissions, isCommissionOver } from "./commissions.js";
import { EVENT_STATUS, QUEST_STATUS, RULE_EVENT } from "./constants.js";
import { isEventDone } from "./event-status.js";
import { isShown } from "./visibility.js";

/**
 * Nearest interactable object (NPC or observable thing) of the area; ties keep data order. One whose marker the
 * flags hide is not there.
 * @returns {{ target: object, marker: object, distance: number } | null}
 */
export function findNearestInteractable(areaId, player, data, flags = {}) {
  const area = data.areas[areaId];
  let best = null;
  for (const target of Object.values(data.interactables)) {
    if (target.areaId !== areaId) continue;
    const marker = area.markers.find((m) => m.id === target.markerId);
    if (!isShown(marker, flags)) continue;
    const distance = Math.hypot(marker.x - player.x, marker.y - player.y);
    if (!best || distance < best.distance) best = { target, marker, distance };
  }
  return best;
}

/**
 * @returns {{ eventId: string, entry: object } | null} The event in progress, if any: a dialogue or clue
 *   being read, or (0036) an encounter being fought, whose entry has no dialogueId.
 */
export function hasEventInProgress(events) {
  for (const [eventId, entry] of Object.entries(events)) {
    if (entry.status === EVENT_STATUS.IN_PROGRESS) return { eventId, entry };
  }
  return null;
}

/**
 * Only a dialogue or clue being read stops the player and takes advance_dialogue intents; an encounter in
 * progress does neither (0036).
 * @returns {{ eventId: string, entry: object } | null}
 */
export function hasDialogueInProgress(events) {
  const current = hasEventInProgress(events);
  return current && current.entry.dialogueId !== undefined ? current : null;
}

/**
 * Why interacting with the target would fail right now, or null when it would start its event.
 * Shared by the interact rule, the autopilot's stuck reason and the debug panel.
 * @returns {null | { code: "too_far"|"busy"|"already_completed"|"precondition"|"no_target", detail: string }}
 */
export function explainInteraction(story, player, targetId, data) {
  const target = Object.hasOwn(data.interactables, targetId) ? data.interactables[targetId] : null;
  if (!target || target.areaId !== story.progress.areaId) return { code: "no_target", detail: String(targetId) };
  const marker = data.areas[target.areaId].markers.find((m) => m.id === target.markerId);
  if (!isShown(marker, story.flags)) return { code: "no_target", detail: `${targetId} is hidden` };
  const distance = Math.hypot(marker.x - player.x, marker.y - player.y);
  if (distance > target.interactRadius) {
    return { code: "too_far", detail: `${round(distance)} > ${target.interactRadius}` };
  }
  if (hasEventInProgress(story.events)) return { code: "busy", detail: "" };
  // Operated by rules/puzzles, without an event of its own.
  if (target.kind === "puzzle") {
    if (isPuzzleLocked(target, story.events, data)) return { code: "already_completed", detail: target.puzzleId };
    // Closed until what comes before it is done (0187).
    const missing = missingRequirement(story, getTargetEvent(target, data).requires);
    return missing ? { code: "precondition", detail: missing } : null;
  }
  const event = data.events[target.eventId];
  if (story.events[event.id]?.status === EVENT_STATUS.COMPLETED) {
    return { code: "already_completed", detail: event.id };
  }
  if (isCommissionOver(event, story, data)) return { code: "precondition", detail: "commission is over" };
  const missing = missingRequirement(story, event.requires);
  return missing ? { code: "precondition", detail: missing } : null;
}

/** The event a thing starts; for a part of a puzzle the one that its solution completes. */
export function getTargetEvent({ eventId, puzzleId }, data) {
  return data.events[eventId ?? data.puzzles[puzzleId]?.eventId];
}

/** Whether operating this thing of a puzzle does nothing any more, because the puzzle is solved (0149). */
function isPuzzleLocked({ puzzleId, partId }, events, data) {
  const puzzle = data.puzzles[puzzleId];
  return events[puzzle.eventId]?.status === EVENT_STATUS.COMPLETED && !(puzzle.keepsMoving && partId !== undefined);
}

/**
 * Whether a clue read before can be read again (0168): any observable thing, until what it describes is gone
 * (the target's reviewUntilFlag). Mechanisms never repeat, and people only with repeats (0184), until their
 * commission is over.
 * @param {{ flags: object, progress: object }} story
 */
export function canReview(story, target, data) {
  if (target.kind === "npc") return target.repeats === true && !isCommissionOver(data.events[target.eventId], story, data);
  return target.kind === "observable" && story.flags[target.reviewUntilFlag] !== true;
}

/**
 * What the player is told when an event or exit is refused for a missing condition: the first of its
 * refusalHints whose flag is not set yet. Null when there is nothing to say.
 * @param {{ flags: object }} story
 * @param {{ refusalHints?: Array<{ flag: string, text: string }> }} holder Event or exit definition.
 * @returns {string|null}
 */
export function getRefusalHint(story, holder) {
  return (holder.refusalHints ?? []).find(({ flag }) => story.flags[flag] !== true)?.text ?? null;
}

/**
 * Apply an interact intent on the nearest interactable object, or report why not. An NPC or observable
 * thing starts its event (a dialogue or clue to read); a mechanism's "operate" event has no lines and is
 * completed in this same step (0035 decision 2).
 * @returns {{ story: object, events: object[] }}
 */
export function startInteraction(story, player, data) {
  const areaId = story.progress.areaId;
  const nearest = findNearestInteractable(areaId, player, data, story.flags);
  const targetId = nearest?.target.id ?? null;
  const targetKind = nearest?.target.kind ?? null;
  const problem = targetId ? explainInteraction(story, player, targetId, data) : { code: "no_target", detail: "" };
  const review = problem?.code === "already_completed" && canReview(story, nearest.target, data);
  if (problem && !review) {
    const eventId = nearest?.target.eventId ?? null;
    const context = { areaId, targetId, targetKind, eventId, reason: problem.code, detail: problem.detail };
    const hint = problem.code === "precondition" ? getRefusalHint(story, getTargetEvent(nearest.target, data)) : null;
    if (hint) context.hint = hint;
    return { story, events: [ruleEvent(RULE_EVENT.INTERACTION_REJECTED, "INFO", context)] };
  }
  const event = data.events[nearest.target.eventId];
  const started = ruleEvent(RULE_EVENT.EVENT_STARTED, "INFO", { areaId, eventId: event.id, targetId, targetKind, from: story.events[event.id]?.status ?? "not_started", to: EVENT_STATUS.IN_PROGRESS, cause: review ? "review" : "interact" });
  if (event.kind === "choice") return { story, events: [ruleEvent(RULE_EVENT.CHOICE_ASKED, "INFO", { areaId, eventId: event.id, targetId, text: describeChoice(story, event, nearest.target, data) })] };
  if (event.kind === "operate") {
    const operating = { ...story, events: { ...story.events, [event.id]: { status: EVENT_STATUS.IN_PROGRESS } } };
    const done = completeEvent(operating, event, data, "operated");
    return { story: done.story, events: [started, ...done.events] };
  }
  // The first variant whose flag is set replaces the event's usual lines.
  const dialogueId = event.dialogueVariants?.find(({ flag }) => story.flags[flag] === true)?.dialogueId ?? event.dialogueId;
  // With flagsFirst (0197) the lines tell of what has just changed, so it changes now. No save holds a talk in progress.
  const first = event.flagsFirst && !review ? setFlags(story, event) : { flags: story.flags, events: [] };
  return {
    story: {
      ...story,
      flags: first.flags,
      events: { ...story.events, [event.id]: { status: EVENT_STATUS.IN_PROGRESS, dialogueId, lineIndex: 0, ...chooseReplies(story, event), ...(review ? { review } : {}) } },
    },
    events: [
      started,
      ...first.events,
      ruleEvent(RULE_EVENT.DIALOGUE_ADVANCED, "DEBUG", { areaId, eventId: event.id, dialogueId, lineIndex: 0 }),
    ],
  };
}

/**
 * Apply an advance_dialogue intent: next line, or complete the event after its last line.
 * Without a dialogue in progress the intent does nothing. The last line of an offer (event.offers) asks, and stays
 * until answerOffer.
 * @returns {{ story: object, events: object[] }}
 */
export function advanceDialogue(story, data) {
  const current = hasDialogueInProgress(story.events);
  if (!current) return { story, events: [] };
  const areaId = story.progress.areaId;
  const { eventId, entry } = current;
  const lines = getLines(current, data);
  if (entry.lineIndex < lines.length - 1) {
    const lineIndex = entry.lineIndex + 1;
    return {
      story: { ...story, events: { ...story.events, [eventId]: { ...entry, lineIndex } } },
      events: [ruleEvent(RULE_EVENT.DIALOGUE_ADVANCED, "DEBUG", { areaId, eventId, dialogueId: entry.dialogueId, lineIndex })],
    };
  }
  // Read again: the event is simply completed as before, without its results or a reward.
  if (entry.review) {
    return {
      story: { ...story, events: { ...story.events, [eventId]: { status: EVENT_STATUS.COMPLETED } } },
      events: [ruleEvent(RULE_EVENT.EVENT_REVIEWED, "INFO", { areaId, eventId })],
    };
  }
  const event = data.events[eventId];
  if (event.offers) return { story, events: [ruleEvent(RULE_EVENT.OFFER_ASKED, "INFO", { areaId, eventId })] };
  return completeEvent(story, event, data, "dialogue_finished");
}

/**
 * Apply an answer intent on the last line of an offer: yes completes its event, which starts the quest; no leaves
 * everything as if nobody had talked, so it can be taken later.
 * @returns {{ story: object, events: object[] }}
 */
export function answerOffer(story, accepted, data) {
  const current = hasDialogueInProgress(story.events);
  if (!current || !isOfferWaiting(current, data)) return { story, events: [] };
  const { eventId } = current;
  if (accepted) return completeEvent(story, data.events[eventId], data, "offer_accepted");
  const { [eventId]: _declined, ...events } = story.events;
  return { story: { ...story, events }, events: [ruleEvent(RULE_EVENT.OFFER_DECLINED, "INFO", { areaId: story.progress.areaId, eventId })] };
}

/** Whether the dialogue in progress is an offer on its last line. */
export function isOfferWaiting(current, data) {
  const { eventId, entry } = current;
  return data.events[eventId].offers === true && !entry.review && entry.lineIndex === getLines(current, data).length - 1;
}

/** What is said before a choice (0208): the other side's price, and first what is lost with an unfinished commission. */
function describeChoice(story, { options, unfinished, unfinishedVariants = [] }, { option }, data) {
  const lost = unfinishedVariants.find(({ flag }) => story.flags[flag] === true)?.text ?? unfinished;
  return `${getOpenCommissions(story, data).length > 0 ? lost : ""}${options[option].ask}`;
}

/**
 * Apply a choose intent (0208) on a thing that offers one option of a "choice" event: its flags are set at once and its
 * lines are read; the event ends after them. Only one option can ever be chosen. Out of reach, or for anything else,
 * nothing happens: the question belongs to where the player stands.
 * @returns {{ story: object, events: object[] }}
 */
export function makeChoice(story, player, targetId, data) {
  const areaId = story.progress.areaId;
  const target = findNearestInteractable(areaId, player, data, story.flags)?.target;
  const event = target?.id === targetId ? data.events[target.eventId] : null;
  if (event?.kind !== "choice" || explainInteraction(story, player, targetId, data)) return { story, events: [] };
  const { dialogueId, setFlags: flagIds } = event.options[target.option];
  const changed = setFlags(story, event, flagIds);
  return {
    story: { ...story, flags: changed.flags, events: { ...story.events, [event.id]: { status: EVENT_STATUS.IN_PROGRESS, dialogueId, lineIndex: 0 } } },
    events: [
      ruleEvent(RULE_EVENT.EVENT_STARTED, "INFO", { areaId, eventId: event.id, targetId, targetKind: target.kind, from: "not_started", to: EVENT_STATUS.IN_PROGRESS, cause: "chosen" }),
      ...changed.events,
      ruleEvent(RULE_EVENT.DIALOGUE_ADVANCED, "DEBUG", { areaId, eventId: event.id, dialogueId, lineIndex: 0 }),
    ],
  };
}

/** Whether a choice (0208) is made or being made. */
export function hasChosen(events, data) {
  return Object.keys(events).some((eventId) => data.events[eventId].kind === "choice");
}

/**
 * Complete every "area_enter" event of the area just entered (in data order).
 * @returns {{ story: object, events: object[] }}
 */
export function completeAreaEnterEvents(story, enteredAreaId, data) {
  let result = { story, events: [] };
  for (const event of Object.values(data.events)) {
    if (event.kind !== "area_enter" || event.areaId !== enteredAreaId) continue;
    if (result.story.events[event.id]) continue;
    const next = completeEvent(result.story, event, data, "area_entered");
    result = { story: next.story, events: [...result.events, ...next.events] };
  }
  return result;
}

/**
 * Complete an event and apply its onComplete results (flags, completed quests, started quests, objective,
 * in that order). Used by the interaction rules here and by rules/combat when an encounter is won.
 * @param {{ progress: object, flags: object, events: object }} story
 * @param {object} event Event definition from data.events.
 * @param {object} data Frozen game data.
 * @param {string} cause Logged reason, e.g. "dialogue_finished", "enemy_defeated".
 * @returns {{ story: object, events: object[] }}
 */
export function completeEvent(story, event, data, cause) {
  const areaId = story.progress.areaId;
  const before = story.events[event.id]?.status ?? "not_started";
  // Events started from an object name it and its kind, like event.started (0035 section 4 interfaces).
  const target = event.targetId ? data.interactables[event.targetId] : null;
  const objectContext = target ? { targetId: target.id, targetKind: target.kind } : {};
  const out = [ruleEvent(RULE_EVENT.EVENT_COMPLETED, "INFO", { areaId, eventId: event.id, ...objectContext, from: before, to: EVENT_STATUS.COMPLETED, cause })];
  const { flags, events: flagEvents } = setFlags(story, event);
  out.push(...flagEvents);
  const quests = { ...story.progress.quests };
  let objectiveId = story.progress.objectiveId;
  const result = event.onComplete ?? {};
  for (const questId of result.completeQuests ?? []) {
    const from = quests[questId] ?? "inactive";
    if (from === QUEST_STATUS.COMPLETED) continue;
    quests[questId] = QUEST_STATUS.COMPLETED;
    out.push(ruleEvent(RULE_EVENT.QUEST_COMPLETED, "INFO", { areaId, questId, from, to: QUEST_STATUS.COMPLETED, eventId: event.id }));
  }
  // Quests started by the event (0035: finding the barrier starts CH01-Q003), logged like exit starts.
  for (const questId of result.startQuests ?? []) {
    if (Object.hasOwn(quests, questId)) continue;
    quests[questId] = QUEST_STATUS.ACTIVE;
    out.push(ruleEvent(RULE_EVENT.QUEST_STARTED, "INFO", { areaId, questId, from: "inactive", to: QUEST_STATUS.ACTIVE, eventId: event.id }));
  }
  if (result.objectiveId && result.objectiveId !== objectiveId) {
    out.push(ruleEvent(RULE_EVENT.OBJECTIVE_CHANGED, "INFO", { areaId, from: objectiveId, to: result.objectiveId, eventId: event.id }));
    objectiveId = result.objectiveId;
  }
  return {
    story: {
      progress: { ...story.progress, quests, objectiveId },
      flags,
      events: { ...story.events, [event.id]: { status: EVENT_STATUS.COMPLETED } },
    },
    events: out,
  };
}

/** Those of the event's flags that are not set yet. */
function setFlags(story, event, flagIds = event.onComplete?.setFlags ?? []) {
  const flags = { ...story.flags };
  const events = [];
  for (const flagId of flagIds) {
    if (flags[flagId] === true) continue;
    flags[flagId] = true;
    events.push(ruleEvent(RULE_EVENT.FLAG_SET, "INFO", { areaId: story.progress.areaId, flagId, from: false, to: true, eventId: event.id }));
  }
  return { flags, events };
}

/** @returns {{ eventId, dialogueId, style, lineIndex, lineCount, speaker, text } | null} */
export function getDialogueInProgress(events, data) {
  const current = hasDialogueInProgress(events);
  if (!current) return null;
  const dialogue = data.dialogues[current.entry.dialogueId];
  const lines = getLines(current, data);
  const line = lines[current.entry.lineIndex];
  return {
    eventId: current.eventId,
    dialogueId: dialogue.id,
    style: dialogue.style ?? "dialogue",
    lineIndex: current.entry.lineIndex,
    lineCount: lines.length,
    speaker: line.speaker,
    text: line.text,
  };
}

/** @returns {null | { code: "flag_missing"|"quest_missing", detail: string }} Why the exit is not open, or null. */
export function explainExit(story, exit) {
  const missing = (exit.requiresFlags ?? []).find((flagId) => story.flags[flagId] !== true);
  if (missing) return { code: "flag_missing", detail: missing };
  for (const [questId, status] of Object.entries(exit.requiresQuests ?? {})) {
    if ((story.progress.quests[questId] ?? "inactive") !== status) return { code: "quest_missing", detail: `${questId} ${status}` };
  }
  return null;
}

/**
 * Exit check at the end of a logic step. Reaching (inside, open, not yet at the exit's stage) is
 * state-based and therefore idempotent; "blocked" is reported only on the step that enters the trigger.
 * An exit without a stage, or with one passed already, is a way between two areas (0184): it only moves the player.
 * One that ends the chapter while a commission is unfinished asks first, until leaving is true.
 * The exit into the next chapter (nextChapter: true, 0186) is no place to walk to: it is taken wherever the player stands
 * once nextChapter is true.
 * One with afterEvent (0208) is taken wherever the player stands, as soon as that event is done.
 * A way inside the area that is still closed (closedWays, 0194) says why when the player comes up to it.
 * What has to happen before that (first: [{ flag, text }], 0203) is named instead while it is still to come.
 * Nobody leaves an area in the middle of a fight (fighting, 0188): it ends with one side beaten. An exit may have its own
 * words for that (fightText, 0206).
 * onReach sets the stage and objective and starts quests; with a transition it also returns where the
 * player now stands, so rules/step moves player and area in this same step (0032 section 4.1).
 * @returns {{ story: object, events: object[], transition: null | { exitId, fromAreaId, areaId, checkpointId?, player } }}
 */
export function checkExit(story, previousPlayer, player, data, { leaving = false, nextChapter = false, fighting = false } = {}) {
  const area = data.areas[story.progress.areaId];
  let result = { story, events: [], transition: null };
  for (const { id, trigger, first = [], ...way } of area.closedWays ?? []) {
    const { flag, text } = first.find((one) => story.flags[one.flag] !== true) ?? way;
    if (story.flags[way.flag] === true || !isInsideRect(player.x, player.y, trigger) || isInsideRect(previousPlayer.x, previousPlayer.y, trigger)) continue;
    result.events.push(ruleEvent(RULE_EVENT.EXIT_BLOCKED, "INFO", { areaId: area.id, exitId: id, reason: "flag_missing", detail: flag, hint: text }));
  }
  for (const exit of area.exits ?? []) {
    if (exit.nextChapter && !(nextChapter && getNextChapterExit(result.story, data))) continue;
    if (exit.afterEvent && result.story.events[exit.afterEvent]?.status !== EVENT_STATUS.COMPLETED) continue;
    const inside = exit.nextChapter || exit.afterEvent || isInsideRect(player.x, player.y, exit.trigger);
    if (!inside || (result.story.progress.stage === exit.onReach.stage && !exit.onReach.transition)) continue;
    const problem = fighting && exit.onReach.transition ? { code: "fighting", detail: exit.id } : explainExit(result.story, exit);
    if (problem) {
      if (!isInsideRect(previousPlayer.x, previousPlayer.y, exit.trigger)) {
        const hint = problem.code === "fighting" ? exit.fightText ?? data.text.hints.fightExit : getRefusalHint(result.story, exit);
        result.events.push(ruleEvent(RULE_EVENT.EXIT_BLOCKED, "INFO", { areaId: area.id, exitId: exit.id, reason: problem.code, detail: problem.detail, ...(hint ? { hint } : {}) }));
      }
      continue;
    }
    if (!leaving && !exit.afterEvent && asksBeforeLeaving(result.story, exit, data)) {
      // Asked when the player comes in, and again when they set off further out after they stayed.
      const goesOn = previousPlayer.moving === false && player.moving && toEdge(player, area) < toEdge(previousPlayer, area);
      if (goesOn || !isInsideRect(previousPlayer.x, previousPlayer.y, exit.trigger)) result.events.push(ruleEvent(RULE_EVENT.EXIT_ASKED, "INFO", { areaId: area.id, exitId: exit.id }));
      continue;
    }
    const progress = result.story.progress;
    const isNew = data.stages.indexOf(exit.onReach.stage) > data.stages.indexOf(progress.stage);
    const onReach = isNew ? { ...exit.onReach, objectiveId: chooseObjective(exit.onReach, result.story.flags) } : { transition: exit.onReach.transition, stage: progress.stage, objectiveId: progress.objectiveId };
    const events = [ruleEvent(RULE_EVENT.EXIT_REACHED, "INFO", { areaId: area.id, exitId: exit.id, from: progress.stage, to: onReach.stage })];
    const quests = { ...progress.quests };
    for (const questId of onReach.startQuests ?? []) {
      if (Object.hasOwn(quests, questId)) continue;
      quests[questId] = QUEST_STATUS.ACTIVE;
      events.push(ruleEvent(RULE_EVENT.QUEST_STARTED, "INFO", { areaId: area.id, questId, from: "inactive", to: QUEST_STATUS.ACTIVE, exitId: exit.id }));
    }
    if (onReach.objectiveId !== progress.objectiveId) {
      events.push(ruleEvent(RULE_EVENT.OBJECTIVE_CHANGED, "INFO", { areaId: area.id, from: progress.objectiveId, to: onReach.objectiveId, exitId: exit.id }));
    }
    const transition = onReach.transition
      ? {
          exitId: exit.id,
          fromAreaId: area.id,
          areaId: onReach.transition.areaId,
          ...(onReach.transition.checkpointId ? { checkpointId: onReach.transition.checkpointId } : {}),
          player: { ...player, x: onReach.transition.position.x, y: onReach.transition.position.y, facing: onReach.transition.facing, moving: false },
        }
      : null;
    result = {
      story: { ...result.story, progress: { ...progress, quests, stage: onReach.stage, objectiveId: onReach.objectiveId } },
      events: [...result.events, ...events],
      transition,
    };
    // After a move into another area the remaining exits of this area no longer apply.
    if (transition) break;
  }
  return result;
}

/**
 * The way into the next chapter if the player could take it now, or null (0186). With a commission unfinished only once
 * the chapter is over: at its end the player is asked first.
 */
export function getNextChapterExit(story, data) {
  const exit = (data.areas[story.progress.areaId].exits ?? []).find(({ nextChapter }) => nextChapter);
  const open = exit && !hasEventInProgress(story.events) && explainExit(story, exit) === null;
  return open && getOpenCommissions(story, data).length === 0 ? exit : null;
}

function toEdge({ x, y }, { width, height }) {
  return Math.min(x, y, width - x, height - y);
}

/**
 * What the player saw before and the speaker takes up (0176): of each group the first whose event is done.
 * Chosen once, when the talk starts; without any the entry stays as it always was.
 */
function chooseReplies(story, event) {
  const seen = ({ eventId, flag }) => (flag === undefined ? isEventDone(story.events[eventId]) : story.flags[flag] === true);
  const replies = (event.replies?.groups ?? []).map((group) => group.find(seen)?.dialogueId).filter(Boolean);
  return replies.length > 0 ? { replies } : {};
}

/** The lines of the talk in progress, with the chosen replies in their place. */
function getLines({ eventId, entry }, data) {
  const { lines } = data.dialogues[entry.dialogueId];
  if (!entry.replies) return lines;
  const { afterLine } = data.events[eventId].replies;
  return [...lines.slice(0, afterLine), ...entry.replies.flatMap((id) => data.dialogues[id].lines), ...lines.slice(afterLine)];
}

/** What to do next, or how it ended: the first variant whose flag is set (0209), otherwise the exit's own. */
function chooseObjective({ objectiveId, objectiveVariants = [] }, flags) {
  return objectiveVariants.find(({ flag }) => flags[flag] === true)?.objectiveId ?? objectiveId;
}

function missingRequirement(story, requires = {}) {
  for (const [questId, status] of Object.entries(requires.quests ?? {})) {
    if ((story.progress.quests[questId] ?? "inactive") !== status) return `quest ${questId} is not ${status}`;
  }
  for (const flagId of requires.flags ?? []) {
    if (story.flags[flagId] !== true) return `flag ${flagId} is not set`;
  }
  for (const flagId of requires.flagsNot ?? []) {
    if (story.flags[flagId] === true) return `flag ${flagId} is already set`;
  }
  return null;
}

function ruleEvent(type, level, context) {
  return { type, level, context };
}

function round(value) {
  return Math.round(value * 10) / 10;
}
