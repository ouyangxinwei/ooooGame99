/**
 * @module data/areas/ch04-a01-core-outskirts
 * Responsibility: layout of chapter 4 area CH04-A01, the platform inside the mountain where all old waterways meet.
 * Owns state: none (static content).
 * Public API: AREA_CH04_A01
 * Depends on: none
 *
 * Design: design/03-level-design/chapter-04/chapter-04-master-v1.0.md sections 2, 3, 4 and 5. Drawn by the program
 * (render/ruins-layer, render/deep-looks, render/core-looks) until there is a picture. Water comes from every side and
 * runs east into the mountain; two thin channels lead back. In the north stands the wall with a mark for every place.
 * The door in the west fell shut behind the player: there is no way back into chapter 3.
 */
const FOUGHT = "ch04_outskirts_fight_done";
const SEEN = "ch04_wall_seen";
const CARVED = "ch04_name_carved";
const look = (name, x, y, w, h, more = {}) => ({ kind: name, x, y, w, h, label: "", ...more });
const water = (x, y, w, h, flow) => look("water", x, y, w, h, { flow });
const wall = (id, x, y, w, h, more = {}) => ({ id, kind: "ruin", x, y, w, h, ...more });
const mouth = (id, x) => wall(id, x, 84, 52, 46, { look: "pipeMouth" });

export const AREA_CH04_A01 = {
  id: "CH04-A01",
  order: "A01",
  name: "中央核心外围",
  width: 960,
  height: 540,
  ground: "ruins",
  backdrop: "scene.core-outskirts",
  mapRoad: [[0, 300], [960, 300]],
  decor: [
    look("ruinfloor", 0, 130, 910, 350),
    // From the west, the south and the north, and all of it on into the mountain: the further, the more.
    look("channel", 0, 404, 960, 28),
    look("channel", 140, 432, 24, 108),
    look("channel", 410, 432, 24, 108),
    look("channel", 690, 432, 24, 108),
    look("channel", 712, 130, 24, 274),
    water(0, 415, 152, 6, "east"),
    water(152, 413, 270, 10, "east"),
    water(422, 411, 280, 14, "east"),
    water(702, 408, 258, 20, "east"),
    water(148, 422, 8, 118, "north"),
    water(418, 420, 8, 120, "north"),
    water(698, 420, 8, 120, "north"),
    water(720, 130, 8, 280, "south"),
    // Only these two bring some of it back.
    look("channel", 836, 182, 124, 16),
    look("channel", 836, 130, 16, 52),
    look("channel", 790, 452, 170, 16),
    look("channel", 790, 468, 16, 72),
    water(842, 188, 118, 4, "west"),
    water(842, 130, 4, 62, "north"),
    water(796, 458, 164, 4, "west"),
    water(796, 458, 4, 82, "south"),
    look("walkway", 0, 286, 960, 28),
  ],
  waterways: {
    near: { x: 0, y: 116, w: 960, h: 378 },
    paths: [
      { points: [[4, 418], [956, 418]], end: "flows" },
      { points: [[152, 536], [152, 418]], end: "flows" },
      { points: [[422, 536], [422, 418]], end: "flows" },
      { points: [[702, 536], [702, 418]], end: "flows" },
      { points: [[724, 134], [724, 418]], end: "flows" },
      { points: [[956, 190], [844, 190], [844, 134]], end: "flows", strength: "weak" },
      { points: [[956, 460], [798, 460], [798, 536]], end: "flows", strength: "weak" },
    ],
  },
  obstacles: [
    wall("wall-north", 0, 40, 960, 90),
    wall("mark-wall", 120, 20, 500, 110, { look: "markWall" }),
    // The sign of the place that was struck out; the one cut anew comes to light beside it.
    wall("name-carved", 145, 73, 45, 32, { look: "struckMark", carved: true }),
    wall("name-struck", 145, 73, 45, 32, { look: "struckMark", cover: true, openWhenFlag: CARVED }),
    mouth("mouth-01", 698),
    mouth("mouth-02", 818),
    wall("wall-south", 0, 480, 960, 14),
    wall("wall-west-north", 0, 130, 14, 130),
    { id: "west-gate", kind: "gate", x: 0, y: 260, w: 14, h: 80 },
    wall("wall-west-south", 0, 340, 14, 140),
    wall("wall-east-north", 910, 130, 14, 130),
    { id: "east-gate", kind: "gate", x: 910, y: 260, w: 14, h: 80, openWhenFlag: SEEN },
    wall("wall-east-south", 910, 340, 14, 140),
  ],
  reservedSpaces: [{ id: "CH04-A01-ENCOUNTER-SPACE", x: 370, y: 130, w: 500, h: 350 }],
  markers: [
    { id: "CH04-A01-WALL", kind: "clue", x: 250, y: 146, label: "刻满记号的石壁", labelBelow: true },
    { id: "CH04-A01-VAYNE", kind: "npc", x: 316, y: 158, label: "维恩", clothes: "scholar" },
    { id: "CH04-A01-NAME", kind: "clue", x: 162, y: 146, label: "划掉的记号", labelBelow: true, showWhenFlag: "ch04_chisel_taken", hideWhenFlag: CARVED },
    { id: "CH04-A01-READER", kind: "npc", x: 198, y: 164, label: "", clothes: "worn", showWhenFlag: "ch04_commission_thanked" },
    { id: "CH04-A01-EXIT-EAST", kind: "exit", x: 944, y: 300, label: "修复团体营地" },
  ],
  closedWays: [{ id: "CH04-A01-DOOR", trigger: { x: 874, y: 256, w: 36, h: 88 }, flag: SEEN, text: "先和维恩看看石壁。", first: [{ flag: FOUGHT, text: "路还被挡着。" }] }],
  exits: [
    {
      id: "CH04-A01-EXIT-EAST",
      markerId: "CH04-A01-EXIT-EAST",
      trigger: { x: 936, y: 260, w: 24, h: 80 },
      requiresFlags: [SEEN],
      onReach: { stage: "ch04_camp", objectiveId: "CH04-OBJ-CAMP", transition: { areaId: "CH04-A02", position: { x: 30, y: 300 }, facing: "east" } },
    },
  ],
};
