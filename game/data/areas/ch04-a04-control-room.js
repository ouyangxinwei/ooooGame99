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
 * one leads out again. Until the ring is started nothing moves; then the water follows the four gates. Before the pool stands the console. The hall of the guardian lies in the south.
 */
const SEEN = "ch04_plan_seen";
const STOPPED = "ch04_guardian_stopped";
const STARTED = "ch04_core_started";
const STILL = "ch04_core_stopped";
const TALKED = "ch04_after_talked";
const look = (name, x, y, w, h, more = {}) => ({ kind: name, x, y, w, h, label: "", ...more });
const wall = (id, x, y, w, h, more = {}) => ({ id, kind: "ruin", x, y, w, h, ...more });
const name = (label, x, y) => ({ kind: "label", look: "none", x, y, w: 0, h: 0, label });
/** Once the ring is started, and as long as a flag of the gates holds. */
const running = (flagId, more = {}) => ({ showWhenFlag: STARTED, showWhenAlso: flagId, ...more });
/** A water gauge on the wall; levels: [filled up to (0 to 1), when]. */
const gauge = (x, ...levels) => [look("gaugeFrame", x, 64, 32, 56), look("gaugeTube", x + 10, 70, 12, 44), ...levels.map(([level, when]) => look("gaugeWater", x + 12, 114 - 42 * level, 8, 42 * level, when))];
/** A place with a node of its own: drawn low while its gate is open, and back where it was once it is let go. */
const ownNode = (x, open) => gauge(x, [0.55, { hideWhenFlag: STARTED }], [0.2, running(open)], [0.55, { showWhenFlag: STARTED, hideWhenFlag: open }]);
const water = (x, y, w, h, flow, when) => look("water", x, y, w, h, { flow, ...when });

