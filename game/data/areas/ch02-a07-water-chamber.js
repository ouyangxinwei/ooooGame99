/**
 * @module data/areas/ch02-a07-water-chamber
 * Responsibility: layout of chapter 2 area CH02-A07, the great water chamber.
 * Owns state: none (static content).
 * Public API: AREA_CH02_A07
 * Depends on: none
 *
 * Design: design/03-level-design/chapter-02/chapter-02-master-v1.0.md sections 2, 4 and 6.3. Drawn by the program
 * (render/ruins-layer, render/puzzle-layer) until there is a picture. Two pools share one level. Low, the way over the
 * floor of the first one lies dry; high, the planks in the second one float. The water comes in from the corridor in the
 * west and runs on to the hall in the east. On the far side a door leads straight up to the living quarter.
 */
const CROSSED = "ch02_chamber_crossed";
const SHORTCUT = "ch02_shortcut_open";
const LEVELS = ["low", "mid", "high"];
const look = (name, x, y, w, h, more = {}) => ({ kind: name, x, y, w, h, label: "", ...more });
const wall = (id, x, y, w, h, more = {}) => ({ id, kind: "ruin", x, y, w, h, ...more });
const pool = (x, more = {}) => LEVELS.map((level, index) => look("poolWater", x, 60, 140, 420, { depth: index + 1, showWhenFlag: `ch02_level_${level}`, ...(level === "low" ? more : {}) }));

export const AREA_CH02_A07 = {
  id: "CH02-A07",
  order: "A07",
  name: "蓄水室",
  width: 960,
  height: 540,
  ground: "ruins",
  backdrop: "scene.water-chamber",
  mapRoad: [[0, 280], [960, 280]],
  decor: [
    look("ruinfloor", 0, 60, 300, 420),
    look("ruinfloor", 440, 60, 160, 420),
    look("ruinfloor", 740, 60, 170, 420),
    look("walkway", 0, 266, 300, 28),
    look("walkway", 740, 266, 220, 28),
    // Where the water comes in from the corridor, and where it goes on to the hall.
    look("channel", 0, 100, 300, 24),
    look("water", 0, 108, 300, 8, { flow: "east" }),
    look("channel", 740, 416, 220, 24),
    look("water", 740, 424, 220, 8, { flow: "east" }),
    look("pool", 300, 60, 140, 420),
    look("pool", 600, 60, 140, 420),
    look("walkway", 300, 300, 140, 40),
    ...pool(300, { lane: [300, 40] }),
    look("planksDown", 600, 200, 140, 40, { hideWhenFlag: "ch02_level_high" }),
    ...pool(600),
    look("planks", 600, 200, 140, 40, { showWhenFlag: "ch02_level_high", appearMs: 400 }),
    look("stairs", 284, 300, 16, 40),
    look("stairs", 440, 300, 16, 40),
    look("landing", 588, 200, 12, 40),
    look("landing", 740, 200, 12, 40),
  ],
  waterways: {
    near: { x: 0, y: 46, w: 960, h: 448 },
    paths: [
      { points: [[4, 112], [370, 112], [370, 400], [670, 400], [670, 428], [956, 428]], end: "flows" },
    ],
  },
  obstacles: [
    wall("wall-north-west", 0, 46, 836, 14),
    wall("wall-north-east", 892, 46, 68, 14),
    { id: "service-door", kind: "gate", x: 836, y: 46, w: 56, h: 14, openWhenFlag: SHORTCUT },
    wall("service-west", 822, 0, 14, 46),
    wall("service-east", 892, 0, 14, 46),
    wall("wall-south", 0, 480, 960, 14),
    wall("pool-west-north", 300, 60, 140, 240, { look: "none" }),
    wall("pool-west-south", 300, 340, 140, 140, { look: "none" }),
    wall("pool-west-way", 300, 300, 140, 40, { look: "none", openWhenFlag: "ch02_level_low" }),
    wall("pool-east-north", 600, 60, 140, 140, { look: "none" }),
    wall("pool-east-south", 600, 240, 140, 240, { look: "none" }),
    wall("pool-east-way", 600, 200, 140, 40, { look: "none", openWhenFlag: "ch02_level_high" }),
    wall("wall-east-north", 910, 60, 14, 180),
    wall("wall-east-south", 910, 320, 14, 160),
    { id: "hall-gate", kind: "gate", x: 910, y: 240, w: 14, h: 80, openWhenFlag: CROSSED },
  ],
  markers: [
    { id: "CH02-A07-WHEEL-WEST", kind: "puzzle", look: "wheel", x: 270, y: 356, label: "西岸水轮" },
    { id: "CH02-A07-WHEEL-EAST", kind: "puzzle", look: "wheel", x: 470, y: 356, label: "对岸水轮" },
    { id: "CH02-A07-RESET", kind: "puzzle", look: "reset", x: 170, y: 220, label: "复位石盘" },
    { id: "CH02-A07-CRANK", kind: "lever", x: 892, y: 226, label: "大厅闸门的绞盘" },
    { id: "CH02-A07-LATCH", kind: "lever", x: 820, y: 76, label: "检修门的门闩", labelBelow: true },
    { id: "CH02-A07-EXIT-WEST", kind: "exit", facing: "west", x: 16, y: 280, label: "输水廊道" },
    { id: "CH02-A07-EXIT-NORTH", kind: "exit", facing: "north", x: 864, y: 16, label: "生活区", labelBelow: true, showWhenFlag: SHORTCUT },
    { id: "CH02-A07-EXIT-EAST", kind: "exit", x: 944, y: 280, label: "守卫大厅" },
  ],
  exits: [
    { id: "CH02-A07-EXIT-WEST", markerId: "CH02-A07-EXIT-WEST", trigger: { x: 0, y: 60, w: 16, h: 420 }, onReach: { transition: { areaId: "CH02-A06", position: { x: 934, y: 280 }, facing: "west" } } },
    { id: "CH02-A07-EXIT-NORTH", markerId: "CH02-A07-EXIT-NORTH", trigger: { x: 836, y: 0, w: 56, h: 24 }, requiresFlags: [SHORTCUT], onReach: { transition: { areaId: "CH02-A04", position: { x: 908, y: 244 }, facing: "south" } } },
    {
      id: "CH02-A07-EXIT-EAST",
      markerId: "CH02-A07-EXIT-EAST",
      trigger: { x: 936, y: 240, w: 24, h: 80 },
      requiresFlags: [CROSSED],
      onReach: { stage: "ch02_hall", objectiveId: "CH02-OBJ-HALL", transition: { areaId: "CH02-A08", position: { x: 30, y: 280 }, facing: "east" } },
    },
  ],
};
