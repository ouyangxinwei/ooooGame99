/**
 * @module data/areas/ch01-a01-border-village
 * Responsibility: greybox layout of chapter 1 area CH01-A01 (border village), L1 placeholder geometry.
 * Owns state: none (static content; frozen by app/ at startup).
 * Public API: AREA_CH01_A01
 * Depends on: none
 *
 * Source: design/03-level-design/chapter-01/areas/01-border-village.md and the village section of
 * design/04-visual-art/chapter1-scene-and-map-overall-design-v0.1.md. Coordinates are logical units
 * (one unit = one logical pixel of the 960x540 view), traced from the village background image, which
 * is drawn over the whole area (0123). Obstacles follow what stands on the ground (walls, trunk, stones,
 * fences, bushes); roofs and the crown of the ancient tree do not block. A06 shares them.
 * Rects are { x, y, w, h } with (x, y) at the top-left corner.
 */
export const AREA_CH01_A01 = {
  id: "CH01-A01",
  order: "A01",
  name: "A01 边境村庄",
  width: 960,
  height: 540,
  ground: "village",
  // The renderer draws the village picture instead of the greybox when it has loaded.
  backdrop: "scene.village",
  // Greybox ground, used by A06 and when the background cannot load; purely visual.
  decor: [
    { kind: "yard", x: 60, y: 120, w: 330, h: 130, label: "居民生活区" },
    { kind: "field", x: 676, y: 356, w: 122, h: 114, label: "干枯菜地" },
    { kind: "field", x: 798, y: 356, w: 122, h: 114, label: "" },
    { kind: "plaza", x: 420, y: 196, w: 290, h: 166, label: "古树广场" },
    { kind: "road", x: 0, y: 338, w: 420, h: 24, label: "" },
    { kind: "road", x: 700, y: 193, w: 24, h: 145, label: "" },
    { kind: "road", x: 700, y: 193, w: 97, h: 24, label: "" },
    { kind: "road", x: 773, y: 148, w: 61, h: 45, label: "" },
    { kind: "road", x: 806, y: 0, w: 32, h: 172, label: "" },
    { kind: "road", x: 376, y: 456, w: 64, h: 84, label: "" },
    { kind: "bridge", x: 376, y: 384, w: 76, h: 72, label: "" },
  ],
  // Tall things of the village picture (0040): drawn again, see-through, over a character whose feet are
  // north of baseY, i.e. behind them. Purely visual; A06 shares them.
  occluders: [
    {
      id: "ancient-tree-crown",
      baseY: 288,
      points: [
        [430, 64], [431, 108], [444, 110], [443, 123], [432, 122], [425, 115], [410, 117], [402, 125], [399, 140], [404, 150], [412, 153],
        [407, 165], [408, 172], [424, 179], [426, 195], [437, 199], [455, 202], [470, 197], [482, 201], [496, 198], [499, 186], [510, 190],
        [518, 187], [535, 194], [540, 206], [602, 206], [602, 186], [612, 191], [624, 190], [632, 197], [645, 201], [660, 197], [664, 186],
        [676, 191], [690, 190], [701, 180], [702, 172], [713, 170], [714, 155], [719, 147], [716, 137], [706, 130], [706, 118], [690, 110],
        [680, 100], [680, 64],
      ],
    },
    {
      id: "well-roof",
      baseY: 221,
      points: [
        [277, 155], [286, 138], [286, 136], [337, 131], [341, 133], [341, 139], [349, 152], [348, 157], [341, 157], [341, 180], [334, 180],
        [334, 161], [297, 161], [297, 182], [289, 182], [289, 158],
      ],
    },
    {
      id: "scarecrow",
      baseY: 396,
      points: [
        [900, 344], [906, 337], [918, 338], [922, 330], [929, 328], [936, 331], [937, 340], [952, 346], [951, 351], [945, 358], [931, 355],
        [931, 374], [929, 392], [922, 392], [920, 374], [920, 360], [919, 352],
      ],
    },
  ],
  // Solid rectangles; the player body may not overlap them.
  obstacles: [
    // Houses and what stands against them.
    { id: "house-01", kind: "house", x: 62, y: 30, w: 173, h: 118 },
    { id: "house-01-stall", kind: "house", x: 120, y: 148, w: 57, h: 18 },
    { id: "house-01-crates", kind: "fence", x: 8, y: 135, w: 54, h: 24 },
    { id: "house-01-side-stall", kind: "fence", x: 218, y: 118, w: 77, h: 38 },
    { id: "house-02", kind: "house", x: 284, y: 10, w: 98, h: 98 },
    { id: "house-03", kind: "house", x: 0, y: 170, w: 172, h: 135 },
    { id: "house-03-hedge", kind: "hedge", x: 172, y: 215, w: 40, h: 50 },
    { id: "house-03-flowers", kind: "hedge", x: 180, y: 285, w: 66, h: 30 },
    { id: "house-03-fence-west", kind: "fence", x: 78, y: 305, w: 60, h: 31 },
    { id: "house-03-fence-south", kind: "fence", x: 138, y: 322, w: 84, h: 19 },
    { id: "roadside-tree", kind: "rock", x: 30, y: 325, w: 14, h: 16 },
    { id: "roadside-rock-01", kind: "rock", x: 222, y: 315, w: 22, h: 14 },
    { id: "roadside-rock-02", kind: "rock", x: 258, y: 297, w: 26, h: 29 },
    { id: "roadside-rock-03", kind: "rock", x: 314, y: 362, w: 38, h: 16 },
    // The well and the queue of buckets.
    { id: "well", kind: "well", x: 281, y: 180, w: 69, h: 41 },
    { id: "buckets-west", kind: "buckets", x: 195, y: 203, w: 24, h: 20 },
    { id: "buckets-middle", kind: "buckets", x: 224, y: 220, w: 62, h: 28 },
    { id: "buckets-east", kind: "buckets", x: 286, y: 232, w: 84, h: 22 },
    { id: "water-jars", kind: "rock", x: 368, y: 212, w: 26, h: 32 },
    // The ancient tree: trunk, then its bed of roots, stones and benches.
    { id: "ancient-tree", kind: "hedge", x: 538, y: 160, w: 64, h: 46 },
    { id: "ancient-tree-bed-north", kind: "hedge", x: 485, y: 206, w: 180, h: 16 },
    { id: "ancient-tree-bed", kind: "hedge", x: 456, y: 222, w: 234, h: 66 },
    { id: "ancient-tree-bed-south", kind: "hedge", x: 500, y: 288, w: 126, h: 22 },
    // Dry canal with its walls; the bridge leans west, so the gap shifts between the two halves.
    { id: "dry-canal-west-end", kind: "canal", x: 0, y: 372, w: 140, h: 84 },
    { id: "dry-canal-west", kind: "canal", x: 140, y: 384, w: 236, h: 72 },
    { id: "bridge-rail-west", kind: "canal", x: 376, y: 384, w: 13, h: 32 },
    { id: "dry-canal-east", kind: "canal", x: 452, y: 384, w: 206, h: 72 },
    { id: "bridge-rail-east", kind: "canal", x: 440, y: 416, w: 12, h: 40 },
    // Field fences, barrel and scarecrow; the field is open at its north-east corner.
    { id: "field-fence-north-01", kind: "fence", x: 648, y: 362, w: 52, h: 12 },
    { id: "field-fence-north-02", kind: "fence", x: 700, y: 344, w: 65, h: 14 },
    { id: "field-fence-north-03", kind: "fence", x: 765, y: 334, w: 135, h: 16 },
    { id: "field-fence-west", kind: "fence", x: 666, y: 374, w: 10, h: 96 },
    { id: "field-fence-south-01", kind: "fence", x: 638, y: 470, w: 60, h: 22 },
    { id: "field-fence-south-02", kind: "fence", x: 698, y: 482, w: 200, h: 18 },
    { id: "field-barrel", kind: "fence", x: 836, y: 322, w: 22, h: 12 },
    { id: "field-scarecrow", kind: "fence", x: 916, y: 380, w: 14, h: 16 },
    // East side: stall, fence, rocks.
    { id: "east-stall", kind: "house", x: 896, y: 185, w: 64, h: 85 },
    { id: "east-fence", kind: "fence", x: 826, y: 180, w: 70, h: 25 },
    { id: "east-baskets", kind: "fence", x: 848, y: 215, w: 48, h: 38 },
    { id: "east-rock-01", kind: "rock", x: 800, y: 183, w: 26, h: 20 },
    { id: "east-rock-02", kind: "rock", x: 860, y: 140, w: 40, h: 40 },
    { id: "east-bushes", kind: "hedge", x: 900, y: 145, w: 60, h: 40 },
    { id: "east-rock-03", kind: "rock", x: 812, y: 280, w: 34, h: 18 },
    { id: "east-crates", kind: "fence", x: 900, y: 303, w: 46, h: 22 },
    // Woods along the edges; the forest road leaves between the two gate posts.
    { id: "woods-north-west", kind: "hedge", x: 0, y: 0, w: 62, h: 130 },
    { id: "woods-north-02", kind: "hedge", x: 235, y: 0, w: 49, h: 90 },
    { id: "woods-north-03", kind: "hedge", x: 382, y: 0, w: 290, h: 112 },
    { id: "woods-north-04", kind: "hedge", x: 672, y: 0, w: 127, h: 104 },
    { id: "woods-north-east", kind: "hedge", x: 850, y: 0, w: 110, h: 106 },
    { id: "bush-west-edge", kind: "hedge", x: 0, y: 345, w: 22, h: 27 },
    { id: "woods-south-west-01", kind: "hedge", x: 0, y: 456, w: 95, h: 84 },
    { id: "woods-south-west-02", kind: "hedge", x: 95, y: 480, w: 60, h: 60 },
    { id: "woods-south-west-03", kind: "hedge", x: 155, y: 492, w: 95, h: 48 },
    { id: "south-rock-01", kind: "rock", x: 262, y: 456, w: 28, h: 12 },
    { id: "south-rock-02", kind: "rock", x: 268, y: 506, w: 24, h: 14 },
    { id: "south-rock-03", kind: "rock", x: 526, y: 508, w: 55, h: 32 },
    { id: "woods-south-east", kind: "hedge", x: 755, y: 500, w: 205, h: 40 },
  ],
  // Points of interest shown on the map; not solid.
  markers: [
    { id: "CH01-A01-NPC-EVE", kind: "npc", sprite: "npc.eve", x: 540, y: 338, label: "伊芙" },
    { id: "CH01-A01-EXIT-FOREST", kind: "exit", facing: "north", x: 822, y: 36, label: "通往枯溪" },
    { id: "CH01-A01-CANAL-MARK", kind: "clue", x: 560, y: 378, label: "停用水渠" },
    // 0177: optional sights the picture already shows.
    { id: "CH01-A01-WELL", kind: "clue", x: 262, y: 205, label: "村口的井" },
    { id: "CH01-A01-FIELD", kind: "clue", x: 735, y: 350, label: "枯菜地" },
  ],
  // Exits: entering the trigger with every requirement met reaches the exit and applies onReach in the
  // same logic step (0032): stage, objective, quests started, and the move into the next area.
  exits: [
    {
      id: "CH01-A01-EXIT-FOREST",
      markerId: "CH01-A01-EXIT-FOREST",
      trigger: { x: 802, y: 8, w: 44, h: 28 },
      requiresFlags: ["ch01_investigation_started"],
      refusalHints: [{ flag: "ch01_investigation_started", text: "先和伊芙谈谈，再出发。" }],
      onReach: {
        stage: "creek_trail",
        objectiveId: "CH01-OBJ-FOLLOW-CREEK",
        startQuests: ["CH01-Q002"],
        transition: { areaId: "CH01-A02", position: { x: 30, y: 130 }, facing: "east" },
      },
    },
  ],
};
