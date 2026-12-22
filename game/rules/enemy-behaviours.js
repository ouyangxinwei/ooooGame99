/**
 * @module rules/enemy-behaviours
 * Responsibility: how enemies act in a running encounter (0036; split from rules/combat by 0131).
 * Owns state: none (pure functions).
 * Public API: ENEMY_PHASE, ENEMY_BEHAVIOURS
 * Depends on: rules/constants, rules/movement
 *
 * A new kind of enemy or a boss is a new function in ENEMY_BEHAVIOURS, named by the enemy type's
 * behaviour field. It returns the enemy one logic step later and may use further phases of its own fields:
 *   (enemy, type, { player, area, flags }) -> { enemy, strikes }
 * strikes is true in the one step its attack is judged, against enemy.telegraph; rules/combat then decides
 * the hit, health and the end of the encounter. The behaviour never changes health, player or story, and
 * uses no random numbers and no time but its step counts, so that fights stay repeatable.
 */
import { STEP_SECONDS } from "./constants.js";
import { facingFor, moveBody } from "./movement.js";

const FACING_VECTOR = Object.freeze({ east: [1, 0], west: [-1, 0], north: [0, -1], south: [0, 1] });

/** Enemy behaviour phases. "idle" is shown before the encounter starts and is never stored. */
export const ENEMY_PHASE = Object.freeze({
  IDLE: "idle",
  APPROACH: "approach",
  WINDUP: "windup",
  STRIKE: "strike",
  RECOVERY: "recovery",
});

export const ENEMY_BEHAVIOURS = Object.freeze({ melee });

/** The basic melee enemy: approach, windup, strike, recovery. */
function melee(previous, type, { player, area, flags }) {
  const enemy = {
    ...previous,
    invulnSteps: countDown(previous.invulnSteps),
    flashSteps: countDown(previous.flashSteps),
    phaseSteps: previous.phaseSteps + 1,
  };
  switch (previous.phase) {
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
      return { enemy: approach(enemy, type, player, area, flags), strikes: false };
  }
}

function approach(enemy, type, player, area, flags) {
  const cooldownSteps = countDown(enemy.cooldownSteps);
  const dx = player.x - enemy.x;
  const dy = player.y - enemy.y;
  const distance = Math.hypot(dx, dy);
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
      telegraph: { x: enemy.x + fx * type.telegraphOffset, y: enemy.y + fy * type.telegraphOffset, radius: type.telegraphRadius },
    };
  }
  // The same collision rule as the player (SYS-MOVEMENT), including obstacles opened by flags.
  const moved = moveBody(enemy, { dx: dx / distance, dy: dy / distance }, { speed: type.speed, stepSeconds: STEP_SECONDS, halfSize: type.halfSize, area, flags });
  return { ...enemy, cooldownSteps, x: moved.x, y: moved.y, facing: facingFor(dx, dy, enemy.facing) };
}

function countDown(value) {
  return value > 0 ? value - 1 : 0;
}
