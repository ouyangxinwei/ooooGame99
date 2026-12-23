/**
 * @module data/areas/ch04-a03-outer-works
 * Responsibility: layout of chapter 4 area CH04-A03, the works round the core: a race of water and its two side channels.
 * Owns state: none (static content).
 * Public API: AREA_CH04_A03
 * Depends on: none
 *
 * Design: design/03-level-design/chapter-04/chapter-04-master-v1.0.md sections 2, 4, 5 and 6. Drawn by the program
 * (render/ruins-layer, render/puzzle-layer, render/core-looks) until there is a picture. The water shoots in from the
 * north past the regulator; at the gate it parts, west to the camp and east to the core. The bypass leads part of it off
 * to a basin, and behind that lies a room nobody has entered for long. The fight fills the south, with a dry channel
 * across it (combat design section 4.1).
 */
const FOUGHT = "ch04_upkeep_fight_done";
const STEADY = "ch04_outer_steady";
const UNLOCKED = "ch04_safety_lock_open";
const FOUND = "ch04_side_room_found";
const TAKEN = "ch04_side_room_read";
const SPILL = "ch04_upkeep_spill";
const look = (name, x, y, w, h, more = {}) => ({ kind: name, x, y, w, h, label: "", ...more });
const water = (x, y, w, h, flow, showWhenFlag) => look("water", x, y, w, h, { flow, ...(showWhenFlag ? { showWhenFlag } : {}) });
const wall = (id, x, y, w, h, more = {}) => ({ id, kind: "ruin", x, y, w, h, ...more });
const pool = (x, y, w, h) => look("puddle", x, y, w, h, { showWhenFlag: SPILL });
/** A side channel with too little, just enough or too much water. */
const side = (name, x, w, flow) => [["low", 3], ["right", 8], ["over", 15]].map(([level, h]) => water(x, 180 - h / 2, w, h, flow, `ch04_upkeep_${name}_${level}`));

