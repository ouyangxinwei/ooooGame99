/**
 * @module data/areas/ch02-a03-city-outskirts
 * Responsibility: layout of chapter 2 area CH02-A03, the city gate and the first houses with their dry pool.
 * Owns state: none (static content).
 * Public API: AREA_CH02_A03
 * Depends on: none
 *
 * Design: design/03-level-design/chapter-02/chapter-02-master-v1.0.md sections 2, 5 and 6. Drawn by the program
 * (render/land-looks, render/ruins-layer) until there is a picture. The old defence beside the gate throws stones; once
 * it stands still the gate opens. Behind the wall a road leads east past the houses, and in the north three old
 * waterways end at the pool.
 */
const look = (name, x, y, w, h, more = {}) => ({ kind: name, x, y, w, h, label: "", ...more });
const name = (label, x, y) => ({ kind: "label", look: "none", x, y, w: 0, h: 0, label });
const GATE = "ch02_city_gate_open";

export const AREA_CH02_A03 = {
  id: "CH02-A03",
  order: "A03",
  name: "城市外围",
  width: 960,
  height: 540,
  ground: "land",
  mapRoad: [[0, 402], [960, 402]],
  decor: [
    look("road", 0, 390, 470, 24),
    look("walkway", 494, 388, 466, 28),
    // The stone waterway that once carried water into the city.
    look("channel", 0, 466, 470, 24),
    look("channel", 494, 466, 466, 24),
    ...[600, 720, 840].map((x) => look("channel", x - 12, 0, 24, 192)),
    look("channel", 588, 190, 264, 24),
    // Up there the old ways are covered: from here nobody sees whether anything still runs in them.
    ...[600, 720, 840].map((x) => look("cover", x - 16, 0, 32, 100)),
    // The west way: damp stones, a drop now and then, green at the edge.
    look("damp", 580, 146, 40, 42),
    look("sprouts", 574, 146, 52, 40, { points: [[578, 154], [580, 176], [622, 160], [620, 182]] }),
    // The middle one: an old stain, nothing grows and nothing drips. The east one: fallen in, dry dust below.
    look("oldwater", 704, 146, 32, 42),
    look("dust", 708, 152, 24, 36),
    look("rock", 828, 148, 24, 26),
    look("dust", 822, 150, 36, 38),
    look("basin", 680, 214, 80, 56),
    name("干水池", 720, 292),
    name("古代城市的城门", 400, 350),
  ],
  obstacles: [
    { id: "city-wall-north", kind: "ruin", x: 470, y: 0, w: 24, h: 380 },
    { id: "city-wall-south", kind: "ruin", x: 470, y: 424, w: 24, h: 116 },
    { id: "city-gate", kind: "gate", x: 470, y: 380, w: 24, h: 44, openWhenFlag: GATE },
    { id: "cliff-north-west", kind: "cliff", x: 0, y: 0, w: 470, h: 70 },
    { id: "house-west", kind: "house", x: 520, y: 296, w: 110, h: 72 },
    { id: "house-east", kind: "house", x: 800, y: 296, w: 120, h: 72, outlet: true },
    { id: "pool", kind: "ruin", look: "none", x: 680, y: 214, w: 80, h: 56 },
    { id: "tree-01", kind: "tree", x: 60, y: 200, w: 40, h: 40 },
  ],
  reservedSpaces: [{ id: "CH02-A03-ENCOUNTER-SPACE", x: 130, y: 80, w: 340, h: 450 }],
  markers: [
    { id: "CH02-A03-VAYNE", kind: "npc", x: 560, y: 440, label: "维恩", clothes: "scholar" },
    { id: "CH02-A03-EXIT-WEST", kind: "exit", x: 16, y: 402, label: "驿站峡谷" },
    { id: "CH02-A03-EXIT-EAST", kind: "exit", x: 944, y: 402, label: "生活区" },
  ],
  exits: [
    { id: "CH02-A03-EXIT-WEST", markerId: "CH02-A03-EXIT-WEST", trigger: { x: 0, y: 372, w: 16, h: 60 }, onReach: { transition: { areaId: "CH02-A02", position: { x: 912, y: 402 }, facing: "west" } } },
    {
      id: "CH02-A03-EXIT-EAST",
      markerId: "CH02-A03-EXIT-EAST",
      trigger: { x: 928, y: 372, w: 32, h: 60 },
      requiresFlags: [GATE],
      onReach: { stage: "ch02_quarter", objectiveId: "CH02-OBJ-WELL", startQuests: ["CH02-Q002"], transition: { areaId: "CH02-A04", position: { x: 30, y: 300 }, facing: "east" } },
    },
  ],
};
