/**
 * @module data/trial
 * Responsibility: changes for trying things that are not placed in the real game yet (0139): ?trial=shop.
 * Owns state: none (static content).
 * Public API: TRIALS
 * Depends on: none
 *
 * { merchants: { interactableId: shopId }, startItems }. Only ids of the real data are used, so a save made
 * in a trial also loads in the normal game.
 */
export const TRIALS = {
  shop: { merchants: { "CH01-NPC-EVE": "shop.village", "CH01-NPC-EVE-END": "shop.village" }, startItems: { "item.coin": 10, "weapon.gauging-pole": 1 } },
};
