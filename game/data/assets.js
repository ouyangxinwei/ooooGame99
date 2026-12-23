/**
 * @module data/assets
 * Responsibility: the one list of pictures the game shows (0128): stable id, file, size, cells and clips.
 *   Replacing art means replacing the file and, if its layout changed, its entry here; no other code.
 * Owns state: none (static content).
 * Public API: ASSETS
 * Depends on: none
 *
 * What each picture must show, its prompt, source and licence: production/05-assets-and-tools/
 * art-asset-catalog-v0.1.md, which has one section per id. Pictures never decide movement or hits.
 *
 * Every entry: id, type, file (relative to game/), width and height in pixels, quality: "planned" (still to be
 * made: loaded only with ?art=1, until then the program draws the place), "placeholder" (in the game until the
 * producer approves the art) or "final".
 * - scene: covers its whole area, 16:9. Collision shapes and occluders in the area data follow the picture.
 * - sprite: a sheet of cells. cell: [width, height] in pixels. draw: size in logical units, standing
 *   feetBelow units below its position (a prop: below the centre of its gate).
 * - clips: name -> { frames: [[column, row], ...], frameMs? }. With frameMs the frames loop; without it
 *   they are spread once over the action. The name is an action, or "action.facing" (south, north, east,
 *   west) for one direction; a missing clip falls back to the action, then to idle.
 *   Actions: characters idle, walk, attackWindup, attackRecovery, hit; enemies idle, approach, windup,
 *   strike, recovery, hit, fall; props closed, opening, open.
 * - procedural: actions the program also moves (lean, lunge, shake, sink). Remove an action here once its
 *   own frames show the whole movement.
 * - mirrorFacing: a clip without its own direction is mirrored when facing this way.
 * - shadow: half width and half height of the ground shadow; debris: colours of the pieces when it falls.
 */
