/**
 * @module data/areas/ch01-a02-dry-creek-trail
 * Responsibility: greybox layout of chapter 1 area CH01-A02 (dry creek entrance and forest trail),
 *   L1 placeholder geometry.
 * Owns state: none (static content; frozen by app/ at startup).
 * Public API: AREA_CH01_A02
 * Depends on: none
 *
 * Source: design/03-level-design/chapter-01/areas/02-dry-creek-trail.md, the forest entrance part of
 * design/04-visual-art/chapter1-scene-and-map-overall-design-v0.1.md (section 3) and work order 0032.
 * Same units as A01 (960x540). Coordinates are greybox values and are expected to change after playtests.
 * Layout: entry on the west edge (from the village's east exit); the trail runs east along the north bank
 * of the dry creek bed; a fallen log blocks the straight trail and the trail visibly bends south around it;
 * a short side path leads north to an old facility lookout (skippable; since 0046 its record can be
 * observed, CH01-E013); the
 * abnormal water trace sits on the bank beside the trail; the exit to the deep forest is on the east edge
 * and, since 0035, moves the player into A03.
 */
export const AREA_CH01_A02 = {
  id: "CH01-A02",
  order: "A02",
  name: "A02 枯溪入口与林间小径",
  width: 960,
  height: 540,
  // Not solid; purely visual. The creek bed is drawn as a former waterway (cracked, banked), not a road.
  decor: [
    { kind: "creek", x: 0, y: 250, w: 300, h: 40, label: "干涸河床" },
    { kind: "creek", x: 300, y: 235, w: 340, h: 40, label: "" },
    { kind: "creek", x: 640, y: 255, w: 320, h: 40, label: "" },
    { kind: "trail", x: 0, y: 118, w: 420, h: 24, label: "" },
    // Bend around the fallen log: south, east, back north.
    { kind: "trail", x: 380, y: 130, w: 24, h: 77, label: "" },
    { kind: "trail", x: 380, y: 183, w: 140, h: 24, label: "" },
    { kind: "trail", x: 496, y: 118, w: 24, h: 89, label: "" },
    { kind: "trail", x: 496, y: 118, w: 464, h: 24, label: "" },
    // Spur down to the water trace on the bank.
    { kind: "trail", x: 290, y: 130, w: 24, h: 70, label: "" },
    // Skippable side path to the old facility lookout.
    { kind: "sidepath", x: 640, y: 48, w: 16, h: 72, label: "" },
    { kind: "wetstone", x: 288, y: 210, w: 34, h: 18, label: "" },
  ],
  obstacles: [
    { id: "fallen-log", kind: "log", x: 420, y: 96, w: 24, h: 82 },
    { id: "boulder-north", kind: "rock", x: 400, y: 40, w: 70, h: 56 },
    { id: "rock-01", kind: "rock", x: 150, y: 236, w: 26, h: 16 },
    { id: "rock-02", kind: "rock", x: 560, y: 278, w: 30, h: 18 },
    { id: "rock-03", kind: "rock", x: 780, y: 238, w: 28, h: 16 },
    { id: "tree-01", kind: "tree", x: 40, y: 30, w: 40, h: 40 },
    { id: "tree-02", kind: "tree", x: 180, y: 40, w: 40, h: 40 },
    { id: "tree-03", kind: "tree", x: 300, y: 30, w: 40, h: 40 },
    { id: "tree-04", kind: "tree", x: 560, y: 40, w: 40, h: 40 },
    { id: "tree-05", kind: "tree", x: 720, y: 40, w: 40, h: 40 },
    { id: "tree-06", kind: "tree", x: 850, y: 30, w: 40, h: 40 },
    { id: "tree-07", kind: "tree", x: 100, y: 360, w: 50, h: 50 },
    { id: "tree-08", kind: "tree", x: 300, y: 380, w: 50, h: 50 },
    { id: "tree-09", kind: "tree", x: 520, y: 360, w: 50, h: 50 },
    { id: "tree-10", kind: "tree", x: 700, y: 380, w: 50, h: 50 },
    { id: "tree-11", kind: "tree", x: 860, y: 360, w: 50, h: 50 },
  ],
  markers: [
    { id: "CH01-A02-TRACE", kind: "trace", x: 305, y: 220, label: "异常水痕" },
    { id: "CH01-A02-LOOKOUT", kind: "clue", x: 648, y: 40, label: "旧设施观察点" },
    { id: "CH01-A02-EXIT-DEEP-FOREST", kind: "exit", x: 944, y: 130, label: "通往森林深处" },
  ],
  exits: [
    {
      id: "CH01-A02-EXIT-DEEP-FOREST",
      markerId: "CH01-A02-EXIT-DEEP-FOREST",
      trigger: { x: 928, y: 110, w: 32, h: 40 },
      // 0032 decision 1: observing the trace is not required; only the creek quest must be active.
      requiresQuests: { "CH01-Q002": "active" },
      // 0035: into A03; the objective stays "follow the creek" until the barrier is found there.
      onReach: {
        stage: "forest_deep",
        objectiveId: "CH01-OBJ-FOLLOW-CREEK",
        transition: { areaId: "CH01-A03", position: { x: 30, y: 300 }, facing: "east" },
      },
    },
  ],
};
