/**
 * @module data/areas/ch02-a02-post-canyon
 * Responsibility: layout of chapter 2 area CH02-A02, the post station and the closed observation facility in the canyon.
 * Owns state: none (static content).
 * Public API: AREA_CH02_A02
 * Depends on: none
 *
 * Design: design/03-level-design/chapter-02/chapter-02-master-v1.0.md sections 2 and 4. Drawn by the program
 * (render/land-looks, render/ruins-layer) until there is a picture. The road runs east through the canyon. Water comes
 * out of the rock in the west, passes the source core and four turning stones and, once they are joined, opens the
 * facility, whose record the player reads with 维恩 before going on.
 */
const look = (name, x, y, w, h, more = {}) => ({ kind: name, x, y, w, h, label: "", ...more });
const water = (x, y, w, h, showWhenFlag, more = {}) => ({ kind: "water", x, y, w, h, label: "", ...(showWhenFlag ? { showWhenFlag } : {}), ...more });
const name = (label, x, y) => ({ kind: "label", look: "none", x, y, w: 0, h: 0, label });
const OPEN = "ch02_facility_open";

export const AREA_CH02_A02 = {
  id: "CH02-A02",
  order: "A02",
  name: "驿站峡谷",
  width: 960,
  height: 540,
  ground: "land",
  backdrop: "scene.post-canyon",
  mapRoad: [[0, 402], [960, 402]],
  decor: [
    look("road", 0, 390, 960, 24),
    look("ruinfloor", 656, 106, 188, 208),
    look("channel", 270, 168, 102, 24),
    look("channel", 428, 168, 64, 24),
    look("channel", 388, 208, 24, 64),
    look("channel", 508, 208, 24, 64),
    look("channel", 428, 288, 64, 24),
    look("channel", 548, 288, 124, 24),
    // What the old water has left where it used to run.
    look("oldwater", 384, 208, 32, 64),
    look("oldwater", 428, 284, 64, 32),
    look("oldwater", 548, 284, 92, 32),
    look("basin", 672, 266, 50, 48),
    water(270, 176, 102, 8),
    water(396, 208, 8, 64, "ch02_canyon_a_down"),
    water(428, 296, 64, 8, "ch02_canyon_c_on"),
    water(548, 296, 124, 8, "ch02_canyon_solved", { appearFrom: "west", appearMs: 900 }),
    look("puddle", 374, 128, 52, 22, { showWhenFlag: "ch02_canyon_a_up" }),
    look("puddle", 318, 289, 52, 22, { showWhenFlag: "ch02_canyon_c_back" }),
    look("basinWater", 672, 266, 50, 48, { depth: 3, showWhenFlag: "ch02_canyon_solved", appearMs: 500, appearDelayMs: 900 }),
    name("驿站", 130, 60),
    name("观察设施", 750, 64),
  ],
  obstacles: [
    { id: "cliff-north", kind: "cliff", x: 0, y: 0, w: 960, h: 56 },
    { id: "cliff-south", kind: "cliff", x: 0, y: 476, w: 960, h: 64 },
    { id: "station", kind: "house", x: 60, y: 86, w: 140, h: 88 },
    { id: "spring-rock", kind: "cliff", x: 232, y: 140, w: 38, h: 78 },
    ...[["a", 372, 152], ["b", 492, 152], ["c", 372, 272], ["d", 492, 272]].map(([id, x, y]) => ({ id: `canyon-stone-${id}`, kind: "ruin", look: "none", x, y, w: 56, h: 56 })),
    { id: "facility-north", kind: "ruin", x: 640, y: 90, w: 220, h: 16 },
    { id: "facility-west", kind: "ruin", x: 640, y: 106, w: 16, h: 224 },
    { id: "facility-east", kind: "ruin", x: 844, y: 106, w: 16, h: 224 },
    { id: "facility-south-west", kind: "ruin", x: 656, y: 314, w: 84, h: 16 },
    { id: "facility-south-east", kind: "ruin", x: 784, y: 314, w: 60, h: 16 },
    { id: "facility-gate", kind: "gate", x: 740, y: 314, w: 44, h: 16, openWhenFlag: OPEN },
    { id: "facility-basin", kind: "ruin", look: "none", x: 672, y: 266, w: 50, h: 48 },
    { id: "facility-record", kind: "notice", x: 716, y: 106, w: 68, h: 26 },
    { id: "tree-01", kind: "tree", x: 96, y: 280, w: 40, h: 40 },
    { id: "tree-02", kind: "tree", x: 896, y: 300, w: 40, h: 40 },
  ],
  waterways: {
    near: { x: 200, y: 56, w: 460, h: 340 },
    paths: [
      // It runs to the first stone that is not joined, and stands there.
      { points: [[270, 180], [372, 180]], end: "still", hideWhenFlag: "ch02_canyon_a_wet" },
      { points: [[270, 180], [400, 180], [400, 272]], end: "still", showWhenFlag: "ch02_canyon_a_down", hideWhenFlag: "ch02_canyon_c_wet" },
      // Turned the wrong way, the stone lets it run off.
      { points: [[270, 180], [400, 180], [400, 142]], end: "broken", showWhenFlag: "ch02_canyon_a_up" },
      { points: [[270, 180], [400, 180], [400, 300], [346, 300]], end: "broken", showWhenFlag: "ch02_canyon_c_back" },
      { points: [[270, 180], [400, 180], [400, 300], [492, 300]], end: "still", showWhenFlag: "ch02_canyon_c_on", hideWhenFlag: "ch02_canyon_solved" },
      { points: [[270, 180], [400, 180], [400, 300], [660, 300]], end: "flows", showWhenFlag: "ch02_canyon_solved" },
    ],
  },
  markers: [
    { id: "CH02-A02-CORE", kind: "core", x: 290, y: 198, label: "源流核心" },
    { id: "CH02-A02-STONE-A", kind: "puzzle", look: "elbow", x: 400, y: 180, label: "石槽一", wetWhenFlag: "ch02_canyon_a_wet" },
    { id: "CH02-A02-STONE-B", kind: "puzzle", look: "elbow", x: 520, y: 180, label: "石槽二" },
    { id: "CH02-A02-STONE-C", kind: "puzzle", look: "elbow", x: 400, y: 300, label: "石槽三", wetWhenFlag: "ch02_canyon_c_wet" },
    { id: "CH02-A02-STONE-D", kind: "puzzle", look: "straight", x: 520, y: 300, label: "石槽四", wetWhenFlag: "ch02_canyon_solved" },
    { id: "CH02-A02-RESET", kind: "puzzle", look: "reset", x: 600, y: 226, label: "复位石盘" },
    { id: "CH02-A02-VAYNE", kind: "npc", x: 700, y: 362, label: "维恩", clothes: "scholar", hideWhenFlag: OPEN },
    { id: "CH02-A02-VAYNE-INSIDE", kind: "npc", x: 780, y: 160, label: "维恩", clothes: "scholar", showWhenFlag: OPEN },
    { id: "CH02-A02-RECORD", kind: "clue", x: 130, y: 188, label: "商旅旧记录", labelBelow: true },
    { id: "CH02-A02-EXIT-WEST", kind: "exit", x: 16, y: 402, label: "旧商路" },
    { id: "CH02-A02-EXIT-EAST", kind: "exit", x: 944, y: 402, label: "古代城市" },
  ],
  exits: [
    { id: "CH02-A02-EXIT-WEST", markerId: "CH02-A02-EXIT-WEST", trigger: { x: 0, y: 372, w: 16, h: 60 }, onReach: { transition: { areaId: "CH02-A01", position: { x: 912, y: 300 }, facing: "west" } } },
    {
      id: "CH02-A02-EXIT-EAST",
      markerId: "CH02-A02-EXIT-EAST",
      trigger: { x: 928, y: 372, w: 32, h: 60 },
      requiresFlags: [OPEN, "ch02_vayne_joined"],
      refusalHints: [
        { flag: OPEN, text: "设施还关着。先弄清水断在哪里。" },
        { flag: "ch02_vayne_joined", text: "先进设施，和维恩看看记录。" },
      ],
      onReach: { stage: "ch02_outskirts", objectiveId: "CH02-OBJ-CITY", transition: { areaId: "CH02-A03", position: { x: 30, y: 402 }, facing: "east" } },
    },
  ],
};
