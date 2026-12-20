/**
 * @module rules/story
 * Responsibility: interaction, events, dialogue, quests, flags and exits (pure state transitions).
 * Owns state: none (pure functions over plain state parts).
 * Public API: findNearestNpc, explainInteraction, startInteraction, advanceDialogue, completeAreaEnterEvents,
 *   hasEventInProgress, getDialogueInProgress, checkExit, explainExit
 * Depends on: rules/constants, rules/checkpoints
 *
 * Every function takes a "story" object { progress, flags, events } and returns a new one plus the
 * rule events produced; rules/step threads it through one logic step.
 */
import { EVENT_STATUS, QUEST_STATUS, RULE_EVENT } from "./constants.js";
import { isInsideRect } from "./checkpoints.js";

/** @returns {{ npc: object, marker: object, distance: number } | null} Nearest NPC of the area. */
export function findNearestNpc(areaId, player, data) {
  const area = data.areas[areaId];
  let best = null;
  for (const npc of Object.values(data.npcs)) {
    if (npc.areaId !== areaId) continue;
    const marker = area.markers.find((m) => m.id === npc.markerId);
    const distance = Math.hypot(marker.x - player.x, marker.y - player.y);
    if (!best || distance < best.distance) best = { npc, marker, distance };
  }
  return best;
}

/** @returns {{ eventId: string, entry: object } | null} The event in progress, if any. */
export function hasEventInProgress(events) {
  for (const [eventId, entry] of Object.entries(events)) {
    if (entry.status === EVENT_STATUS.IN_PROGRESS) return { eventId, entry };
  }
  return null;
}

/**
 * Why interacting with the NPC would fail right now, or null when it would start its event.
 * Shared by the interact rule, the autopilot's stuck reason and the debug panel.
 * @returns {null | { code: "too_far"|"busy"|"already_completed"|"precondition"|"no_npc", detail: string }}
 */
export function explainInteraction(story, player, npcId, data) {
  const npc = data.npcs[npcId];
  if (!npc || npc.areaId !== story.progress.areaId) return { code: "no_npc", detail: String(npcId) };
  const marker = data.areas[npc.areaId].markers.find((m) => m.id === npc.markerId);
  const distance = Math.hypot(marker.x - player.x, marker.y - player.y);
  if (distance > npc.interactRadius) {
    return { code: "too_far", detail: `${round(distance)} > ${npc.interactRadius}` };
  }
  if (hasEventInProgress(story.events)) return { code: "busy", detail: "" };
  const event = data.events[npc.eventId];
  if (story.events[event.id]?.status === EVENT_STATUS.COMPLETED) {
    return { code: "already_completed", detail: event.id };
  }
  const missing = missingRequirement(story, event.requires);
  return missing ? { code: "precondition", detail: missing } : null;
}

/**
 * Apply an interact intent: start the nearest NPC's dialogue event, or report why not.
 * @returns {{ story: object, events: object[] }}
 */
export function startInteraction(story, player, data) {
  const areaId = story.progress.areaId;
  const nearest = findNearestNpc(areaId, player, data);
  const npcId = nearest?.npc.id ?? null;
  const problem = npcId ? explainInteraction(story, player, npcId, data) : { code: "no_npc", detail: "" };
  if (problem) {
    const eventId = nearest?.npc.eventId ?? null;
    return {
      story,
      events: [
        ruleEvent(RULE_EVENT.INTERACTION_REJECTED, "INFO", { areaId, npcId, eventId, reason: problem.code, detail: problem.detail }),
      ],
    };
  }
  const event = data.events[nearest.npc.eventId];
  return {
    story: {
      ...story,
      events: { ...story.events, [event.id]: { status: EVENT_STATUS.IN_PROGRESS, dialogueId: event.dialogueId, lineIndex: 0 } },
    },
    events: [
      ruleEvent(RULE_EVENT.EVENT_STARTED, "INFO", { areaId, eventId: event.id, npcId, from: "not_started", to: EVENT_STATUS.IN_PROGRESS, cause: "interact" }),
      ruleEvent(RULE_EVENT.DIALOGUE_ADVANCED, "DEBUG", { areaId, eventId: event.id, dialogueId: event.dialogueId, lineIndex: 0 }),
    ],
  };
}

/**
 * Apply an advance_dialogue intent: next line, or complete the event after its last line.
 * Without a dialogue in progress the intent does nothing.
 * @returns {{ story: object, events: object[] }}
 */
