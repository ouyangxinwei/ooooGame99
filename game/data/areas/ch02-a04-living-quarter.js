/**
 * @module data/areas/ch02-a04-living-quarter
 * Responsibility: layout of chapter 2 area CH02-A04, the square where people live around an almost dry well.
 * Owns state: none (static content).
 * Public API: AREA_CH02_A04
 * Depends on: none
 *
 * Design: design/03-level-design/chapter-02/chapter-02-master-v1.0.md sections 2, 3 and 6.5. Drawn by the program
 * (render/land-looks, render/ruins-layer) until there is a picture. The player comes twice: first everything is dry;
 * after the station in the north was started, water runs down the makeshift ditch to the well and the field.
 */
const RUNNING = "ch02_station_running";
const DOWN = "ch02_shaft_open";
const SHORTCUT = "ch02_shortcut_open";
const DIVIDED = "ch02_corridor_open";
const stone = (id, x, y, w, h) => ({ id, kind: "block", x, y, w, h });
const look = (name, x, y, w, h, more = {}) => ({ kind: name, x, y, w, h, label: "", ...more });
const name = (label, x, y, more = {}) => ({ kind: "label", look: "none", x, y, w: 0, h: 0, label, ...more });
const flowing = (x, y, w, h) => look("water", x, y, w, h, { showWhenFlag: RUNNING });

