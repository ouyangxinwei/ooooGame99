/**
 * @module render/placeholder-art
 * Responsibility: draw the "missing asset" placeholder image used when a required file fails to load:
 *   a magenta/black checker sized to the clip sheet, with the asset ID written on it, so a gap in the
 *   art is obvious on screen and never silently invisible (interface §8).
 * Owns state: none.
 * Public API: makeMissingPlaceholder(assetId, size) -> HTMLCanvasElement
 * Depends on: none (browser canvas only)
 */

const DEFAULT_SIZE = { width: 32, height: 32 };

/**
 * @param {string} assetId
 * @param {{ width: number, height: number }|null} size Sheet size required by the manifest clips.
 * @returns {HTMLCanvasElement}
 */
export function makeMissingPlaceholder(assetId, size) {
  const { width, height } = size ?? DEFAULT_SIZE;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  const cell = 4;
  for (let y = 0; y < height; y += cell) {
    for (let x = 0; x < width; x += cell) {
      ctx.fillStyle = ((x + y) / cell) % 2 === 0 ? "rgba(255,0,200,0.85)" : "rgba(20,0,20,0.85)";
      ctx.fillRect(x, y, cell, cell);
    }
  }
  ctx.fillStyle = "#ffffff";
  ctx.font = "8px monospace";
  ctx.textBaseline = "top";
  ctx.fillText("MISSING", 2, 2);
  if (width >= 96) ctx.fillText(assetId, 2, 12);
  return canvas;
}
