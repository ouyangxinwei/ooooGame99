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
 * 0037: A04 first perception (CH01-E003, a plain interact with the source core; producer ruling
 * 2026-12-20), diversion (CH01-E006) and A05 node restoration (CH01-E007).
 * Conditions and results are plain fields, never an expression language (standard 6.4).
 *
 * Longer than 400 lines on purpose (standard 3.3): its parts name each other by id and are read together.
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
    id: "CH01-NPC-EVE-END",
    kind: "npc",
    name: "伊芙",
    areaId: "CH01-A06",
    markerId: "CH01-A06-NPC-EVE",
    interactRadius: 40,
    eventId: "CH01-E009",
  },
  {
    id: "CH01-OBS-UPSTREAM-DIRECTION",
    kind: "observable",
    name: "上游方向标记",
    areaId: "CH01-A06",
    markerId: "CH01-A06-DIRECTION",
    interactRadius: 40,
    eventId: "CH01-E010",
  },
  {
    // 0168: optional; the water is back, but far below its old line.
    id: "CH01-OBS-CANAL-WATERLINE",
    kind: "observable",
    name: "水渠边的水痕",
    areaId: "CH01-A06",
    markerId: "CH01-A06-WATERLINE",
    interactRadius: 40,
    eventId: "CH01-E021",
  },
  // 0177: optional, before and after the talk with Eve; no quest, no reward.
  {
    id: "CH01-OBS-VILLAGE-WELL",
    kind: "observable",
    name: "村口的井",
    areaId: "CH01-A01",
    markerId: "CH01-A01-WELL",
    interactRadius: 40,
    eventId: "CH01-E022",
  },
  {
    id: "CH01-OBS-VILLAGE-FIELD",
    kind: "observable",
    name: "枯菜地",
    areaId: "CH01-A01",
    markerId: "CH01-A01-FIELD",
    interactRadius: 40,
    eventId: "CH01-E023",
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
    // 0046: optional old facility record on the existing A02 lookout marker. Skippable: no quest,
    // objective, exit or later event requires it.
    id: "CH01-OBS-OLD-FACILITY-RECORD",
    kind: "observable",
    name: "旧设施记录",
    areaId: "CH01-A02",
    markerId: "CH01-A02-LOOKOUT",
    interactRadius: 40,
    eventId: "CH01-E013",
  },
  {
    // 0069: optional animal tracks on the existing A03 marker, reached by the side path that skirts the
    // encounter space (0050/0065). Skippable: no quest, objective, exit or later event requires it.
    id: "CH01-OBS-ANIMAL-TRACKS",
    kind: "observable",
    name: "动物痕迹",
    areaId: "CH01-A03",
    markerId: "CH01-A03-TRACKS",
    interactRadius: 40,
    eventId: "CH01-E014",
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
    // Nothing blocks the way any more.
    reviewUntilFlag: "ch01_forest_gate_open",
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
  {
    // 0037 section 13.1: a plain interact with the core triggers the scripted first perception
    // (CH01-E003). Skippable: nothing later requires it.
    id: "CH01-OBS-SOURCE-CORE",
    kind: "observable",
    name: "源流核心",
    areaId: "CH01-A04",
    markerId: "CH01-A04-CORE",
    interactRadius: 40,
    eventId: "CH01-E003",
  },
  {
    id: "CH01-MECH-DIVERSION-VALVE",
    kind: "mechanism",
    name: "导流阀",
    areaId: "CH01-A04",
    markerId: "CH01-A04-VALVE",
    interactRadius: 40,
    eventId: "CH01-E006",
  },
  {
    // 0167: the diversion puzzle; one operation raises the board for good.
    id: "CH01-MECH-A04-BRANCH-BOARD",
    kind: "mechanism",
    name: "支渠挡板",
    areaId: "CH01-A04",
    markerId: "CH01-A04-BRANCH-BOARD",
    interactRadius: 40,
    eventId: "CH01-E020",
  },
  {
    // 0167: optional; a look at the guardian after the fight.
    id: "CH01-OBS-A04-GUARDIAN",
    kind: "observable",
    name: "停下的守护者",
    areaId: "CH01-A04",
    markerId: "CH01-A04-GUARDIAN",
    interactRadius: 40,
    eventId: "CH01-E019",
  },
  {
    // 0058: optional A04 maintenance side room, north of the walkway. Investigating the tool tray gives the
    // limit pin, held only as the flag ch01_a04_limit_pin_obtained (no inventory).
    id: "CH01-OBS-A04-TOOL-TRAY",
    kind: "observable",
    name: "工具托盘",
    areaId: "CH01-A04",
    markerId: "CH01-A04-TOOL-TRAY",
    interactRadius: 40,
    // The pin is taken, the tray empty.
    reviewUntilFlag: "ch01_a04_limit_pin_obtained",
    eventId: "CH01-E015",
  },
  {
    // 0059: one interact with the limit pin locks the positioning mechanism, which opens the cabinet.
    id: "CH01-MECH-A04-POSITIONING-LOCK",
    kind: "mechanism",
    name: "定位机构",
    areaId: "CH01-A04",
    markerId: "CH01-A04-POSITIONING-LOCK",
    interactRadius: 40,
    eventId: "CH01-E016",
  },
  {
    // 0060: the sealed cabinet south of the walkway; readable once the mechanism is locked.
    id: "CH01-OBS-A04-SEALED-CABINET",
    kind: "observable",
    name: "封存柜",
    areaId: "CH01-A04",
    markerId: "CH01-A04-SEALED-CABINET",
    interactRadius: 40,
    eventId: "CH01-E017",
  },
  {
    // The node is restored by a normal interaction in its range (0037 section 13.2), operated at once.
    id: "CH01-MECH-SOURCE-NODE",
    kind: "mechanism",
    name: "源流节点",
    areaId: "CH01-A05",
    markerId: "CH01-A05-NODE",
    interactRadius: 40,
    eventId: "CH01-E007",
  },
];

