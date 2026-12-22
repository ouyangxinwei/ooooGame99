/**
 * @module data/areas/ch01-a02-dry-creek-trail
 * Responsibility: greybox layout of chapter 1 area CH01-A02 (dry creek entrance and forest trail),
 *   greybox shapes that match its picture.
 * Owns state: none (static content; frozen by app/ at startup).
 * Public API: AREA_CH01_A02
 * Depends on: none
 *
 * Source: design/03-level-design/chapter-01/areas/02-dry-creek-trail.md, the forest entrance part of
 * design/04-visual-art/chapter1-scene-and-map-overall-design-v0.1.md (section 3) and work order 0032.
 * Same units as A01 (960x540). Coordinates are greybox values and are expected to change after playtests;
 * the trail, trace, side path and creek below are also drawn into the picture, so change both together.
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
  // 0126: scripts/a02-background.js composes the picture on these coordinates.
  backdrop: "scene.dry-creek",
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
  // Not in the picture yet (0172): the last water in the bed, and the gauge the record speaks of. The gauge
  // stands on the solid shape of the lookout wall,
  // between its two posts. inGreybox: also drawn when the picture is missing.
  backdropDecor: [
    { kind: "puddles", inGreybox: true, points: [[258, 273, 15], [418, 262, 11], [742, 279, 17], [905, 274, 10]] },
    { kind: "gaugestone", inGreybox: true, x: 633, y: 12, w: 32, h: 22 },
  ],
  // Aligned with the picture (0126): solid where it shows woods, rocks, wall remains or the log.
  obstacles: [
    { id: "woods-north-west", kind: "hedge", x: 0, y: 0, w: 392, h: 100 },
    { id: "boulder-north", kind: "rock", x: 392, y: 0, w: 92, h: 94 },
    { id: "woods-north-middle", kind: "hedge", x: 484, y: 0, w: 148, h: 100 },
    { id: "lookout-wall", kind: "rock", x: 632, y: 0, w: 58, h: 34 },
    { id: "lookout-post", kind: "log", x: 666, y: 34, w: 8, h: 11 },
    { id: "woods-north-east", kind: "hedge", x: 690, y: 0, w: 270, h: 100 },
    // The log lies across the old straight trail, from the boulder down to the bend.
    { id: "fallen-log-top", kind: "log", x: 442, y: 94, w: 26, h: 30 },
    { id: "fallen-log", kind: "log", x: 426, y: 124, w: 28, h: 28 },
    { id: "fallen-log-foot", kind: "log", x: 412, y: 152, w: 28, h: 28 },
    { id: "waterway-wall-west", kind: "rock", x: 30, y: 238, w: 149, h: 15 },
    { id: "waterway-wall-east", kind: "rock", x: 679, y: 240, w: 162, h: 16 },
    { id: "rock-bank-middle", kind: "rock", x: 456, y: 220, w: 20, h: 10 },
    { id: "rock-bank-west", kind: "rock", x: 340, y: 250, w: 20, h: 11 },
    { id: "rock-bank-east", kind: "rock", x: 857, y: 248, w: 30, h: 13 },
    { id: "rock-creek-middle", kind: "rock", x: 558, y: 282, w: 34, h: 16 },
    { id: "rock-creek-east", kind: "rock", x: 680, y: 280, w: 20, h: 11 },
    { id: "undergrowth-west", kind: "hedge", x: 0, y: 362, w: 195, h: 78 },
    { id: "boulders-south", kind: "rock", x: 216, y: 408, w: 134, h: 52 },
    { id: "stump", kind: "log", x: 204, y: 490, w: 76, h: 50 },
    { id: "bush-south-west", kind: "hedge", x: 312, y: 500, w: 128, h: 40 },
    { id: "bush-south", kind: "hedge", x: 440, y: 468, w: 72, h: 72 },
    { id: "bush-south-east", kind: "hedge", x: 512, y: 502, w: 168, h: 38 },
    { id: "ferns-south-east", kind: "hedge", x: 680, y: 430, w: 92, h: 110 },
    { id: "undergrowth-east", kind: "hedge", x: 772, y: 368, w: 188, h: 172 },
  ],
  markers: [
    { id: "CH01-A02-TRACE", kind: "trace", x: 305, y: 220, label: "异常水痕" },
    { id: "CH01-A02-LOOKOUT", kind: "clue", x: 648, y: 40, label: "旧设施观察点", labelX: 746 },
    { id: "CH01-A02-EXIT-DEEP-FOREST", kind: "exit", x: 944, y: 130, label: "通往森林深处" },
  ],
  // Things that go when their event is completed, which is also when its reward is given (0148).
  pickups: [
    { id: "CH01-A02-HERB-POUCH", itemId: "item.herb-pouch", eventId: "CH01-E011", x: 353, y: 228 },
    // Leaning on the stone wall of the old facility.
    { id: "CH01-A02-GAUGING-POLE", itemId: "weapon.gauging-pole", eventId: "CH01-E013", x: 666, y: 42 },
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
