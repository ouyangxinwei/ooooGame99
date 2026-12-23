/**
 * @module data/areas/ch03-a05-keepers-records
 * Responsibility: layout of chapter 3 area CH03-A05, the long gallery where the keepers wrote down what happened.
 * Owns state: none (static content).
 * Public API: AREA_CH03_A05
 * Depends on: none
 *
 * Design: design/03-level-design/chapter-03/chapter-03-master-v1.0.md sections 2, 3, 4 and 6.2. Drawn by the program
 * (render/ruins-layer, render/deep-looks) until there is a picture. The stairs come down in the north-west; along the
 * gallery the orders, the model of the network, and at its end the gate that was let fall. Beside that gate a room lies
 * hidden behind loose bricks. The door in the south opens once the three things have been put together.
 */
const KNOWN = "ch03_silent_day_known";
const TRACES = ["ch03_orders_seen", "ch03_effects_seen", "ch03_gate_seen"];
const FOUND = "ch03_side_room_found";
const look = (name, x, y, w, h, more = {}) => ({ kind: name, x, y, w, h, label: "", ...more });
const wall = (id, x, y, w, h, more = {}) => ({ id, kind: "ruin", x, y, w, h, ...more });

export const AREA_CH03_A05 = {
  id: "CH03-A05",
  order: "A05",
  name: "维护者记录区",
  width: 960,
  height: 540,
  ground: "ruins",
  backdrop: "scene.keepers-records",
  mapRoad: [[90, 0], [90, 322], [800, 322], [800, 540]],
  decor: [
    look("ruinfloor", 60, 0, 60, 164),
    look("ruinfloor", 14, 164, 866, 212),
    look("ruinfloor", 760, 376, 80, 164),
    // Behind the fallen gate it goes on.
    look("ruinfloor", 910, 164, 50, 212),
    look("channel", 14, 346, 866, 22),
    look("channel", 910, 346, 50, 22),
    look("walkway", 770, 340, 60, 34),
    // The room of the one who shut it all down.
    look("ruinfloor", 700, 40, 160, 124),
    look("board", 756, 46, 52, 22, { showWhenFlag: FOUND }),
    look("lampLit", 830, 46, 16, 16, { showWhenFlag: FOUND }),
  ],
  waterways: {
    near: { x: 480, y: 164, w: 400, h: 212 },
    paths: [
      { points: [[560, 357], [874, 357]], end: "still" },
      { points: [[916, 357], [956, 357]], end: "still" },
    ],
  },
  obstacles: [
    wall("stairs-west", 46, 0, 14, 150),
    wall("stairs-east", 120, 0, 14, 150),
    wall("wall-north-west", 0, 150, 60, 14),
    wall("wall-north", 120, 150, 650, 14),
    wall("wall-north-east", 810, 150, 150, 14),
    wall("wall-west", 0, 164, 14, 226),
    wall("wall-south", 14, 376, 746, 14),
    wall("wall-south-east", 840, 376, 120, 14),
    wall("doorway-west", 746, 390, 14, 150),
    wall("doorway-east", 840, 390, 14, 150),
    { id: "south-gate", kind: "gate", x: 760, y: 518, w: 80, h: 14, openWhenFlag: KNOWN },
    wall("orders", 190, 146, 190, 40, { look: "orderSlabs" }),
    wall("model", 440, 214, 140, 84, { look: "waterModel" }),
    wall("isolation-gate", 880, 164, 30, 212, { look: "isolationGate" }),
    // The hidden room: closed all round until the bricks are pushed aside.
    wall("room-north", 686, 26, 188, 14),
    wall("room-west", 686, 40, 14, 110),
    wall("room-east", 860, 40, 14, 110),
    wall("room-mark", 742, 151, 18, 12, { look: "keepersMark" }),
    wall("room-entrance", 770, 150, 40, 14, { look: "litBricks", cover: true, openWhenFlag: FOUND }),
    wall("room-cover", 700, 40, 160, 110, { cover: true, openWhenFlag: FOUND }),
  ],
  markers: [
    { id: "CH03-A05-ORDERS", kind: "clue", x: 285, y: 198, label: "指令石板", labelBelow: true },
    { id: "CH03-A05-MODEL", kind: "clue", x: 510, y: 308, label: "水路模型", labelBelow: true },
    { id: "CH03-A05-GATE", kind: "clue", x: 868, y: 262, label: "隔离闸门" },
    { id: "CH03-A05-LIGHT", kind: "clue", x: 790, y: 172, label: "透光的砖缝", labelBelow: true, hideWhenFlag: FOUND },
    { id: "CH03-A05-NOTES", kind: "clue", x: 782, y: 74, label: "个人记录", labelBelow: true, showWhenFlag: FOUND },
    { id: "CH03-A05-VAYNE", kind: "npc", x: 660, y: 240, label: "维恩", clothes: "scholar" },
    { id: "CH03-A05-EXIT-NORTH", kind: "exit", facing: "north", x: 90, y: 16, label: "旧节点聚落", labelBelow: true },
    { id: "CH03-A05-EXIT-SOUTH", kind: "exit", facing: "south", x: 800, y: 486, label: "双节点试验场" },
  ],
  exits: [
    { id: "CH03-A05-EXIT-NORTH", markerId: "CH03-A05-EXIT-NORTH", trigger: { x: 60, y: 0, w: 60, h: 16 }, onReach: { transition: { areaId: "CH03-A04", position: { x: 430, y: 508 }, facing: "north" } } },
    {
      id: "CH03-A05-EXIT-SOUTH",
      markerId: "CH03-A05-EXIT-SOUTH",
      trigger: { x: 760, y: 494, w: 80, h: 46 },
      requiresFlags: [...TRACES, KNOWN],
      refusalHints: [...TRACES.map((flag) => ({ flag, text: "走廊里还有没看过的地方。" })), { flag: KNOWN, text: "先和维恩谈谈看到的东西。" }],
      onReach: { stage: "ch03_proving", objectiveId: "CH03-OBJ-STONE", startQuests: ["CH03-Q004"], transition: { areaId: "CH03-A06", position: { x: 90, y: 30 }, facing: "south" } },
    },
  ],
};