/** Story flags (registry section 3). Only events set them; a save may hold only these keys. */
export const FLAGS = [
  { id: "ch01_intro_talk_done", label: "伊芙开场对话完成" },
  { id: "ch01_investigation_started", label: "调查目标已建立" },
  { id: "ch01_creek_trace_observed", label: "已观察枯溪水痕" },
  // 0046: optional, set only by CH01-E013; nothing requires it.
  { id: "ch01_old_facility_observed", label: "已观察旧设施记录" },
  { id: "ch01_forest_encounter_done", label: "森林遭遇已处理" },
  { id: "ch01_forest_barrier_found", label: "已发现堵住的维护入口" },
  { id: "ch01_forest_gate_open", label: "维护入口已打开" },
  { id: "ch01_perception_tutorial_done", label: "首次感知完成" },
  { id: "ch01_a04_guardian_stopped", label: "旧水道守护者已停下" },
  { id: "ch01_a04_branch_board_raised", label: "支渠挡板已抬起" },
  { id: "ch01_diversion_aligned", label: "导流结构有效" },
  // 0058-0060: optional A04 maintenance side room; each set only by its own event, nothing on the main
  // line requires them.
  { id: "ch01_a04_limit_pin_obtained", label: "已取得限位销" },
  { id: "ch01_a04_positioning_mechanism_locked", label: "定位机构已卡止" },
  { id: "ch01_a04_maintenance_record_found", label: "已阅读维护记录" },
  { id: "ch01_node_stabilized", label: "源流节点局部稳定" },
  { id: "ch01_returned_to_village", label: "已返回村庄" },
  { id: "ch01_epilogue_talk_done", label: "伊芙结尾对话完成" },
  { id: "ch01_completed", label: "第一章完成" },
];

/** initialStatus applies to a new game; "inactive" quests are absent from GameState until started. */
// initialStatus "active": in the quest table of a new game; "inactive": absent until started by rules.
export const QUESTS = [
  { id: "CH01-Q001", name: "调查村庄水源", initialStatus: "active" },
  { id: "CH01-Q002", name: "沿枯溪寻找异常", initialStatus: "inactive" },
  { id: "CH01-Q003", name: "打开旧水道入口", initialStatus: "inactive" },
  // 0037: started by the A04 exit (entering A05), completed by CH01-E007.
  { id: "CH01-Q004", name: "恢复旧水道节点", initialStatus: "inactive" },
  { id: "CH01-Q005", name: "返回村庄确认结果", initialStatus: "inactive" },
];

