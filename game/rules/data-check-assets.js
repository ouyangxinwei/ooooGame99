/**
 * @module rules/data-check-assets
 * Responsibility: consistency checks for the picture list (0128): entries, clips inside their sheet, and
 *   every reference from areas, characters, enemies and gates.
 * Owns state: none.
 * Public API: checkAssetData(data) -> string[] problems
 * Depends on: none
 */
/** Bodies drawn by the program (render/canvas-renderer) while there is no picture. */
const FIGURES = new Set(["guardian", "gatekeeper", "overflow", "coreGuardian", "thrower", "charger", "warden"]);
const QUALITIES = new Set(["planned", "placeholder", "final"]);
const FACINGS = new Set(["south", "north", "east", "west"]);
const ACTIONS = new Set([
  "idle", "walk", "attackWindup", "attackRecovery", "hit",
  "approach", "windup", "strike", "recovery", "fall",
  "closed", "opening", "open",
]);
// These have no fixed length, so several frames need a frame time.
const ENDLESS = new Set(["idle", "walk", "approach", "closed", "open"]);

/**
 * @param {object} data Assembled game data.
 * @returns {string[]}
 */
export function checkAssetData(data) {
  const problems = [];
  for (const asset of Object.values(data.assets ?? {})) problems.push(...checkAsset(asset));

  const expect = (where, id, type, clips = []) => {
    const asset = Object.hasOwn(data.assets ?? {}, id) ? data.assets[id] : null;
    if (!asset || asset.type !== type) problems.push(`${where}: ${type} picture ${id} is missing`);
    else if (type === "sprite") {
      for (const names of clips) {
        if (!names.some((name) => asset.clips?.[name])) problems.push(`${where}: picture ${id} has no ${names[0]} clip`);
      }
    }
  };
  const character = [["idle", "idle.south"]];
  expect("config.playerSprite", data.config?.playerSprite, "sprite", character);
  for (const type of Object.values(data.enemyTypes ?? {})) {
    // A figure is drawn by the program (render/) until there is a picture.
    if (type.figure === undefined) expect(`enemy type ${type.id}`, type.sprite, "sprite", character);
    else if (!FIGURES.has(type.figure)) problems.push(`enemy type ${type.id}: unknown figure ${type.figure}`);
  }
  for (const area of Object.values(data.areas ?? {})) {
    if (area.backdrop !== undefined) expect(`area ${area.id}`, area.backdrop, "scene");
    for (const marker of area.markers) {
      if (marker.sprite !== undefined) expect(`marker ${marker.id}`, marker.sprite, "sprite", character);
    }
    for (const obstacle of area.obstacles) {
      if (obstacle.sprite !== undefined) expect(`obstacle ${obstacle.id}`, obstacle.sprite, "sprite", [["closed"], ["open"]]);
    }
  }
  return problems;
}

function checkAsset(asset) {
  const problems = [];
  const where = `asset ${asset.id}`;
  const positive = (value) => Number.isFinite(value) && value > 0;
  if (!/^asset\/[a-z0-9_\-/]+\.(png|webp)$/.test(asset.file ?? "")) problems.push(`${where}: file must be a lower-case png or webp path under asset/`);
  if (!positive(asset.width) || !positive(asset.height)) problems.push(`${where}: width and height must be positive`);
  if (!QUALITIES.has(asset.quality)) problems.push(`${where}: unknown quality ${asset.quality}`);
  if (asset.type === "scene") {
    if (Math.abs(asset.width / asset.height - 16 / 9) > 0.01) problems.push(`${where}: a scene must be 16:9`);
    return problems;
  }
  if (asset.type !== "sprite") return [...problems, `${where}: unknown type ${asset.type}`];

  const [cellWidth, cellHeight] = asset.cell ?? [];
  if (!positive(cellWidth) || !positive(cellHeight)) return [...problems, `${where}: cell must be [width, height]`];
  if (!positive(asset.draw?.width) || !positive(asset.draw?.height) || !Number.isFinite(asset.draw?.feetBelow)) problems.push(`${where}: draw needs width, height and feetBelow`);
  for (const [name, clip] of Object.entries(asset.clips ?? {})) {
    const [action, facing] = name.split(".");
    if (!ACTIONS.has(action) || (facing !== undefined && !FACINGS.has(facing))) problems.push(`${where}: unknown clip ${name}`);
    if (!Array.isArray(clip.frames) || clip.frames.length === 0) {
      problems.push(`${where}: clip ${name} has no frames`);
      continue;
    }
    const outside = clip.frames.some(([column, row]) => !(column >= 0 && row >= 0 && (column + 1) * cellWidth <= asset.width && (row + 1) * cellHeight <= asset.height));
    if (outside) problems.push(`${where}: clip ${name} has a frame outside the sheet`);
    if (clip.frameMs !== undefined && !positive(clip.frameMs)) problems.push(`${where}: clip ${name} frameMs must be positive`);
    if (clip.frames.length > 1 && ENDLESS.has(action) && clip.frameMs === undefined) problems.push(`${where}: clip ${name} needs frameMs`);
  }
  for (const action of asset.procedural ?? []) {
    if (!ACTIONS.has(action)) problems.push(`${where}: unknown procedural action ${action}`);
  }
  if (asset.mirrorFacing !== undefined && !FACINGS.has(asset.mirrorFacing)) problems.push(`${where}: mirrorFacing is invalid`);
  if (asset.clips?.closed && !positive(asset.openingMs)) problems.push(`${where}: openingMs must be positive`);
  return problems;
}
