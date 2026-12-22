/**
 * @module data/growth
 * Responsibility: the player's levels (0130). Pure data.
 * Owns state: none (static content).
 * Public API: LEVELS
 * Depends on: none
 *
 * Entry n is level n: { level, exp, modifiers }. exp is the total experience the level needs (0135); modifiers is
 * everything the level adds to the player's stats of rules/player-stats compared with level 1 (not with the level
 * before). A new level is a new entry. Level 2 is provisional content awaiting the producer's review.
 */
export const LEVELS = [
  { level: 1, exp: 0, modifiers: {} },
  { level: 2, exp: 10, modifiers: { maxHp: 1 } },
];
