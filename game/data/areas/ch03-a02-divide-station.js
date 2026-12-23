/**
 * @module data/areas/ch03-a02-divide-station
 * Responsibility: layout of chapter 3 area CH03-A02, the keepers' station where one stream is divided for two ends.
 * Owns state: none (static content).
 * Public API: AREA_CH03_A02
 * Depends on: none
 *
 * Design: design/03-level-design/chapter-03/chapter-03-master-v1.0.md sections 2, 3, 4 and 6.4. Drawn by the program
 * (render/ruins-layer, render/deep-looks, render/puzzle-layer) until there is a picture. Water comes in from the west to
 * a stone with three openings. Only when it reaches the wheel from above and from below at once does the wheel turn; it
 * lifts the slabs from the map of the network and opens the door in the east.
 */
const TURNING = "ch03_wheel_turning";
const MAP = "ch03_map_seen";
const PIPE = "ch03_pipe_open";
const look = (name, x, y, w, h, more = {}) => ({ kind: name, x, y, w, h, label: "", ...more });
const water = (x, y, w, h, flow, showWhenFlag, more = {}) => look("water", x, y, w, h, { flow, ...(showWhenFlag ? { showWhenFlag } : {}), ...more });
const wall = (id, x, y, w, h, more = {}) => ({ id, kind: "ruin", x, y, w, h, ...more });
const stone = (id, x, y) => wall(`station-stone-${id}`, x - 28, y - 28, 56, 56, { look: "none" });