export const AREA_CH04_A04 = {
  id: "CH04-A04",
  order: "A04",
  name: "核心控制室",
  width: 960,
  height: 540,
  ground: "ruins",
  backdrop: "scene.control-room",
  mapRoad: [[0, 330], [960, 330]],
  decor: [
    look("ruinfloor", 0, 60, 910, 420),
    look("walkway", 0, 316, 960, 28),
    look("walkway", 466, 344, 28, 196),
    // In from the settlement, the fields and the city; out again below the last one.
    look("channel", 0, 150, 380, 24),
    look("channel", 468, 46, 24, 78),
    look("channel", 580, 150, 380, 24),
    look("channel", 580, 220, 380, 24),
    look("oldwater", 14, 153, 270, 18),
    look("oldwater", 472, 46, 16, 40),
    look("oldwater", 676, 153, 234, 18),
    water(0, 157, 384, 10, "east", running("ch04_core_settlement_open")),
    water(475, 46, 10, 82, "south", running("ch04_core_farm_open")),
    water(576, 157, 384, 10, "west", running("ch04_core_city_open")),
    water(576, 229, 384, 6, "east", running("ch04_core_return_half")),
    water(576, 224, 384, 16, "east", running("ch04_core_return_full")),
    ...ownNode(190, "ch04_core_settlement_open"),
    ...ownNode(520, "ch04_core_farm_open"),
    // The city has none yet: it lives on what comes back, and shut off it falls dry.
    ...gauge(760, [0.4, { hideWhenFlag: STARTED }], [0.4, running("ch04_core_city_fed")], [0.2, running("ch04_core_city_open", { hideWhenFlag: "ch04_core_city_fed" })]),
    look("basin", 380, 124, 200, 140),
    look("basinWater", 380, 124, 200, 140, { depth: 1, hideWhenFlag: STARTED }),
    look("basinWater", 380, 124, 200, 140, { depth: 3, ...running("ch04_core_rising") }),
    look("basinWater", 380, 124, 200, 140, { depth: 2, ...running("ch04_core_level", { hideWhenFlag: STILL }) }),
    look("basinWater", 380, 124, 200, 140, { depth: 1, ...running("ch04_core_falling") }),
    look("basinWater", 380, 124, 200, 140, { depth: 1, showWhenFlag: STILL }),
    // It turns fast while the pool gains, slowly while it does not.
    look("startRing", 426, 134, 108, 108, { hideWhenFlag: STARTED }),
    look("startRing", 426, 134, 108, 108, { turning: 2.4, ...running("ch04_core_rising") }),
    look("startRing", 426, 134, 108, 108, { turning: 0.7, ...running("ch04_core_level", { hideWhenFlag: STILL }) }),
    look("startRing", 426, 134, 108, 108, { turning: 0.7, ...running("ch04_core_falling") }),
    look("startRing", 426, 134, 108, 108, { showWhenFlag: STILL }),
    name("启动环", 480, 192),
    // What the repairers bring in once nothing locks them out any more.
    look("carriedGoods", 60, 206, 96, 40, { showWhenFlag: STOPPED }),
    look("carriedGoods", 262, 410, 70, 40, { showWhenFlag: STOPPED }),
  ],
  waterways: {
    near: { x: 14, y: 60, w: 896, h: 420 },
    paths: [
      // Asleep: water stands in every channel, and none of it goes anywhere.
      { points: [[8, 162], [284, 162]], end: "still", hideWhenFlag: STARTED },
      { points: [[480, 50], [480, 88]], end: "still", hideWhenFlag: STARTED },
      { points: [[952, 162], [676, 162]], end: "still", hideWhenFlag: STARTED },
      // Started, all of it goes to the middle. A place let go keeps its own, or has none.
      { points: [[8, 162], [440, 162]], end: "swirls", strength: "uneven", ...running("ch04_core_settlement_open") },
      { points: [[284, 162], [8, 162]], end: "flows", showWhenFlag: STARTED, hideWhenFlag: "ch04_core_settlement_open" },
      { points: [[480, 50], [480, 150]], end: "swirls", strength: "uneven", ...running("ch04_core_farm_open") },
      { points: [[480, 88], [480, 50]], end: "flows", showWhenFlag: STARTED, hideWhenFlag: "ch04_core_farm_open" },
      { points: [[952, 162], [520, 162]], end: "swirls", strength: "uneven", ...running("ch04_core_city_open", { hideWhenFlag: "ch04_core_city_fed" }) },
      { points: [[952, 162], [560, 162], [560, 232], [952, 232]], end: "flows", ...running("ch04_core_city_fed") },
      { points: [[952, 162], [676, 162]], end: "broken", strength: "weak", showWhenFlag: STARTED, hideWhenFlag: "ch04_core_city_open" },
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
    { id: "east-gate", kind: "gate", x: 910, y: 260, w: 14, h: 80, openWhenFlag: TALKED },
    wall("wall-east-south", 910, 340, 14, 140),
    wall("pool", 380, 124, 200, 140, { look: "none" }),
    wall("console", 436, 268, 88, 18, { look: "controlDesk" }),
    wall("record-desk", 120, 422, 104, 30, { look: "workbench" }),
  ],
  markers: [
    { id: "CH04-A04-CONSOLE", kind: "clue", x: 480, y: 294, label: "控制台", labelBelow: true },
    { id: "CH04-A04-THERON-WAITS", kind: "npc", x: 536, y: 296, label: "瑟恩", clothes: "founder", hideWhenFlag: STOPPED },
    { id: "CH04-A04-THERON", kind: "npc", x: 536, y: 296, label: "瑟恩", clothes: "founder", showWhenFlag: STOPPED, hideWhenFlag: STILL },
    { id: "CH04-A04-THERON-AFTER", kind: "npc", x: 536, y: 296, label: "瑟恩", clothes: "founder", showWhenFlag: STILL },
    { id: "CH04-A04-VAYNE", kind: "npc", x: 412, y: 300, label: "维恩", clothes: "scholar" },
    { id: "CH04-A04-SETTLEMENT", kind: "puzzle", look: "sluice", x: 290, y: 162, label: "聚落的闸门" },
    { id: "CH04-A04-FARM", kind: "puzzle", look: "sluice", x: 480, y: 96, label: "农地的闸门" },
    { id: "CH04-A04-CITY", kind: "puzzle", look: "sluice", x: 670, y: 162, label: "城市的闸门" },
    { id: "CH04-A04-RETURN", kind: "puzzle", look: "valve", x: 670, y: 232, label: "回水闸" },
    { id: "CH04-A04-RESET", kind: "puzzle", look: "reset", x: 340, y: 250, label: "复位石盘" },
    { id: "CH04-A04-RECORD", kind: "clue", x: 172, y: 412, label: "瑟恩的修复记录" },
    { id: "CH04-A04-CARRIER-A", kind: "npc", x: 172, y: 234, label: "", clothes: "repairer", showWhenFlag: STOPPED },
    { id: "CH04-A04-CARRIER-B", kind: "npc", x: 350, y: 436, label: "", clothes: "repairer", showWhenFlag: STOPPED },
    { id: "CH04-A04-EXIT-WEST", kind: "exit", facing: "west", x: 16, y: 300, label: "外围维护区" },
    { id: "CH04-A04-EXIT-SOUTH", kind: "exit", facing: "south", x: 480, y: 524, label: "守护室" },
    { id: "CH04-A04-EXIT-EAST", kind: "exit", x: 924, y: 300, label: "源流汇合之地" },
  ],
  closedWays: [
    { id: "CH04-A04-DOOR-SOUTH", trigger: { x: 430, y: 444, w: 100, h: 36 }, flag: SEEN, text: "先看看控制台上的方案。" },
    {
      id: "CH04-A04-DOOR-EAST",
      trigger: { x: 874, y: 250, w: 36, h: 100 },
      first: [{ flag: STOPPED, text: "门锁着，守卫不让任何人过去。" }, { flag: STILL, text: "不能就这样走开。先停下核心。" }],
      flag: TALKED,
      text: "先和瑟恩谈谈。",
    },
  ],
  exits: [
    { id: "CH04-A04-EXIT-WEST", markerId: "CH04-A04-EXIT-WEST", trigger: { x: 0, y: 260, w: 16, h: 80 }, onReach: { transition: { areaId: "CH04-A03", position: { x: 934, y: 300 }, facing: "west" } } },
    {
      id: "CH04-A04-EXIT-SOUTH",
      markerId: "CH04-A04-EXIT-SOUTH",
      trigger: { x: 440, y: 516, w: 80, h: 24 },
      requiresFlags: [SEEN],
      onReach: { stage: "ch04_guardian", objectiveId: "CH04-OBJ-GUARDIAN", transition: { areaId: "CH04-A05", position: { x: 480, y: 34 }, facing: "south" } },
    },
    {
      id: "CH04-A04-EXIT-EAST",
      markerId: "CH04-A04-EXIT-EAST",
      trigger: { x: 944, y: 260, w: 16, h: 80 },
      requiresFlags: [TALKED],
      onReach: { stage: "ch04_confluence", objectiveId: "CH04-OBJ-CONFLUENCE", transition: { areaId: "CH04-A06", position: { x: 26, y: 360 }, facing: "east" } },
    },
  ],
};
