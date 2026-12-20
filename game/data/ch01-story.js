/**
 * @module data/ch01-story
 * Responsibility: chapter 1 story content used by rules: interactable objects (NPCs and observable
 *   things), flags, quests, objectives, events, dialogues and clues, and the run stages. Pure data
 *   (standard 6.1).
 * Owns state: none (static content; frozen by app/ at startup).
 * Public API: INTERACTABLES, FLAGS, QUESTS, OBJECTIVES, EVENTS, DIALOGUES, STAGES
 * Depends on: none
 *
 * IDs and flag keys follow design/03-level-design/chapter-01/chapter-01-event-registry-v1.0.md.
 * 0032 (producer ruling 2026-12-20): A02 only observes; perception (CH01-E003) stays in the ruins.
 * 0035: A03 road mechanism. 0036: the forest encounter CH01-E004 (data/ch01-encounters).
 * Conditions and results are plain fields, never an expression language (standard 6.4).
 */

/**
 * Interactable objects placed on area markers: kind "npc" and "observable" start an event with lines to
 * read; kind "mechanism" (0035) starts an "operate" event that completes at once. interactRadius is in
 * logical units, measured from the player's centre.
 */
export const INTERACTABLES = [
  {
    id: "CH01-NPC-EVE",
    kind: "npc",
    name: "伊芙",
    areaId: "CH01-A01",
    markerId: "CH01-A01-NPC-EVE",
    interactRadius: 40,
    eventId: "CH01-E002",
  },
  {
    id: "CH01-OBS-CREEK-TRACE",
    kind: "observable",
    name: "异常水痕",
    areaId: "CH01-A02",
    markerId: "CH01-A02-TRACE",
    interactRadius: 40,
    eventId: "CH01-E011",
  },
  {
    // 0035 decision 1: the barrier and its lever together are the road mechanism; finding the barrier
    // (with the lever in sight) is "finding the road mechanism" that starts CH01-Q003.
    id: "CH01-OBS-FOREST-BARRIER",
    kind: "observable",
    name: "堵住的维护入口",
    areaId: "CH01-A03",
    markerId: "CH01-A03-BARRIER",
    interactRadius: 40,
    eventId: "CH01-E012",
  },
  {
    id: "CH01-MECH-FOREST-GATE",
    kind: "mechanism",
    name: "操作装置",
    areaId: "CH01-A03",
    markerId: "CH01-A03-GATE-LEVER",
    interactRadius: 40,
    eventId: "CH01-E005",
  },
];

/** Story flags (registry section 3). Only events set them; a save may hold only these keys. */
export const FLAGS = [
  { id: "ch01_intro_talk_done", label: "伊芙开场对话完成" },
  { id: "ch01_investigation_started", label: "调查目标已建立" },
  { id: "ch01_creek_trace_observed", label: "已观察枯溪水痕" },
  { id: "ch01_forest_encounter_done", label: "森林遭遇已处理" },
  { id: "ch01_forest_barrier_found", label: "已发现堵住的维护入口" },
  { id: "ch01_forest_gate_open", label: "维护入口已打开" },
];

/** initialStatus applies to a new game; "inactive" quests are absent from GameState until started. */
// initialStatus "active": in the quest table of a new game; "inactive": absent until started by rules.
export const QUESTS = [
  { id: "CH01-Q001", name: "调查村庄水源", initialStatus: "active" },
  { id: "CH01-Q002", name: "沿枯溪寻找异常", initialStatus: "inactive" },
  { id: "CH01-Q003", name: "打开旧水道入口", initialStatus: "inactive" },
];

/** Player-facing current objectives: flow hints of their own, not owned by any quest (0035 decision 4). */
export const OBJECTIVES = [
  { id: "CH01-OBJ-TALK-EVE", label: "与伊芙交谈" },
  { id: "CH01-OBJ-VILLAGE-EXIT", label: "前往村庄出口" },
  { id: "CH01-OBJ-FOLLOW-CREEK", label: "沿枯溪寻找异常" },
  { id: "CH01-OBJ-OPEN-GATE", label: "找到操作点打开道路" },
  { id: "CH01-OBJ-ENTER-RUINS", label: "进入旧水道入口" },
  { id: "CH01-OBJ-A03-DONE", label: "已到达旧水道入口：A04 尚未实现" },
];

/**
 * Run stages in progress.stage, in the order a run goes through them; the first is the stage of a new
 * game. Every later stage is set by exactly one exit (its onReach.stage). areaId: the area the player is
 * in during the stage. result: the stage ends the current build's flow and shows its objective as the
 * result text.
 */
