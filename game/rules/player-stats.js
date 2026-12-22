/**
 * @module rules/player-stats
 * Responsibility: the only place that works out the player's effective combat numbers (0129), so that
 *   fighting, drawing and the autopilot always use the same ones.
 * Owns state: none (pure functions).
 * Public API: getPlayerStats(player, data) -> { maxHp, attackDamage, attackReach, attackWidth,
 *   attackWindupSteps, attackRecoverySteps }
 * Depends on: core/errors
 */
import { FatalError } from "../core/errors.js";

/**
 * @param {{ build?: { weaponId: string } }} player The player partition; without a build of its own the
 *   player has config.startBuild.
 * @param {object} data Frozen game data.
 * @throws {FatalError} When the weapon does not exist.
 */
export function getPlayerStats(player, data) {
  const build = player.build ?? data.config.startBuild;
  const weapon = Object.hasOwn(data.weapons, build.weaponId) ? data.weapons[build.weaponId] : null;
  if (!weapon) throw new FatalError(`Unknown weapon: ${build.weaponId}`, { code: "data.weapon.missing", context: { weaponId: build.weaponId } });
  const { attackDamage, attackReach, attackWidth, attackWindupSteps, attackRecoverySteps } = weapon;
  return { maxHp: data.config.combat.playerHp, attackDamage, attackReach, attackWidth, attackWindupSteps, attackRecoverySteps };
}
