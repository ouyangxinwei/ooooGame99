/**
 * @module rules/enemy-behaviours
 * Responsibility: how enemies act in a running encounter (0036; split from rules/combat by 0131).
 * Owns state: none (pure functions).
 * Public API: ENEMY_PHASE, ENEMY_BEHAVIOURS, getForm, changeForm, getPhaseSteps, isExposed, endAttack,
 *   keepInBounds
 * Depends on: rules/constants, rules/geometry, rules/movement, rules/pursuit
 *
 * A new kind of enemy or a boss is a new function in ENEMY_BEHAVIOURS, named by the enemy type's
 * behaviour field. It returns the enemy one logic step later and may use further phases of its own fields:
 *   (enemy, type, { player, playerHalfSize, area, flags, bounds, holdDistance }) -> { enemy, strikes }
 * bounds is the rect its encounter keeps the enemy's centre in, or undefined. holdDistance is set while another
 * enemy has its turn (rules/enemy-turns): it then walks up to that distance and starts no attack.
 * strikes is true in the one step its attack is judged, against enemy.telegraph; rules/combat then decides
 * the hit, health and the end of the encounter. The behaviour never changes health, player or story, and
 * uses no random numbers and no time but its step counts, so that fights stay repeatable.
 */
import { STEP_SECONDS } from "./constants.js";
import { FACING_VECTOR, isBodyInTelegraph } from "./geometry.js";
import { facingFor, isBodyBlocked, moveBody } from "./movement.js";
import { getNextPoint } from "./pursuit.js";

const LANE_STEP = 2;
// How far a charge turns from the straight way to the player, in radians, the smallest first.
const LANE_TURNS = [0, 0.05, -0.05, 0.1, -0.1, 0.15, -0.15, 0.2, -0.2];

/** Enemy behaviour phases. "idle" is shown before the encounter starts and is never stored. */
export const ENEMY_PHASE = Object.freeze({
  IDLE: "idle",
  APPROACH: "approach",
  WINDUP: "windup",
  STRIKE: "strike",
  RECOVERY: "recovery",
  CHANGE: "change",
  // Carried off by water, then standing still (0182): the same for every kind of enemy, see rules/combat.
  SWEPT: "swept",
});

export const ENEMY_BEHAVIOURS = Object.freeze({ melee, guardian });

/**
 * The type as it is in the enemy's present form: a type with forms has its own hp and pattern in each (0147).
 * @param {{ form?: number }} enemy form is absent in the first one.
 */
export function getForm(enemy, type) {
  return type.forms ? { ...type, ...type.forms[enemy.form ?? 0] } : type;
}

/**
 * The enemy at the start of its next form, or null when it has none left. Nothing it was doing goes on, and it waits
 * its cooldown afterwards: a blow begun just before then must not keep the player in its first attack.
 */
export function changeForm(enemy, type) {
  const form = (enemy.form ?? 0) + 1;
  if (!type.forms?.[form]) return null;
  const { attackId: _attack, missed: _missed, late: _late, sweep: _sweep, sweptSteps: _swept, sweptFrom: _from, ...rest } = enemy;
  return { ...rest, form, hp: type.forms[form].hp, phase: ENEMY_PHASE.CHANGE, phaseSteps: 0, cooldownSteps: type.cooldownSteps, patternIndex: 0, telegraph: null };
}

/** The numbers of the attack in use: an enemy with several attacks names it in attackId (type.attacks). */
function getAttack(enemy, type) {
  return type.attacks?.[enemy.attackId] ?? type;
}

/** How many steps the enemy's current phase lasts; Infinity for one without a fixed length. */
export function getPhaseSteps(enemy, type) {
  const attack = getAttack(enemy, type);
  if (enemy.phase === ENEMY_PHASE.WINDUP) return attack.windupSteps;
  if (enemy.phase === ENEMY_PHASE.STRIKE) return attack.strikeSteps;
  if (enemy.phase === ENEMY_PHASE.CHANGE) return type.changeSteps;
  if (enemy.phase === ENEMY_PHASE.SWEPT) return enemy.sweptSteps;
  if (enemy.phase === ENEMY_PHASE.RECOVERY) return enemy.missed === false ? type.hitRecoverySteps : attack.recoverySteps;
  return Infinity;
}

