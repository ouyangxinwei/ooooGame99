/**
 * @module data/areas/ch03-a06-proving-ground
 * Responsibility: layout of chapter 3 area CH03-A06, where the builders tried out joining two nodes.
 * Owns state: none (static content).
 * Public API: AREA_CH03_A06
 * Depends on: none
 *
 * Design: design/03-level-design/chapter-03/chapter-03-master-v1.0.md sections 2, 3 and 4. Drawn by the program
 * (render/ruins-layer, render/puzzle-layer) until there is a picture. The stairs come down in the north-west. One water
 * comes from the north and is shared out to two basins, from where it goes on west to the settlement and east to the
 * farmland; the link stone stands between them. The fight is in the hall south of it.
 */
const TOUCHED = "ch03_link_touched";
const LINKED = "ch03_linked";
const SEEN = "ch03_link_observed";
const PAUSED = "ch03_link_paused";
const DONE = "ch03_completed";
const LEVELS = ["low", "right", "over"];
const look = (name, x, y, w, h, more = {}) => ({ kind: name, x, y, w, h, label: "", ...more });
const wall = (id, x, y, w, h, more = {}) => ({ id, kind: "ruin", x, y, w, h, ...more });
/** Once its node turns, a place keeps a little water of its own, whatever the valves give it. */
const OWN = { west: "ch03_node_one_stable", east: "ch03_node_two_open" };
/** A stretch of a channel that serves one side: the more its basin holds, the wider the water in it. */
const serving = (side, x, w) => [
  look("water", x, 161, w, 2, { flow: side, showWhenFlag: OWN[side] }),
  ...LEVELS.map((level, index) => look("water", x, 160 - 2 * index, w, 4 + 4 * index, { flow: side, showWhenFlag: `ch03_balance_${side}_${level}` })),
];
const basin = (side, x) => [
  look("basin", x, 128, 66, 68),
  ...LEVELS.map((level, index) => look("basinWater", x, 128, 66, 68, { depth: index + 2, showWhenFlag: `ch03_balance_${side}_${level}`, appearMs: 400 })),
  look("puddle", x + 4, 198, 58, 16, { showWhenFlag: `ch03_balance_${side}_over` }),
];
const felt = (side, points) => [
  { points, end: "still", showWhenFlag: `ch03_balance_${side}_empty`, hideWhenFlag: OWN[side] },
  { points, end: "flows", strength: "weak", showWhenFlag: `ch03_balance_${side}_empty`, showWhenAlso: OWN[side] },
  { points, end: "flows", strength: "weak", showWhenFlag: `ch03_balance_${side}_low` },
  { points, end: "flows", showWhenFlag: `ch03_balance_${side}_right` },
  { points, end: "flows", showWhenFlag: `ch03_balance_${side}_over` },
];

