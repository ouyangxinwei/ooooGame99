/**
 * @module data/shops
 * Responsibility: what each merchant sells and buys (0138). Pure data.
 * Owns state: none (static content).
 * Public API: SHOPS
 * Depends on: none
 *
 * { id, name, stock, buys }: stock is what the player can buy and buys what they can sell there, both
 * { itemId: price } with ids of data/items, data/weapons or data/equipment. Stock never runs out.
 * An interactable (data/ch01-story) with shopId is the merchant, once its own event is completed.
 * Chapter 1 has no merchant (producer's decision); data/trial places one there for trying it.
 */
const GOODS = { "item.herb-pouch": 2, "equipment.tooth-charm": 6 };
const WANTED = { "item.raider-bark": 3, "weapon.gauging-pole": 4 };

export const SHOPS = [
  {
    id: "shop.village",
    name: "村中补给",
    stock: GOODS,
    buys: WANTED,
  },
  // Chapter 2, the living quarter (0188): the same prices.
  { id: "shop.quarter", name: "换货的人", stock: GOODS, buys: WANTED },
];
