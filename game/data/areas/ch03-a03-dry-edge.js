/**
 * @module data/areas/ch03-a03-dry-edge
 * Responsibility: layout of chapter 3 area CH03-A03, dry fields round an intake that sends their water to the city.
 * Owns state: none (static content).
 * Public API: AREA_CH03_A03
 * Depends on: none
 *
 * Design: design/03-level-design/chapter-03/chapter-03-master-v1.0.md sections 2, 4, 5 and 6. Drawn by the program
 * (render/land-looks, render/ruins-layer, render/puzzle-layer) until there is a picture. The player comes up from below in
 * the west. Four shares of water run in from the north-west past a gate to the intake, which takes two of them, or one
 * with its board let down; the gate sends the rest to the cistern and the field.
 */
const EASED = "ch03_edge_eased";
const SEEN = "ch03_intake_seen";
const FOUGHT = "ch03_edge_fight_done";
const PIPE = "ch03_pipe_open";
const look = (name, x, y, w, h, more = {}) => ({ kind: name, x, y, w, h, label: "", ...more });
const water = (x, y, w, h, flow, showWhenFlag) => look("water", x, y, w, h, { flow, ...(showWhenFlag ? { showWhenFlag } : {}) });
const name = (label, x, y, more = {}) => ({ kind: "label", look: "none", x, y, w: 0, h: 0, label, ...more });

