/**
 * @module data/areas/ch02-a06-water-corridor
 * Responsibility: layout of chapter 2 area CH02-A06, the first hall below the living quarter.
 * Owns state: none (static content).
 * Public API: AREA_CH02_A06
 * Depends on: none
 *
 * Design: design/03-level-design/chapter-02/chapter-02-master-v1.0.md sections 2, 4, 5 and 6.2. Drawn by the program
 * (render/ruins-layer, render/puzzle-layer) until there is a picture. West: the dry channel of the fight. East: water
 * comes from the north to the dividing gate; one trough leads up to the old well, the other on to the chamber, and out of
 * that one a side way leaks. A keepers' room lies hidden in the south.
 */
const FOUGHT = "ch02_corridor_fight_done";
const SOLVED = "ch02_split_solved";
const FOUND = "ch02_keepers_room_found";
const look = (name, x, y, w, h, more = {}) => ({ kind: name, x, y, w, h, label: "", ...more });
const water = (x, y, w, h, showWhenFlag, more = {}) => look("water", x, y, w, h, { flow: w > h ? "east" : "south", ...(showWhenFlag ? { showWhenFlag } : {}), ...more });
const name = (label, x, y, more = {}) => ({ kind: "label", look: "none", x, y, w: 0, h: 0, label, ...more });
const wall = (id, x, y, w, h, more = {}) => ({ id, kind: "ruin", x, y, w, h, ...more });