/**
 * Whether a blow would hurt it now. A type without hurtPhases can always be hurt, but not while it changes; one swept off
 * its feet always. One with guardsFront (0183) stops every blow from the side it faces.
 * @param {{ x: number, y: number }} [player] Where the blow comes from.
 */
export function isExposed(enemy, type, player) {
  if (enemy.phase === ENEMY_PHASE.SWEPT) return true;
  if (type.guardsFront && player && facingFor(player.x - enemy.x, player.y - enemy.y, enemy.facing) === enemy.facing) return false;
  return (enemy.phase !== ENEMY_PHASE.CHANGE && (type.hurtPhases?.includes(enemy.phase) ?? true));
}

/**
 * The old waterway guardian: a fixed round of attacks (type.pattern) and, for a type that has them, a second
 * round (type.latePattern) from the first approach at lateHp or less. A chained attack goes straight on to the next one. After a
 * miss it stays open for the attack's recoverySteps, after a hit only for hitRecoverySteps.
 * Own fields: attackId, patternIndex, late, missed.
 */
function guardian(previous, type, context) {
  if (previous.phase === ENEMY_PHASE.CHANGE) return melee(previous, type, context);
  const pattern = previous.late ? type.latePattern : type.pattern;
  const patternIndex = previous.patternIndex ?? 0;
  const attackId = previous.phase === ENEMY_PHASE.APPROACH ? pattern[patternIndex % pattern.length] : previous.attackId;
  const attack = type.attacks[attackId];
  const recoverySteps = previous.missed === false ? type.hitRecoverySteps : attack.recoverySteps;
  const { enemy: moved, strikes } = melee(previous, { ...type, ...attack, recoverySteps }, context);
  const enemy = { ...moved, attackId, patternIndex };
  if (strikes) enemy.missed = !isBodyInTelegraph(context.player, context.playerHalfSize, enemy.telegraph);
  if (previous.phase === ENEMY_PHASE.STRIKE && enemy.phase === ENEMY_PHASE.RECOVERY && attack.chained) {
    Object.assign(enemy, { phase: ENEMY_PHASE.APPROACH, cooldownSteps: 0, patternIndex: patternIndex + 1 });
  } else if (previous.phase === ENEMY_PHASE.RECOVERY && enemy.phase === ENEMY_PHASE.APPROACH) {
    enemy.late = enemy.hp <= type.lateHp;
    enemy.patternIndex = enemy.late && !previous.late ? 0 : patternIndex + 1;
  }
  return { enemy: keepInBounds(enemy, context.bounds), strikes };
}

/**
 * What an enemy with rounds of attacks goes on with after something ended the one it was in (0182): not again with an
 * attack already done, and with its second round as soon as its health is low enough.
 * @param {string} phase The phase it was in.
 */
export function endAttack(enemy, type, phase) {
  if (!type.pattern) return enemy;
  if (enemy.hp <= type.lateHp && !enemy.late) return { ...enemy, late: true, patternIndex: 0 };
  const done = phase === ENEMY_PHASE.STRIKE || phase === ENEMY_PHASE.RECOVERY;
  return done ? { ...enemy, patternIndex: (enemy.patternIndex ?? 0) + 1 } : enemy;
}

/** The enemy with its centre inside bounds; unchanged without any. */
export function keepInBounds(enemy, bounds) {
  if (!bounds) return enemy;
  return { ...enemy, x: Math.min(bounds.x + bounds.w, Math.max(bounds.x, enemy.x)), y: Math.min(bounds.y + bounds.h, Math.max(bounds.y, enemy.y)) };
}

/**
 * The basic enemy: approach, windup, strike, recovery. Its type makes other enemies of it (0183):
 * - telegraphInner: the circle has a safe middle (0206): one gets out of it by walking in;
 * - aimsAtPlayer: the area lies where the player stood, not in front of the enemy (a throw);
 * - laneLength, laneWidth: it charges down a lane, which ends at a wall, and comes to a stop at its end;
 * - staysPut, with a lane: it only reaches down it, and does not run itself (the push of chapter 2's boss, 0192);
 * - keepAway: closer than this it backs off while it cannot attack yet, and for backOffSteps longer; against a wall it
 *   attacks from where it stands;
 * - waitsFar: while others attack it waits at its own attack distance and still backs off (rules/enemy-turns).
 */
