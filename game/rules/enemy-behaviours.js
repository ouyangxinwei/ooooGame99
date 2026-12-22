/**
 * @module rules/enemy-behaviours
 * Responsibility: how enemies act in a running encounter (0036; split from rules/combat by 0131).
 * Owns state: none (pure functions).
 * Public API: ENEMY_PHASE, ENEMY_BEHAVIOURS, getForm, changeForm, getAttack, getPhaseSteps, isExposed, endAttack,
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
import { isBodyInTelegraph } from "./geometry.js";
import { facingFor, moveBody } from "./movement.js";
import { getNextPoint } from "./pursuit.js";

const FACING_VECTOR = Object.freeze({ east: [1, 0], west: [-1, 0], north: [0, -1], south: [0, 1] });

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
export function getAttack(enemy, type) {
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

/** Whether a blow would hurt it now. A type without hurtPhases can always be hurt, but not while it changes; one swept off its feet always. */
export function isExposed(enemy, type) {
  return enemy.phase === ENEMY_PHASE.SWEPT || (enemy.phase !== ENEMY_PHASE.CHANGE && (type.hurtPhases?.includes(enemy.phase) ?? true));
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

/** The basic melee enemy: approach, windup, strike, recovery. */
function melee(previous, type, { player, area, flags, bounds, holdDistance }) {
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
      if (enemy.phaseSteps >= type.strikeSteps) return { enemy: { ...enemy, phase: ENEMY_PHASE.RECOVERY, phaseSteps: 0, telegraph: null }, strikes: false };
      return { enemy, strikes: false };
    case ENEMY_PHASE.RECOVERY:
      if (enemy.phaseSteps >= type.recoverySteps) {
        return { enemy: { ...enemy, phase: ENEMY_PHASE.APPROACH, phaseSteps: 0, cooldownSteps: type.cooldownSteps }, strikes: false };
      }
      return { enemy, strikes: false };
    default:
      return { enemy: approach(enemy, type, { player, area, flags, bounds, holdDistance }), strikes: false };
  }
}

function approach(enemy, type, { player, area, flags, bounds, holdDistance }) {
  const cooldownSteps = countDown(enemy.cooldownSteps);
  const dx = player.x - enemy.x;
  const dy = player.y - enemy.y;
  const distance = Math.hypot(dx, dy);
  // Not its turn: it waits where it is, also when the player comes closer.
  if (distance <= holdDistance) return { ...enemy, cooldownSteps, facing: facingFor(dx, dy, enemy.facing) };
  if (distance <= type.attackStartDistance) {
    // Close enough: wait out the cooldown, then start the windup towards where the player stands now.
    if (cooldownSteps > 0) return { ...enemy, cooldownSteps };
    const [fx, fy] = distance > 0 ? [dx / distance, dy / distance] : FACING_VECTOR[enemy.facing];
    return {
      ...enemy,
      cooldownSteps,
      phase: ENEMY_PHASE.WINDUP,
      phaseSteps: 0,
      facing: facingFor(fx, fy, enemy.facing),
      telegraph: { x: enemy.x + fx * type.telegraphOffset, y: enemy.y + fy * type.telegraphOffset, radius: type.telegraphRadius, ...(type.telegraphHalf ? { front: { dx: fx, dy: fy } } : {}) },
    };
  }
  // Straight on, or round what is in the way (0180); at most as far as the point it walks to.
  const next = getNextPoint(enemy, player, { near: holdDistance ?? type.attackStartDistance, halfSize: type.halfSize, area, flags, bounds });
  const reach = Math.max(Math.hypot(next.x - enemy.x, next.y - enemy.y), type.speed * STEP_SECONDS);
  // The same collision rule as the player (SYS-MOVEMENT), including obstacles opened by flags.
  const moved = moveBody(enemy, { dx: (next.x - enemy.x) / reach, dy: (next.y - enemy.y) / reach }, { speed: type.speed, stepSeconds: STEP_SECONDS, halfSize: type.halfSize, area, flags });
  return { ...enemy, cooldownSteps, x: moved.x, y: moved.y, facing: facingFor(dx, dy, enemy.facing) };
}

function countDown(value) {
  return value > 0 ? value - 1 : 0;
}