/** Player-facing current objectives: flow hints of their own, not owned by any quest (0035 decision 4). */
export const OBJECTIVES = [
  { id: "CH01-OBJ-TALK-EVE", label: "与伊芙交谈" },
  { id: "CH01-OBJ-VILLAGE-EXIT", label: "前往村庄出口" },
  { id: "CH01-OBJ-FOLLOW-CREEK", label: "沿枯溪寻找异常" },
  { id: "CH01-OBJ-OPEN-GATE", label: "找到操作点打开道路" },
  { id: "CH01-OBJ-ENTER-RUINS", label: "进入旧水道入口" },
  // 0037: CH01-OBJ-A03-DONE retired (the A03 exit now leads into A04).
  { id: "CH01-OBJ-SEARCH-RUINS", label: "调查旧水道，调整导流结构" },
  { id: "CH01-OBJ-GO-NODE", label: "导流已生效：前往源流节点" },
  { id: "CH01-OBJ-RESTORE-NODE", label: "恢复源流节点" },
  { id: "CH01-OBJ-LEAVE-NODE", label: "节点局部稳定，上游仍有异常：离开节点空间" },
  { id: "CH01-OBJ-TALK-EVE-END", label: "返回村庄，与伊芙确认结果" },
  { id: "CH01-OBJ-GO-UPSTREAM", label: "前往村庄出口，确认上游方向" },
  { id: "CH01-OBJ-CHAPTER-DONE", label: "第一章完成。下一章方向：沿旧水路前往古代城市。第二章尚未实现。" },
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
  // 0037: "forest_exit_reached" (0035) is no longer used; the A03 exit moves the player into A04.
  { id: "waterway_ruins", areaId: "CH01-A04" },
  { id: "source_node", areaId: "CH01-A05" },
  // 0038: node_restored and CH01-OBJ-A05-DONE were never checkpoint stages and are retired.
  { id: "village_return", areaId: "CH01-A06" },
  { id: "chapter_complete", areaId: "CH01-A06", result: true },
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
 * refusalHints: what the player is told when a condition is missing: the first entry whose flag is not set.
 *   Exits in the area data have the same field.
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
    // 0046: optional A02 observation. Open only while CH01-Q002 is active (always the case in A02, whose
    // only exit leads on to A03); sets its own flag and nothing else.
    id: "CH01-E013",
    name: "旧设施记录观察",
    kind: "observe",
    targetId: "CH01-OBS-OLD-FACILITY-RECORD",
    dialogueId: "CH01-CLUE-004",
    requires: {
      quests: { "CH01-Q002": "active" },
      flags: [],
      flagsNot: ["ch01_old_facility_observed"],
    },
    onComplete: {
      setFlags: ["ch01_old_facility_observed"],
    },
  },
  {
    // 0069 (producer decision 2026-12-21: new event, no flag): optional A03 observation, open whenever the
    // player is in A03 (not bound to CH01-Q002/Q003, so seeing the barrier first cannot close it). Its own
    // completed entry stops a repeat; it sets no flag, quest or objective.
    id: "CH01-E014",
    name: "动物痕迹观察",
    kind: "observe",
    targetId: "CH01-OBS-ANIMAL-TRACKS",
    dialogueId: "CH01-CLUE-007",
    requires: {
      quests: {},
      flags: [],
      flagsNot: [],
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
      // The creek bed leads round the enemy, so the device itself asks for the fight.
      flags: ["ch01_forest_encounter_done"],
      flagsNot: ["ch01_forest_gate_open"],
    },
    refusalHints: [
      { flag: "ch01_forest_encounter_done", text: "林间的身影还在附近，现在动手太危险。" },
      { flag: "ch01_forest_barrier_found", text: "装置上的连接线通向前方。先看看那边堵住了什么。" },
    ],
    onComplete: {
      setFlags: ["ch01_forest_gate_open"],
      completeQuests: ["CH01-Q003"],
      objectiveId: "CH01-OBJ-ENTER-RUINS",
    },
  },
  {
    // 0037 section 13.1: first perception, started by a plain interact with the source core. It sets only
    // its own flag: no quest, no objective, and no later event or exit requires it (skippable, no soft lock).
    id: "CH01-E003",
    // The first perception also shows the water of the area (rules/perception).
    revealsWaterways: true,
    name: "接触源流核心与首次感知",
    kind: "observe",
    targetId: "CH01-OBS-SOURCE-CORE",
    dialogueId: "CH01-PERC-001",
    // Touched only after the water was diverted: nothing is out of place any more.
    dialogueVariants: [{ flag: "ch01_diversion_aligned", dialogueId: "CH01-PERC-002" }],
    requires: {
      quests: {},
      flags: [],
      flagsNot: ["ch01_perception_tutorial_done"],
    },
    onComplete: {
      setFlags: ["ch01_perception_tutorial_done"],
    },
  },
  {
    // 0167: the chapter's boss, on the only way into the diversion hall.
    id: "CH01-E018",
    name: "旧水道守护者",
    kind: "encounter",
    areaId: "CH01-A04",
    encounterId: "CH01-ENC-GUARDIAN",
    onComplete: {
      setFlags: ["ch01_a04_guardian_stopped"],
    },
  },
  {
    id: "CH01-E019",
    name: "查看停下的守护者",
    kind: "observe",
    targetId: "CH01-OBS-A04-GUARDIAN",
    dialogueId: "CH01-CLUE-008",
    requires: {
      quests: {},
      flags: ["ch01_a04_guardian_stopped"],
      flagsNot: [],
    },
  },
  {
    id: "CH01-E020",
    name: "抬起支渠挡板",
    kind: "operate",
    targetId: "CH01-MECH-A04-BRANCH-BOARD",
    requires: {
      quests: {},
      flags: ["ch01_a04_guardian_stopped"],
      flagsNot: ["ch01_a04_branch_board_raised"],
    },
    onComplete: {
      setFlags: ["ch01_a04_branch_board_raised"],
    },
  },
  {
    // 0037 item 3: one valve is enough to express a working diversion; it opens the sluice gate.
    id: "CH01-E006",
    name: "导流结构调整",
    kind: "operate",
    targetId: "CH01-MECH-DIVERSION-VALVE",
    requires: {
      quests: {},
      flags: ["ch01_a04_guardian_stopped", "ch01_a04_branch_board_raised"],
      flagsNot: ["ch01_diversion_aligned"],
    },
    refusalHints: [{ flag: "ch01_a04_branch_board_raised", text: "水转进支渠，却在半路被挡住，又退回了废渠。" }],
    onComplete: {
      setFlags: ["ch01_diversion_aligned"],
      objectiveId: "CH01-OBJ-GO-NODE",
    },
  },
  {
    // 0058: optional; the limit pin is obtained when the clue has been read, not when it starts.
    id: "CH01-E015",
    name: "工具托盘调查",
    kind: "observe",
    targetId: "CH01-OBS-A04-TOOL-TRAY",
    dialogueId: "CH01-CLUE-005",
    requires: {
      quests: {},
      flags: [],
      flagsNot: [],
    },
    onComplete: {
      setFlags: ["ch01_a04_limit_pin_obtained"],
    },
  },
  {
    // 0059: optional; needs the limit pin, locks at once (the pin is not used up). Success is shown by the
    // picture only (0081 success line kept for later: operate events have no lines).
    id: "CH01-E016",
    name: "定位机构卡止",
    kind: "operate",
    targetId: "CH01-MECH-A04-POSITIONING-LOCK",
    requires: {
      quests: {},
      flags: ["ch01_a04_limit_pin_obtained"],
      flagsNot: [],
    },
    refusalHints: [{ flag: "ch01_a04_limit_pin_obtained", text: "定位机构仍有些松动。缺少合适的限位销，无法将它固定。" }],
    onComplete: {
      setFlags: ["ch01_a04_positioning_mechanism_locked"],
    },
  },
  {
    // 0060: optional one-time reading once the cabinet is open; no reward, quest or objective.
    id: "CH01-E017",
    name: "封存柜维护记录阅读",
    kind: "observe",
    targetId: "CH01-OBS-A04-SEALED-CABINET",
    dialogueId: "CH01-CLUE-006",
    requires: {
      quests: {},
      flags: ["ch01_a04_positioning_mechanism_locked"],
      flagsNot: [],
    },
    refusalHints: [{ flag: "ch01_a04_positioning_mechanism_locked", text: "柜门纹丝不动，像是被什么机构牵住了。" }],
    onComplete: {
      setFlags: ["ch01_a04_maintenance_record_found"],
    },
  },
  {
    // 0037 section 13.2: the only gameplay requirement is a working diversion (CH01-E006).
    id: "CH01-E007",
    name: "节点恢复",
    kind: "operate",
    targetId: "CH01-MECH-SOURCE-NODE",
    requires: {
      quests: {},
      flags: ["ch01_diversion_aligned"],
      flagsNot: ["ch01_node_stabilized"],
    },
    onComplete: {
      setFlags: ["ch01_node_stabilized"],
      completeQuests: ["CH01-Q004"],
      objectiveId: "CH01-OBJ-LEAVE-NODE",
    },
  },
  {
    id: "CH01-E008",
    name: "返回村庄",
    kind: "area_enter",
    areaId: "CH01-A06",
    onComplete: { setFlags: ["ch01_returned_to_village"] },
  },
  {
    id: "CH01-E009",
    name: "伊芙结尾对话",
    kind: "npc_dialogue",
    targetId: "CH01-NPC-EVE-END",
    dialogueId: "CH01-DLG-002",
    // 0176: what the player looked at on the way comes up between her second line and Lan's answer: of each
    // group the first one seen, hardest to find first.
    replies: {
      afterLine: 2,
      groups: [
        [
          { eventId: "CH01-E017", dialogueId: "CH01-DLG-003" },
          { eventId: "CH01-E013", dialogueId: "CH01-DLG-004" },
          { eventId: "CH01-E011", dialogueId: "CH01-DLG-005" },
        ],
        [
          { eventId: "CH01-E014", dialogueId: "CH01-DLG-006" },
          { eventId: "CH01-E021", dialogueId: "CH01-DLG-007" },
        ],
      ],
    },
    requires: { quests: { "CH01-Q005": "active" }, flags: [], flagsNot: ["ch01_epilogue_talk_done"] },
    onComplete: { setFlags: ["ch01_epilogue_talk_done"], objectiveId: "CH01-OBJ-GO-UPSTREAM" },
  },
  {
    id: "CH01-E021",
    name: "观察水渠边的水痕",
    kind: "observe",
    targetId: "CH01-OBS-CANAL-WATERLINE",
    dialogueId: "CH01-CLUE-009",
    requires: { quests: {}, flags: [], flagsNot: [] },
  },
  {
    id: "CH01-E022",
    name: "观察村口的井",
    kind: "observe",
    targetId: "CH01-OBS-VILLAGE-WELL",
    dialogueId: "CH01-CLUE-010",
    requires: { quests: {}, flags: [], flagsNot: [] },
  },
  {
    id: "CH01-E023",
    name: "观察枯菜地",
    kind: "observe",
    targetId: "CH01-OBS-VILLAGE-FIELD",
    dialogueId: "CH01-CLUE-011",
    requires: { quests: {}, flags: [], flagsNot: [] },
  },
  {
    id: "CH01-E010",
    name: "确认出发方向",
    kind: "observe",
    targetId: "CH01-OBS-UPSTREAM-DIRECTION",
    dialogueId: "CH01-CLUE-003",
    requires: { quests: {}, flags: ["ch01_epilogue_talk_done"], flagsNot: ["ch01_completed"] },
    refusalHints: [{ flag: "ch01_epilogue_talk_done", text: "先和伊芙确认村里的情况。" }],
    onComplete: { setFlags: ["ch01_completed"], completeQuests: ["CH01-Q005"] },
  },
];

