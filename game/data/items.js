/**
 * @module data/items
 * Responsibility: things the player can own that are neither weapon nor equipment (0132, 0133). Pure data.
 * Owns state: none (static content).
 * Public API: ITEMS
 * Depends on: none
 *
 * A new item is a new entry: { id, name, description }. Weapons and equipment are owned the same way, under
 * their own ids, so an id is unique across data/items, data/weapons and data/equipment. Never remove a
 * released id: saves name it.
 */
export const ITEMS = [];