export const AREA_CH02_A04 = {
  id: "CH02-A04",
  order: "A04",
  name: "生活区",
  width: 960,
  height: 540,
  ground: "land",
  backdrop: "scene.living-quarter",
  mapRoad: [[0, 300], [620, 300], [620, 0]],
  decor: [
    look("road", 0, 288, 330, 24),
    look("road", 608, 0, 24, 180),
    look("ruinfloor", 330, 180, 320, 200),
    // The ditch people dug themselves: from the north to the well and the field.
    look("channel", 548, 0, 20, 420),
    look("channel", 504, 252, 44, 18),
    look("channel", 548, 420, 152, 20),
    flowing(554, 0, 8, 422),
    flowing(504, 257, 50, 8),
    flowing(554, 426, 146, 8),
    look("damp", 568, 440, 132, 8, { showWhenFlag: RUNNING }),
    look("landing", 544, 286, 28, 28),
    // What the corridor below sends up to the old well once the water there is divided.
    look("channel", 471, 290, 10, 84, { showWhenFlag: DIVIDED }),
    look("water", 474, 290, 4, 84, { showWhenFlag: DIVIDED, flow: "north" }),
    look("stairs", 312, 440, 28, 32),
    look("stairs", 892, 188, 32, 36),
    look("farmland", 700, 396, 210, 104, { hideWhenFlag: RUNNING }),
    look("farmlandGreen", 700, 396, 210, 104, { showWhenFlag: RUNNING }),
    look("wellRing", 448, 234, 56, 56, { hideWhenFlag: RUNNING }),
    look("wellRingFull", 448, 234, 56, 56, { showWhenFlag: RUNNING }),
    name("快见底的井", 476, 214, { hideWhenFlag: RUNNING }),
    name("井", 476, 214, { showWhenFlag: RUNNING }),
    name("菜地", 805, 378),
    name("检修门", 908, 242, { hideWhenFlag: SHORTCUT }),
  ],
  obstacles: [
    { id: "house-north-west", kind: "house", x: 70, y: 70, w: 130, h: 88 },
    { id: "house-north", kind: "house", x: 260, y: 40, w: 130, h: 88 },
    { id: "house-north-east", kind: "house", x: 760, y: 70, w: 130, h: 88 },
    { id: "house-south-west", kind: "house", x: 60, y: 392, w: 130, h: 88 },
    { id: "well", kind: "ruin", look: "none", x: 448, y: 234, w: 56, h: 56 },
    { id: "stall", kind: "stall", x: 690, y: 236, w: 76, h: 34 },
    // The shaft: a stone frame round its cover; one walks in from the south.
    stone("shaft-west", 300, 432, 12, 40),
    stone("shaft-east", 340, 432, 12, 40),
    stone("shaft-north", 312, 432, 28, 8),
    { id: "shaft-cover", kind: "gate", x: 312, y: 460, w: 28, h: 12, openWhenFlag: DOWN },
    // The way straight up from the water chamber, barred from below.
    stone("service-west", 880, 180, 12, 44),
    stone("service-east", 924, 180, 12, 44),
    stone("service-north", 892, 180, 32, 8),
    { id: "service-door", kind: "gate", x: 892, y: 188, w: 32, h: 36, openWhenFlag: SHORTCUT },
  ],
  markers: [
    { id: "CH02-A04-KEEPER", kind: "npc", x: 430, y: 316, label: "看井的人", clothes: "keeper", hideWhenFlag: "ch02_well_talked" },
    // The same person on the same spot: after the first talk with something to ask, then with thanks.
    { id: "CH02-A04-KEEPER-ASKS", kind: "npc", x: 430, y: 316, label: "看井的人", clothes: "keeper", showWhenFlag: "ch02_well_talked", hideWhenFlag: "ch02_pool_open" },
    { id: "CH02-A04-KEEPER-THANKS", kind: "npc", x: 430, y: 316, label: "看井的人", clothes: "keeper", showWhenFlag: "ch02_pool_open" },
    { id: "CH02-A04-MERCHANT", kind: "npc", x: 728, y: 292, label: "换货的人", clothes: "trader" },
    { id: "CH02-A04-RESIDENT", kind: "npc", x: 790, y: 358, label: "居民", clothes: "plain" },
    { id: "CH02-A04-VAYNE", kind: "npc", x: 600, y: 356, label: "维恩", clothes: "scholar" },
    { id: "CH02-A04-SHAFT", kind: "clue", x: 326, y: 480, label: "检修井", labelBelow: true },
    { id: "CH02-A04-EXIT-DOWN", kind: "exit", facing: "north", x: 326, y: 456, label: "", showWhenFlag: DOWN },
    { id: "CH02-A04-EXIT-SERVICE", kind: "exit", facing: "north", x: 908, y: 206, label: "蓄水室", labelBelow: true, showWhenFlag: SHORTCUT },
    { id: "CH02-A04-LETTER", kind: "clue", x: 660, y: 300, label: "伊芙的信", showWhenFlag: RUNNING, labelBelow: true },
    { id: "CH02-A04-EXIT-WEST", kind: "exit", x: 16, y: 300, label: "城市外围" },
    { id: "CH02-A04-EXIT-NORTH", kind: "exit", facing: "north", x: 620, y: 16, label: "调节分站", labelBelow: true },
  ],
  exits: [
    { id: "CH02-A04-EXIT-WEST", markerId: "CH02-A04-EXIT-WEST", trigger: { x: 0, y: 270, w: 16, h: 60 }, onReach: { transition: { areaId: "CH02-A03", position: { x: 912, y: 402 }, facing: "west" } } },
    {
      id: "CH02-A04-EXIT-NORTH",
      markerId: "CH02-A04-EXIT-NORTH",
      trigger: { x: 596, y: 0, w: 48, h: 16 },
      requiresFlags: ["ch02_well_talked"],
      refusalHints: [{ flag: "ch02_well_talked", text: "先和看井的人谈谈。" }],
      onReach: { stage: "ch02_station", objectiveId: "CH02-OBJ-STATION", transition: { areaId: "CH02-A05", position: { x: 620, y: 500 }, facing: "north" } },
    },
    {
      id: "CH02-A04-EXIT-DOWN",
      markerId: "CH02-A04-EXIT-DOWN",
      trigger: { x: 312, y: 440, w: 28, h: 16 },
      requiresFlags: [DOWN],
      onReach: { stage: "ch02_corridor", objectiveId: "CH02-OBJ-CORRIDOR", transition: { areaId: "CH02-A06", position: { x: 34, y: 280 }, facing: "east" } },
    },
    { id: "CH02-A04-EXIT-SERVICE", markerId: "CH02-A04-EXIT-SERVICE", trigger: { x: 892, y: 188, w: 32, h: 16 }, requiresFlags: [SHORTCUT], onReach: { transition: { areaId: "CH02-A07", position: { x: 864, y: 84 }, facing: "south" } } },
  ],
};
