/**
 * @module data/areas/ch02-a05-regulating-station
 * Responsibility: layout of chapter 2 area CH02-A05, the old regulating station north of the living quarter.
 * Owns state: none (static content).
 * Public API: AREA_CH02_A05
 * Depends on: none
 *
 * Design: design/03-level-design/chapter-02/chapter-02-master-v1.0.md sections 2 and 3. Drawn by the program
 * (render/land-looks, render/ruins-layer) until there is a picture. A round hall with the regulator in the middle. Once
 * 瑟恩 has started it, water comes from the north, runs through it and on to the quarter in the south. On the north wall
 * hang the water columns: the near ones rise, the farthest sinks by one mark.
 */
const RUNNING = "ch02_station_running";
const look = (name, x, y, w, h, more = {}) => ({ kind: name, x, y, w, h, label: "", ...more });
const name = (label, x, y) => ({ kind: "label", look: "none", x, y, w: 0, h: 0, label });
const flowing = (x, y, w, h, more) => look("water", x, y, w, h, { showWhenFlag: RUNNING, ...more });
const NEAR = [616, 646, 676];
const FAR = 730;

export const AREA_CH02_A05 = {
  id: "CH02-A05",
  order: "A05",
  name: "调节分站",
  width: 960,
  height: 540,
  ground: "land",
  backdrop: "scene.regulating-station",
  mapRoad: [[620, 540], [620, 400], [480, 360]],
  decor: [
    look("road", 596, 470, 48, 20),
    look("road", 608, 490, 24, 50),
    look("farCity", 196, 0, 250, 74),
    look("ruinfloor", 194, 90, 572, 380),
    look("channel", 470, 0, 20, 226),
    look("channel", 540, 262, 28, 20),
    look("channel", 548, 282, 20, 258),
    flowing(476, 0, 8, 226, { appearFrom: "north", appearMs: 900 }),
    flowing(540, 268, 22, 8, { appearFrom: "west", appearMs: 200, appearDelayMs: 900 }),
    flowing(554, 276, 8, 264, { appearFrom: "north", appearMs: 900, appearDelayMs: 1100 }),
    // The water columns: tubes in a frame, with a mark for every step.
    look("gaugeFrame", 600, 92, 156, 84),
    ...[...NEAR, FAR].map((x) => look("gaugeTube", x, 102, 14, 64)),
    ...NEAR.map((x) => look("gaugeWater", x + 2, 150, 10, 14)),
    ...NEAR.map((x, index) => look("gaugeWater", x + 2, 116 + index * 4, 10, 34 - index * 4, { showWhenFlag: RUNNING, appearFrom: "south", appearMs: 2400, appearDelayMs: 1200 })),
    look("gaugeWater", FAR + 2, 124, 10, 40),
    look("gaugeWater", FAR + 2, 112, 10, 12, { hideWhenFlag: RUNNING, leaveTo: "south", leaveMs: 3200 }),
    name("调节设施", 420, 206),
  ],
  waterways: {
    near: { x: 180, y: 76, w: 600, h: 410 },
    paths: [
      { points: [[480, 4], [480, 220]], end: "still", hideWhenFlag: RUNNING },
      { points: [[480, 4], [480, 272], [558, 272], [558, 536]], end: "flows", showWhenFlag: RUNNING },
    ],
  },
  obstacles: [
    { id: "hall-north-west", kind: "ruin", x: 180, y: 76, w: 100, h: 14 },
    // The window: from here one sees far over the land.
    { id: "hall-window", kind: "window", x: 280, y: 76, w: 120, h: 14 },
    { id: "hall-north", kind: "ruin", x: 400, y: 76, w: 380, h: 14 },
    { id: "hall-west", kind: "ruin", x: 180, y: 90, w: 14, h: 380 },
    { id: "hall-east", kind: "ruin", x: 766, y: 90, w: 14, h: 380 },
    { id: "hall-south-west", kind: "ruin", x: 180, y: 470, w: 416, h: 20 },
    { id: "hall-south-east", kind: "ruin", x: 644, y: 470, w: 136, h: 20 },
    // Heavy corners give the hall its round shape.
    { id: "pillar-north-west", kind: "ruin", look: "block", x: 194, y: 90, w: 56, h: 56 },
    { id: "pillar-south-west", kind: "ruin", look: "block", x: 194, y: 414, w: 56, h: 56 },
    { id: "pillar-south-east", kind: "ruin", look: "block", x: 710, y: 414, w: 56, h: 56 },
    { id: "gauges", kind: "ruin", look: "none", x: 600, y: 90, w: 156, h: 86 },
    { id: "regulator", kind: "ruin", look: "regulator", x: 420, y: 226, w: 120, h: 92 },
  ],
  markers: [
    { id: "CH02-A05-THERON", kind: "npc", x: 440, y: 350, label: "瑟恩", clothes: "founder" },
    { id: "CH02-A05-GAUGE", kind: "clue", x: 678, y: 186, label: "刻度盘", labelBelow: true },
    { id: "CH02-A05-VAYNE", kind: "npc", x: 700, y: 330, label: "维恩", clothes: "scholar" },
    { id: "CH02-A05-EXIT-SOUTH", kind: "exit", facing: "south", x: 620, y: 526, label: "生活区" },
  ],
  exits: [
    {
      id: "CH02-A05-EXIT-SOUTH",
      markerId: "CH02-A05-EXIT-SOUTH",
      trigger: { x: 596, y: 524, w: 48, h: 16 },
      // The columns must be seen: the far one is what the story goes on with.
      requiresFlags: [RUNNING, "ch02_gauge_seen"],
      refusalHints: [
        { flag: RUNNING, text: "先和设施旁边的人谈谈。" },
        { flag: "ch02_gauge_seen", text: "墙上的水位管在动。先看看刻度盘。" },
      ],
      onReach: { transition: { areaId: "CH02-A04", position: { x: 620, y: 46 }, facing: "south" } },
    },
  ],
};
