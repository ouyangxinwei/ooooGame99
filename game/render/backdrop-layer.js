/**
 * @module render/backdrop-layer
 * Responsibility: draw state changes on top of an area's background picture (0124): shallow water in the
 *   canal, filled buckets and new shoots. Which items show is decided by the caller from the real flags.
 * Owns state: none.
 * Public API: drawBackdropDecor(context, item)
 * Depends on: none
 */
const COLORS = Object.freeze({
  water: "rgba(58, 138, 170, 0.62)",
  shore: "rgba(38, 74, 84, 0.55)",
  ripple: "rgba(214, 240, 246, 0.6)",
  bucketWater: "#5fb2d0",
  dampSoil: "rgba(74, 44, 20, 0.3)",
  sprout: "#5fae3a",
  sproutLight: "#a6d957",
});
const RIPPLE_SPACING = 46;
const RIPPLE_UNITS_PER_MS = 0.012;

/**
 * @param {CanvasRenderingContext2D} context Already scaled to logical units.
 * @param {{ kind: string, points?: [number, number][] }} item
 */
export function drawBackdropDecor(context, item) {
  if (item.kind === "shallowwater") drawShallowWater(context, item.points);
  if (item.kind === "fullbuckets") drawFullBuckets(context, item.points);
  if (item.kind === "sprouts") drawSprouts(context, item.points);
}

function drawShallowWater(context, points) {
  context.save();
  context.beginPath();
  points.forEach(([x, y], index) => (index === 0 ? context.moveTo(x, y) : context.lineTo(x, y)));
  context.closePath();
  context.fillStyle = COLORS.water;
  context.fill();
  context.strokeStyle = COLORS.shore;
  context.lineWidth = 2;
  context.stroke();
  context.clip();
  // Short ripples drift east, from upstream towards the field.
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  const drift = (Date.now() * RIPPLE_UNITS_PER_MS) % RIPPLE_SPACING;
  context.strokeStyle = COLORS.ripple;
  context.lineWidth = 1;
  context.beginPath();
  for (let row = 0, y = top + 10; y < bottom - 2; row += 1, y += 9) {
    for (let x = left - RIPPLE_SPACING + drift + (row % 2) * 21; x < right; x += RIPPLE_SPACING) {
      context.moveTo(x, y);
      context.lineTo(x + 7, y - 1);
      context.lineTo(x + 15, y);
    }
  }
  context.stroke();
  context.restore();
}

function drawFullBuckets(context, points) {
  context.fillStyle = COLORS.bucketWater;
  for (const [x, y] of points) {
    context.beginPath();
    context.ellipse(x, y, 5.5, 2.2, 0, 0, Math.PI * 2);
    context.fill();
  }
}

function drawSprouts(context, points) {
  for (const [x, y] of points) {
    context.fillStyle = COLORS.dampSoil;
    context.beginPath();
    context.ellipse(x, y + 1, 12, 4, 0, 0, Math.PI * 2);
    context.fill();
    // A pair of leaves on each side of the old stalk.
    for (const [dx, color] of [[-6, COLORS.sprout], [6, COLORS.sproutLight]]) {
      context.fillStyle = color;
      context.beginPath();
      context.ellipse(x + dx - 2.2, y - 2.5, 3, 1.5, 0.6, 0, Math.PI * 2);
      context.ellipse(x + dx + 2.2, y - 2.5, 3, 1.5, -0.6, 0, Math.PI * 2);
      context.fill();
    }
  }
}
