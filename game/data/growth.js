/**
 * @module data/growth
 * Responsibility: the player's levels (0130). Pure data.
 * Owns state: none (static content).
 * Public API: LEVELS
 * Depends on: none
 *
 * Entry n is level n: { level, exp, modifiers }. exp is the total experience the level needs (0135); modifiers is
 * everything the level adds to the player's stats of rules/player-stats compared with level 1 (not with the level
 * before). Each level after the first also gives a skill point (rules/skill-tree). A new level is a new entry.
 */
export const LEVELS = [
  { level: 1, exp: 0, modifiers: {} },
  { level: 2, exp: 10, modifiers: { maxHp: 1 } },
  { level: 3, exp: 25, modifiers: { maxHp: 1 } },
  // From here on beyond what chapter 1 gives.
  { level: 4, exp: 50, modifiers: { maxHp: 1 } },
  { level: 5, exp: 80, modifiers: { maxHp: 2 } },
  { level: 6, exp: 115, modifiers: { maxHp: 2 } },
  { level: 7, exp: 155, modifiers: { maxHp: 2 } },
];