export const AREA_CH04_A03 = {
  id: "CH04-A03",
  order: "A03",
  name: "外围维护区",
  width: 960,
  height: 540,
  ground: "ruins",
  backdrop: "scene.outer-works",
  mapRoad: [[0, 300], [960, 300]],
  decor: [
    look("ruinfloor", 0, 60, 910, 420),
    look("walkway", 0, 286, 250, 28),
    look("walkway", 294, 286, 666, 28),
    // The race from the north, as strong as the regulator lets it be.
    look("channel", 586, 0, 28, 194),
    look("channel", 0, 168, 960, 24),
    ...[6, 12, 20].map((w, level) => water(600 - w / 2, 0, w, 182, "south", `ch04_upkeep_main_${level}`)),
    ...side("west", 0, 596, "west"),
    ...side("east", 604, 356, "east"),
    // The bypass, up to the turning stone and on to the basin.
    look("channel", 614, 68, 78, 20),
    look("channel", 670, 88, 20, 10),
    look("channel", 704, 114, 40, 20),
    water(612, 76, 72, 5, "east"),
    water(678, 78, 5, 20, "south"),
    water(704, 121, 40, 6, "east", "ch04_upkeep_buffer_fed"),
    look("basin", 740, 94, 66, 60),
    look("basinWater", 740, 94, 66, 60, { depth: 3, showWhenFlag: "ch04_upkeep_buffer_fed", appearMs: 900 }),
    // What runs over lies everywhere, until less comes in.
    pool(470, 196, 110, 26),
    pool(626, 200, 120, 28),
    pool(380, 246, 90, 24),
    pool(540, 340, 130, 30),
    pool(720, 410, 100, 26),
    pool(120, 400, 90, 26),
    // Beside the west channel water stands ready for the dry one across the hall.
    look("basin", 238, 196, 68, 44),
    look("basinWater", 238, 196, 68, 44, { depth: 3 }),
    look("channel", 250, 240, 44, 238),
    // The room behind the wall.
    look("gaugeFrame", 838, 62, 32, 44, { showWhenFlag: FOUND }),
    look("gaugeTube", 848, 68, 12, 32, { showWhenFlag: FOUND }),
    look("gaugeWater", 850, 86, 8, 14, { showWhenFlag: FOUND }),
    look("hangingCoat", 880, 62, 22, 34, { showWhenFlag: FOUND, hideWhenFlag: TAKEN }),
  ],
  waterways: {
    near: { x: 14, y: 60, w: 896, h: 420 },
    paths: [
      { points: [[600, 4], [600, 180]], end: "swirls", strength: "uneven", hideWhenFlag: STEADY },
      { points: [[600, 180], [330, 180]], end: "broken", strength: "uneven", hideWhenFlag: STEADY },
      { points: [[600, 180], [800, 180]], end: "broken", strength: "uneven", hideWhenFlag: STEADY },
      { points: [[600, 4], [600, 180], [8, 180]], end: "flows", showWhenFlag: STEADY },
      { points: [[600, 180], [952, 180]], end: "flows", showWhenFlag: STEADY },
      { points: [[600, 78], [680, 78], [680, 124], [770, 124]], end: "flows", showWhenFlag: STEADY },
    ],
  },
  obstacles: [
    wall("wall-north", 0, 46, 586, 14),
    wall("wall-north-east", 614, 46, 346, 14),
    wall("race-mouth", 586, 46, 28, 14, { look: "none" }),
    wall("wall-south", 0, 480, 960, 14),
    wall("wall-west-north", 0, 60, 14, 200),
    wall("wall-west-south", 0, 340, 14, 140),
    wall("wall-east-north", 910, 60, 14, 200),
    { id: "east-gate", kind: "gate", x: 910, y: 260, w: 14, h: 80, openWhenFlag: UNLOCKED },
    wall("wall-east-south", 910, 340, 14, 140),
    wall("workbench", 320, 62, 110, 32, { look: "workbench" }),
    wall("bypass-stone", 652, 96, 56, 56, { look: "none" }),
    wall("buffer", 740, 94, 66, 60, { look: "none" }),
    wall("fight-basin", 238, 196, 68, 44, { look: "none" }),
    wall("safety-lock", 884, 206, 26, 34, { look: "safetyLock", open: true }),
    wall("safety-lock-shut", 884, 206, 26, 34, { look: "safetyLock", cover: true, openWhenFlag: UNLOCKED }),
    // The hidden room: closed all round until the wall gives way.
    wall("room-west", 814, 60, 14, 104),
    wall("room-south-west", 828, 150, 22, 14),
    wall("room-south-east", 890, 150, 20, 14),
    wall("room-entrance", 850, 150, 40, 14, { cover: true, openWhenFlag: FOUND }),
    wall("room-mark", 830, 151, 18, 12, { look: "keepersMark" }),
    wall("room-cover", 828, 60, 82, 90, { cover: true, openWhenFlag: FOUND }),
  ],
  reservedSpaces: [{ id: "CH04-A03-ENCOUNTER-SPACE", x: 90, y: 240, w: 770, h: 240 }],
  markers: [
    { id: "CH04-A03-PRESSURE", kind: "puzzle", look: "wheel", x: 600, y: 92, label: "压力调节器" },
    { id: "CH04-A03-BYPASS", kind: "puzzle", look: "elbow", x: 680, y: 124, label: "旁路石槽", wetWhenFlag: "ch04_upkeep_stone_wet" },
    { id: "CH04-A03-GATE", kind: "puzzle", look: "splitter", x: 600, y: 180, label: "分水闸" },
    { id: "CH04-A03-RESET", kind: "puzzle", look: "reset", x: 510, y: 124, label: "复位石盘" },
    { id: "CH04-A03-VALVE", kind: "lever", x: 228, y: 340, label: "阀门" },
    { id: "CH04-A03-BENCH", kind: "clue", x: 346, y: 104, label: "维护者工作台", labelBelow: true },
    { id: "CH04-A03-CHISEL", kind: "clue", x: 410, y: 104, label: "刻刀", labelBelow: true, showWhenFlag: "ch04_commission_taken", hideWhenFlag: "ch04_chisel_taken" },
    { id: "CH04-A03-SOUND", kind: "clue", x: 870, y: 172, label: "有水声的墙", labelBelow: true, hideWhenFlag: FOUND },
    { id: "CH04-A03-GAUGE", kind: "clue", x: 856, y: 112, label: "水位管", labelBelow: true, showWhenFlag: FOUND },
    { id: "CH04-A03-VAYNE", kind: "npc", x: 790, y: 232, label: "维恩", clothes: "scholar", showWhenFlag: FOUGHT },
    { id: "CH04-A03-LOCK", kind: "clue", x: 872, y: 240, label: "安全锁" },
    { id: "CH04-A03-EXIT-WEST", kind: "exit", facing: "west", x: 16, y: 300, label: "修复团体营地" },
    { id: "CH04-A03-EXIT-EAST", kind: "exit", x: 944, y: 300, label: "核心控制室" },
  ],
  closedWays: [{ id: "CH04-A03-DOOR", trigger: { x: 874, y: 260, w: 36, h: 84 }, flag: UNLOCKED, text: "门锁着。先打开安全锁。" }],
  exits: [
    { id: "CH04-A03-EXIT-WEST", markerId: "CH04-A03-EXIT-WEST", trigger: { x: 0, y: 260, w: 16, h: 80 }, onReach: { transition: { areaId: "CH04-A02", position: { x: 934, y: 300 }, facing: "west" } } },
    {
      id: "CH04-A03-EXIT-EAST",
      markerId: "CH04-A03-EXIT-EAST",
      trigger: { x: 936, y: 260, w: 24, h: 80 },
      requiresFlags: [UNLOCKED],
      onReach: { stage: "ch04_console", objectiveId: "CH04-OBJ-CONSOLE", transition: { areaId: "CH04-A04", position: { x: 30, y: 300 }, facing: "east" } },
    },
  ],
};
