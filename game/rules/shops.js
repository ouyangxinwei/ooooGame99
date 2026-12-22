/**
 * @module rules/shops
 * Responsibility: reaching a merchant and buying or selling there (0138).
 * Owns state: none (pure functions; writes player.items).
 * Public API: getShopInReach({ story, world, player }, data) -> shop|null,
 *   trade({ story, world, player }, { side, shopId, itemId }, data) -> { player, events },
 *   getPrice(shop, side, itemId) -> number|null, getShopView(state, shopId, data)
 * Depends on: rules/constants, rules/player-items, rules/story, rules/weapon-upgrades
 *
 * One trade moves one piece and its price together, or nothing.
 */
import { RULE_EVENT } from "./constants.js";
import { changeItemCount, getItemInfo } from "./player-items.js";
import { explainInteraction, findNearestInteractable } from "./story.js";
import { getWeaponLevel } from "./weapon-upgrades.js";

/** The shop of the nearest interactable: only once its own event is completed, so stories come first. */
export function getShopInReach({ story, world, player }, data) {
  const target = findNearestInteractable(story.progress.areaId, player, data, story.flags)?.target;
  if (!target?.shopId || world.encounter) return null;
  return explainInteraction(story, player, target.id, data)?.code === "already_completed" ? data.shops[target.shopId] : null;
}

/** What one piece costs (buy) or brings (sell); null when the shop does not trade it. */
export function getPrice(shop, side, itemId) {
  const list = side === "buy" ? shop.stock : shop.buys;
  return Object.hasOwn(list, itemId) ? list[itemId] : null;
}

/** @returns {{ player: object, events: object[] }} The same player object when refused. */
export function trade({ story, world, player }, { side, shopId, itemId }, data) {
  const shop = getShopInReach({ story, world, player }, data);
  const price = shop?.id === shopId ? getPrice(shop, side, itemId) : null;
  const reason = shop?.id !== shopId ? "not_at_shop" : explainTrade(player, side, itemId, price, data);
  if (reason) return { player, events: [info(RULE_EVENT.TRADE_REJECTED, { side, shopId, itemId, reason })] };
  const sign = side === "buy" ? 1 : -1;
  const paid = changeItemCount(player, data.config.currencyItemId, -sign * price);
  return { player: changeItemCount(paid, itemId, sign), events: [info(RULE_EVENT.TRADE_DONE, { side, shopId, itemId, price })] };
}

function explainTrade(player, side, itemId, price, data) {
  if (price === null) return "not_traded";
  if (side === "buy") return (player.items[data.config.currencyItemId] ?? 0) >= price ? null : "too_expensive";
  const count = player.items[itemId] ?? 0;
  if (count === 0) return "not_owned";
  if (count > 1) return null;
  // What was put into it would be lost with it (0152).
  if (getWeaponLevel(player.build, itemId) > 0) return "upgraded";
  return isInUse(player, itemId) ? "in_use" : null;
}

function isInUse({ build }, itemId) {
  return build.weaponId === itemId || Object.values(build.equipment).includes(itemId);
}

/**
 * Everything the shop window shows; reason is why the trade would be refused now, or null.
 * @returns {{ name: string, coinName: string, coins: number, buy: object[], sell: object[] }} Rows:
 *   { itemId, name, description, price, owned, reason }.
 */
export function getShopView(state, shopId, data) {
  const { player } = state;
  const shop = data.shops[shopId];
  const row = (side) => ([itemId, price]) => {
    const { entry } = getItemInfo(itemId, data);
    return { itemId, name: entry.name, description: entry.description ?? "", price, owned: player.items[itemId] ?? 0, reason: explainTrade(player, side, itemId, price, data) };
  };
  return {
    name: shop.name,
    coinName: data.items[data.config.currencyItemId].name,
    coins: player.items[data.config.currencyItemId] ?? 0,
    buy: Object.entries(shop.stock).map(row("buy")),
    sell: Object.entries(shop.buys).map(row("sell")).filter((item) => item.owned > 0),
  };
}

function info(type, context) {
  return { type, level: "INFO", context };
}
