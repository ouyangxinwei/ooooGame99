/**
 * @module rules/enemy-turns
 * Responsibility: several enemies in one fight (0143; combat design section 3.1): whose turn it is to attack,
 *   where the others wait, and that their bodies keep apart.
 * Owns state: none (pure functions; the turn is kept in the running encounter).
 * Public API: startTurns(enemies), updateTurns(turn, before, after, player, combat, types?), getHoldDistance(turn,
 *   enemies, index, combat, types?), keepApart(enemies, options), isStanding(enemy)
 * Depends on: rules/enemy-behaviours, rules/movement
 *
 * turn is { holder: index|null, gapSteps, steps, waited: number[] }, or null while there is only one enemy to
 * fight: then nothing here changes anything. steps counts how long the holder has been walking up; waited
 * counts, per enemy, how long it has stood at the waiting distance since its last turn; a player stepping back
 * and forth does not take that from it. No random numbers.
 */
import { ENEMY_PHASE, keepInBounds } from "./enemy-behaviours.js";
import { moveBody } from "./movement.js";

const BUSY = new Set([ENEMY_PHASE.WINDUP, ENEMY_PHASE.STRIKE, ENEMY_PHASE.RECOVERY]);

// A player who steps back a little is followed at once; the one waiting keeps its place in the order.
const WAIT_SLACK = 20;

/** Whether it still takes part in the fight. */
export function isStanding(enemy) {
  return enemy.hp > 0;
}

/** @returns {object|null} The turn a fight starts with. */
export function startTurns(enemies) {
  return enemies.length > 1 ? { holder: null, gapSteps: 0, steps: 0, waited: enemies.map(() => 0) } : null;
}

/** How far from the player this enemy stops and waits; undefined when it may walk up and attack. */
export function getHoldDistance(turn, enemies, index, combat, types = {}) {
  if (!turn || turn.holder === index) return undefined;
  // The last one is free to attack, but not before the pause after the attack it saw is over.
  if (enemies.filter(isStanding).length < 2 && turn.gapSteps === 0) return undefined;
  return getWaitDistance(enemies[index], combat, types);
}

/** One that attacks from afar also waits there (0183). */
function getWaitDistance({ typeId }, { waitDistance }, types) {
  return types[typeId]?.waitsFar ? types[typeId].attackStartDistance : waitDistance;
}

/**
 * The turn after one step.
 * @param {object|null} turn
 * @param {object[]} before The enemies before this step.
 * @param {object[]} after The enemies after moving and after the player's blows.
 * @param {{ x: number, y: number }} player
 * @param {{ waitDistance: number, turnGapSteps: number, turnTimeoutSteps: number }} combat
 * @param {object} [types] Enemy types by id.
 */
export function updateTurns(turn, before, after, player, combat, types = {}) {
  if (!turn) return null;
  const waited = after.map((enemy, i) => (!isStanding(enemy) || i === turn.holder ? 0 : turn.waited[i] + (isWaiting(enemy, player, combat, types) ? 1 : 0)));
  if (turn.holder !== null) {
    const { holder } = turn;
    const enemy = after[holder];
    const ended = before[holder].phase === ENEMY_PHASE.RECOVERY && enemy.phase === ENEMY_PHASE.APPROACH;
    // One carried off by water loses its turn (0182).
    if (ended || !isStanding(enemy) || enemy.phase === ENEMY_PHASE.SWEPT) return { holder: null, gapSteps: combat.turnGapSteps, steps: 0, waited };
    const steps = BUSY.has(enemy.phase) ? 0 : turn.steps + 1;
    // It cannot get there: the next one tries.
    if (steps > combat.turnTimeoutSteps) return { holder: null, gapSteps: 0, steps: 0, waited };
    return { ...turn, steps, waited };
  }
  if (turn.gapSteps > 0) return { ...turn, gapSteps: turn.gapSteps - 1, waited };
  // The one that has waited longest; of equals the first in the list.
  let holder = null;
  waited.forEach((steps, i) => {
    if (steps > 0 && isWaiting(after[i], player, combat, types) && (holder === null || steps > waited[holder])) holder = i;
  });
  return holder === null ? { ...turn, waited } : { holder, gapSteps: 0, steps: 0, waited };
}

function isWaiting(enemy, player, combat, types) {
  return enemy.phase === ENEMY_PHASE.APPROACH && Math.hypot(player.x - enemy.x, player.y - enemy.y) <= getWaitDistance(enemy, combat, types) + WAIT_SLACK;
}

/**
 * Bodies that overlap are moved apart, never into a wall. An enemy that attacks, whose turn it is or that water has knocked over stays
 * where it is and the others make way, sideways, so that nobody is pushed ahead of it. Where a wall leaves them
 * no room, the one on its way to the player gives way instead.
 * @param {object[]} enemies
 * @param {{ turn: object|null, types: object, area: object, flags: object, bounds?: object }} options
 */
export function keepApart(enemies, { turn, types, area, flags, bounds }) {
  if (enemies.length < 2) return enemies;
  const result = [...enemies];
  const isFixed = (i) => turn?.holder === i || BUSY.has(result[i].phase) || result[i].phase === ENEMY_PHASE.SWEPT;
  for (let i = 0; i < result.length; i += 1) {
    for (let j = i + 1; j < result.length; j += 1) {
      if (!isStanding(result[i]) || !isStanding(result[j])) continue;
      const [a, b] = [result[i], result[j]];
      const overlap = types[a.typeId].halfSize + types[b.typeId].halfSize + 2 - Math.hypot(b.x - a.x, b.y - a.y);
      if (overlap <= 0) continue;
      const length = Math.hypot(b.x - a.x, b.y - a.y);
      const [dx, dy] = length > 0 ? [(b.x - a.x) / length, (b.y - a.y) / length] : [0, 1];
      const share = isFixed(i) === isFixed(j) ? 0.5 : 1;
      const push = (enemy, sign, sideways) => {
        if (enemy.phase === ENEMY_PHASE.SWEPT) return enemy;
        const x = sign * dx - (sideways ? sign * dy : 0);
        const y = sign * dy + (sideways ? sign * dx : 0);
        const size = Math.hypot(x, y);
        const { halfSize } = types[enemy.typeId];
        const moved = moveBody(enemy, { dx: x / size, dy: y / size }, { speed: Math.min(overlap * share, 2), stepSeconds: 1, halfSize, area, flags });
        return keepInBounds({ ...enemy, x: moved.x, y: moved.y }, bounds);
      };
      if (share === 0.5 || isFixed(j)) result[i] = push(a, -1, share === 1);
      if (share === 0.5 || isFixed(i)) result[j] = push(b, 1, share === 1);
      if (share === 0.5) continue;
      const [front, sign] = isFixed(i) ? [i, -1] : [j, 1];
      const other = isFixed(i) ? j : i;
      const made = Math.hypot(result[other].x - (isFixed(i) ? b : a).x, result[other].y - (isFixed(i) ? b : a).y);
      if (made < 0.5 && !BUSY.has(result[front].phase)) result[front] = push(result[front], sign, false);
    }
  }
  return result;
}
