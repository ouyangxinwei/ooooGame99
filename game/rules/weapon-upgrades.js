/**
 * @module rules/weapon-upgrades
 * Responsibility: making a weapon better with things from the bag (0152; character build design section 12.1).
 * Owns state: none (pure functions; writes player.build.weaponLevels and player.items).
 * Public API: getWeaponLevel(build, weaponId), getUpgradeModifiers(build, weapon) -> modifiers[],
 *   upgradeWeapon(player, weaponId, { fighting }, data) -> { player, events }, getUpgradeView(player, weaponId, data)
 * Depends on: rules/constants, rules/player-items
 *
 * What each level costs and adds is in data/weapons. Every weapon keeps its own level, also while another one
 * is held; a level is never lost or given back.
 */
import { RULE_EVENT } from "./constants.js";
import { changeItemCount, getItemInfo, isWeaponOwned } from "./player-items.js";

/** 0 for a weapon as it was found. */
export function getWeaponLevel(build, weaponId) {
  const levels = build.weaponLevels ?? {};
  return Object.hasOwn(levels, weaponId) ? levels[weaponId] : 0;
}

/** The modifiers of every level the weapon has reached. */
export function getUpgradeModifiers(build, weapon) {
  return (weapon.upgrades ?? []).slice(0, getWeaponLevel(build, weapon.id)).map(({ modifiers }) => modifiers);
}

/**
 * One level more, for its price, or nothing at all.
 * @returns {{ player: object, events: object[] }} The same player object when refused.
 */
export function upgradeWeapon(player, weaponId, { fighting }, data) {
  const reason = fighting ? "encounter_active" : explainUpgrade(player, weaponId, data);
  if (reason) return { player, events: [info(RULE_EVENT.UPGRADE_REJECTED, { weaponId, reason })] };
  const level = getWeaponLevel(player.build, weaponId) + 1;
  let next = player;
  for (const [itemId, count] of Object.entries(data.weapons[weaponId].upgrades[level - 1].cost)) next = changeItemCount(next, itemId, -count);
  next = { ...next, build: { ...next.build, weaponLevels: { ...next.build.weaponLevels, [weaponId]: level } } };
  return { player: next, events: [info(RULE_EVENT.WEAPON_UPGRADED, { weaponId, level })] };
}

function explainUpgrade(player, weaponId, data) {
  if (!Object.hasOwn(data.weapons, weaponId) || !isWeaponOwned(player, weaponId, data)) return "not_owned";
  const next = data.weapons[weaponId].upgrades?.[getWeaponLevel(player.build, weaponId)];
  if (!next) return "highest_level";
  return Object.entries(next.cost).some(([itemId, count]) => (player.items[itemId] ?? 0) < count) ? "too_few_items" : null;
}

/**
 * What the bag shows about one weapon.
 * @returns {{ level: number, next: { modifiers: object, cost: Array<{ name: string, count: number, missing: number }> }|null }}
 *   next is null at the highest level.
 */
export function getUpgradeView(player, weaponId, data) {
  const level = getWeaponLevel(player.build, weaponId);
  const next = data.weapons[weaponId].upgrades?.[level];
  if (!next) return { level, next: null };
  const cost = Object.entries(next.cost).map(([itemId, count]) => ({
    name: getItemInfo(itemId, data).entry.name,
    count,
    missing: Math.max(0, count - (player.items[itemId] ?? 0)),
  }));
  return { level, next: { modifiers: next.modifiers, cost } };
}

function info(type, context) {
  return { type, level: "INFO", context };
}
