/**
 * @module data/areas/ch01-a03-dry-creek-forest
 * Responsibility: greybox layout of chapter 1 area CH01-A03 (deep dry creek forest and the maintenance
 *   entrance to the old waterway), greybox shapes that match its picture.
 * Owns state: none (static content; frozen by app/ at startup).
 * Public API: AREA_CH01_A03
 * Depends on: none
 *
 * Source: design/03-level-design/chapter-01/areas/03-dry-creek-forest.md, the exploration and maintenance
 * entrance parts of design/04-visual-art/chapter1-scene-and-map-overall-design-v0.1.md (section 3) and
 * work order 0035. Same units as A01/A02 (960x540, one screen). Coordinates are greybox values.
 * Layout: entry on the west edge (from the A02 exit); the main path runs east through an open clearing
 * kept free for the forest encounter (0036, data/ch01-encounters), turns north and east into a rock corridor; a
 * fallen barrier closes the corridor (the maintenance entrance); its lever stands just south-west of the
 * corridor, in sight of the barrier and linked to it by a drawn cable; past the barrier the path reaches
 * the exit to the old waterway on the east edge, which since 0037 moves the player into A04. A short side
 * path (0069) leaves the main path west of the encounter space, runs south along its west side and east
 * along the south bank of the creek bed to the animal tracks (skippable, observable since 0069, CH01-E014),
 * and is walked back the same way. It never enters the encounter space.
 */
