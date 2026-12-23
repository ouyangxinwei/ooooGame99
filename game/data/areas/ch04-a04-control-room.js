/**
 * @module data/areas/ch04-a04-control-room
 * Responsibility: layout of chapter 4 area CH04-A04, the control room of the central core.
 * Owns state: none (static content).
 * Public API: AREA_CH04_A04
 * Depends on: none
 *
 * Design: design/03-level-design/chapter-04/chapter-04-master-v1.0.md sections 2, 3, 4 and 6. Drawn by the program
 * (render/ruins-layer, render/core-looks) until there is a picture. In the middle lies the great pool with the starting
 * ring; three channels lead in from the settlement, the fields and the city, each with its gate and its water gauge, and
 * one leads out again. Before the pool stands the console. The hall of the guardian lies in the south.
 */
const SEEN = "ch04_plan_seen";
const STOPPED = "ch04_guardian_stopped";
const look = (name, x, y, w, h, more = {}) => ({ kind: name, x, y, w, h, label: "", ...more });
const wall = (id, x, y, w, h, more = {}) => ({ id, kind: "ruin", x, y, w, h, ...more });
const name = (label, x, y) => ({ kind: "label", look: "none", x, y, w: 0, h: 0, label });
/** A water gauge on the wall, filled up to level (0 to 1). */
const gauge = (x, level) => [look("gaugeFrame", x, 64, 32, 56), look("gaugeTube", x + 10, 70, 12, 44), look("gaugeWater", x + 12, 114 - 42 * level, 8, 42 * level)];
const gate = (x, y) => look("lockedGate", x - 18, y - 20, 36, 32);

export const AREA_CH04_A04 = {
  id: "CH04-A04",
  order: "A04",
  name: "核心控制室",
  width: 960,
  height: 540,
  ground: "ruins",
  mapRoad: [[0, 330], [960, 330]],
  decor: [
    look("ruinfloor", 0, 60, 910, 420),
    look("walkway", 0, 316, 960, 28),
    look("walkway", 466, 344, 28, 196),
    // In from the settlement, the fields and the city; out again below the last one. Nothing moves in them.
    look("channel", 0, 150, 380, 24),
    look("channel", 468, 46, 24, 78),
    look("channel", 580, 150, 380, 24),
    look("channel", 580, 220, 380, 24),
    look("oldwater", 14, 153, 270, 18),
    look("oldwater", 472, 46, 16, 40),
    look("oldwater", 676, 153, 234, 18),
    ...gauge(190, 0.55),
    ...gauge(520, 0.55),
    ...gauge(760, 0.4),
    look("basin", 380, 124, 200, 140),
    look("basinWater", 380, 124, 200, 140, { depth: 1 }),
    look("startRing", 426, 134, 108, 108),
    gate(290, 162),
    gate(480, 96),
    gate(670, 162),
    gate(670, 232),
    name("聚落的闸门", 290, 134),
    name("农地的闸门", 432, 84),
    name("城市的闸门", 670, 134),
    name("回水闸", 670, 262),
    name("启动环", 480, 192),
    // What the repairers bring in once nothing locks them out any more.
    look("carriedGoods", 60, 206, 96, 40, { showWhenFlag: STOPPED }),
    look("carriedGoods", 262, 410, 70, 40, { showWhenFlag: STOPPED }),
  ],
  waterways: {
    near: { x: 14, y: 60, w: 896, h: 420 },
    // Asleep: water stands in every channel, and none of it goes anywhere.
    paths: [
      { points: [[8, 162], [284, 162]], end: "still" },
      { points: [[480, 50], [480, 88]], end: "still" },
      { points: [[952, 162], [676, 162]], end: "still" },
    ],
  },
  obstacles: [
    wall("wall-north", 0, 46, 960, 14),
    wall("wall-south-west", 0, 480, 440, 14),
    { id: "south-gate", kind: "gate", x: 440, y: 480, w: 80, h: 14, openWhenFlag: SEEN },
    wall("wall-south-east", 520, 480, 440, 14),
    wall("wall-west-north", 0, 60, 14, 200),
    wall("wall-west-south", 0, 340, 14, 140),
    wall("wall-east-north", 910, 60, 14, 200),
    { id: "east-gate", kind: "gate", x: 910, y: 260, w: 14, h: 80 },
    wall("wall-east-south", 910, 340, 14, 140),
    wall("pool", 380, 124, 200, 140, { look: "none" }),
    wall("console", 436, 268, 88, 18, { look: "controlDesk" }),
    wall("record-desk", 120, 422, 104, 30, { look: "workbench" }),
  ],
  markers: [
    { id: "CH04-A04-CONSOLE", kind: "clue", x: 480, y: 294, label: "控制台", labelBelow: true },
    { id: "CH04-A04-THERON", kind: "npc", x: 536, y: 296, label: "瑟恩", clothes: "founder" },
    { id: "CH04-A04-VAYNE", kind: "npc", x: 412, y: 300, label: "维恩", clothes: "scholar" },
    { id: "CH04-A04-RECORD", kind: "clue", x: 172, y: 412, label: "瑟恩的修复记录" },
    { id: "CH04-A04-CARRIER-A", kind: "npc", x: 172, y: 234, label: "", clothes: "repairer", showWhenFlag: STOPPED },
    { id: "CH04-A04-CARRIER-B", kind: "npc", x: 350, y: 436, label: "", clothes: "repairer", showWhenFlag: STOPPED },
    { id: "CH04-A04-EXIT-WEST", kind: "exit", facing: "west", x: 16, y: 300, label: "外围维护区" },
    { id: "CH04-A04-EXIT-SOUTH", kind: "exit", facing: "south", x: 480, y: 524, label: "守护室" },
    { id: "CH04-A04-EXIT-EAST", kind: "exit", x: 924, y: 300, label: "源流汇合之地" },
  ],
  closedWays: [{ id: "CH04-A04-DOOR-SOUTH", trigger: { x: 430, y: 444, w: 100, h: 36 }, flag: SEEN, text: "先看看控制台上的方案。" }],
  exits: [
    { id: "CH04-A04-EXIT-WEST", markerId: "CH04-A04-EXIT-WEST", trigger: { x: 0, y: 260, w: 16, h: 80 }, onReach: { transition: { areaId: "CH04-A03", position: { x: 934, y: 300 }, facing: "west" } } },
    {
      id: "CH04-A04-EXIT-SOUTH",
      markerId: "CH04-A04-EXIT-SOUTH",
      trigger: { x: 440, y: 516, w: 80, h: 24 },
      requiresFlags: [SEEN],
      onReach: { stage: "ch04_guardian", objectiveId: "CH04-OBJ-GUARDIAN", transition: { areaId: "CH04-A05", position: { x: 480, y: 34 }, facing: "south" } },
    },
  ],
};
