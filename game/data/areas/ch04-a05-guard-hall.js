/**
 * @module data/areas/ch04-a05-guard-hall
 * Responsibility: layout of chapter 4 area CH04-A05, the round hall of the core's guardian.
 * Owns state: none (static content).
 * Public API: AREA_CH04_A05
 * Depends on: none
 *
 * Design: design/03-level-design/chapter-04/chapter-04-master-v1.0.md sections 2, 5 and 6. Drawn by the program
 * (render/ruins-layer, render/core-looks) until there is a picture. A short passage leads down from the control room.
 * A dry channel crosses the hall (combat design section 4.1). In the west a door leads straight to the camp; it opens
 * from this side only, once the guardian stands still.
 */
const STOPPED = "ch04_guardian_stopped";
const SHORTCUT = "ch04_shortcut_open";
const look = (name, x, y, w, h, more = {}) => ({ kind: name, x, y, w, h, label: "", ...more });
const wall = (id, x, y, w, h, more = {}) => ({ id, kind: "ruin", x, y, w, h, ...more });
const ring = (x, y, r) => look("fallenRing", x - r, y - r * 0.5, 2 * r, r, { showWhenFlag: STOPPED });
const STILL_MOVING = "守卫还在动，出不去。";

export const AREA_CH04_A05 = {
  id: "CH04-A05",
  order: "A05",
  name: "守护室",
  width: 960,
  height: 540,
  ground: "ruins",
  backdrop: "scene.core-guard-hall",
  mapRoad: [[480, 0], [480, 310], [0, 310]],
  decor: [
    look("ruinfloor", 440, 0, 80, 120),
    look("ruinfloor", 80, 120, 800, 380),
    look("ruinfloor", 0, 270, 80, 80),
    look("roundFloor", 350, 130, 420, 360),
    look("walkway", 466, 0, 28, 130),
    // Water stands ready above; the channel below it is dry.
    look("basin", 288, 58, 68, 62),
    look("basinWater", 288, 58, 68, 62, { depth: 3 }),
    look("channel", 300, 120, 44, 380),
    { kind: "label", look: "none", x: 116, y: 258, w: 0, h: 0, label: "守卫的侧门", hideWhenFlag: SHORTCUT },
    ring(420, 220, 34),
    ring(610, 400, 27),
    ring(690, 250, 20),
  ],
  waterways: {
    near: { x: 80, y: 120, w: 800, h: 380 },
    // Only the basin has water, and it stands. Round the pillar there is none: the guardian is not made of it.
    paths: [{ points: [[322, 66], [322, 112]], end: "still" }],
  },
  obstacles: [
    wall("wall-north-west", 0, 0, 288, 120),
    wall("basin-back", 288, 0, 68, 58),
    wall("fight-basin", 288, 58, 68, 62, { look: "none" }),
    wall("wall-north-middle", 356, 0, 84, 120),
    wall("wall-north-east", 520, 0, 440, 120),
    wall("wall-south", 0, 500, 960, 40),
    wall("wall-west-north", 0, 120, 80, 150),
    { id: "side-door", kind: "gate", x: 62, y: 270, w: 18, h: 80, openWhenFlag: SHORTCUT },
    wall("wall-west-south", 0, 350, 80, 150),
    wall("wall-east", 880, 120, 80, 380),
    // The hall is round: its corners are filled.
    wall("corner-north-west", 80, 120, 56, 44),
    wall("corner-north-east", 824, 120, 56, 44),
    wall("corner-south-west", 80, 456, 56, 44),
    wall("corner-south-east", 824, 456, 56, 44),
  ],
  reservedSpaces: [{ id: "CH04-A05-ENCOUNTER-SPACE", x: 160, y: 166, w: 600, h: 290 }],
  markers: [
    { id: "CH04-A05-VALVE", kind: "lever", x: 278, y: 330, label: "干水道的阀门" },
    // The pillar stands at the side afterwards, its rings lie on the floor; one walks over them.
    { id: "CH04-A05-PILLAR", kind: "guardian", figure: "coreGuardian", x: 790, y: 210, label: "指令石柱", showWhenFlag: STOPPED },
    { id: "CH04-A05-SIDE-DOOR", kind: "lever", x: 94, y: 310, label: "", hideWhenFlag: SHORTCUT },
    { id: "CH04-A05-EXIT-NORTH", kind: "exit", facing: "north", x: 480, y: 16, label: "核心控制室", labelBelow: true },
    { id: "CH04-A05-EXIT-WEST", kind: "exit", facing: "west", x: 16, y: 310, label: "修复团体营地", showWhenFlag: SHORTCUT },
  ],
  exits: [
    { id: "CH04-A05-EXIT-NORTH", markerId: "CH04-A05-EXIT-NORTH", trigger: { x: 440, y: 0, w: 80, h: 16 }, fightText: STILL_MOVING, onReach: { transition: { areaId: "CH04-A04", position: { x: 480, y: 462 }, facing: "north" } } },
    { id: "CH04-A05-EXIT-WEST", markerId: "CH04-A05-EXIT-WEST", trigger: { x: 0, y: 270, w: 16, h: 80 }, requiresFlags: [SHORTCUT], onReach: { transition: { areaId: "CH04-A02", position: { x: 600, y: 462 }, facing: "north" } } },
  ],
};
