/**
 * @module rules/geometry
 * Responsibility: plain geometry shared by data checks, checkpoint binding and combat.
 * Owns state: none (pure functions).
 * Public API: segmentIntersectsRect(a, b, rect), isBodyInTelegraph(body, halfSize, telegraph, margin?)
 * Depends on: none
 */

/**
 * Whether a square body overlaps a telegraphed attack circle (grown by margin).
 * @param {{ x: number, y: number }} body Body centre.
 * @param {number} halfSize
 * @param {{ x: number, y: number, radius: number }|null} telegraph
 * @param {number} [margin]
 * @returns {boolean}
 */
export function isBodyInTelegraph(body, halfSize, telegraph, margin = 0) {
  if (!telegraph) return false;
  const nearestX = clamp(telegraph.x, body.x - halfSize, body.x + halfSize);
  const nearestY = clamp(telegraph.y, body.y - halfSize, body.y + halfSize);
  return Math.hypot(telegraph.x - nearestX, telegraph.y - nearestY) <= telegraph.radius + margin;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/** Liang-Barsky clipping: does the segment from a to b touch the rect? */
export function segmentIntersectsRect(a, b, rect) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let t0 = 0;
  let t1 = 1;
  const edges = [
    [-dx, a.x - rect.x],
    [dx, rect.x + rect.w - a.x],
    [-dy, a.y - rect.y],
    [dy, rect.y + rect.h - a.y],
  ];
  for (const [p, q] of edges) {
    if (p === 0) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) t0 = Math.max(t0, r);
      else t1 = Math.min(t1, r);
      if (t0 > t1) return false;
    }
  }
  return true;
}