export const AREA_CH03_A02 = {
  id: "CH03-A02",
  order: "A02",
  name: "分流维护站",
  width: 960,
  height: 540,
  ground: "ruins",
  backdrop: "scene.divide-station",
  mapRoad: [[0, 438], [960, 438]],
  decor: [
    look("ruinfloor", 0, 60, 910, 420),
    look("walkway", 0, 424, 960, 28),
    // In from the west, up and down from the first stone, and round to the wheel on both sides.
    look("channel", 0, 208, 222, 24),
    look("channel", 238, 148, 24, 44),
    look("channel", 238, 248, 24, 84),
    look("channel", 262, 308, 100, 24),
    look("channel", 278, 108, 84, 24),
    look("channel", 418, 108, 194, 24),
    look("channel", 588, 132, 24, 28),
    look("channel", 418, 308, 194, 24),
    look("channel", 588, 280, 24, 28),
    look("oldwater", 278, 104, 84, 32),
    look("oldwater", 262, 304, 100, 32),
    look("oldwater", 418, 104, 170, 32),
    look("oldwater", 418, 304, 170, 32),
    water(0, 215, 222, 10, "east"),
    water(246, 148, 8, 44, "north", "ch03_station_up"),
    water(278, 116, 84, 8, "east", "ch03_station_turn_on"),
    water(418, 116, 186, 8, "east", "ch03_station_upper"),
    water(596, 116, 8, 44, "south", "ch03_station_upper"),
    water(246, 248, 8, 76, "south", "ch03_station_down"),
    water(246, 316, 116, 8, "east", "ch03_station_down"),
    water(418, 316, 186, 8, "east", "ch03_station_lower"),
    water(596, 280, 8, 44, "north", "ch03_station_lower"),
    // Turned the wrong way a stone lets it run off over the floor.
    look("puddle", 276, 208, 52, 22, { showWhenFlag: "ch03_station_spill" }),
    look("puddle", 170, 110, 52, 22, { showWhenFlag: "ch03_station_turn_back" }),
    // What is left over stands in a small basin; behind the gate an old pipe goes on to the east.
    look("basin", 812, 282, 40, 40),
    look("basinWater", 812, 282, 40, 40, { depth: 2 }),
    look("channel", 852, 294, 58, 16),
    look("water", 862, 300, 48, 4, { flow: "east", showWhenFlag: PIPE, appearFrom: "west", appearMs: 700 }),
    look("waterWheel", 540, 160, 120, 120, { hideWhenFlag: TURNING }),
    look("waterWheel", 540, 160, 120, 120, { showWhenFlag: TURNING, turning: true }),
    { kind: "label", look: "none", x: 688, y: 212, w: 0, h: 0, label: "水轮" },
  ],
  waterways: {
    near: { x: 0, y: 60, w: 700, h: 340 },
    paths: [
      { points: [[4, 220], [222, 220]], end: "still", hideWhenFlag: "ch03_station_fed" },
      { points: [[4, 220], [250, 220]], end: "flows", showWhenFlag: "ch03_station_fed" },
      { points: [[250, 220], [322, 220]], end: "broken", showWhenFlag: "ch03_station_spill" },
      { points: [[250, 220], [250, 148]], end: "still", showWhenFlag: "ch03_station_up", hideWhenFlag: "ch03_station_turn_wet" },
      { points: [[250, 220], [250, 120], [176, 120]], end: "broken", showWhenFlag: "ch03_station_turn_back" },
      { points: [[250, 220], [250, 120], [362, 120]], end: "still", showWhenFlag: "ch03_station_turn_on", hideWhenFlag: "ch03_station_upper" },
      { points: [[250, 220], [250, 120], [600, 120], [600, 164]], end: "flows", showWhenFlag: "ch03_station_upper" },
      { points: [[250, 220], [250, 320], [362, 320]], end: "still", showWhenFlag: "ch03_station_down", hideWhenFlag: "ch03_station_lower" },
      { points: [[250, 220], [250, 320], [600, 320], [600, 276]], end: "flows", showWhenFlag: "ch03_station_lower" },
    ],
  },
  obstacles: [
    wall("wall-north", 0, 46, 960, 14),
    wall("wall-south", 0, 480, 960, 14),
    wall("wall-west", 0, 60, 14, 336),
    wall("wall-east", 910, 60, 14, 336),
    { id: "east-gate", kind: "gate", x: 910, y: 396, w: 14, h: 84, openWhenFlag: TURNING },
    stone("a", 250, 220),
    stone("b", 250, 120),
    stone("c", 390, 120),
    stone("d", 390, 320),
    wall("wheel", 540, 160, 120, 120, { look: "none" }),
    wall("rest-basin", 812, 282, 40, 40, { look: "none" }),
    { id: "small-gate", kind: "gate", x: 852, y: 290, w: 8, h: 24, openWhenFlag: PIPE },
    // On the wall: the network. The slabs before it are lifted by the wheel, with those of the shelf below.
    wall("zone-map", 716, 28, 150, 92, { look: "zoneMap" }),
    wall("zone-map-slabs", 716, 28, 150, 92, { look: "cover", cover: true, openWhenFlag: TURNING }),
    wall("log-shelf", 676, 296, 60, 24, { look: "facility" }),
    wall("log-shelf-slab", 676, 296, 60, 24, { look: "cover", cover: true, openWhenFlag: TURNING }),
  ],
  markers: [
    { id: "CH03-A02-STONE-A", kind: "puzzle", look: "tee", x: 250, y: 220, label: "石槽一", wetWhenFlag: "ch03_station_fed" },
    { id: "CH03-A02-STONE-B", kind: "puzzle", look: "elbow", x: 250, y: 120, label: "石槽二", wetWhenFlag: "ch03_station_turn_wet" },
    { id: "CH03-A02-STONE-C", kind: "puzzle", look: "straight", x: 390, y: 120, label: "石槽三", wetWhenFlag: "ch03_station_upper" },
    { id: "CH03-A02-STONE-D", kind: "puzzle", look: "straight", x: 390, y: 320, label: "石槽四", wetWhenFlag: "ch03_station_lower" },
    { id: "CH03-A02-RESET", kind: "puzzle", look: "reset", x: 480, y: 220, label: "复位石盘" },
    { id: "CH03-A02-MAP", kind: "clue", x: 791, y: 126, label: "分区图", labelBelow: true, showWhenFlag: TURNING },
    { id: "CH03-A02-VAYNE", kind: "npc", x: 850, y: 156, label: "维恩", clothes: "scholar" },
    { id: "CH03-A02-LOG", kind: "clue", x: 706, y: 326, label: "封存的调节日志", labelBelow: true, showWhenFlag: TURNING },
    { id: "CH03-A02-SMALL-GATE", kind: "clue", x: 852, y: 338, label: "有记号的小闸", labelBelow: true },
    { id: "CH03-A02-EXIT-WEST", kind: "exit", facing: "west", x: 16, y: 438, label: "输水主廊" },
    { id: "CH03-A02-EXIT-EAST", kind: "exit", x: 944, y: 438, label: "失衡边缘" },
  ],
  closedWays: [{ id: "CH03-A02-DOOR", trigger: { x: 866, y: 396, w: 44, h: 84 }, flag: TURNING, text: "门和水轮连在一起。先让水轮转起来。" }],
  exits: [
    { id: "CH03-A02-EXIT-WEST", markerId: "CH03-A02-EXIT-WEST", trigger: { x: 0, y: 396, w: 16, h: 84 }, onReach: { transition: { areaId: "CH03-A01", position: { x: 934, y: 280 }, facing: "west" } } },
    {
      id: "CH03-A02-EXIT-EAST",
      markerId: "CH03-A02-EXIT-EAST",
      trigger: { x: 936, y: 396, w: 24, h: 84 },
      requiresFlags: [TURNING, MAP],
      refusalHints: [{ flag: MAP, text: "先和维恩看看分区图。" }],
      onReach: { stage: "ch03_edge", objectiveId: "CH03-OBJ-EDGE", transition: { areaId: "CH03-A03", position: { x: 30, y: 420 }, facing: "east" } },
    },
  ],
};
