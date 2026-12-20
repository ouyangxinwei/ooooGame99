/**
 * @module rules/movement
 * Responsibility: move the square player body with area bounds and rectangle obstacle collision.
 * Owns state: none (pure functions).
 * Public API: isBodyBlocked(x, y, halfSize, area), moveBody(position, intent, options) -> { x, y, moved },
 *   facingFor(dx, dy, previousFacing)
 * Depends on: none
 */

/**
 * @param {number} x Body centre x.
 * @param {number} y Body centre y.
 * @param {number} halfSize Half the side of the square body.
 * @param {{ width: number, height: number, obstacles: Array<{x:number,y:number,w:number,h:number}> }} area
 * @returns {boolean} True when the body would leave the area or overlap an obstacle.
 */
export function isBodyBlocked(x, y, halfSize, area) {
  const left = x - halfSize;
  const right = x + halfSize;
  const top = y - halfSize;
  const bottom = y + halfSize;
  if (left < 0 || top < 0 || right > area.width || bottom > area.height) {
    return true;
  }
  return area.obstacles.some(
    (o) => right > o.x && left < o.x + o.w && bottom > o.y && top < o.y + o.h,
  );
}

/**
 * Move one fixed step. Axes are resolved separately so the body slides along walls;
 * a blocked axis is simply not applied (greybox precision, max one step of gap).
 * @param {{ x: number, y: number }} position
 * @param {{ dx: number, dy: number }} intent Direction; normalized when longer than 1 so diagonals are not faster.
 * @param {{ speed: number, stepSeconds: number, halfSize: number, area: object }} options
 * @returns {{ x: number, y: number, moved: boolean }}
 */
export function moveBody(position, intent, { speed, stepSeconds, halfSize, area }) {
  let { dx, dy } = intent;
  const length = Math.hypot(dx, dy);
  if (length === 0) {
    return { x: position.x, y: position.y, moved: false };
  }
  if (length > 1) {
    dx /= length;
    dy /= length;
  }
  const distance = speed * stepSeconds;
  let { x, y } = position;
  const nextX = x + dx * distance;
  if (!isBodyBlocked(nextX, y, halfSize, area)) {
    x = nextX;
  }
  const nextY = y + dy * distance;
  if (!isBodyBlocked(x, nextY, halfSize, area)) {
    y = nextY;
  }
  return { x, y, moved: x !== position.x || y !== position.y };
}

/**
 * @param {number} dx
 * @param {number} dy
 * @param {string} previousFacing Kept when the direction is zero.
 * @returns {"east"|"west"|"north"|"south"|string}
 */
export function facingFor(dx, dy, previousFacing) {
  if (dx === 0 && dy === 0) {
    return previousFacing;
  }
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx > 0 ? "east" : "west";
  }
  return dy > 0 ? "south" : "north";
}
