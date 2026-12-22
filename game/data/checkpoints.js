/**
 * @module data/checkpoints
 * Responsibility: static checkpoint definitions (where a run can start or later be restored from).
 * Owns state: none (static content).
 * Public API: CHECKPOINTS
 * Depends on: none
 *
 * The current checkpoint of a run lives in GameState.progress, not here (standard 6.2).
 * `requiresFlags` (optional, 0036): flags every save at this checkpoint must hold.
 * `trigger` (optional) is the rect that makes the checkpoint current when the player's centre is inside
 * it at the end of a logic step. `position` is descriptive for triggered checkpoints: restoring a save
 * always uses the saved GameState, never this position.
 */
export const CHECKPOINTS = [
  {
    id: "CH01-CP01",
    name: "村庄开场",
    chapterId: "CH01",
    areaId: "CH01-A01",
    position: { x: 60, y: 350 },
    facing: "east",
    // The autopilot plan step a run at this checkpoint is in; saves must match it.
    planId: "CH01-A01-PLAN",
    planStepIndex: 0,
    saveable: true,
  },
  {
    // Confirmed by the producer for 0030: main road entering the ancient tree plaza.
    id: "CH01-CP02",
    name: "古树广场",
    chapterId: "CH01",
    areaId: "CH01-A01",
    position: { x: 386, y: 350 },
    facing: "east",
    planId: "CH01-A01-PLAN",
    planStepIndex: 0,
    // 12 units wide: one logic step moves 1.5 units, so a passing body always lands inside once.
    trigger: { x: 380, y: 334, w: 12, h: 32 },
    saveable: true,
  },
  {
    // 0032 decision 3: A02 entrance on the main trail, after the entry point and before the water trace.
    id: "CH01-CP03",
    name: "枯溪入口",
    chapterId: "CH01",
    areaId: "CH01-A02",
    position: { x: 106, y: 130 },
    facing: "east",
    planId: "CH01-A02-PLAN",
    planStepIndex: 0,
    trigger: { x: 100, y: 114, w: 12, h: 32 },
    saveable: true,
  },
  {
    // 0035 decision 3: forest entrance, after the A03 entry point and west of the reserved encounter
    // space; the only A03 checkpoint, bound to A03 plan step 0.
    id: "CH01-CP04",
    name: "森林入口",
    chapterId: "CH01",
    areaId: "CH01-A03",
    position: { x: 106, y: 300 },
    facing: "east",
    planId: "CH01-A03-PLAN",
    planStepIndex: 0,
    trigger: { x: 100, y: 284, w: 12, h: 32 },
    saveable: true,
  },
  {
    // 0036 decision 6: before the road mechanism, on the main path turning north after the encounter
    // space; bound to the walk step after the combat step. A save here always has the encounter done.
    id: "CH01-CP05",
    name: "道路机关前",
    chapterId: "CH01",
    areaId: "CH01-A03",
    position: { x: 520, y: 226 },
    facing: "north",
    planId: "CH01-A03-PLAN",
    planStepIndex: 2,
    trigger: { x: 504, y: 220, w: 32, h: 12 },
    requiresFlags: ["ch01_forest_encounter_done"],
    saveable: true,
  },
  {
    // 0037 (A04 design "suggested checkpoint: ruins entrance"): on the walkway after the A04 entry point,
    // before the maintenance room; bound to A04 plan step 0. No flag beyond what reaching A04 needs.
    id: "CH01-CP06",
    name: "遗迹入口",
    chapterId: "CH01",
    areaId: "CH01-A04",
    position: { x: 106, y: 270 },
    facing: "east",
    planId: "CH01-A04-PLAN",
    planStepIndex: 0,
    trigger: { x: 100, y: 254, w: 12, h: 32 },
    saveable: true,
  },
  {
    // 0167: where the maintenance room opens into the hall, right before the guardian.
    id: "CH01-CP10",
    name: "守护者前",
    chapterId: "CH01",
    areaId: "CH01-A04",
    position: { x: 404, y: 270 },
    facing: "east",
    planId: "CH01-A04-PLAN",
    planStepIndex: 10,
    trigger: { x: 398, y: 150, w: 12, h: 240 },
    saveable: true,
  },
  {
    // 0037 (A05 design "suggested checkpoint: before node restoration"): on the walkway after the A05
    // entry point, west of the node; bound to A05 plan step 0. A save here always has a working diversion.
    id: "CH01-CP07",
    name: "节点恢复前",
    chapterId: "CH01",
    areaId: "CH01-A05",
    position: { x: 106, y: 272 },
    facing: "east",
    planId: "CH01-A05-PLAN",
    planStepIndex: 0,
    trigger: { x: 100, y: 256, w: 12, h: 32 },
    requiresFlags: ["ch01_diversion_aligned"],
    saveable: true,
  },
  {
    id: "CH01-CP08",
    name: "回程起点",
    chapterId: "CH01",
    areaId: "CH01-A06",
    position: { x: 822, y: 70 },
    facing: "south",
    planId: "CH01-A06-PLAN",
    planStepIndex: 0,
    trigger: { x: 806, y: 64, w: 32, h: 12 },
    requiresFlags: ["ch01_node_stabilized", "ch01_returned_to_village"],
    untilFlag: "ch01_completed",
    saveable: true,
  },
  {
    id: "CH01-CP09",
    name: "结尾对话前",
    chapterId: "CH01",
    areaId: "CH01-A06",
    position: { x: 712, y: 256 },
    facing: "south",
    planId: "CH01-A06-PLAN",
    planStepIndex: 1,
    trigger: { x: 696, y: 250, w: 32, h: 12 },
    requiresFlags: ["ch01_returned_to_village"],
    untilFlag: "ch01_completed",
    saveable: true,
  },
  {
    // Around the direction sign: reading it completes the chapter, which is saved in that same step.
    id: "CH01-CP11",
    name: "第一章完成",
    chapterId: "CH01",
    areaId: "CH01-A06",
    position: { x: 822, y: 150 },
    facing: "north",
    planId: "CH01-A06-PLAN",
    planStepIndex: 6,
    trigger: { x: 806, y: 80, w: 80, h: 90 },
    requiresFlags: ["ch01_completed"],
    saveable: true,
  },
];