export const STAGES = [
  { id: "village", areaId: "CH01-A01" },
  { id: "creek_trail", areaId: "CH01-A02" },
  // 0035: the A02 exit now moves the player into A03; "creek_exit_reached" (0032) is no longer used.
  { id: "forest_deep", areaId: "CH01-A03" },
  { id: "forest_exit_reached", areaId: "CH01-A03", result: true },
];

/**
 * Events in definition order (standard 5.5.4).
 * - kind "area_enter": completed in the logic step that first reports entering areaId.
 * - kind "npc_dialogue" / "observe": started by an interact intent on targetId (an INTERACTABLES entry);
 *   plays dialogueId (a dialogue or a clue); completed after the last line is advanced.
 * - kind "operate" (0035): started by an interact intent on a mechanism; no dialogue; completed in the
 *   same logic step.
 * - kind "encounter" (0036): started when the player enters the trigger of encounterId; completed when
 *   its enemy is defeated. While it runs its entry is { status: "in_progress" } with no dialogue.
 * requires: quest statuses that must hold, flags that must be true, flags that must not be true.
 * onComplete: flags set to true, quests completed, quests started, new objective (applied in that order).
 */
export const EVENTS = [
  { id: "CH01-E001", name: "第一章开场", kind: "area_enter", areaId: "CH01-A01" },
  {
    id: "CH01-E002",
    name: "伊芙告知上游水量下降",
    kind: "npc_dialogue",
    targetId: "CH01-NPC-EVE",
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
  {
    // New stable ID (registry section 7) for the A02 observation; CH01-E003 stays for perception.
    id: "CH01-E011",
    name: "枯溪水痕观察",
    kind: "observe",
    targetId: "CH01-OBS-CREEK-TRACE",
    dialogueId: "CH01-CLUE-001",
    requires: {
      quests: { "CH01-Q002": "active" },
      flags: [],
      flagsNot: ["ch01_creek_trace_observed"],
    },
    onComplete: {
      setFlags: ["ch01_creek_trace_observed"],
    },
  },
  {
    // 0036: the forest encounter. Only defeating the enemy completes it (decision 4); it changes no
    // quest or objective (CH01-Q002 stays active).
    id: "CH01-E004",
    name: "森林遭遇",
    kind: "encounter",
    areaId: "CH01-A03",
    encounterId: "CH01-ENC-FOREST",
    onComplete: {
      setFlags: ["ch01_forest_encounter_done"],
    },
  },
  {
    // New stable ID (registry section 7, 0035 decision 1). Listed before CH01-E005: the objective of a
    // save is derived in event definition order, which is the order a run completes them.
    id: "CH01-E012",
    name: "发现道路障碍",
    kind: "observe",
    targetId: "CH01-OBS-FOREST-BARRIER",
    dialogueId: "CH01-CLUE-002",
    requires: {
      quests: { "CH01-Q002": "active" },
      flags: [],
      flagsNot: ["ch01_forest_barrier_found"],
    },
    onComplete: {
      setFlags: ["ch01_forest_barrier_found"],
      completeQuests: ["CH01-Q002"],
      startQuests: ["CH01-Q003"],
      objectiveId: "CH01-OBJ-OPEN-GATE",
    },
  },
  {
    id: "CH01-E005",
    name: "道路机关开启",
    kind: "operate",
    targetId: "CH01-MECH-FOREST-GATE",
    requires: {
      quests: { "CH01-Q003": "active" },
      flags: [],
      flagsNot: ["ch01_forest_gate_open"],
    },
    onComplete: {
      setFlags: ["ch01_forest_gate_open"],
      completeQuests: ["CH01-Q003"],
      objectiveId: "CH01-OBJ-ENTER-RUINS",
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
    style: "dialogue",
    lines: [
      { speaker: "伊芙", text: "【占位】伊芙告知：上游流下的水量持续下降。" },
      { speaker: "伊芙", text: "【占位】伊芙提出：需要沿干涸的河道前往上游调查原因。" },
      { speaker: "伊芙", text: "【占位】伊芙表示：自己留在村庄，负责维护水道。" },
    ],
  },
  {
    // Observation clue (0032 decision 4): only what can be seen; no Sourceflow ability, no numbers.
    id: "CH01-CLUE-001",
    style: "observation",
    lines: [{ speaker: "观察", text: "【占位】观察：湿润的石面上留有水痕，痕迹指向上游的森林深处。" }],
  },
  {
    // 0035 decision 1: names the barrier and the device next to it; only what can be seen.
    id: "CH01-CLUE-002",
    style: "observation",
    lines: [{ speaker: "观察", text: "【占位】观察：倒下的木石堵住了维护入口，附近似乎有可以操作的装置。" }],
  },
];
