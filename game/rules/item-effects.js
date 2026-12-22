/**
 * @module rules/item-effects
 * Responsibility: using an item in a fight (0137) and what each effect does.
 * Owns state: none (pure functions).
 * Public API: ITEM_EFFECTS, useItem({ player, world }, itemId, data) -> { player, world, events },
 *   findUsableItem(player, data, fighter?) -> string|null
 * Depends on: rules/constants, rules/player-items, rules/player-stats
 *
 * Effects work on the player's fighter of the running encounter, because health exists only there. A new
 * effect is a new function: (fighter, use, stats) -> new fighter, or null when it would do nothing, in
 * which case the item is kept.
 */
import { RULE_EVENT } from "./constants.js";
import { changeItemCount } from "./player-items.js";
import { getPlayerStats } from "./player-stats.js";

export const ITEM_EFFECTS = Object.freeze({
  heal: (fighter, { amount }, { maxHp, healBonus }) => (fighter.hp >= maxHp ? null : { ...fighter, hp: Math.min(maxHp, fighter.hp + amount + healBonus) }),
});

/**
 * @param {object|null} [fighter] The player's part of the running encounter: only items that would do
 *   something for it now.
 * @returns {string|null} The first usable item the player owns, in the order they got them.
 */
export function findUsableItem(player, data, fighter = null) {
  const stats = getPlayerStats(player, data);
  return Object.keys(player.items).find((id) => {
    const use = usableItem(id, data)?.use;
    return use !== undefined && (fighter === null || ITEM_EFFECTS[use.effect](fighter, use, stats) !== null);
  }) ?? null;
}

/**
 * @param {{ player: object, world: object }} parts
 * @param {string|null} itemId Null takes the first usable one.
 * @param {object} data Frozen game data.
 * @returns {{ player: object, world: object, events: object[] }} Unchanged parts when refused.
 */
export function useItem({ player, world }, itemId, data) {
  const id = itemId ?? findUsableItem(player, data, world.encounter?.player) ?? findUsableItem(player, data);
  const refuse = (reason) => ({ player, world, events: [info(RULE_EVENT.ITEM_USE_REJECTED, { itemId: id, reason })] });
  const encounter = world.encounter;
  if (encounter?.status !== "active") return refuse("no_encounter");
  if (id === null || !Object.hasOwn(player.items, id)) return refuse("not_owned");
  const item = usableItem(id, data);
  if (!item) return refuse("not_usable");
  const fighter = ITEM_EFFECTS[item.use.effect](encounter.player, item.use, getPlayerStats(player, data));
  if (!fighter) return refuse("no_effect");
  const after = changeItemCount(player, id, -1);
  return {
    player: after,
    world: { ...world, encounter: { ...encounter, player: fighter } },
    events: [info(RULE_EVENT.ITEM_USED, { itemId: id, effect: item.use.effect, left: after.items[id] ?? 0, hp: fighter.hp })],
  };
}

function usableItem(id, data) {
  return Object.hasOwn(data.items, id) && data.items[id].use ? data.items[id] : null;
}

function info(type, context) {
  return { type, level: "INFO", context };
}
