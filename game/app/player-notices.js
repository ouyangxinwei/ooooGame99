/**
 * @module app/player-notices
 * Responsibility: which line the player is shown over the view, and when one may replace another (0174, taken out of
 *   app/controller without a change).
 * Owns state: the last notice, and when hints were shown (never GameState).
 * Public API: NOTICE, createPlayerNotices(data) -> { set(kind, code?, message?), showStep(events, canPerceiveNow),
 *   startRun(), get() }
 * Depends on: rules/constants, app/reward-notice
 */
import { RULE_EVENT, STEP_MS } from "../rules/constants.js";
import { describeRewards } from "./reward-notice.js";

/** Kinds of player-visible notices; ui/ maps them to text. */
export const NOTICE = Object.freeze({
  LOCAL_INVALID: "local_invalid",
  LOCAL_READ_FAILED: "local_read_failed",
  WRITE_FAILED: "write_failed",
  // The state could not have been loaded again, so the save before it was kept.
  SAVE_SKIPPED: "save_skipped",
  IMPORT_OK: "import_ok",
  // 0170: a manual slot was read; it goes the same way as an import.
  SLOT_LOADED: "slot_loaded",
  IMPORT_OK_SESSION_ONLY: "import_ok_session_only",
  IMPORT_REJECTED: "import_rejected",
  NO_STAMINA: "no_stamina",
  // 0036: shown after the automatic restart that follows a failed encounter.
  ENCOUNTER_RESTARTED: "encounter_restarted",
  // Why an interaction or exit was refused; code is the event, exit, puzzle or device id, message the finished text.
  INTERACTION_HINT: "interaction_hint",
  // 0133: items, experience or a level gained; message is the finished line.
  REWARD: "reward",
  // 0184: a commission taken or finished; message is the finished line, with what it gave.
  COMMISSION: "commission",
  // 0168: the first time in a run that the perceive action can be used.
  PERCEIVE_HINT: "perceive_hint",
});

/** The same hint is not shown again while the last one is still on screen (about 5 s of steps). */
const HINT_REPEAT_STEPS = Math.round(5000 / STEP_MS);

/**
 * @param {object} data Frozen game data.
 * @returns {{ set: Function, showStep: Function, startRun: Function, get: () => object|null }}
 */
export function createPlayerNotices(data) {
  let notice = null;
  let noticeId = 0;
  let noticeAtStep = 0;
  let stepCount = 0;
  let hintShownAtStep = -Infinity;
  let restartedAtStep = -Infinity;
  let perceiveHintShown = false;

  function set(kind, code = null, message = null) {
    noticeId += 1;
    noticeAtStep = stepCount;
    if (kind === NOTICE.ENCOUNTER_RESTARTED) restartedAtStep = stepCount;
    notice = Object.freeze(message === null ? { id: noticeId, kind, code } : { id: noticeId, kind, code, message });
  }

  /** A refusal whose rule event carries a hint for the player; nothing else changes. */
  function showInteractionHint({ hint, eventId, exitId, puzzleId, deviceId }) {
    const repeated = notice?.kind === NOTICE.INTERACTION_HINT && notice.message === hint && stepCount - hintShownAtStep < HINT_REPEAT_STEPS;
    if (repeated) return;
    hintShownAtStep = stepCount;
    set(NOTICE.INTERACTION_HINT, exitId ?? eventId ?? puzzleId ?? deviceId, hint);
  }

  /**
   * Called once for every logic step, with its rule events.
   * @param {() => boolean} canPerceiveNow Whether a player at the controls could perceive now.
   */
  function showStep(events, canPerceiveNow) {
    stepCount += 1;
    for (const event of events) {
      // Walking straight back into the fight must not replace the notice that says it restarted.
      const readingRestart = event.type === RULE_EVENT.ENCOUNTER_STARTED && stepCount - restartedAtStep < HINT_REPEAT_STEPS;
      if (event.context.hint && !readingRestart) showInteractionHint(event.context);
      // Moved on, a part of a puzzle takes back what was said of the place it has left (0200).
      else if (event.type === RULE_EVENT.PUZZLE_MOVED && notice?.kind === NOTICE.INTERACTION_HINT && notice.code === event.context.puzzleId) notice = null;
    }
    // Pressed again and again, it stays one notice; and what was said a moment ago can still be read (the line of
    // hints says it as well).
    const tired = events.some((event) => event.type === RULE_EVENT.SKILL_REJECTED);
    if (tired && (notice === null || stepCount - noticeAtStep >= HINT_REPEAT_STEPS)) set(NOTICE.NO_STAMINA);
    const gained = describeRewards(events, data);
    // The line of a won encounter comes with its reward: a second notice would replace the first.
    const won = events.find((event) => event.type === RULE_EVENT.ENCOUNTER_COMPLETED)?.context.hint;
    const commission = describeCommission(events);
    if (commission) set(NOTICE.COMMISSION, null, gained ? `${commission} ${gained}` : commission);
    else if (gained) set(NOTICE.REWARD, null, won ? `${won} ${gained}` : gained);
    // Last and patient: it never cuts off another notice, and none of the same step can replace it.
    const free = notice === null || stepCount - noticeAtStep >= HINT_REPEAT_STEPS;
    if (!perceiveHintShown && free && canPerceiveNow()) {
      perceiveHintShown = true;
      set(NOTICE.PERCEIVE_HINT);
    }
  }

  /** The line about a commission just taken or finished, or null. */
  function describeCommission(events) {
    const { taken, done } = data.text.commission;
    for (const { type, context } of events) {
      const quest = data.quests[context.questId];
      if (quest?.commission && type === RULE_EVENT.QUEST_STARTED) return `${taken}：${quest.name}。${data.text.commission.whereToLook}`;
      if (quest?.commission && type === RULE_EVENT.QUEST_COMPLETED) return `${done}：${quest.name}。`;
    }
    return null;
  }

  /** A run from the opening shows the perceive hint again. */
  function startRun() {
    perceiveHintShown = false;
  }

  return Object.freeze({ set, showStep, startRun, get: () => notice });
}
