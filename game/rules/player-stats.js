/**
 * @module rules/player-stats
 * Responsibility: the only place that works out the player's effective combat numbers from weapon, level
 *   and equipment (0129, 0130), so that fighting, drawing and the autopilot always use the same ones.
 * Owns state: none (pure functions).
 * Public API: PLAYER_STATS, getPlayerStats(player, data) -> { maxHp, attackDamage, attackReach, attackWidth,
 *   attackWindupSteps, attackRecoverySteps, fightSpeedBonus, staminaRegenBonus, healBonus }
 * Depends on: core/errors, rules/skill-tree, rules/weapon-upgrades
 */
import { FatalError } from "../core/errors.js";
import { getLearnedEntries } from "./skill-tree.js";
import { getUpgradeModifiers } from "./weapon-upgrades.js";

/**
 * Every stat a level, a piece of equipment, an upgrade or something learned may change, with its lowest value.
 * fightSpeedBonus and staminaRegenBonus are percent; healBonus is added to what a healing item gives.
 */
export const PLAYER_STATS = Object.freeze({ maxHp: 1, attackDamage: 1, attackReach: 1, attackWidth: 1, attackWindupSteps: 1, attackRecoverySteps: 1, fightSpeedBonus: 0, staminaRegenBonus: 0, healBonus: 0 });

/**
 * The weapon's numbers and the player's health, plus the modifiers of the weapon's own level, what was
 * learned (0152), the player's level and each worn piece.
 * @param {{ build?: { weaponId: string, equipment: Record<string, string>, level: number } }} player The player partition; without a build of its own the
 *   player has config.startBuild.
 * @param {object} data Frozen game data.
 * @throws {FatalError} When the weapon, a piece of equipment or the level does not exist.
 */
export function getPlayerStats(player, data) {
  const build = player.build ?? data.config.startBuild;
  const weapon = pick("weapon", data.weapons, build.weaponId);
  const { attackDamage, attackReach, attackWidth, attackWindupSteps, attackRecoverySteps } = weapon;
  const stats = { maxHp: data.config.combat.playerHp, attackDamage, attackReach, attackWidth, attackWindupSteps, attackRecoverySteps, fightSpeedBonus: 0, staminaRegenBonus: 0, healBonus: 0 };
  const sources = [pick("level", data.levels, build.level - 1), ...Object.values(build.equipment).map((id) => pick("equipment", data.equipment, id))];
  for (const modifiers of [...getUpgradeModifiers(build, weapon), ...getLearnedEntries(build, data).map((entry) => entry.modifiers ?? {}), ...sources.map((source) => source.modifiers)]) {
    for (const [key, amount] of Object.entries(modifiers)) stats[key] += amount;
  }
  // Limited after everything is added, so the order of the pieces never matters.
  for (const [key, lowest] of Object.entries(PLAYER_STATS)) stats[key] = Math.max(lowest, stats[key]);
  return stats;
}

function pick(kind, table, key) {
  if (Object.hasOwn(table, key)) return table[key];
  throw new FatalError(`Unknown ${kind}: ${key}`, { code: `data.${kind}.missing`, context: { key } });
}