export const ASSETS = [
  { id: "scene.village", type: "scene", file: "asset/a_detailed_top_down_isometric_ish_pixel_art_rpg.png", width: 1672, height: 941, quality: "placeholder" },
  { id: "scene.dry-creek", type: "scene", file: "asset/backgrounds/ch01-a02-dry-creek-trail.webp", width: 1920, height: 1080, quality: "placeholder" },
  { id: "scene.forest-deep", type: "scene", file: "asset/backgrounds/ch01-a03-dry-creek-forest.webp", width: 1920, height: 1080, quality: "placeholder" },
  { id: "scene.old-waterway-ruins", type: "scene", file: "asset/backgrounds/ch01-a04-old-waterway-ruins.png", width: 1920, height: 1080, quality: "planned" },
  { id: "scene.sourceflow-node", type: "scene", file: "asset/backgrounds/ch01-a05-sourceflow-node.png", width: 1920, height: 1080, quality: "planned" },
  { id: "scene.old-trade-road", type: "scene", file: "asset/backgrounds/ch02-a01-old-trade-road.png", width: 1920, height: 1080, quality: "planned" },
  { id: "scene.post-canyon", type: "scene", file: "asset/backgrounds/ch02-a02-post-canyon.png", width: 1920, height: 1080, quality: "planned" },
  { id: "scene.city-outskirts", type: "scene", file: "asset/backgrounds/ch02-a03-city-outskirts.png", width: 1920, height: 1080, quality: "planned" },
  { id: "scene.living-quarter", type: "scene", file: "asset/backgrounds/ch02-a04-living-quarter.png", width: 1920, height: 1080, quality: "planned" },
  { id: "scene.regulating-station", type: "scene", file: "asset/backgrounds/ch02-a05-regulating-station.png", width: 1920, height: 1080, quality: "planned" },
  { id: "scene.water-corridor", type: "scene", file: "asset/backgrounds/ch02-a06-water-corridor.png", width: 1920, height: 1080, quality: "planned" },
  { id: "scene.water-chamber", type: "scene", file: "asset/backgrounds/ch02-a07-water-chamber.png", width: 1920, height: 1080, quality: "planned" },
  { id: "scene.guard-hall", type: "scene", file: "asset/backgrounds/ch02-a08-guard-hall.png", width: 1920, height: 1080, quality: "planned" },
  { id: "scene.main-gallery", type: "scene", file: "asset/backgrounds/ch03-a01-main-gallery.png", width: 1920, height: 1080, quality: "planned" },
  { id: "scene.divide-station", type: "scene", file: "asset/backgrounds/ch03-a02-divide-station.png", width: 1920, height: 1080, quality: "planned" },
  { id: "scene.dry-edge", type: "scene", file: "asset/backgrounds/ch03-a03-dry-edge.png", width: 1920, height: 1080, quality: "planned" },
  { id: "scene.old-node-settlement", type: "scene", file: "asset/backgrounds/ch03-a04-old-node-settlement.png", width: 1920, height: 1080, quality: "planned" },
  { id: "scene.keepers-records", type: "scene", file: "asset/backgrounds/ch03-a05-keepers-records.png", width: 1920, height: 1080, quality: "planned" },
  { id: "scene.proving-ground", type: "scene", file: "asset/backgrounds/ch03-a06-proving-ground.png", width: 1920, height: 1080, quality: "planned" },
  { id: "scene.second-node", type: "scene", file: "asset/backgrounds/ch03-a07-second-node.png", width: 1920, height: 1080, quality: "planned" },
  { id: "scene.core-outskirts", type: "scene", file: "asset/backgrounds/ch04-a01-core-outskirts.png", width: 1920, height: 1080, quality: "planned" },
  { id: "scene.repairers-camp", type: "scene", file: "asset/backgrounds/ch04-a02-repairers-camp.png", width: 1920, height: 1080, quality: "planned" },
  { id: "scene.outer-works", type: "scene", file: "asset/backgrounds/ch04-a03-outer-works.png", width: 1920, height: 1080, quality: "planned" },
  { id: "scene.control-room", type: "scene", file: "asset/backgrounds/ch04-a04-control-room.png", width: 1920, height: 1080, quality: "planned" },
  { id: "scene.core-guard-hall", type: "scene", file: "asset/backgrounds/ch04-a05-guard-hall.png", width: 1920, height: 1080, quality: "planned" },
  { id: "scene.confluence", type: "scene", file: "asset/backgrounds/ch04-a06-confluence.png", width: 1920, height: 1080, quality: "planned" },
  {
    id: "player.hero",
    type: "sprite",
    file: "asset/characters/player/player-sprite-sheet.png",
    width: 1024,
    height: 1024,
    quality: "placeholder",
    cell: [256, 256],
    draw: { width: 48, height: 48, feetBelow: 0 },
    // The sheet has some side views in the row of the other direction, so its rows are not used whole.
    clips: {
      "idle.south": { frames: [[0, 0]] },
      "idle.west": { frames: [[0, 1]] },
      "idle.east": { frames: [[1, 2]] },
      "idle.north": { frames: [[0, 3]] },
      "walk.south": { frames: [[0, 0], [1, 0], [2, 0], [3, 0]], frameMs: 140 },
      "walk.west": { frames: [[0, 1], [1, 1]], frameMs: 140 },
      "walk.east": { frames: [[1, 2], [2, 2]], frameMs: 140 },
      "walk.north": { frames: [[0, 3], [1, 3], [2, 3], [3, 3]], frameMs: 140 },
    },
    procedural: ["attackWindup", "attackRecovery", "hit"],
  },
  {
    id: "npc.eve",
    type: "sprite",
    file: "asset/characters/npc/eve-sprite-sheet.png",
    width: 1024,
    height: 1024,
    quality: "placeholder",
    cell: [256, 256],
    draw: { width: 50, height: 50, feetBelow: 2 },
    // South is the cell without bright green specks at the arms (0175).
    clips: {
      "idle.south": { frames: [[3, 0]] },
      "idle.west": { frames: [[0, 1]] },
      "idle.east": { frames: [[1, 1]] },
      "idle.north": { frames: [[0, 3]] },
    },
  },
  {
    id: "enemy.forest-raider",
    type: "sprite",
    file: "asset/characters/enemies/forest-raider.webp",
    width: 320,
    height: 160,
    quality: "placeholder",
    cell: [160, 160],
    draw: { width: 50, height: 50, feetBelow: 3 },
    clips: { idle: { frames: [[0, 0]] }, hit: { frames: [[1, 0]] } },
    procedural: ["idle", "approach", "windup", "strike", "recovery", "hit", "fall"],
    mirrorFacing: "east",
    shadow: [18, 5.5],
    debris: ["#6fae35", "#c9c92f", "#7a4a26"],
  },
  {
    id: "prop.forest-barrier",
    type: "sprite",
    file: "asset/props/ch01-a03-barrier.webp",
    width: 320,
    height: 160,
    quality: "placeholder",
    cell: [160, 160],
    draw: { width: 80, height: 80, feetBelow: 40 },
    clips: { closed: { frames: [[0, 0]] }, open: { frames: [[1, 0]] } },
    // Without its own clip the opening fades from closed to open, shaking, with dust.
    procedural: ["opening"],
    openingMs: 700,
  },
];
