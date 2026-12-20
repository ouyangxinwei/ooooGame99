/**
 * @module data/areas/ch01-a01-border-village
 * Responsibility: greybox layout of chapter 1 area CH01-A01 (border village), L1 placeholder geometry.
 * Owns state: none (static content; frozen by app/ at startup).
 * Public API: AREA_CH01_A01
 * Depends on: none
 *
 * Source: design/03-level-design/chapter-01/areas/01-border-village.md and the village section of
 * design/04-visual-art/chapter1-scene-and-map-overall-design-v0.1.md. Coordinates are greybox values
 * in logical units (one unit = one logical pixel of the 960x540 view) and are expected to change.
 * Rects are { x, y, w, h } with (x, y) at the top-left corner.
 */
export const AREA_CH01_A01 = {
  id: "CH01-A01",
  order: "A01",
  name: "A01 边境村庄",
  width: 960,
  height: 540,
  // Walkable ground drawn under everything; purely visual.
  decor: [
    { kind: "yard", x: 110, y: 35, w: 330, h: 140, label: "居民生活区" },
    { kind: "field", x: 625, y: 430, w: 120, h: 85, label: "干枯菜地" },
    { kind: "field", x: 790, y: 430, w: 130, h: 85, label: "" },
    { kind: "plaza", x: 380, y: 190, w: 220, h: 170, label: "古树广场" },
    { kind: "road", x: 0, y: 303, w: 400, h: 24, label: "" },
    { kind: "road", x: 240, y: 170, w: 20, h: 135, label: "" },
    { kind: "road", x: 580, y: 110, w: 24, h: 90, label: "" },
    { kind: "road", x: 580, y: 110, w: 380, h: 24, label: "" },
    { kind: "road", x: 600, y: 335, w: 120, h: 20, label: "" },
    { kind: "road", x: 690, y: 335, w: 20, h: 95, label: "" },
    { kind: "bridge", x: 680, y: 386, w: 40, h: 26, label: "" },
    { kind: "buckets", x: 446, y: 212, w: 40, h: 10, label: "排队的水桶" },
  ],
  // Solid rectangles; the player body may not overlap them.
  obstacles: [
    { id: "house-01", kind: "house", x: 140, y: 60, w: 80, h: 60 },
    { id: "house-02", kind: "house", x: 300, y: 55, w: 80, h: 60 },
    { id: "house-03", kind: "house", x: 80, y: 380, w: 90, h: 70 },
    { id: "house-04", kind: "house", x: 230, y: 390, w: 80, h: 60 },
    { id: "ancient-tree", kind: "tree", x: 465, y: 240, w: 50, h: 50 },
    { id: "well", kind: "well", x: 405, y: 205, w: 22, h: 22 },
    { id: "dry-canal-west", kind: "canal", x: 600, y: 390, w: 80, h: 18 },
    { id: "dry-canal-east", kind: "canal", x: 720, y: 390, w: 240, h: 18 },
  ],
  // Points of interest shown on the map; not solid.
  markers: [
    { id: "CH01-A01-NPC-EVE", kind: "npc", x: 548, y: 262, label: "伊芙" },
    { id: "CH01-A01-EXIT-FOREST", kind: "exit", x: 912, y: 122, label: "通往枯溪" },
    { id: "CH01-A01-CANAL-MARK", kind: "clue", x: 640, y: 380, label: "停用水渠" },
  ],
  // Exits: entering the trigger with every requirement met reaches the exit and applies onReach in the
  // same logic step (0032): stage, objective, quests started, and the move into the next area.
  exits: [
    {
      id: "CH01-A01-EXIT-FOREST",
      markerId: "CH01-A01-EXIT-FOREST",
      trigger: { x: 896, y: 106, w: 32, h: 32 },
      requiresFlags: ["ch01_investigation_started"],
      onReach: {
        stage: "creek_trail",
        objectiveId: "CH01-OBJ-FOLLOW-CREEK",
        startQuests: ["CH01-Q002"],
        transition: { areaId: "CH01-A02", position: { x: 30, y: 130 }, facing: "east" },
      },
    },
  ],
};