export const AREA_CH03_A06 = {
  id: "CH03-A06",
  order: "A06",
  name: "双节点试验场",
  width: 960,
  height: 540,
  ground: "ruins",
  backdrop: "scene.proving-ground",
  mapRoad: [[90, 0], [90, 300], [960, 300]],
  decor: [
    look("ruinfloor", 60, 0, 60, 64),
    look("ruinfloor", 14, 64, 932, 406),
    look("ruinfloor", 930, 260, 30, 80),
    look("ruinfloor", 440, 470, 80, 70),
    look("channel", 236, 150, 488, 24),
    look("channel", 0, 150, 170, 24),
    look("channel", 790, 150, 170, 24),
    look("walkway", 60, 142, 60, 40),
    ...serving("west", 236, 244),
    ...serving("west", 120, 50),
    ...serving("west", 0, 60),
    ...serving("east", 480, 244),
    ...serving("east", 790, 170),
    ...basin("west", 170),
    ...basin("east", 724),
    // What goes to and fro between the two while they are joined; nothing else is to be seen of it.
    look("linkRipples", 236, 156, 488, 12, { showWhenFlag: LINKED, hideWhenFlag: PAUSED, appearMs: 1200 }),
    look("linkStone", 440, 190, 80, 34),
    look("linkSide", 451, 205, 14, 4, { showWhenFlag: "ch03_balance_west_right" }),
    look("linkSide", 495, 205, 14, 4, { showWhenFlag: "ch03_balance_east_right" }),
    look("linkSide", 465, 205, 30, 4, { showWhenFlag: LINKED, hideWhenFlag: PAUSED, appearMs: 1200 }),
  ],
  waterways: {
    near: { x: 14, y: 64, w: 932, h: 236 },
    paths: [
      ...felt("west", [[476, 162], [4, 162]]),
      ...felt("east", [[484, 162], [956, 162]]),
      // Faint, and both ways at once.
      { points: [[204, 180], [756, 180]], end: "flows", strength: "weak", showWhenFlag: LINKED, hideWhenFlag: PAUSED },
      { points: [[756, 144], [204, 144]], end: "flows", strength: "weak", showWhenFlag: LINKED, hideWhenFlag: PAUSED },
    ],
  },
  obstacles: [
    wall("stairs-west", 46, 0, 14, 50),
    wall("stairs-east", 120, 0, 14, 50),
    wall("wall-north-west", 0, 50, 60, 14),
    wall("wall-north-inner", 120, 50, 50, 14),
    wall("wall-works", 170, 50, 620, 60),
    wall("wall-north-east", 790, 50, 170, 14),
    wall("wall-west", 0, 64, 14, 406),
    wall("wall-east-north", 946, 64, 14, 196),
    wall("wall-east-south", 946, 340, 14, 130),
    wall("wall-south", 0, 470, 440, 14),
    wall("wall-south-east", 520, 470, 440, 14),
    wall("core-way-west", 426, 484, 14, 56),
    wall("core-way-east", 520, 484, 14, 56),
    // The way to the outer works of the core.
    { id: "core-gate", kind: "gate", x: 440, y: 470, w: 80, h: 14, openWhenFlag: DONE },
    // The works: two basins, and the channel that serves both.
    wall("basin-west", 170, 110, 66, 86, { look: "none" }),
    wall("basin-east", 724, 110, 66, 86, { look: "none" }),
    wall("works-middle", 236, 110, 488, 76, { look: "none" }),
    wall("inlet", 456, 98, 48, 48, { look: "pipeMouth" }),
    wall("link-stone", 440, 190, 80, 34, { look: "none" }),
  ],
  reservedSpaces: [{ id: "CH03-A06-ENCOUNTER-SPACE", x: 180, y: 250, w: 600, h: 214 }],
  markers: [
    // The same stone three times: first looked at, then joined, then a switch.
    { id: "CH03-A06-LINK", kind: "clue", x: 480, y: 236, label: "连接石", labelBelow: true, hideWhenFlag: TOUCHED },
    { id: "CH03-A06-LINK-JOIN", kind: "clue", x: 480, y: 236, label: "连接石", labelBelow: true, showWhenFlag: TOUCHED, hideWhenFlag: LINKED },
    { id: "CH03-A06-LINK-DONE", kind: "clue", x: 480, y: 236, label: "连接石", labelBelow: true, showWhenFlag: LINKED, hideWhenFlag: SEEN },
    { id: "CH03-A06-LINK-SWITCH", kind: "puzzle", look: "linkHandle", x: 480, y: 236, label: "连接石", labelBelow: true, showWhenFlag: SEEN },
    { id: "CH03-A06-VALVE-WEST", kind: "puzzle", look: "valve", x: 300, y: 212, label: "聚落一侧的阀门", labelBelow: true },
    { id: "CH03-A06-VALVE-EAST", kind: "puzzle", look: "valve", x: 660, y: 212, label: "农地一侧的阀门", labelBelow: true },
    { id: "CH03-A06-RESET", kind: "puzzle", look: "reset", x: 570, y: 212, label: "复位石盘", labelBelow: true },
    { id: "CH03-A06-VAYNE", kind: "npc", x: 110, y: 330, label: "维恩", clothes: "scholar", hideWhenFlag: LINKED },
    { id: "CH03-A06-VAYNE-WATER", kind: "npc", x: 392, y: 236, label: "维恩", clothes: "scholar", showWhenFlag: LINKED },
    // He comes when the two are joined and leaves after the talk.
    { id: "CH03-A06-THERON", kind: "npc", x: 836, y: 380, label: "瑟恩", clothes: "founder", showWhenFlag: LINKED, hideWhenFlag: "ch03_thern_left" },
    { id: "CH03-A06-CORE-DOOR", kind: "clue", x: 480, y: 476, label: "通往核心外围的门", hideWhenFlag: DONE },
    { id: "CH03-A06-EXIT-SOUTH", kind: "exit", facing: "south", x: 480, y: 504, label: "通往核心外围的门", showWhenFlag: DONE },
    { id: "CH03-A06-EXIT-NORTH", kind: "exit", facing: "north", x: 90, y: 16, label: "维护者记录区", labelBelow: true },
    { id: "CH03-A06-EXIT-EAST", kind: "exit", x: 944, y: 300, label: "第二处节点" },
  ],
  exits: [
    // The end of the chapter.
    { id: "CH03-A06-EXIT-SOUTH", markerId: "CH03-A06-EXIT-SOUTH", trigger: { x: 440, y: 512, w: 80, h: 28 }, requiresFlags: [DONE], onReach: { stage: "ch03_complete", objectiveId: "CH03-OBJ-CHAPTER-DONE" } },
    {
      // Taken with "继续第四章" from the pause menu or the result screen (0203), never by walking.
      id: "CH03-A06-NEXT-CHAPTER",
      nextChapter: true,
      requiresFlags: [DONE],
      onReach: { stage: "ch04_outskirts", objectiveId: "CH04-OBJ-OUTSKIRTS", startQuests: ["CH04-Q001"], transition: { areaId: "CH04-A01", position: { x: 60, y: 300 }, facing: "east", checkpointId: "CH04-CP01" } },
    },
    { id: "CH03-A06-EXIT-NORTH", markerId: "CH03-A06-EXIT-NORTH", trigger: { x: 60, y: 0, w: 60, h: 16 }, onReach: { transition: { areaId: "CH03-A05", position: { x: 800, y: 478 }, facing: "north" } } },
    {
      id: "CH03-A06-EXIT-EAST",
      markerId: "CH03-A06-EXIT-EAST",
      trigger: { x: 940, y: 260, w: 20, h: 80 },
      requiresFlags: ["ch03_link_touched"],
      refusalHints: [{ flag: "ch03_link_touched", text: "先看看中间的石头。" }],
      onReach: { stage: "ch03_second", objectiveId: "CH03-OBJ-SECOND", transition: { areaId: "CH03-A07", position: { x: 36, y: 300 }, facing: "east" } },
    },
  ],
};