export const AREA_CH01_A03 = {
  id: "CH01-A03",
  order: "A03",
  name: "A03 枯溪森林深处",
  width: 960,
  height: 540,
  // 0127: scripts/a03-background.js composes the picture on these coordinates.
  backdrop: "scene.forest-deep",
  // Not solid; purely visual.
  decor: [
    // The creek bed narrows as it goes deeper into the forest.
    { kind: "creek", x: 0, y: 408, w: 480, h: 30, label: "干涸河床" },
    { kind: "creek", x: 480, y: 420, w: 480, h: 22, label: "" },
    { kind: "trail", x: 0, y: 288, w: 532, h: 24, label: "" },
    { kind: "trail", x: 508, y: 128, w: 24, h: 184, label: "" },
    { kind: "trail", x: 508, y: 128, w: 452, h: 24, label: "" },
    // Short path to the lever, off the main path.
    { kind: "trail", x: 628, y: 140, w: 24, h: 70, label: "" },
    // 0069: skippable side path to the animal tracks, 40 wide (0065), kept outside the encounter space
    // (x 260..480, y 220..380): down its west side at x 160..200, across the creek bed, then east along
    // the creek's south bank at y 438..458 to below the tracks. Replaces the old x 372 path that crossed the
    // encounter space. Decor only: the player may walk anywhere that is not an obstacle.
    { kind: "sidepath", x: 160, y: 312, w: 40, h: 146, label: "" },
    { kind: "sidepath", x: 160, y: 438, w: 240, h: 20, label: "" },
    // Shallow tracks: a few small marks near the turn-off, fading towards the observation point (0069 WP-B,
    // evidence A). Same decor kind as the path; no new decor type.
    { kind: "sidepath", x: 206, y: 318, w: 6, h: 4, label: "" },
    { kind: "sidepath", x: 214, y: 330, w: 5, h: 4, label: "" },
    { kind: "sidepath", x: 204, y: 346, w: 6, h: 4, label: "" },
    { kind: "sidepath", x: 300, y: 462, w: 6, h: 4, label: "" },
    { kind: "sidepath", x: 336, y: 466, w: 5, h: 4, label: "" },
    { kind: "sidepath", x: 404, y: 462, w: 5, h: 4, label: "" },
    // Cable from the lever to the barrier: shows which mechanism moves which obstacle (0035 item 10).
    { kind: "cable", x: 652, y: 214, w: 120, h: 3, label: "" },
    { kind: "cable", x: 769, y: 162, w: 3, h: 55, label: "" },
  ],
  obstacles: [
    // The maintenance entrance. Blocks until CH01-E005 sets ch01_forest_gate_open (0035 item 3).
    { id: "CH01-A03-GATE", kind: "gate", x: 760, y: 118, w: 24, h: 44, sprite: "prop.forest-barrier", openWhenFlag: "ch01_forest_gate_open" },
    // Rock walls of the corridor leading to the entrance. The south wall runs to the east edge, so the
    // only way to the exit is through the entrance.
    { id: "wall-north", kind: "rock", x: 694, y: 0, w: 190, h: 118 },
    { id: "wall-south", kind: "rock", x: 694, y: 162, w: 266, h: 40 },
    // Aligned with the picture (0127): solid where it shows woods, rocks or undergrowth.
    { id: "woods-north-west", kind: "hedge", x: 0, y: 0, w: 200, h: 222 },
    { id: "woods-north", kind: "hedge", x: 200, y: 0, w: 200, h: 150 },
    { id: "woods-north-middle", kind: "hedge", x: 400, y: 0, w: 294, h: 100 },
    { id: "woods-north-east", kind: "hedge", x: 884, y: 0, w: 76, h: 100 },
    { id: "woods-east", kind: "hedge", x: 822, y: 202, w: 138, h: 164 },
    { id: "ferns", kind: "hedge", x: 690, y: 250, w: 100, h: 84 },
    { id: "boulders", kind: "rock", x: 572, y: 352, w: 130, h: 50 },
    { id: "rock-creek-west", kind: "rock", x: 58, y: 404, w: 22, h: 11 },
    { id: "rock-creek-middle", kind: "rock", x: 457, y: 401, w: 27, h: 14 },
    { id: "rock-creek-east", kind: "rock", x: 831, y: 428, w: 22, h: 11 },
    { id: "stump", kind: "log", x: 204, y: 490, w: 76, h: 50 },
    { id: "bush-south", kind: "hedge", x: 350, y: 512, w: 250, h: 28 },
    { id: "bush-south-top", kind: "hedge", x: 428, y: 492, w: 44, h: 20 },
    { id: "undergrowth-south-east", kind: "hedge", x: 650, y: 486, w: 310, h: 54 },
  ],
  markers: [
    { id: "CH01-A03-BARRIER", kind: "barrier", x: 756, y: 140, label: "堵住的维护入口" },
    { id: "CH01-A03-GATE-LEVER", kind: "lever", x: 640, y: 228, label: "操作装置" },
    { id: "CH01-A03-TRACKS", kind: "clue", trace: "prints", x: 380, y: 420, label: "动物痕迹" },
    { id: "CH01-A03-EXIT-RUINS", kind: "exit", x: 944, y: 140, label: "通往旧水道" },
  ],
  // Goes when the tracks were looked at (0148).
  pickups: [{ id: "CH01-A03-TOOTH-CHARM", itemId: "equipment.tooth-charm", eventId: "CH01-E014", x: 403, y: 424 }],
  // Space kept free for the forest encounter (0035 decision 3, used by 0036): nothing solid, no
  // checkpoint and no marker may be placed in it; CH01-CP04 and the first plan step end west of it.
  reservedSpaces: [{ id: "CH01-A03-ENCOUNTER-SPACE", x: 260, y: 220, w: 220, h: 160 }],
  exits: [
    {
      id: "CH01-A03-EXIT-RUINS",
      markerId: "CH01-A03-EXIT-RUINS",
      trigger: { x: 928, y: 120, w: 32, h: 40 },
      // 0035 needs the gate open, 0036 also the forest encounter done. 0037: no longer the end of the
      // build; the exit moves the player into A04 (stage forest_exit_reached and CH01-OBJ-A03-DONE retired).
      requiresFlags: ["ch01_forest_encounter_done", "ch01_forest_gate_open"],
      onReach: {
        stage: "waterway_ruins",
        objectiveId: "CH01-OBJ-SEARCH-RUINS",
        transition: { areaId: "CH01-A04", position: { x: 30, y: 270 }, facing: "east" },
      },
    },
  ],
};
