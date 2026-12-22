/**
 * @module data/growth
 * Responsibility: the player's levels (0130). Pure data.
 * Owns state: none (static content).
 * Public API: LEVELS
 * Depends on: none
 *
 * Entry n is level n: { level, modifiers }, where modifiers is everything the level adds to the player's
 * stats of rules/player-stats compared with level 1 (not with the level before). A new level is a new entry.
 * Growth is not designed yet, so there is only the first level. How a level is reached is not decided.
 */
export const LEVELS = [{ level: 1, modifiers: {} }];