export function advanceDialogue(story, data) {
  const current = hasEventInProgress(story.events);
  if (!current) return { story, events: [] };
  const areaId = story.progress.areaId;
  const { eventId, entry } = current;
  const lines = data.dialogues[entry.dialogueId].lines;
  if (entry.lineIndex < lines.length - 1) {
    const lineIndex = entry.lineIndex + 1;
    return {
      story: { ...story, events: { ...story.events, [eventId]: { ...entry, lineIndex } } },
      events: [ruleEvent(RULE_EVENT.DIALOGUE_ADVANCED, "DEBUG", { areaId, eventId, dialogueId: entry.dialogueId, lineIndex })],
    };
  }
  return completeEvent(story, data.events[eventId], data, "dialogue_finished");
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

function completeEvent(story, event, data, cause) {
  const areaId = story.progress.areaId;
  const before = story.events[event.id]?.status ?? "not_started";
  const out = [ruleEvent(RULE_EVENT.EVENT_COMPLETED, "INFO", { areaId, eventId: event.id, from: before, to: EVENT_STATUS.COMPLETED, cause })];
  const flags = { ...story.flags };
  const quests = { ...story.progress.quests };
  let objectiveId = story.progress.objectiveId;
  const result = event.onComplete ?? {};
  for (const flagId of result.setFlags ?? []) {
    if (flags[flagId] === true) continue;
    flags[flagId] = true;
    out.push(ruleEvent(RULE_EVENT.FLAG_SET, "INFO", { areaId, flagId, from: false, to: true, eventId: event.id }));
  }
  for (const questId of result.completeQuests ?? []) {
    const from = quests[questId] ?? "inactive";
    if (from === QUEST_STATUS.COMPLETED) continue;
    quests[questId] = QUEST_STATUS.COMPLETED;
    out.push(ruleEvent(RULE_EVENT.QUEST_COMPLETED, "INFO", { areaId, questId, from, to: QUEST_STATUS.COMPLETED, eventId: event.id }));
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

/** @returns {{ eventId, dialogueId, lineIndex, lineCount, speaker, text } | null} */
export function getDialogueInProgress(events, data) {
  const current = hasEventInProgress(events);
  if (!current) return null;
  const dialogue = data.dialogues[current.entry.dialogueId];
  const line = dialogue.lines[current.entry.lineIndex];
  return {
    eventId: current.eventId,
    dialogueId: dialogue.id,
    lineIndex: current.entry.lineIndex,
    lineCount: dialogue.lines.length,
    speaker: line.speaker,
    text: line.text,
  };
}

/** @returns {null | { code: "flag_missing", detail: string }} Why the exit is not open, or null. */
export function explainExit(story, exit) {
  const missing = (exit.requiresFlags ?? []).find((flagId) => story.flags[flagId] !== true);
  return missing ? { code: "flag_missing", detail: missing } : null;
}

/**
 * Exit check at the end of a logic step. Reaching (inside, open, not yet at the exit's stage) is
 * state-based and therefore idempotent; "blocked" is reported only on the step that enters the trigger.
 * @returns {{ story: object, events: object[] }}
 */
export function checkExit(story, previousPlayer, player, data) {
  const area = data.areas[story.progress.areaId];
  let result = { story, events: [] };
  for (const exit of area.exits ?? []) {
    const inside = isInsideRect(player.x, player.y, exit.trigger);
    if (!inside || result.story.progress.stage === exit.onReach.stage) continue;
    const problem = explainExit(result.story, exit);
    if (problem) {
      if (!isInsideRect(previousPlayer.x, previousPlayer.y, exit.trigger)) {
        result.events.push(ruleEvent(RULE_EVENT.EXIT_BLOCKED, "INFO", { areaId: area.id, exitId: exit.id, reason: problem.code, detail: problem.detail }));
      }
      continue;
    }
    const progress = result.story.progress;
    const events = [ruleEvent(RULE_EVENT.EXIT_REACHED, "INFO", { areaId: area.id, exitId: exit.id, from: progress.stage, to: exit.onReach.stage })];
    if (exit.onReach.objectiveId !== progress.objectiveId) {
      events.push(ruleEvent(RULE_EVENT.OBJECTIVE_CHANGED, "INFO", { areaId: area.id, from: progress.objectiveId, to: exit.onReach.objectiveId, exitId: exit.id }));
    }
    result = {
      story: { ...result.story, progress: { ...progress, stage: exit.onReach.stage, objectiveId: exit.onReach.objectiveId } },
      events: [...result.events, ...events],
    };
  }
  return result;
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
