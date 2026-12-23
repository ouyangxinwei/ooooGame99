/**
 * @module data/areas/ch02-a01-old-trade-road
 * Responsibility: layout of chapter 2 area CH02-A01, the old trade road beside the dry canal.
 * Owns state: none (static content).
 * Public API: AREA_CH02_A01
 * Depends on: none
 *
 * Design: design/03-level-design/chapter-02/chapter-02-master-v1.0.md section 2. Drawn by the
 * program (render/land-looks) until there is a picture. The road runs east; the bridge over the gully is broken, so the way goes round its south end. The city can
 * be seen far off in the north-east. There is no way back into chapter 1.
 */
export const AREA_CH02_A01 = {
  id: "CH02-A01",
  order: "A01",
  name: "旧商路",
  width: 960,
  height: 540,
  mapRoad: [[0, 300], [316, 300], [316, 440], [508, 440], [508, 300], [960, 300]],
  ground: "land",
  backdrop: "scene.old-trade-road",
  decor: [
    { kind: "road", x: 0, y: 288, w: 384, h: 24, label: "" },
    { kind: "road", x: 440, y: 288, w: 520, h: 24, label: "" },
    { kind: "road", x: 306, y: 312, w: 20, h: 138, label: "" },
    { kind: "road", x: 326, y: 430, w: 172, h: 20, label: "" },
    { kind: "road", x: 498, y: 312, w: 20, h: 138, label: "" },
    // The canal the road has always followed: dry on both sides of the gully.
    { kind: "channel", x: 0, y: 108, w: 384, h: 26, label: "" },
    { kind: "channel", x: 440, y: 108, w: 520, h: 26, label: "" },
    { kind: "label", look: "none", x: 210, y: 128, w: 0, h: 0, label: "干涸的水渠" },
    { kind: "farCity", x: 712, y: 4, w: 236, h: 42, label: "" },
  ],
  obstacles: [
    { id: "slope-north-west", kind: "cliff", x: 0, y: 0, w: 384, h: 84 },
    { id: "slope-north", kind: "cliff", x: 440, y: 0, w: 260, h: 84 },
    { id: "woods-north-east", kind: "thicket", x: 700, y: 46, w: 260, h: 38 },
    { id: "gully", kind: "gully", x: 384, y: 0, w: 56, h: 400 },
    { id: "bridge-west", kind: "brokenBridge", x: 376, y: 286, w: 26, h: 28, gapOn: "east" },
    { id: "bridge-east", kind: "brokenBridge", x: 426, y: 286, w: 22, h: 28, gapOn: "west" },
    { id: "slope-south-west", kind: "cliff", x: 0, y: 484, w: 600, h: 56 },
    { id: "woods-south-east", kind: "thicket", x: 600, y: 440, w: 360, h: 100 },
    { id: "tree-01", kind: "tree", x: 90, y: 180, w: 40, h: 40 },
    { id: "tree-02", kind: "tree", x: 200, y: 380, w: 40, h: 40 },
    { id: "tree-03", kind: "tree", x: 520, y: 170, w: 40, h: 40 },
  ],
  markers: [
    { id: "CH02-A01-BRIDGE", kind: "clue", x: 340, y: 270, label: "断桥" },
    { id: "CH02-A01-CITY", kind: "clue", x: 830, y: 64, label: "远处的古代城市" },
    { id: "CH02-A01-EXIT-EAST", kind: "exit", x: 944, y: 300, label: "驿站峡谷" },
  ],
  reservedSpaces: [{ id: "CH02-A01-ENCOUNTER-SPACE", x: 600, y: 160, w: 280, h: 270 }],
  exits: [
    {
      id: "CH02-A01-EXIT-EAST",
      markerId: "CH02-A01-EXIT-EAST",
      trigger: { x: 928, y: 270, w: 32, h: 60 },
      requiresFlags: ["ch02_road_fight_done"],
      refusalHints: [{ flag: "ch02_road_fight_done", text: "林间的身影还在附近。先回头看看。" }],
      onReach: { stage: "ch02_canyon", objectiveId: "CH02-OBJ-ROAD", transition: { areaId: "CH02-A02", position: { x: 30, y: 402 }, facing: "east" } },
    },
  ],
};
