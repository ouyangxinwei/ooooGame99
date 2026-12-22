/**
 * @module data/skills
 * Responsibility: skills (0140). Pure data.
 * Owns state: none (static content).
 * Public API: SKILLS
 * Depends on: none
 *
 * A new skill is a new entry. A player has the skill of the weapon they hold (data/weapons skillId), so
 * nothing about skills is saved. Units and steps as in data/weapons.
 * - damageBonus: added to the player's attackDamage, so levels and equipment count for skills too.
 * - cooldownSteps: from the start of the skill until it can be used again.
 * - effect: { kind, ... }, what a hit does besides damage; kind names a function of rules/skill-effects.
 */
export const SKILLS = [
  // Provisional content, awaiting the producer's review.
  { id: "skill.pole-shove", name: "横杆推击", damageBonus: 0, attackReach: 44, attackWidth: 48, attackWindupSteps: 10, attackRecoverySteps: 18, cooldownSteps: 180, effect: { kind: "push", distance: 40 } },
];
