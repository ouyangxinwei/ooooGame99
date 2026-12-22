/**
 * @module rules/player-build
 * Responsibility: change what the player holds and wears (0134), and describe it for the interface (0136).
 * Owns state: none (pure functions; writes the new player.build).
 * Public API: WEAPON_SLOT, equip(player, { slot, itemId }, { fighting }, data) -> { player, events },
 *   getBagView(state, data)
 * Depends on: rules/constants, rules/player-items, rules/player-stats, rules/weapon-upgrades
 */
import { RULE_EVENT } from "./constants.js";
import { ITEM_KIND, getItemInfo, isWeaponOwned } from "./player-items.js";
import { getPlayerStats } from "./player-stats.js";
import { getUpgradeView } from "./weapon-upgrades.js";

/** The slot name of the weapon; data/equipment must not use it. */
export const WEAPON_SLOT = "weapon";

/**
 * @param {object} player
 * @param {{ slot: string, itemId: string|null }} change See createEquipIntent.
 * @param {{ fighting: boolean }} situation Nothing can be changed during an encounter: health and attack
 *   times are set when it starts.
 * @param {object} data Frozen game data.
 * @returns {{ player: object, events: object[] }} The same player object when refused or unchanged.
 */
export function equip(player, { slot, itemId }, { fighting }, data) {
  const reason = fighting ? "encounter_active" : explainEquip(player, slot, itemId, data);
  if (reason) return { player, events: [info(RULE_EVENT.EQUIP_REJECTED, { slot, itemId, reason })] };
  const { build } = player;
  const from = slot === WEAPON_SLOT ? build.weaponId : build.equipment[slot] ?? null;
  const to = slot === WEAPON_SLOT ? itemId ?? data.config.startBuild.weaponId : itemId;
  if (from === to) return { player, events: [] };
  return { player: { ...player, build: withPiece(build, slot, to) }, events: [info(RULE_EVENT.EQUIPMENT_CHANGED, { slot, from, to })] };
}

function withPiece(build, slot, id) {
  if (slot === WEAPON_SLOT) return { ...build, weaponId: id };
  const { [slot]: _before, ...others } = build.equipment;
  return { ...build, equipment: id === null ? others : { ...others, [slot]: id } };
}

function explainEquip(player, slot, itemId, data) {
  if (slot !== WEAPON_SLOT && !data.equipmentSlots.includes(slot)) return "unknown_slot";
  if (itemId === null) return null;
  const item = getItemInfo(itemId, data);
  if (!item || slotOf(item) !== slot) return "wrong_slot";
  const owned = item.kind === ITEM_KIND.WEAPON ? isWeaponOwned(player, itemId, data) : Object.hasOwn(player.items, itemId);
  return owned ? null : "not_owned";
}

function slotOf({ kind, entry }) {
  if (kind === ITEM_KIND.WEAPON) return WEAPON_SLOT;
  return kind === ITEM_KIND.EQUIPMENT ? entry.slot : null;
}

/**
 * Everything the bag shows. changes lists how each stat would differ from now with that choice.
 * @returns {{ level: number, exp: number, nextLevelExp: number|null, stats: object,
 *   slots: Array<{ slot: string, options: Array<{ itemId: string|null, name: string|null, worn: boolean, changes: Record<string, number> }> }>,
 *   weapons: Array<{ weaponId: string, name: string, level: number, next: object|null }>,
 *   items: Array<{ id: string, name: string, description: string, count: number }> }}
 */
export function getBagView(state, data) {
  const { player } = state;
  const { build } = player;
  const stats = getPlayerStats(player, data);
  const owned = Object.entries(player.items).map(([id, count]) => ({ ...getItemInfo(id, data), count }));
  const option = (slot, itemId, name) => {
    const other = getPlayerStats({ ...player, build: withPiece(build, slot, itemId) }, data);
    const changes = Object.fromEntries(Object.keys(stats).filter((key) => other[key] !== stats[key]).map((key) => [key, other[key] - stats[key]]));
    const worn = (slot === WEAPON_SLOT ? build.weaponId : build.equipment[slot] ?? null) === itemId;
    return { itemId, name, worn, changes };
  };
  const startWeapon = data.weapons[data.config.startBuild.weaponId];
  const slots = [WEAPON_SLOT, ...data.equipmentSlots].map((slot) => ({
    slot,
    options: [
      slot === WEAPON_SLOT ? option(slot, startWeapon.id, startWeapon.name) : option(slot, null, null),
      ...owned.filter((item) => slotOf(item) === slot && item.id !== startWeapon.id).map((item) => option(slot, item.id, item.entry.name)),
    ],
  }));
  return {
    level: build.level,
    exp: build.exp,
    nextLevelExp: data.levels[build.level]?.exp ?? null,
    stats,
    slots,
    weapons: slots[0].options.map(({ itemId, name }) => ({ weaponId: itemId, name, ...getUpgradeView(player, itemId, data) })),
    items: owned.filter((item) => item.kind === ITEM_KIND.ITEM).map(({ id, entry, count }) => ({ id, name: entry.name, description: entry.description, count })),
  };
}

function info(type, context) {
  return { type, level: "INFO", context };
}