function melee(previous, type, { player, playerHalfSize, area, flags, bounds, holdDistance }) {
  const enemy = {
    ...previous,
    invulnSteps: countDown(previous.invulnSteps),
    flashSteps: countDown(previous.flashSteps),
    phaseSteps: previous.phaseSteps + 1,
  };
  switch (previous.phase) {
    case ENEMY_PHASE.CHANGE:
      if (enemy.phaseSteps >= type.changeSteps) return { enemy: { ...enemy, phase: ENEMY_PHASE.APPROACH, phaseSteps: 0 }, strikes: false };
      return { enemy, strikes: false };
    case ENEMY_PHASE.WINDUP:
      // Stands still; the telegraphed area stays where it was set.
      if (enemy.phaseSteps >= type.windupSteps) return { enemy: { ...enemy, phase: ENEMY_PHASE.STRIKE, phaseSteps: 0 }, strikes: true };
      return { enemy, strikes: false };
    case ENEMY_PHASE.STRIKE:
      if (previous.telegraph?.length && !type.staysPut) Object.assign(enemy, charge(enemy, type, { area, flags, bounds }));
      if (enemy.phaseSteps >= type.strikeSteps) return { enemy: { ...enemy, phase: ENEMY_PHASE.RECOVERY, phaseSteps: 0, telegraph: null }, strikes: false };
      return { enemy, strikes: false };
    case ENEMY_PHASE.RECOVERY:
      if (enemy.phaseSteps >= type.recoverySteps) {
        return { enemy: { ...enemy, phase: ENEMY_PHASE.APPROACH, phaseSteps: 0, cooldownSteps: type.cooldownSteps }, strikes: false };
      }
      return { enemy, strikes: false };
    default:
      return { enemy: approach(enemy, type, { player, playerHalfSize, area, flags, bounds, holdDistance }), strikes: false };
  }
}

function approach(enemy, type, { player, playerHalfSize, area, flags, bounds, holdDistance }) {
  const cooldownSteps = countDown(enemy.cooldownSteps);
  const dx = player.x - enemy.x;
  const dy = player.y - enemy.y;
  const distance = Math.hypot(dx, dy);
  const waits = holdDistance !== undefined;
  const facing = facingFor(dx, dy, enemy.facing);
  if (distance < type.keepAway && (waits ? type.waitsFar : cooldownSteps > 0 || (enemy.backedSteps ?? 0) < type.backOffSteps)) {
    const away = distance > 0 ? { dx: -dx / distance, dy: -dy / distance } : { dx: -FACING_VECTOR[enemy.facing][0], dy: -FACING_VECTOR[enemy.facing][1] };
    const moved = keepInBounds(moveBody(enemy, away, { speed: type.speed, stepSeconds: STEP_SECONDS, halfSize: type.halfSize, area, flags }), bounds);
    if (Math.hypot(moved.x - enemy.x, moved.y - enemy.y) > 0.1) {
      return { ...enemy, cooldownSteps, x: moved.x, y: moved.y, facing, ...(cooldownSteps > 0 || waits ? {} : { backedSteps: (enemy.backedSteps ?? 0) + 1 }) };
    }
  }
  // Not its turn: it waits where it is, also when the player comes closer.
  if (distance <= holdDistance) return { ...enemy, cooldownSteps, facing: facingFor(dx, dy, enemy.facing) };
  const lane = type.laneLength && distance <= type.attackStartDistance ? findLane(enemy, type, { player, playerHalfSize, facing: enemy.facing, area, flags, bounds }) : null;
  const wayBlocked = lane !== null && !lane.reaches;
  if (distance <= type.attackStartDistance && !wayBlocked) {
    // Close enough: wait out the cooldown, then start the windup towards where the player stands now.
    if (cooldownSteps > 0) return { ...enemy, cooldownSteps, ...(type.guardsFront ? { facing } : {}) };
    const [fx, fy] = distance > 0 ? [dx / distance, dy / distance] : FACING_VECTOR[enemy.facing];
    return startWindup(enemy, cooldownSteps, facingFor(fx, fy, enemy.facing), lane?.telegraph ?? aim(enemy, type, { player, front: { dx: fx, dy: fy } }));
  }
  // Straight on, or round what is in the way (0180); at most as far as the point it walks to.
  const next = getNextPoint(enemy, player, { near: holdDistance ?? (wayBlocked ? 2 * type.halfSize : type.attackStartDistance), halfSize: type.halfSize, area, flags, bounds });
  const reach = Math.max(Math.hypot(next.x - enemy.x, next.y - enemy.y), type.speed * STEP_SECONDS);
  // The same collision rule as the player (SYS-MOVEMENT), including obstacles opened by flags.
  const moved = keepInBounds(moveBody(enemy, { dx: (next.x - enemy.x) / reach, dy: (next.y - enemy.y) / reach }, { speed: type.speed, stepSeconds: STEP_SECONDS, halfSize: type.halfSize, area, flags }), bounds);
  // It cannot come any closer either: then it charges as far as it can.
  if (wayBlocked && cooldownSteps === 0 && Math.hypot(moved.x - enemy.x, moved.y - enemy.y) < 0.1) return startWindup(enemy, cooldownSteps, facing, lane.telegraph);
  return { ...enemy, cooldownSteps, x: moved.x, y: moved.y, facing: facingFor(dx, dy, enemy.facing) };
}

