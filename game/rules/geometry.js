/**
 * @module rules/geometry
 * Responsibility: plain geometry shared by data checks, checkpoint binding and combat.
 * Owns state: none (pure functions).
 * Public API: FACING_VECTOR, rectsOverlap(a, b), growRect(rect, by), segmentIntersectsRect(a, b, rect), isBodyInTelegraph(body, halfSize, telegraph, margin?)
 * Depends on: none
 */

/** The way each facing points, as [dx, dy]. */
export const FACING_VECTOR = Object.freeze({ east: [1, 0], west: [-1, 0], north: [0, -1], south: [0, 1] });

/** @returns {boolean} Whether two rects share more than an edge. */
export function rectsOverlap(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/** @returns {{ x: number, y: number, w: number, h: number }} The rect with every side moved out by so much. */
export function growRect({ x, y, w, h }, by) {
  return { x: x - by, y: y - by, w: w + 2 * by, h: h + 2 * by };
}

/**
 * Whether a square body overlaps a telegraphed attack area (grown by margin): a circle, or with front only its
 * half in that direction, or with length a lane that begins at x, y. With innerRadius (0206) it is a ring: who stands wholly
 * inside the inner circle is safe.
 * @param {{ x: number, y: number }} body Body centre.
 * @param {number} halfSize
 * @param {{ x: number, y: number, radius?: number, innerRadius?: number, front?: { dx: number, dy: number }, length?: number, width?: number }|null} telegraph
 * @param {number} [margin]
 * @returns {boolean}
 */
export function isBodyInTelegraph(body, halfSize, telegraph, margin = 0) {
  if (!telegraph) return false;
  if (telegraph.length) return isBodyInLane(body, halfSize, telegraph, margin);
  const nearestX = clamp(telegraph.x, body.x - halfSize, body.x + halfSize);
  const nearestY = clamp(telegraph.y, body.y - halfSize, body.y + halfSize);
  if (Math.hypot(telegraph.x - nearestX, telegraph.y - nearestY) > telegraph.radius + margin) return false;
  // The corner furthest from the centre: with it inside the inner circle nothing of the body is in the ring.
  if (telegraph.innerRadius && Math.hypot(Math.abs(body.x - telegraph.x) + halfSize, Math.abs(body.y - telegraph.y) + halfSize) <= telegraph.innerRadius - margin) return false;
  return !telegraph.front || reachesFront(body, halfSize, telegraph, margin);
}

/** Two boxes overlap unless some side of one of them separates them. */
function isBodyInLane(body, halfSize, { x, y, front, length, width }, margin) {
  const half = length / 2 + margin;
  const centre = { x: x + (front.dx * length) / 2, y: y + (front.dy * length) / 2 };
  const side = { dx: -front.dy, dy: front.dx };
  return [{ dx: 1, dy: 0 }, { dx: 0, dy: 1 }, front, side].every(({ dx, dy }) => {
    const gap = Math.abs((body.x - centre.x) * dx + (body.y - centre.y) * dy);
    const bodyReach = halfSize * (Math.abs(dx) + Math.abs(dy));
    const laneReach = half * Math.abs(front.dx * dx + front.dy * dy) + (width / 2 + margin) * Math.abs(side.dx * dx + side.dy * dy);
    return gap <= bodyReach + laneReach;
  });
}

/** The body's part in front of the dividing line, if any, comes as close as the radius. */
function reachesFront(body, halfSize, { x, y, radius, front }, margin) {
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => ({ x: body.x + sx * halfSize - x, y: body.y + sy * halfSize - y }));
  // How far a point lies in front of the line, which margin moves back.
  const ahead = (p) => p.x * front.dx + p.y * front.dy + margin;
  if (corners.every((p) => ahead(p) < 0)) return false;
  // Holding the centre itself it is in both halves.
  if (Math.abs(body.x - x) <= halfSize && Math.abs(body.y - y) <= halfSize) return true;
  // Else the nearest point is on one of the sides, each cut where it crosses the line.
  return corners.some((a, i) => {
    let from = a;
    let to = corners[(i + 1) % 4];
    const [u, v] = [ahead(from), ahead(to)];
    if (u < 0 && v < 0) return false;
    if (u < 0 || v < 0) {
      const cut = { x: from.x + ((to.x - from.x) * u) / (u - v), y: from.y + ((to.y - from.y) * u) / (u - v) };
      if (u < 0) from = cut;
      else to = cut;
    }
    return distanceToSegment(from, to) <= radius + margin;
  });
}

/** From the origin. */
function distanceToSegment(a, b) {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const length = dx * dx + dy * dy;
  const t = length > 0 ? clamp(-(a.x * dx + a.y * dy) / length, 0, 1) : 0;
  return Math.hypot(a.x + dx * t, a.y + dy * t);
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
