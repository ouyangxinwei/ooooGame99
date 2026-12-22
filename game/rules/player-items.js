/**
 * @module rules/player-items
 * Responsibility: what the player owns (0132, 0133): one list of ids and counts for items, weapons and
 *   equipment.
 * Owns state: none (pure functions; the list is GameState player.items).
 * Public API: ITEM_KIND, getItemInfo(id, data), isWeaponOwned(player, weaponId, data),
 *   changeItemCount(player, id, change)
 * Depends on: none
 */
export const ITEM_KIND = Object.freeze({ ITEM: "item", WEAPON: "weapon", EQUIPMENT: "equipment" });

/** @returns {{ id: string, kind: "item"|"weapon"|"equipment", entry: object }|null} Null for an unknown id. */
export function getItemInfo(id, data) {
  const tables = { [ITEM_KIND.ITEM]: data.items, [ITEM_KIND.WEAPON]: data.weapons, [ITEM_KIND.EQUIPMENT]: data.equipment };
  for (const [kind, table] of Object.entries(tables)) {
    if (Object.hasOwn(table, id)) return { id, kind, entry: table[id] };
  }
  return null;
}

/** The starting weapon is always at hand, also without an entry in items. */
export function isWeaponOwned(player, weaponId, data) {
  return weaponId === data.config.startBuild.weaponId || Object.hasOwn(player.items, weaponId);
}

/**
 * The only way a count changes; an id with none left has no entry. The caller checks there are enough.
 * @returns {object} A new player.
 */
export function changeItemCount(player, id, change) {
  const { [id]: before = 0, ...others } = player.items;
  const count = before + change;
  // An id already listed keeps its place, so the bag does not reorder itself.
  return { ...player, items: count > 0 ? { ...player.items, [id]: count } : others };
}
