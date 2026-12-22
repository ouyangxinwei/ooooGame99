/**
 * @module rules/skill-effects
 * Responsibility: which skill the player has, its numbers, and what a skill's hit does besides damage (0140).
 * Owns state: none (pure functions).
 * Public API: SKILL_EFFECTS, getPlayerSkill(player, data) -> skill|null, getSkillStats(stats, skill) -> stats
 * Depends on: rules/movement
 *
 * A new effect is a new function: (enemy, effect, { type, player, area, flags }) -> new enemy. It runs only
 * on an enemy that is still standing.
 */
import { moveBody } from "./movement.js";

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

/** The skill of the weapon in hand, or null. */
export function getPlayerSkill(player, data) {
  return data.skills[data.weapons[player.build?.weaponId]?.skillId] ?? null;
}

/** The attack numbers while using the skill, from the player's own. */
export function getSkillStats(stats, { attackReach, attackWidth, attackWindupSteps, attackRecoverySteps, damageBonus }) {
  return { ...stats, attackReach, attackWidth, attackWindupSteps, attackRecoverySteps, attackDamage: stats.attackDamage + damageBonus };
}