export const AREA_CH03_A03 = {
  id: "CH03-A03",
  order: "A03",
  name: "失衡边缘",
  width: 960,
  height: 540,
  ground: "land",
  backdrop: "scene.dry-edge",
  mapRoad: [[0, 420], [960, 420]],
  decor: [
    look("road", 0, 408, 960, 24),
    look("stairs", 0, 398, 28, 44),
    // Past the gate to the intake; most of the water goes there whatever one does.
    look("channel", 170, 108, 310, 24),
    water(170, 114, 282, 12, "east", "ch03_edge_full"),
    water(170, 114, 130, 12, "east", "ch03_edge_shared"),
    water(300, 116, 180, 8, "east", "ch03_edge_intake_2"),
    water(300, 118, 180, 4, "east", "ch03_edge_intake_1"),
    // From the gate down, and there west to the cistern and east to the field.
    look("channel", 288, 132, 24, 108),
    look("channel", 266, 216, 414, 24),
    look("dust", 330, 212, 340, 32, { hideWhenFlag: "ch03_edge_field_wet" }),
    water(296, 132, 8, 92, "south", "ch03_edge_shared"),
    water(266, 226, 34, 4, "west", "ch03_edge_cistern_1"),
    water(266, 224, 34, 8, "west", "ch03_edge_cistern_2"),
    water(300, 226, 380, 4, "east", "ch03_edge_field_1"),
    water(300, 224, 380, 8, "east", "ch03_edge_field_2"),
    look("basin", 192, 192, 74, 74),
    look("basinWater", 192, 192, 74, 74, { depth: 2, showWhenFlag: "ch03_edge_cistern_2" }),
    // One share only wets the bottom.
    look("puddle", 211, 222, 36, 16, { showWhenFlag: "ch03_edge_cistern_1" }),
    // The rows near the water get damp; it is not enough for anything to turn green.
    look("farmland", 680, 176, 220, 130),
    look("damp", 680, 222, 60, 12, { showWhenFlag: "ch03_edge_field_wet" }),
    look("damp", 684, 184, 120, 114, { showWhenFlag: EASED, appearMs: 1500 }),
    look("intake", 480, 72, 100, 96),
    // The old place to fetch water; a little comes once the small gate in the station is open.
    look("water", 351, 278, 6, 14, { flow: "south", showWhenFlag: PIPE }),
    look("puddle", 336, 286, 36, 14, { showWhenFlag: PIPE, appearMs: 900 }),
    name("水窖", 229, 176),
    name("枯菜地", 790, 160, { hideWhenFlag: EASED }),
    name("菜地", 790, 160, { showWhenFlag: EASED }),
    name("抽水口", 530, 60),
  ],
  waterways: {
    near: { x: 170, y: 60, w: 740, h: 280 },
    paths: [
      { points: [[174, 120], [530, 120], [530, 80]], end: "flows" },
      { points: [[300, 120], [300, 228], [262, 228]], end: "flows", showWhenFlag: "ch03_edge_cistern_2" },
      { points: [[300, 120], [300, 228], [262, 228]], end: "still", showWhenFlag: "ch03_edge_cistern_1" },
      { points: [[300, 120], [300, 228], [684, 228]], end: "flows", showWhenFlag: "ch03_edge_field_wet" },
    ],
  },
  obstacles: [
    // The player comes out between these rocks, so nobody walks round the animal on the road.
    { id: "cliff-west", kind: "cliff", x: 0, y: 0, w: 170, h: 300 },
    { id: "cliff-south", kind: "cliff", x: 0, y: 520, w: 960, h: 20 },
    { id: "intake", kind: "ruin", look: "none", x: 480, y: 72, w: 100, h: 96 },
    { id: "cistern", kind: "ruin", look: "none", x: 192, y: 192, w: 74, h: 74 },
    { id: "old-intake", kind: "ruin", look: "pipeMouth", x: 336, y: 248, w: 36, h: 36 },
    { id: "tree-01", kind: "tree", x: 620, y: 60, w: 40, h: 40 },
    { id: "tree-02", kind: "tree", x: 880, y: 460, w: 40, h: 40 },
  ],
  reservedSpaces: [{ id: "CH03-A03-ENCOUNTER-SPACE", x: 130, y: 304, w: 420, h: 212 }],
  markers: [
    { id: "CH03-A03-GATE", kind: "puzzle", look: "divider", x: 300, y: 120, label: "分水闸" },
    { id: "CH03-A03-BOARD", kind: "puzzle", look: "board", x: 452, y: 122, label: "抽水口的挡板" },
    { id: "CH03-A03-RESET", kind: "puzzle", look: "reset", x: 380, y: 180, label: "复位石盘" },
    { id: "CH03-A03-GAUGE", kind: "clue", x: 530, y: 176, label: "抽水口的刻度", labelBelow: true },
    { id: "CH03-A03-DRAWER", kind: "npc", x: 229, y: 286, label: "取水的人", clothes: "plain" },
    { id: "CH03-A03-OLD-INTAKE", kind: "clue", x: 354, y: 296, label: "旧取水点", labelBelow: true },
    { id: "CH03-A03-FETCHER", kind: "npc", x: 398, y: 280, label: "", clothes: "plain", showWhenFlag: PIPE },
    { id: "CH03-A03-VAYNE", kind: "npc", x: 610, y: 150, label: "维恩", clothes: "scholar", showWhenFlag: FOUGHT },
    { id: "CH03-A03-FIELD", kind: "clue", x: 790, y: 318, label: "枯菜地的田垄", labelBelow: true },
    { id: "CH03-A03-EXIT-WEST", kind: "exit", facing: "west", x: 16, y: 420, label: "分流维护站" },
    { id: "CH03-A03-EXIT-EAST", kind: "exit", x: 944, y: 420, label: "旧节点聚落" },
  ],
  exits: [
    { id: "CH03-A03-EXIT-WEST", markerId: "CH03-A03-EXIT-WEST", trigger: { x: 0, y: 390, w: 16, h: 60 }, onReach: { transition: { areaId: "CH03-A02", position: { x: 934, y: 438 }, facing: "west" } } },
    {
      id: "CH03-A03-EXIT-EAST",
      markerId: "CH03-A03-EXIT-EAST",
      trigger: { x: 936, y: 0, w: 24, h: 520 },
      requiresFlags: [EASED, SEEN],
      refusalHints: [{ flag: EASED, text: "水窖和菜地还缺水。先想想办法。" }, { flag: SEEN, text: "抽水口的刻度上有新的湿痕。先看一看。" }],
      onReach: { stage: "ch03_settlement", objectiveId: "CH03-OBJ-KEEPER", startQuests: ["CH03-Q002"], transition: { areaId: "CH03-A04", position: { x: 30, y: 300 }, facing: "east" } },
    },
  ],
};
