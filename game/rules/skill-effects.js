/**
 * @module rules/skill-effects
 * Responsibility: what starting a skill does (0152), its attack numbers, and what a skill's hit does besides
 *   damage (0140).
 * Owns state: none (pure functions).
 * Public API: SKILL_ACTIONS, SKILL_EFFECTS, getSkillStats(stats, skill) -> stats
 * Depends on: rules/movement
 *
 * A new action is a new function: (skill, direction) -> what it writes into the fighter of rules/combat.
 * A new effect is a new function: (enemy, effect, { type, player, area, flags }) -> new enemy. It runs only
 * on an enemy that is still standing.
 */
import { moveBody } from "./movement.js";

export const SKILL_ACTIONS = Object.freeze({
  attack: ({ id }) => ({ attackPhase: "windup", attackSteps: 0, skillId: id }),
  dash: ({ distance, steps }, { dx, dy }) => {
    const length = Math.hypot(dx, dy);
    return { dash: { dx: dx / length, dy: dy / length, speed: distance / steps, left: steps } };
  },
  brace: ({ steps }) => ({ braceSteps: steps, braceTotal: steps }),
});

export const SKILL_EFFECTS = Object.freeze({ push });

/** Away from the player, stopped by walls like any movement; an attack already announced stays where it is. */
function push(enemy, { distance }, { type, player, area, flags }) {
  const length = Math.hypot(enemy.x - player.x, enemy.y - player.y);
  const [dx, dy] = length > 0 ? [(enemy.x - player.x) / length, (enemy.y - player.y) / length] : [1, 0];
  let place = enemy;
  // In short moves, so the body can never be put past a wall thinner than the distance.
  for (let left = distance; left > 0; left -= type.halfSize) {
    place = moveBody(place, { dx, dy }, { speed: Math.min(left, type.halfSize), stepSeconds: 1, halfSize: type.halfSize, area, flags });
  }
  return { ...enemy, x: place.x, y: place.y };
}

/** The attack numbers while using the skill: its own, and the player's where it has none. */
export function getSkillStats(stats, { attackReach = stats.attackReach, attackWidth = stats.attackWidth, attackWindupSteps, attackRecoverySteps, damageBonus }) {
  return { ...stats, attackReach, attackWidth, attackWindupSteps, attackRecoverySteps, attackDamage: stats.attackDamage + damageBonus };
}
