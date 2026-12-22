/**
 * @module data/items
 * Responsibility: things the player can own that are neither weapon nor equipment (0132, 0133). Pure data.
 * Owns state: none (static content).
 * Public API: ITEMS
 * Depends on: none
 *
 * A new item is a new entry: { id, name, description, use? }. use: { effect, ... } makes it usable in a fight
 * (0137); effect names a function of rules/item-effects. Weapons and equipment are owned the same way, under
 * their own ids, so an id is unique across data/items, data/weapons and data/equipment. Never remove a
 * released id: saves name it.
 */
export const ITEMS = [
  // Provisional content (0133): it shows the system working; names and use await the producer's review.
  { id: "item.raider-bark", name: "硬树皮", description: "从林间袭击者身上掉下来的一块树皮，比普通树皮硬得多。" },
  { id: "item.herb-pouch", name: "草药包", description: "战斗中使用，恢复 1 点生命。", use: { effect: "heal", amount: 1 } },
  // The currency (0138, config.currencyItemId) is an ordinary item, so saves need nothing extra for it.
  { id: "item.coin", name: "旧铜钱", description: "可以向商人买东西。" },
];
