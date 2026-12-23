/**
 * @module data/areas/ch03-a04-old-node-settlement
 * Responsibility: layout of chapter 3 area CH03-A04, a few houses round a small node that people look after themselves.
 * Owns state: none (static content).
 * Public API: AREA_CH03_A04
 * Depends on: none
 *
 * Design: design/03-level-design/chapter-03/chapter-03-master-v1.0.md sections 2, 3, 4 and 6. Drawn by the program
 * (render/land-looks, render/deep-looks) until there is a picture. The stream comes from the north-west; stones and silt
 * keep it from the node. Once the node turns, the water goes round the houses and back into the stream in the south.
 */
const STONES = "ch03_stones_cleared";
const SILT = "ch03_silt_cleared";
const STABLE = "ch03_node_one_stable";
const SHORTCUT = "ch03_shortcut_open";
const look = (name, x, y, w, h, more = {}) => ({ kind: name, x, y, w, h, label: "", ...more });
/** The way round the houses, filled one stretch after another. */
const round = (x, y, w, h, flow, appearFrom, appearDelayMs) => look("water", x, y, w, h, { flow, showWhenFlag: STABLE, appearFrom, appearMs: 700, appearDelayMs });

export const AREA_CH03_A04 = {
  id: "CH03-A04",
  order: "A04",
  name: "旧节点聚落",
  width: 960,
  height: 540,
  ground: "land",
  backdrop: "scene.old-node-settlement",
  mapRoad: [[0, 300], [430, 300], [430, 540]],
  decor: [
    look("road", 0, 288, 480, 24),
    look("road", 418, 300, 24, 240),
    look("channel", 0, 126, 490, 24),
    look("channel", 550, 126, 310, 24),
    look("channel", 836, 150, 24, 290),
    look("channel", 600, 416, 236, 24),
    look("channel", 600, 440, 24, 100),
    look("water", 0, 133, 232, 10, { flow: "east" }),
    look("water", 232, 133, 160, 10, { flow: "east", showWhenFlag: STONES }),
    look("water", 392, 133, 98, 10, { flow: "east", showWhenFlag: SILT, appearFrom: "west", appearMs: 600 }),
    // The dry trough over it all until the stones are gone; then the water comes along it, as far as it is clean.
    look("channel", 232, 126, 258, 24, { hideWhenFlag: STONES, leaveMs: 1500, leaveTo: "east" }),
    look("fallenStones", 226, 118, 48, 40, { hideWhenFlag: STONES }),
    look("silt", 388, 122, 56, 32, { hideWhenFlag: SILT }),
    round(550, 133, 296, 10, "east", "west", 500),
    round(843, 143, 10, 290, "south", "north", 1200),
    round(607, 423, 236, 10, "west", "east", 1900),
    round(607, 433, 10, 107, "south", "north", 2600),
    look("damp", 640, 440, 180, 10, { showWhenFlag: STABLE, appearMs: 1200, appearDelayMs: 2600 }),
    look("smallNode", 490, 108, 60, 60, { hideWhenFlag: STABLE }),
    look("smallNode", 490, 108, 60, 60, { showWhenFlag: STABLE, turning: true }),
    look("road", 480, 288, 480, 24),
    look("walkway", 832, 286, 32, 28),
    { kind: "label", look: "none", x: 900, y: 252, w: 0, h: 0, label: "田埂小门", hideWhenFlag: SHORTCUT },
    // A little more green once the two nodes help each other; it stays when they stop.
    look("sprouts", 866, 160, 36, 120, { points: [[872, 170], [890, 188], [874, 210], [894, 232], [876, 262]], showWhenFlag: "ch03_linked" }),
    look("sprouts", 600, 152, 200, 16, { points: [[606, 160], [638, 163], [812, 160], [784, 163], [660, 159]], showWhenFlag: "ch03_linked" }),
    // The merchant's cloth.
    look("landing", 296, 262, 60, 14, { showWhenFlag: STABLE }),
  ],
  waterways: {
    near: { x: 0, y: 60, w: 900, h: 400 },
    paths: [
      { points: [[4, 138], [226, 138]], end: "swirls", hideWhenFlag: STONES },
      { points: [[4, 138], [388, 138]], end: "swirls", showWhenFlag: STONES, hideWhenFlag: SILT },
      { points: [[4, 138], [486, 138]], end: "swirls", showWhenFlag: STONES, showWhenAlso: SILT, hideWhenFlag: STABLE },
      { points: [[4, 138], [848, 138], [848, 428], [612, 428], [612, 536]], end: "flows", showWhenFlag: STABLE },
    ],
  },
  obstacles: [
    { id: "node", kind: "ruin", look: "none", x: 490, y: 108, w: 60, h: 60 },
    { id: "house-north-west", kind: "house", x: 60, y: 14, w: 130, h: 88 },
    { id: "house-east", kind: "house", x: 670, y: 170, w: 130, h: 88 },
    { id: "house-south", kind: "house", x: 240, y: 350, w: 130, h: 88 },
    { id: "house-south-west", kind: "house", x: 60, y: 392, w: 130, h: 88 },
    { id: "tool-rack", kind: "ruin", look: "toolRack", x: 590, y: 244, w: 50, h: 24 },
    { id: "tree-01", kind: "tree", x: 890, y: 40, w: 40, h: 40 },
    // The hedge along the fields, and the gate that opens from the other side.
    { id: "hedge-north", kind: "thicket", x: 914, y: 80, w: 46, h: 190 },
    { id: "hedge-south", kind: "thicket", x: 914, y: 330, w: 46, h: 210 },
    { id: "field-gate", kind: "gate", x: 930, y: 270, w: 14, h: 60, openWhenFlag: SHORTCUT },
    { id: "tree-02", kind: "tree", x: 690, y: 470, w: 40, h: 40 },
  ],
  markers: [
    { id: "CH03-A04-KEEPER", kind: "npc", x: 470, y: 212, label: "照看节点的人", clothes: "keeper", hideWhenFlag: STABLE },
    // The same person: asking for the commission, and once the water has come.
    { id: "CH03-A04-KEEPER-ASKS", kind: "npc", x: 470, y: 212, label: "照看节点的人", clothes: "keeper", showWhenFlag: STABLE, hideWhenFlag: "ch03_pipe_open" },
    { id: "CH03-A04-KEEPER-THANKS", kind: "npc", x: 470, y: 212, label: "照看节点的人", clothes: "keeper", showWhenFlag: "ch03_pipe_open" },
    { id: "CH03-A04-STONES", kind: "clue", x: 250, y: 172, label: "碎石", labelBelow: true, hideWhenFlag: STONES },
    { id: "CH03-A04-SILT", kind: "clue", x: 416, y: 168, label: "淤泥", labelBelow: true, hideWhenFlag: SILT },
    { id: "CH03-A04-NODE", kind: "clue", x: 520, y: 180, label: "旧节点", labelBelow: true },
    // They come once the water runs; the founder leaves after the talk.
    { id: "CH03-A04-THERON", kind: "npc", x: 576, y: 212, label: "瑟恩", clothes: "founder", showWhenFlag: STABLE, hideWhenFlag: "ch03_thern_argued" },
    { id: "CH03-A04-VAYNE-WAITS", kind: "npc", x: 360, y: 212, label: "维恩", clothes: "scholar", hideWhenFlag: STABLE },
    { id: "CH03-A04-VAYNE", kind: "npc", x: 360, y: 212, label: "维恩", clothes: "scholar", showWhenFlag: STABLE },
    { id: "CH03-A04-RESIDENT", kind: "npc", x: 740, y: 296, label: "居民", clothes: "plain" },
    { id: "CH03-A04-MERCHANT", kind: "npc", x: 240, y: 262, label: "换货的人", clothes: "trader", showWhenFlag: STABLE },
    { id: "CH03-A04-LETTER", kind: "clue", x: 326, y: 280, label: "伊芙的信", labelBelow: true, showWhenFlag: STABLE },
    { id: "CH03-A04-TOOLS", kind: "clue", x: 615, y: 280, label: "维护工具架", labelBelow: true },
    { id: "CH03-A04-EXIT-WEST", kind: "exit", facing: "west", x: 16, y: 300, label: "失衡边缘" },
    { id: "CH03-A04-EXIT-EAST", kind: "exit", x: 944, y: 300, label: "第二处节点", showWhenFlag: SHORTCUT },
    { id: "CH03-A04-EXIT-SOUTH", kind: "exit", facing: "south", x: 430, y: 524, label: "维护者记录区" },
  ],
  exits: [
    { id: "CH03-A04-EXIT-WEST", markerId: "CH03-A04-EXIT-WEST", trigger: { x: 0, y: 270, w: 16, h: 60 }, onReach: { transition: { areaId: "CH03-A03", position: { x: 928, y: 420 }, facing: "west" } } },
    { id: "CH03-A04-EXIT-EAST", markerId: "CH03-A04-EXIT-EAST", trigger: { x: 944, y: 270, w: 16, h: 60 }, requiresFlags: [SHORTCUT], onReach: { transition: { areaId: "CH03-A07", position: { x: 864, y: 84 }, facing: "south" } } },
    {
      id: "CH03-A04-EXIT-SOUTH",
      markerId: "CH03-A04-EXIT-SOUTH",
      trigger: { x: 400, y: 524, w: 60, h: 16 },
      requiresFlags: [STABLE, "ch03_thern_argued"],
      refusalHints: [{ flag: STABLE, text: "先恢复旧节点。" }, { flag: "ch03_thern_argued", text: "先和瑟恩谈谈。" }],
      onReach: { stage: "ch03_records", objectiveId: "CH03-OBJ-RECORDS", startQuests: ["CH03-Q003"], transition: { areaId: "CH03-A05", position: { x: 90, y: 30 }, facing: "south" } },
    },
  ],
};