export const AREA_CH02_A06 = {
  id: "CH02-A06",
  order: "A06",
  name: "输水廊道",
  width: 960,
  height: 540,
  ground: "ruins",
  backdrop: "scene.water-corridor",
  mapRoad: [[0, 280], [960, 280]],
  decor: [
    look("ruinfloor", 0, 60, 470, 420),
    look("ruinfloor", 484, 60, 426, 420),
    look("walkway", 0, 266, 250, 28),
    look("walkway", 294, 266, 666, 28),
    // West: water stands ready behind the valve. Combat design section 4.1.
    look("basin", 238, 72, 68, 58),
    look("basinWater", 238, 72, 68, 58, { depth: 3 }),
    look("channel", 250, 130, 44, 300),
    // East: from the north to the gate, and from there both ways.
    look("channel", 688, 0, 24, 188),
    look("channel", 562, 188, 276, 24),
    look("channel", 768, 212, 24, 54),
    look("channel", 768, 294, 24, 72),
    look("oldwater", 768, 296, 24, 66),
    look("basin", 496, 166, 66, 68),
    look("basin", 838, 166, 66, 68),
    water(696, 0, 8, 200),
    water(554, 198, 138, 4, "ch02_split_well_1", { flow: "west" }),
    water(554, 196, 138, 8, "ch02_split_well_2", { flow: "west" }),
    water(554, 194, 138, 12, "ch02_split_well_3", { flow: "west" }),
    water(708, 198, 72, 4, "ch02_split_deep_1"),
    water(708, 196, 72, 8, "ch02_split_deep_2"),
    water(708, 194, 72, 12, "ch02_split_deep_3"),
    water(780, 198, 66, 4, "ch02_split_deep_net_1"),
    water(780, 196, 66, 8, "ch02_split_deep_net_2"),
    water(780, 194, 66, 12, "ch02_split_deep_net_3"),
    look("basinWater", 496, 166, 66, 68, { depth: 1, showWhenFlag: "ch02_split_well_1" }),
    look("basinWater", 496, 166, 66, 68, { depth: 3, showWhenFlag: "ch02_split_well_enough", appearMs: 500 }),
    look("basinWater", 838, 166, 66, 68, { depth: 1, showWhenFlag: "ch02_split_deep_net_1" }),
    look("basinWater", 838, 166, 66, 68, { depth: 3, showWhenFlag: "ch02_split_deep_enough", appearMs: 500 }),
    water(777, 206, 6, 60, "ch02_split_leaks"),
    water(777, 294, 6, 64, "ch02_split_leaks"),
    look("puddle", 750, 348, 60, 26, { showWhenFlag: "ch02_split_leaks" }),
    // The keepers' room and the drip that gives it away.
    look("ruinfloor", 500, 386, 140, 94),
    look("board", 516, 392, 44, 20, { showWhenFlag: FOUND }),
    look("puddle", 568, 356, 24, 10, { hideWhenFlag: FOUND }),
    name("通向旧井", 529, 150),
    name("通向蓄水室", 871, 150),
  ],
  waterways: {
    near: { x: 484, y: 60, w: 426, h: 330 },
    paths: [
      { points: [[700, 4], [700, 200], [566, 200]], end: "flows" },
      { points: [[700, 200], [780, 200], [780, 360]], end: "broken", showWhenFlag: "ch02_split_leaks" },
      { points: [[700, 200], [834, 200]], end: "still", hideWhenFlag: "ch02_split_deep_enough" },
      { points: [[700, 200], [834, 200]], end: "flows", showWhenFlag: "ch02_split_deep_enough" },
    ],
  },
  obstacles: [
    wall("wall-north", 0, 46, 960, 14),
    wall("wall-south", 0, 480, 960, 14),
    wall("divide-north", 470, 60, 14, 180),
    wall("divide-south", 470, 320, 14, 160),
    { id: "divide-gate", kind: "gate", x: 470, y: 240, w: 14, h: 80, openWhenFlag: FOUGHT },
    wall("fight-basin", 238, 72, 68, 58, { look: "none" }),
    wall("basin-well", 496, 166, 66, 68, { look: "none" }),
    wall("basin-deep", 838, 166, 66, 68, { look: "none" }),
    wall("wall-east-north", 910, 60, 14, 180),
    wall("wall-east-south", 910, 320, 14, 160),
    { id: "east-gate", kind: "gate", x: 910, y: 240, w: 14, h: 80, openWhenFlag: "ch02_corridor_open" },
    // The hidden room: closed all round until the stone in its wall gives way.
    wall("room-north-west", 484, 372, 76, 14),
    wall("room-north-east", 600, 372, 54, 14),
    wall("room-east", 640, 386, 14, 94),
    wall("room-entrance", 560, 372, 40, 14, { cover: true, openWhenFlag: FOUND }),
    // The sign of the waterway's keepers, as in chapter 1, on the wall beside it.
    wall("room-mark", 530, 373, 18, 12, { look: "keepersMark" }),
    wall("room-cover", 484, 386, 156, 94, { cover: true, openWhenFlag: FOUND }),
  ],
  reservedSpaces: [{ id: "CH02-A06-ENCOUNTER-SPACE", x: 90, y: 130, w: 380, h: 350 }],
  markers: [
    { id: "CH02-A06-VALVE", kind: "lever", x: 228, y: 250, label: "阀门" },
    { id: "CH02-A06-GATE", kind: "puzzle", look: "splitter", x: 700, y: 200, label: "分水闸" },
    { id: "CH02-A06-BOARD", kind: "puzzle", look: "board", x: 780, y: 214, label: "旁路的挡板" },
    { id: "CH02-A06-RESET", kind: "puzzle", look: "reset", x: 700, y: 336, label: "复位石盘" },
    { id: "CH02-A06-VAYNE", kind: "npc", x: 548, y: 312, label: "维恩", clothes: "scholar", showWhenFlag: FOUGHT },
    { id: "CH02-A06-DRIP", kind: "clue", x: 580, y: 362, label: "滴水的墙脚", hideWhenFlag: FOUND },
    { id: "CH02-A06-NOTES", kind: "clue", x: 538, y: 418, label: "维护记录", labelBelow: true, showWhenFlag: FOUND },
    { id: "CH02-A06-EXIT-WEST", kind: "exit", facing: "west", x: 16, y: 280, label: "生活区" },
    { id: "CH02-A06-EXIT-EAST", kind: "exit", x: 944, y: 280, label: "蓄水室" },
  ],
  exits: [
    { id: "CH02-A06-EXIT-WEST", markerId: "CH02-A06-EXIT-WEST", trigger: { x: 0, y: 60, w: 16, h: 420 }, onReach: { transition: { areaId: "CH02-A04", position: { x: 326, y: 528 }, facing: "south" } } },
    {
      id: "CH02-A06-EXIT-EAST",
      markerId: "CH02-A06-EXIT-EAST",
      trigger: { x: 936, y: 240, w: 24, h: 80 },
      requiresFlags: ["ch02_corridor_open"],
      onReach: { stage: "ch02_chamber", objectiveId: "CH02-OBJ-CHAMBER", transition: { areaId: "CH02-A07", position: { x: 30, y: 280 }, facing: "east" } },
    },
  ],
};
