/**
 * @module rules/stamina
 * Responsibility: the stamina skills use up in a fight (0152): full at the start, refilled a little every step.
 * Owns state: none (pure functions; the fighter of the running encounter carries it).
 * Public API: getStamina(fighter, data) -> points, useStamina(fighter, points, data), addStamina(fighter, points, data),
 *   refillStamina(fighter, bonus, data)
 * Depends on: none
 *
 * It exists only in a fight, like health, and is Lan's own strength, not Sourceflow. fighter.stamina is absent while
 * nothing was used yet (full). It counts in hundredths of what one step refills, so that a bonus in percent stays
 * a whole number.
 */
const HUNDREDTHS = 100;

const onePoint = (data) => data.config.combat.staminaRegenSteps * HUNDREDTHS;

/** @returns {number} Points, with fractions while it refills. */
export function getStamina(fighter, data) {
  return fighter.stamina === undefined ? data.config.combat.staminaMax : fighter.stamina / onePoint(data);
}

/**
 * @returns {object} The fighter with so many points less.
 */
export function useStamina(fighter, points, data) {
  return withStamina(fighter, -points * onePoint(data), data);
}

/**
 * @returns {object} The fighter with so many points more, at most all of them.
 */
export function addStamina(fighter, points, data) {
  return withStamina(fighter, points * onePoint(data), data);
}

/** One step. @param {number} bonus Percent, from rules/player-stats. */
export function refillStamina(fighter, bonus, data) {
  return fighter.stamina === undefined ? fighter : withStamina(fighter, HUNDREDTHS + bonus, data);
}

function withStamina(fighter, change, data) {
  const full = data.config.combat.staminaMax * onePoint(data);
  return { ...fighter, stamina: Math.min(full, (fighter.stamina ?? full) + change) };
}
