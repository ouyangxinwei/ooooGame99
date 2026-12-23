/**
 * @module data/areas/ch03-a01-main-gallery
 * Responsibility: layout of chapter 3 area CH03-A01, the great gallery the water of the whole network runs through.
 * Owns state: none (static content).
 * Public API: AREA_CH03_A01
 * Depends on: none
 *
 * Design: design/03-level-design/chapter-03/chapter-03-master-v1.0.md sections 2, 3 and 4. Drawn by the program
 * (render/ruins-layer, render/deep-looks) until there is a picture. Along the south water runs east, joined by other
 * channels; along the north all is dry, below a branch somebody walled up. Only who has looked at it gets on to the
 * guard. The door in the west fell shut behind the player: there is no way back into chapter 2.
 */
const SEEN = "ch03_sealed_branch_seen";
const FOUGHT = "ch03_gallery_fight_done";
const look = (name, x, y, w, h, more = {}) => ({ kind: name, x, y, w, h, label: "", ...more });
const wall = (id, x, y, w, h, more = {}) => ({ id, kind: "ruin", x, y, w, h, ...more });
const mouth = (id, x) => wall(id, x, 16, 52, 44, { look: "pipeMouth" });

export const AREA_CH03_A01 = {
  id: "CH03-A01",
  order: "A01",
  name: "输水主廊",
  width: 960,
  height: 540,
  ground: "ruins",
  backdrop: "scene.main-gallery",
  mapRoad: [[0, 280], [960, 280]],
  decor: [
    look("ruinfloor", 0, 60, 470, 420),
    look("ruinfloor", 484, 60, 426, 420),
    look("walkway", 0, 266, 960, 28),
    // North: what came out of the branch ran east. Dry.
    look("channel", 300, 60, 24, 36),
    look("channel", 300, 96, 660, 24),
    look("oldwater", 324, 94, 580, 28),
    // South: from everywhere, and all of it one way.
    look("channel", 130, 440, 24, 100),
    look("channel", 640, 440, 24, 100),
    look("channel", 0, 416, 960, 24),
    look("water", 138, 432, 8, 108, { flow: "north" }),
    look("water", 648, 432, 8, 108, { flow: "north" }),
    look("water", 0, 425, 138, 6, { flow: "east" }),
    look("water", 138, 423, 510, 10, { flow: "east" }),
    look("water", 648, 421, 312, 14, { flow: "east" }),
  ],
  waterways: {
    near: { x: 0, y: 46, w: 960, h: 448 },
    paths: [
      { points: [[4, 428], [956, 428]], end: "flows" },
      { points: [[142, 536], [142, 428]], end: "flows" },
      { points: [[652, 536], [652, 428]], end: "flows" },
      { points: [[312, 4], [312, 56]], end: "still" },
    ],
  },
  obstacles: [
    wall("wall-north", 0, 46, 960, 14),
    wall("wall-south", 0, 480, 960, 14),
    wall("wall-west-north", 0, 60, 14, 180),
    wall("wall-west-south", 0, 320, 14, 160),
    { id: "west-gate", kind: "gate", x: 0, y: 240, w: 14, h: 80 },
    mouth("mouth-01", 80),
    mouth("mouth-02", 190),
    mouth("mouth-03", 560),
    mouth("mouth-04", 680),
    mouth("mouth-05", 800),
    wall("sealed-branch", 278, 12, 68, 60, { look: "sealedStones" }),
    wall("divide-north", 470, 60, 14, 180),
    wall("divide-south", 470, 320, 14, 160),
    { id: "divide-gate", kind: "gate", x: 470, y: 240, w: 14, h: 80, openWhenFlag: SEEN },
    wall("wall-east-north", 910, 60, 14, 180),
    wall("wall-east-south", 910, 320, 14, 160),
    { id: "east-gate", kind: "gate", x: 910, y: 240, w: 14, h: 80, openWhenFlag: FOUGHT },
  ],
  reservedSpaces: [{ id: "CH03-A01-ENCOUNTER-SPACE", x: 500, y: 60, w: 410, h: 420 }],
  markers: [
    { id: "CH03-A01-BRANCH", kind: "clue", x: 312, y: 86, label: "封死的支路", labelBelow: true },
    { id: "CH03-A01-VAYNE", kind: "npc", x: 372, y: 86, label: "维恩", clothes: "scholar" },
    { id: "CH03-A01-EXIT-EAST", kind: "exit", x: 944, y: 280, label: "分流维护站" },
  ],
  closedWays: [
    { id: "CH03-A01-PASSAGE", trigger: { x: 430, y: 236, w: 40, h: 88 }, flag: SEEN, text: "先和维恩看看那条被封的支路。" },
    { id: "CH03-A01-DOOR", trigger: { x: 880, y: 236, w: 30, h: 88 }, flag: FOUGHT, text: "举盾的守卫还挡在前面。" },
  ],
  exits: [
    {
      id: "CH03-A01-EXIT-EAST",
      markerId: "CH03-A01-EXIT-EAST",
      trigger: { x: 936, y: 240, w: 24, h: 80 },
      requiresFlags: [FOUGHT],
      refusalHints: [{ flag: FOUGHT, text: "举盾的守卫还挡在前面。" }],
      onReach: { stage: "ch03_station", objectiveId: "CH03-OBJ-STATION", transition: { areaId: "CH03-A02", position: { x: 30, y: 438 }, facing: "east" } },
    },
  ],
};
