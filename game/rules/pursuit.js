/**
 * @module rules/pursuit
 * Responsibility: which way a body walks to get near a target when something stands between them (0180): the
 *   shortest way round the corners of the obstacles.
 * Owns state: none (pure functions).
 * Public API: getNextPoint(from, target, options) -> { x, y }
 * Depends on: rules/geometry, rules/movement
 *
 * Obstacles are grown by half the body, so that the body can be treated as a point. Ways are searched only
 * while the straight line is blocked; the same input always gives the same way.
 */
import { segmentIntersectsRect } from "./geometry.js";
import { isBodyBlocked, isObstacleOpen } from "./movement.js";

// A body touching an obstacle is not inside it. Ways keep a little further out, so that rounding never makes
// a body graze an obstacle and stop.
const TOUCH = 1e-6;
const GRAZE = 0.5;
const CLEARANCE = 1.5;

/**
 * @param {{ x: number, y: number }} from Centre of the body.
 * @param {{ x: number, y: number }} target Centre of the one it wants to reach.
 * @param {{ near: number, halfSize: number, area: object, flags?: object, bounds?: object }} options near: being
 *   this close to the target is enough; bounds: the rect the body's centre stays in.
 * @returns {{ x: number, y: number }} The point to walk to in a straight line now; the target itself when
 *   nothing is in the way or no way exists.
 */
export function getNextPoint(from, target, { near, halfSize, area, flags = {}, bounds }) {
  const solid = area.obstacles.filter((o) => !isObstacleOpen(o, flags));
  const walls = solid.map((o) => grow(o, halfSize - TOUCH));
  const isClear = (a, b) => !walls.some((wall) => segmentIntersectsRect(a, b, wall));
  const isFree = (p) => (!bounds || (p.x >= bounds.x && p.x <= bounds.x + bounds.w && p.y >= bounds.y && p.y <= bounds.y + bounds.h))
    && !isBodyBlocked(p.x, p.y, halfSize, area, flags);
  // Straight on whenever that brings it close enough, also to a target beside an obstacle.
  const distance = Math.hypot(target.x - from.x, target.y - from.y);
  const part = Math.max(0, 1 - (near - 1) / distance);
  const stop = { x: from.x + (target.x - from.x) * part, y: from.y + (target.y - from.y) * part };
  if (isFree(stop) && !solid.some((o) => segmentIntersectsRect(from, stop, grow(o, halfSize + GRAZE)))) return { x: target.x, y: target.y };
  // Its centre can be neither outside its bounds nor closer to the edge of the map than half its size.
  const inside = { x: halfSize, y: halfSize, w: area.width - 2 * halfSize, h: area.height - 2 * halfSize };
  const wanted = clampInto(clampInto(target, inside), bounds);
  const outer = solid.map((o) => grow(o, halfSize + CLEARANCE));
  const close = outer.filter((o) => wanted.x > o.x && wanted.x < o.x + o.w && wanted.y > o.y && wanted.y < o.y + o.h);
  if (close.length === 0 && isClear(from, wanted)) return wanted;

  // Beside an obstacle the target may stand where this body cannot: any free place next to it will do.
  const goals = close.length === 0 ? [wanted] : placesBeside(close, wanted)
    .filter((p) => isFree(p) && Math.hypot(p.x - target.x, p.y - target.y) <= near);
  if (goals.length === 0) return wanted;
  // Dijkstra over the corners; every goal ends the search.
  const open = [...goals.map((p) => ({ ...p, goal: true })), ...outer.flatMap(cornersOf).filter(isFree)]
    .map((p) => ({ ...p, cost: Infinity, first: null }));
  let current = { ...from, cost: 0, first: null };
  while (open.length > 0) {
    for (const node of open) {
      const length = Math.hypot(node.x - current.x, node.y - current.y);
      // The corner it stands on is behind it.
      if (current.first === null && length < 0.01) continue;
      if (current.cost + length < node.cost && isClear(current, node)) Object.assign(node, { cost: current.cost + length, first: current.first ?? node });
    }
    const index = open.reduce((best, node, i) => (node.cost < open[best].cost ? i : best), 0);
    [current] = open.splice(index, 1);
    if (current.cost === Infinity) return wanted;
    if (current.goal) return { x: current.first.x, y: current.first.y };
  }
  return wanted;
}

/** Every meeting point of the edges around a target and the lines through it. */
function placesBeside(close, { x, y }) {
  const xs = [x, ...close.flatMap((o) => [o.x, o.x + o.w])];
  const ys = [y, ...close.flatMap((o) => [o.y, o.y + o.h])];
  return xs.flatMap((px) => ys.map((py) => ({ x: px, y: py })));
}

function cornersOf({ x, y, w, h }) {
  return [{ x, y }, { x: x + w, y }, { x, y: y + h }, { x: x + w, y: y + h }];
}

function clampInto({ x, y }, bounds) {
  if (!bounds) return { x, y };
  return { x: Math.min(bounds.x + bounds.w, Math.max(bounds.x, x)), y: Math.min(bounds.y + bounds.h, Math.max(bounds.y, y)) };
}

function grow({ x, y, w, h }, by) {
  return { x: x - by, y: y - by, w: w + 2 * by, h: h + 2 * by };
}
