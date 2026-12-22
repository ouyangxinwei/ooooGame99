/**
 * @module data/skills
 * Responsibility: skills (0140). Pure data.
 * Owns state: none (static content).
 * Public API: SKILLS
 * Depends on: none
 *
 * A new skill is a new entry. The player has the skill of the weapon they hold (data/weapons skillId) and one
 * learned skill of data/skill-tree. Units and steps as in data/weapons.
 * - staminaCost: points taken when it starts, also when it hits nothing.
 * - action: what starting it does, a function of rules/skill-effects SKILL_ACTIONS:
 *   - attack: a blow with damageBonus (added to the player's attackDamage) and its own windup and recovery;
 *     attackReach and attackWidth, where given, replace the weapon's. effect: { kind, ... }, what a hit does
 *     besides damage; kind names a function of SKILL_EFFECTS. staminaOnHit: points given back when it hits.
 *   - dash: distance, covered in steps.
 *   - brace: steps in which the next damage is stopped.
 */
export const SKILLS = [
  // Provisional numbers (approved 2026-12-22), to be tuned after play-testing.
  { id: "skill.pole-shove", name: "横杆推击", action: "attack", staminaCost: 4, damageBonus: 0, attackReach: 44, attackWidth: 48, attackWindupSteps: 10, attackRecoverySteps: 18, effect: { kind: "push", distance: 40 } },
  { id: "skill.heavy-blow", name: "重击", action: "attack", staminaCost: 5, damageBonus: 1, attackWindupSteps: 18, attackRecoverySteps: 20 },
  { id: "skill.dash", name: "疾步", action: "dash", staminaCost: 3, distance: 60, steps: 10 },
  { id: "skill.brace", name: "稳住", action: "brace", staminaCost: 6, steps: 90 },
];