/**
 * Dialogue and observation content. CH01-PERC-001, CH01-DLG-002 and CH01-CLUE-003 use the approved
 * A04/A06 copy from work-order 0077 (synced by 0088). CH01-DLG-001, CH01-CLUE-001 and CH01-CLUE-002
 * use the approved A01-A03 copy from work-order 0090 (synced by 0091; CH01-CLUE-002 names the fallen
 * timber and stone the greybox draws). This data-only content layer does not own story rules or save
 * structure. CH01-CLUE-004 (0046) and CH01-CLUE-007 (0069) are optional observation clues; CH01-CLUE-005
 * and CH01-CLUE-006 stay reserved for the A04 side room (0057).
 */
export const DIALOGUES = [
  {
    id: "CH01-DLG-002",
    style: "dialogue",
    lines: [
      { speaker: "伊芙", text: "水渠里终于重新有水了。村里的取水和田地，至少暂时不用像之前那样担心了。" },
      { speaker: "伊芙", text: "不过，恢复的只是旧水路上的一个节点。上游的问题还在，水量也还没有稳定下来。" },
      { speaker: "岚", text: "我继续沿着旧水路往上游查。" },
      { speaker: "伊芙", text: "村里的水道交给我。你继续往上游查吧。" },
    ],
  },
  {
    id: "CH01-DLG-003",
    style: "dialogue",
    lines: [
      { speaker: "岚", text: "旧水道里还留着维修记录。每次检修，都要写下状态，再把工具放回原处。" },
      { speaker: "伊芙", text: "我们一直是哪里坏了修哪里。这个办法，村里也用得上。" },
    ],
  },
  {
    id: "CH01-DLG-004",
    style: "dialogue",
    lines: [
      { speaker: "岚", text: "枯溪边有一座刻着刻度的石台。以前有人定期去那里记录水位。" },
      { speaker: "伊芙", text: "取水点也该刻上记号。水位有了变化，就能早点看出来。" },
    ],
  },
  {
    id: "CH01-DLG-005",
    style: "dialogue",
    lines: [
      { speaker: "岚", text: "枯溪的河床早就干了，岸边的石头上却还留着湿痕。" },
      { speaker: "伊芙", text: "难怪你会顺着那里找过去。" },
    ],
  },
  {
    id: "CH01-DLG-006",
    style: "dialogue",
    lines: [
      { speaker: "岚", text: "森林的溪床边有动物的痕迹，像是也在找水。" },
      { speaker: "伊芙", text: "原来缺水的不只是村里。" },
    ],
  },
  {
    id: "CH01-DLG-007",
    style: "dialogue",
    lines: [
      { speaker: "岚", text: "渠里的水，离石壁上的旧水痕还差得远。" },
      { speaker: "伊芙", text: "我也看见了。眼下先顾着取水和菜地。" },
    ],
  },
  {
    id: "CH01-CLUE-003",
    style: "observation",
    lines: [{ speaker: "观察", text: "路标指向旧水路的上游。沿着这条路继续前进，便会接近古代城市。" }],
  },
  {
    id: "CH01-DLG-001",
    style: "dialogue",
    lines: [
      {
        speaker: "伊芙",
        text: "最近从上游流下来的水越来越少。村里的水渠和农田都受到了影响，再这样下去，大家的日常用水也会越来越困难。",
      },
      { speaker: "伊芙", text: "你沿着干涸的河道往上游走，看看水是从哪里开始变少的。也许能找到问题的源头。" },
      {
        speaker: "伊芙",
        text: "我留在村里检查水渠和取水点，尽量维持现有的供水。等你查明上游的情况，再回来告诉我。",
      },
    ],
  },
  {
    // Observation clue (0032 decision 4): only what can be seen; no Sourceflow ability, no numbers.
    id: "CH01-CLUE-001",
    style: "observation",
    lines: [
      {
        speaker: "观察",
        text: "河床已经干涸，岸边的石面上却还留着一片湿痕。痕迹沿着枯溪朝林间延伸，像是有水曾从这里经过。",
      },
    ],
  },
  {
    // 0035 decision 1: names the barrier and the device next to it; only what can be seen.
    id: "CH01-CLUE-002",
    style: "observation",
    lines: [
      {
        speaker: "观察",
        text: "前方的岩石通道被倒下的木头和石块堵住。不远处有一处操作装置，一条连接线从装置延伸至堵塞处。",
      },
    ],
  },
  {
    // 0046 section 11.2: only the site's past use; no cause of the drought, no A04 answer.
    id: "CH01-CLUE-004",
    style: "observation",
    lines: [
      {
        speaker: "观察",
        text: "石台边缘留有测水刻度，旁边刻着旧水道维护标记。这里曾有人定期记录水位并巡查水道；刻度上的旧水痕已经停在很低的位置。",
      },
    ],
  },
  {
    // 0058 (producer 2026-12-21): the tool tray; what the pin is for, no inventory wording.
    id: "CH01-CLUE-005",
    style: "observation",
    lines: [
      {
        speaker: "观察",
        text: "托盘里留着一枚旧式维护限位销，销体上的刻痕与定位槽的形状相合。它应该能用来固定定位机构。",
      },
    ],
  },
  {
    // 0060: the maintenance record, 0057 section 2.2 content draft (title as speaker, subtitle first).
    id: "CH01-CLUE-006",
    style: "observation",
    lines: [
      {
        speaker: "旧水道维护记录",
        text: "入口维护室 · 维修交接摘录。定位机构检修记录：限位销为本机构专用固定件。重新装配时，应确认销体完全卡入定位槽，再检查机构是否稳固。",
      },
      {
        speaker: "旧水道维护记录",
        text: "检修完成后，记录当前状态并将工具归回托盘。若定位件缺失或无法卡止，不得强行操作本机构。",
      },
    ],
  },
  {
    // 0069 section 4.2 (from 0068): what can be seen, then a hedged guess; no species, cause or A04 hint.
    id: "CH01-CLUE-007",
    style: "observation",
    lines: [
      {
        speaker: "观察",
        text: "泥地上留着几道浅浅的痕迹，旁边的草叶也被反复压低。痕迹在干涸的溪床边缘变得明显，随后又断断续续地散向林间。看来，曾有动物来这里活动，像是在寻找水源。",
      },
    ],
  },
  {
    // 0037 section 13.1: the scripted first perception (placeholder, no formal staging). Only a local clue
    // about the diversion; it does not judge or fix it (CH01-E006 stays a separate action).
    id: "CH01-PERC-001",
    style: "observation",
    lines: [
      { speaker: "首次感知", text: "指尖触到核心的一瞬间，原本难以察觉的流动痕迹短暂显现。" },
      { speaker: "首次感知", text: "其中一段水流没有沿着旧槽道延续，在维护设施附近偏离了原来的路径。" },
    ],
  },
  {
    // 0167: the same first perception when the water already runs to the node.
    id: "CH01-PERC-002",
    style: "observation",
    lines: [
      { speaker: "首次感知", text: "指尖触到核心的一瞬间，原本难以察觉的流动痕迹短暂显现。" },
      { speaker: "首次感知", text: "水流沿着旧槽道向前延续。维护设施附近，还留着它曾经偏离的痕迹。" },
    ],
  },
  {
    id: "CH01-CLUE-008",
    style: "observation",
    lines: [{ speaker: "观察", text: "石头上刻着水道的维护标记。它一直守在这里。" }],
  },
  {
    id: "CH01-CLUE-010",
    style: "observation",
    lines: [{ speaker: "观察", text: "井边的空桶排成了长队。井绳放得很深，绳上却只有末端沾着水。" }],
  },
  {
    id: "CH01-CLUE-011",
    style: "observation",
    lines: [{ speaker: "观察", text: "地里的土裂开了口子，庄稼大多已经枯黄。只有几株还绿着，根边的土颜色稍深，像是有人特意浇过。" }],
  },
  {
    id: "CH01-CLUE-009",
    style: "observation",
    lines: [{ speaker: "观察", text: "水重新流过渠底，却只有浅浅一层。石壁上的旧水痕，比现在的水面高出许多。" }],
  },
];
