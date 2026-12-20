/**
 * @module data/ch01-story
 * Responsibility: chapter 1 story content used by rules: NPCs, flags, quests, objectives, events,
 *   dialogues and the run stages. Pure data (standard 6.1).
 * Owns state: none (static content; frozen by app/ at startup).
 * Public API: NPCS, FLAGS, QUESTS, OBJECTIVES, EVENTS, DIALOGUES, STAGES
 * Depends on: none
 *
 * IDs and flag keys follow design/03-level-design/chapter-01/chapter-01-event-registry-v1.0.md.
 * Conditions and results are plain fields, never an expression language (standard 6.4).
 */

/** NPCs placed on area markers. interactRadius is in logical units, measured from the player's centre. */
export const NPCS = [
  {
    id: "CH01-NPC-EVE",
    name: "伊芙",
    areaId: "CH01-A01",
    markerId: "CH01-A01-NPC-EVE",
    interactRadius: 40,
    eventId: "CH01-E002",
  },
];

/** Story flags (registry section 3). Only events set them; a save may hold only these keys. */
export const FLAGS = [
  { id: "ch01_intro_talk_done", label: "伊芙开场对话完成" },
  { id: "ch01_investigation_started", label: "调查目标已建立" },
];

/** initialStatus applies to a new game; "inactive" quests are absent from GameState until started. */
export const QUESTS = [{ id: "CH01-Q001", name: "调查村庄水源", initialStatus: "active" }];

/** Player-facing current objectives. */
export const OBJECTIVES = [
  { id: "CH01-OBJ-TALK-EVE", label: "与伊芙交谈" },
  { id: "CH01-OBJ-VILLAGE-EXIT", label: "前往村庄出口" },
  { id: "CH01-OBJ-A01-DONE", label: "A01 流程完成，下一区域未实现" },
];

/** Run stages in progress.stage; the first is the stage of a new game. */
export const STAGES = ["village", "exit_reached"];

/**
 * Events in definition order (standard 5.5.4).
 * - kind "area_enter": completed in the logic step that first reports entering areaId.
 * - kind "npc_dialogue": started by an interact intent on the NPC; plays dialogueId; completed after
 *   the last line is advanced. requires: quest statuses that must hold, flags that must be true,
 *   flags that must not be true. onComplete: flags set to true, quests completed, new objective.
 */
export const EVENTS = [
  { id: "CH01-E001", name: "第一章开场", kind: "area_enter", areaId: "CH01-A01" },
  {
    id: "CH01-E002",
    name: "伊芙告知上游水量下降",
    kind: "npc_dialogue",
    npcId: "CH01-NPC-EVE",
    dialogueId: "CH01-DLG-001",
    requires: {
      quests: { "CH01-Q001": "active" },
      flags: [],
      flagsNot: ["ch01_intro_talk_done"],
    },
    onComplete: {
      setFlags: ["ch01_intro_talk_done", "ch01_investigation_started"],
      completeQuests: ["CH01-Q001"],
      objectiveId: "CH01-OBJ-VILLAGE-EXIT",
    },
  },
];

/**
 * Placeholder dialogue confirmed by the producer for 0031 (content summaries, not final lines).
 * Sources: registry CH01-E002; A01 area design "establish the dry riverbed investigation goal";
 * character arcs chapter 1 "confirm the maintenance arrangement before leaving". To be replaced as a
 * whole by the dialogue task; only this text changes, not rules or saves.
 */
export const DIALOGUES = [
  {
    id: "CH01-DLG-001",
    lines: [
      { speaker: "伊芙", text: "【占位】伊芙告知：上游流下的水量持续下降。" },
      { speaker: "伊芙", text: "【占位】伊芙提出：需要沿干涸的河道前往上游调查原因。" },
      { speaker: "伊芙", text: "【占位】伊芙表示：自己留在村庄，负责维护水道。" },
    ],
  },
];
