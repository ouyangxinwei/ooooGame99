/**
 * @module data/equipment
 * Responsibility: equipment slots and pieces (0130). Pure data.
 * Owns state: none (static content).
 * Public API: EQUIPMENT_SLOTS, EQUIPMENT
 * Depends on: none
 *
 * A new piece is a new entry: { id, name, slot, modifiers }. modifiers adds to the player's stats of
 * rules/player-stats, e.g. { maxHp: 1 } or { attackRecoverySteps: -2 }; negative numbers lower them.
 * What the player wears: player.build.equipment, slot -> piece id.
 * No piece is designed yet, so the list is empty and nothing changes in the game.
 */
export const EQUIPMENT_SLOTS = ["body", "charm"];

export const EQUIPMENT = [];