function startWindup({ backedSteps: _backed, ...enemy }, cooldownSteps, facing, telegraph) {
  return { ...enemy, cooldownSteps, phase: ENEMY_PHASE.WINDUP, phaseSteps: 0, facing, telegraph };
}

/**
 * The lane of a charge: straight at the player, or turned a little when an edge or a corner would stop the wider body
 * before it gets there. reaches: whether it touches the player at all.
 */
function findLane(enemy, type, { player, playerHalfSize, facing, area, flags, bounds }) {
  const straight = player.x === enemy.x && player.y === enemy.y ? Math.atan2(FACING_VECTOR[facing][1], FACING_VECTOR[facing][0]) : Math.atan2(player.y - enemy.y, player.x - enemy.x);
  let first = null;
  for (const turn of LANE_TURNS) {
    const front = { dx: Math.cos(straight + turn), dy: Math.sin(straight + turn) };
    const telegraph = { x: enemy.x, y: enemy.y, front, width: type.laneWidth, length: getFreeWay(enemy, front, type, { area, flags, bounds }) + type.halfSize };
    if (isBodyInTelegraph(player, playerHalfSize, telegraph)) return { telegraph, reaches: true };
    first ??= telegraph;
  }
  return { telegraph: first, reaches: false };
}

/** The area the attack will be judged in; it does not move any more. */
function aim(enemy, type, { player, front }) {
  if (type.aimsAtPlayer) return { x: player.x, y: player.y, radius: type.telegraphRadius };
  return { x: enemy.x + front.dx * type.telegraphOffset, y: enemy.y + front.dy * type.telegraphOffset, radius: type.telegraphRadius, ...(type.telegraphHalf ? { front } : {}), ...(type.telegraphInner ? { innerRadius: type.telegraphInner } : {}) };
}

/** How far the body can go straight on before a wall, at most the length of its lane. */
function getFreeWay(enemy, { dx, dy }, { laneLength, halfSize }, { area, flags, bounds }) {
  const isFree = (way) => {
    const [x, y] = [enemy.x + dx * way, enemy.y + dy * way];
    const kept = keepInBounds({ x, y }, bounds);
    return kept.x === x && kept.y === y && !isBodyBlocked(x, y, halfSize, area, flags);
  };
  let way = 0;
  while (way + LANE_STEP <= laneLength - halfSize && isFree(way + LANE_STEP)) way += LANE_STEP;
  return way;
}

/** One step of the run to the end of the lane, also for one pushed out of it; it is there when the strike is over. */
function charge(enemy, { strikeSteps, halfSize }, { area, flags, bounds }) {
  const { x, y, front, length } = enemy.telegraph;
  const way = { dx: x + front.dx * (length - halfSize) - enemy.x, dy: y + front.dy * (length - halfSize) - enemy.y };
  const left = Math.hypot(way.dx, way.dy);
  if (left === 0) return {};
  const moved = keepInBounds(moveBody(enemy, { dx: way.dx / left, dy: way.dy / left }, { speed: left / Math.max(1, strikeSteps - enemy.phaseSteps + 1), stepSeconds: 1, halfSize, area, flags }), bounds);
  return { x: moved.x, y: moved.y };
}

/** @returns {number} One step less, never below 0. */
export function countDown(value) {
  return value > 0 ? value - 1 : 0;
}
