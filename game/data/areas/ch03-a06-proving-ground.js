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
const look = (name, x, y, w, h, more = {}) => ({ kind: name, x, y, w, h, label: "", ...more });
const wall = (id, x, y, w, h, more = {}) => ({ id, kind: "ruin", x, y, w, h, ...more });

export const AREA_CH03_A06 = {
  id: "CH03-A06",
  order: "A06",
  name: "双节点试验场",
  width: 960,
  height: 540,
  ground: "ruins",
  mapRoad: [[90, 0], [90, 300], [960, 300]],
  decor: [
    look("ruinfloor", 60, 0, 60, 64),
    look("ruinfloor", 14, 64, 932, 406),
    look("ruinfloor", 930, 260, 30, 80),
    look("channel", 236, 150, 488, 24),
    look("channel", 0, 150, 170, 24),
    look("channel", 790, 150, 170, 24),
    look("walkway", 60, 142, 60, 40),
    look("basin", 170, 128, 66, 68),
    look("basin", 724, 128, 66, 68),
    look("basinWater", 170, 128, 66, 68, { depth: 3 }),
    look("linkStone", 440, 190, 80, 34, { sides: ["west"] }),
    look("water", 236, 158, 244, 8, { flow: "west" }),
    look("water", 120, 158, 50, 8, { flow: "west" }),
    look("water", 0, 158, 60, 8, { flow: "west" }),
  ],
  waterways: {
    near: { x: 14, y: 64, w: 932, h: 236 },
    paths: [
      { points: [[476, 162], [4, 162]], end: "flows" },
      { points: [[484, 162], [956, 162]], end: "still" },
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
    wall("wall-south", 0, 470, 960, 14),
    // The works: two basins, and the channel that serves both.
    wall("basin-west", 170, 110, 66, 86, { look: "none" }),
    wall("basin-east", 724, 110, 66, 86, { look: "none" }),
    wall("works-middle", 236, 110, 488, 76, { look: "none" }),
    wall("inlet", 456, 98, 48, 48, { look: "pipeMouth" }),
    wall("link-stone", 440, 190, 80, 34, { look: "none" }),
  ],
  reservedSpaces: [{ id: "CH03-A06-ENCOUNTER-SPACE", x: 180, y: 250, w: 600, h: 214 }],
  markers: [
    { id: "CH03-A06-LINK", kind: "clue", x: 480, y: 236, label: "连接石", labelBelow: true },
    { id: "CH03-A06-VALVE-EAST", kind: "lever", x: 660, y: 206, label: "农地一侧的阀门", labelBelow: true },
    { id: "CH03-A06-VAYNE", kind: "npc", x: 110, y: 330, label: "维恩", clothes: "scholar" },
    { id: "CH03-A06-EXIT-NORTH", kind: "exit", facing: "north", x: 90, y: 16, label: "维护者记录区", labelBelow: true },
    { id: "CH03-A06-EXIT-EAST", kind: "exit", x: 944, y: 300, label: "第二处节点" },
  ],
  exits: [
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
