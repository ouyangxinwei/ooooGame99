/**
 * @module rules/player-items
 * Responsibility: what the player owns (0132, 0133): one list of ids and counts for items, weapons and
 *   equipment.
 * Owns state: none (pure functions; the list is GameState player.items).
 * Public API: ITEM_KIND, getItemInfo(id, data), isWeaponOwned(player, weaponId, data)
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
