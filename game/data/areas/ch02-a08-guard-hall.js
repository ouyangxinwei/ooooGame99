/**
 * @module data/areas/ch02-a08-guard-hall
 * Responsibility: layout of chapter 2 area CH02-A08, the hall in front of the way into the depth.
 * Owns state: none (static content).
 * Public API: AREA_CH02_A08
 * Depends on: none
 *
 * Design: design/03-level-design/chapter-02/chapter-02-master-v1.0.md sections 2, 4 and 5. Drawn by the program
 * (render/ruins-layer) until there is a picture. The water of the chamber comes in from the west and fills the basin above
 * the dry channel in the middle of the hall. In the east the entrance into the depth, the table with the record beside it.
 */
const STOPPED = "ch02_guard_stopped";
const DONE = "ch02_completed";
const look = (name, x, y, w, h, more = {}) => ({ kind: name, x, y, w, h, label: "", ...more });
const wall = (id, x, y, w, h, more = {}) => ({ id, kind: "ruin", x, y, w, h, ...more });

export const AREA_CH02_A08 = {
  id: "CH02-A08",
  order: "A08",
  name: "守卫大厅",
  width: 960,
  height: 540,
  ground: "ruins",
  backdrop: "scene.guard-hall",
  mapRoad: [[0, 280], [960, 280]],
  decor: [
    look("ruinfloor", 0, 60, 906, 420),
    look("walkway", 0, 266, 424, 28),
    look("walkway", 468, 266, 492, 28),
    // From the chamber: along the south, up the west side and into the basin.
    look("channel", 0, 416, 96, 24),
    look("channel", 96, 84, 24, 356),
    look("channel", 120, 84, 292, 24),
    look("water", 0, 424, 104, 8, { flow: "east" }),
    look("water", 104, 92, 8, 340, { flow: "north" }),
    look("water", 104, 92, 310, 8, { flow: "east" }),
    look("landing", 92, 264, 32, 32),
    look("basin", 412, 66, 68, 64),
    look("basinWater", 412, 66, 68, 64, { depth: 3 }),
    look("channel", 424, 130, 44, 310),
  ],
  waterways: {
    near: { x: 0, y: 46, w: 960, h: 448 },
    paths: [
      { points: [[4, 428], [108, 428], [108, 96], [446, 96]], end: "flows" },
      // Further on, under the floor: it comes and stays away.
      { points: [[480, 96], [640, 96]], end: "broken" },
      { points: [[730, 96], [840, 96], [840, 250], [950, 250]], end: "still" },
    ],
  },
  obstacles: [
    wall("wall-north", 0, 46, 960, 14),
    wall("wall-south", 0, 480, 960, 14),
    wall("fight-basin", 412, 66, 68, 64, { look: "none" }),
    wall("wall-east-north", 906, 60, 18, 176),
    wall("wall-east-south", 906, 324, 18, 156),
    { id: "deep-gate", kind: "gate", x: 906, y: 236, w: 18, h: 88, openWhenFlag: DONE },
    // The table with the record of the whole network.
    wall("record-table", 812, 150, 56, 24),
  ],
  reservedSpaces: [{ id: "CH02-A08-ENCOUNTER-SPACE", x: 180, y: 130, w: 600, h: 350 }],
  markers: [
    { id: "CH02-A08-VALVE", kind: "lever", x: 402, y: 250, label: "阀门" },
    // Where the guard stands once it has stopped: beside the entrance, out of the way.
    { id: "CH02-A08-GUARD", kind: "guardian", figure: "gatekeeper", x: 860, y: 410, label: "停下的守卫", showWhenFlag: STOPPED },
    { id: "CH02-A08-DEEP-WAY", kind: "clue", x: 888, y: 280, label: "深层入口", hideWhenFlag: DONE },
    { id: "CH02-A08-EXIT-DEEP", kind: "exit", x: 944, y: 280, label: "深层入口", showWhenFlag: DONE },
    { id: "CH02-A08-RECORD", kind: "clue", x: 840, y: 162, label: "记录台" },
    { id: "CH02-A08-VAYNE", kind: "npc", x: 788, y: 172, label: "维恩", clothes: "scholar", showWhenFlag: STOPPED },
    { id: "CH02-A08-EXIT-WEST", kind: "exit", facing: "west", x: 16, y: 280, label: "蓄水室" },
  ],
  exits: [
    { id: "CH02-A08-EXIT-WEST", markerId: "CH02-A08-EXIT-WEST", trigger: { x: 0, y: 60, w: 16, h: 420 }, onReach: { transition: { areaId: "CH02-A07", position: { x: 934, y: 280 }, facing: "west" } } },
    // The end of the chapter.
    { id: "CH02-A08-EXIT-DEEP", markerId: "CH02-A08-EXIT-DEEP", trigger: { x: 932, y: 236, w: 28, h: 88 }, requiresFlags: [DONE], onReach: { stage: "ch02_complete", objectiveId: "CH02-OBJ-CHAPTER-DONE" } },
    {
      // 0194: by the button at the end of the chapter, not by walking; also for saves made in front of the open way.
      id: "CH02-A08-NEXT-CHAPTER",
      nextChapter: true,
      requiresFlags: [DONE],
      onReach: {
        stage: "ch03_gallery",
        objectiveId: "CH03-OBJ-GALLERY",
        startQuests: ["CH03-Q001"],
        transition: { areaId: "CH03-A01", position: { x: 60, y: 280 }, facing: "east", checkpointId: "CH03-CP01" },
      },
    },
  ],
};
