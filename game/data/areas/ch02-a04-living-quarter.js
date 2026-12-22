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
    look("farmland", 700, 396, 210, 104, { hideWhenFlag: RUNNING }),
    look("farmlandGreen", 700, 396, 210, 104, { showWhenFlag: RUNNING }),
    look("wellRing", 448, 234, 56, 56, { hideWhenFlag: RUNNING }),
    look("wellRingFull", 448, 234, 56, 56, { showWhenFlag: RUNNING }),
    name("快见底的井", 476, 214, { hideWhenFlag: RUNNING }),
    name("井", 476, 214, { showWhenFlag: RUNNING }),
    name("菜地", 805, 378),
  ],
  obstacles: [
    { id: "house-north-west", kind: "house", x: 70, y: 70, w: 130, h: 88 },
    { id: "house-north", kind: "house", x: 260, y: 40, w: 130, h: 88 },
    { id: "house-north-east", kind: "house", x: 760, y: 70, w: 130, h: 88 },
    { id: "house-south-west", kind: "house", x: 60, y: 392, w: 130, h: 88 },
    { id: "well", kind: "ruin", look: "none", x: 448, y: 234, w: 56, h: 56 },
    { id: "stall", kind: "stall", x: 690, y: 236, w: 76, h: 34 },
    { id: "shaft", kind: "block", x: 300, y: 432, w: 52, h: 40 },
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
  ],
};
