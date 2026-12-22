/**
 * @module data/weapons
 * Responsibility: weapons (0129): the numbers of the player's normal attack with each. Pure data.
 * Owns state: none (static content).
 * Public API: WEAPONS
 * Depends on: none
 *
 * A new weapon is a new entry; no code changes. Which one the player holds: config.startBuild.weaponId, or
 * player.build in the state. Units and steps as in data/ch01-encounters; the numbers await play-testing.
 * - attackReach / attackWidth: the attack area, a rectangle in front of the player's centre.
 * - attackWindupSteps: the hit is judged once, on the first step after them.
 * - attackRecoverySteps: afterwards the player still cannot move.
 * - upgrades (0152): entry n is level n + 1: { cost: { itemId: count }, modifiers }; modifiers are added to those
 *   of the levels before.
 */
export const WEAPONS = [
  // The attack of 0036. The character design leaves weapons open, so it has no weapon of its own.
  {
    id: "weapon.basic",
    name: "基础攻击",
    attackDamage: 1,
    attackReach: 28,
    attackWidth: 24,
    attackWindupSteps: 6,
    attackRecoverySteps: 14,
    upgrades: [
      { cost: { "item.coin": 5, "item.raider-bark": 1 }, modifiers: { attackRecoverySteps: -4 } },
      { cost: { "item.coin": 20, "item.raider-bark": 2 }, modifiers: { attackDamage: 1 } },
    ],
  },
  // skillId: the skill of data/skills it brings (0140), if any.
  // Provisional content (0133), awaiting the producer's review: longer reach, slower.
  {
    id: "weapon.gauging-pole",
    name: "旧测水杆",
    attackDamage: 1,
    attackReach: 40,
    attackWidth: 20,
    attackWindupSteps: 9,
    attackRecoverySteps: 18,
    skillId: "skill.pole-shove",
    upgrades: [
      { cost: { "item.coin": 5, "item.raider-bark": 1 }, modifiers: { attackWindupSteps: -2, attackRecoverySteps: -4 } },
      { cost: { "item.coin": 20, "item.raider-bark": 2 }, modifiers: { attackDamage: 1 } },
    ],
  },
];
