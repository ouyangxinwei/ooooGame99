/**
 * @module rules/data-check-build
 * Responsibility: consistency checks for what the player can hold, wear and become (0129, 0130, 0133): the
 *   starting build, equipment, levels, the skill tree, items, rewards
 *   and shops. Weapon numbers are checked with the enemies in data-check-combat.
 * Owns state: none.
 * Public API: checkBuildData(data) -> string[] problems
 * Depends on: rules/item-effects, rules/player-build, rules/player-stats
 */
import { ITEM_EFFECTS } from "./item-effects.js";
import { WEAPON_SLOT } from "./player-build.js";
import { PLAYER_STATS } from "./player-stats.js";

/**
 * @param {object} data Assembled game data.
 * @returns {string[]}
 */
export function checkBuildData(data) {
  const problems = [];
  const slots = data.equipmentSlots ?? [];
  if (slots.includes(WEAPON_SLOT)) problems.push(`equipment slot ${WEAPON_SLOT} is the weapon's own`);
  const has = (table, key) => Object.hasOwn(table ?? {}, key);

  for (const piece of Object.values(data.equipment ?? {})) {
    const where = `equipment ${piece.id}`;
    if (!piece.name) problems.push(`${where}: name is missing`);
    if (!slots.includes(piece.slot)) problems.push(`${where}: unknown slot ${piece.slot}`);
    problems.push(...checkModifiers(where, piece.modifiers));
  }

  for (const item of Object.values(data.items ?? {})) {
    if (!item.name || !item.description) problems.push(`item ${item.id}: name or description is missing`);
    if (has(data.weapons, item.id) || has(data.equipment, item.id)) problems.push(`item ${item.id}: id is also a weapon or equipment`);
  }
  for (const { id, use } of Object.values(data.items ?? {})) {
    if (use && !Object.hasOwn(ITEM_EFFECTS, use.effect)) problems.push(`item ${id}: unknown effect ${use.effect}`);
    if (use?.effect === "heal" && !(Number.isInteger(use.amount) && use.amount > 0)) problems.push(`item ${id}: amount must be a positive whole number`);
  }
  for (const [id, weapon] of Object.entries(data.weapons ?? {})) {
    if (has(data.equipment, id)) problems.push(`weapon ${id}: id is also equipment`);
    (weapon.upgrades ?? []).forEach(({ cost = {}, modifiers }, index) => {
      const where = `weapon ${id} upgrade ${index + 1}`;
      const fair = Object.entries(cost).length > 0 && Object.entries(cost).every(([itemId, count]) => has(data.items, itemId) && Number.isInteger(count) && count > 0);
      if (!fair) problems.push(`${where}: cost must name known items with positive whole numbers`);
      problems.push(...checkModifiers(where, modifiers));
    });
  }

  const entries = (data.skillTree ?? []).flatMap((path) => path.entries);
  if (new Set(entries.map(({ id }) => id)).size !== entries.length) problems.push("skill tree: an id appears twice");
  for (const entry of entries) {
    const where = `skill tree ${entry.id}`;
    if (!entry.description || !(entry.name ?? data.skills?.[entry.id]?.name)) problems.push(`${where}: name or description is missing`);
    if (has(data.skills, entry.id)) continue;
    if (!entry.modifiers && !entry.skillChanges) problems.push(`${where}: it does nothing`);
    problems.push(...checkModifiers(where, entry.modifiers ?? {}));
    for (const [skillId, change] of Object.entries(entry.skillChanges ?? {})) {
      if (!has(data.skills, skillId) || !Object.values(change).every(Number.isInteger)) problems.push(`${where}: skill ${skillId} is missing or its change is not a whole number`);
    }
  }

  const levels = data.levels ?? [];
  if (levels.length === 0) problems.push("levels must not be empty");
  levels.forEach((entry, index) => {
    if (entry.level !== index + 1) problems.push(`level ${entry.level}: levels must count up from 1`);
    if (!Number.isInteger(entry.exp) || (index === 0 ? entry.exp !== 0 : !(entry.exp > levels[index - 1].exp))) problems.push(`level ${entry.level}: exp must be 0 for level 1 and rise with each level`);
    problems.push(...checkModifiers(`level ${entry.level}`, entry.modifiers));
  });

  for (const reward of Object.values(data.rewards ?? {})) {
    const where = `reward ${reward.id}`;
    if (!has(data.events, reward.id) && !has(data.enemyTypes, reward.id)) problems.push(`${where}: no event or enemy type has this id`);
    if (reward.exp !== undefined && !(Number.isInteger(reward.exp) && reward.exp > 0)) problems.push(`${where}: exp must be a positive whole number`);
    for (const [id, count] of Object.entries(reward.items ?? {})) {
      if (![data.items, data.weapons, data.equipment].some((table) => has(table, id))) problems.push(`${where}: item ${id} is missing`);
      if (!(Number.isInteger(count) && count > 0)) problems.push(`${where}: count of ${id} must be a positive whole number`);
    }
  }

  const isThing = (id) => [data.items, data.weapons, data.equipment].some((table) => has(table, id));
  if (!has(data.items, data.config?.currencyItemId)) problems.push(`config.currencyItemId: item ${data.config?.currencyItemId} is missing`);
  for (const [id, count] of Object.entries(data.config?.startItems ?? {})) {
    if (!isThing(id) || !(Number.isInteger(count) && count > 0)) problems.push(`config.startItems: ${id} is missing or its count is wrong`);
  }
  for (const shop of Object.values(data.shops ?? {})) {
    if (!shop.name) problems.push(`shop ${shop.id}: name is missing`);
    for (const side of ["stock", "buys"]) if (shop[side] === null || typeof shop[side] !== "object") problems.push(`shop ${shop.id}: ${side} is missing`);
    for (const [id, price] of [...Object.entries(shop.stock ?? {}), ...Object.entries(shop.buys ?? {})]) {
      if (!isThing(id) || id === data.config?.currencyItemId) problems.push(`shop ${shop.id}: item ${id} is missing or is the currency`);
      if (!(Number.isInteger(price) && price > 0)) problems.push(`shop ${shop.id}: price of ${id} must be a positive whole number`);
    }
    // Otherwise buying and selling again would make money out of nothing.
    for (const [id, price] of Object.entries(shop.buys ?? {})) {
      if (has(shop.stock, id) && price > shop.stock[id]) problems.push(`shop ${shop.id}: buys ${id} for more than it sells it`);
    }
  }
  for (const target of Object.values(data.interactables ?? {})) {
    if (target.shopId !== undefined && !has(data.shops, target.shopId)) problems.push(`interactable ${target.id}: shop ${target.shopId} is missing`);
  }

  const start = data.config?.startBuild ?? {};
  if (!has(data.weapons, start.weaponId)) problems.push(`config.startBuild: weapon ${start.weaponId} is missing`);
  if (!levels.some((entry) => entry.level === start.level)) problems.push(`config.startBuild: level ${start.level} is missing`);
  if (start.exp !== levels.find((entry) => entry.level === start.level)?.exp) problems.push("config.startBuild: exp must be that of its level");
  if (!start.equipment) problems.push("config.startBuild: equipment is missing");
  for (const [slot, id] of Object.entries(start.equipment ?? {})) {
    if (!has(data.equipment, id) || data.equipment[id].slot !== slot) problems.push(`config.startBuild: equipment ${id} does not fit slot ${slot}`);
  }
  return problems;
}

function checkModifiers(where, modifiers) {
  if (!modifiers) return [`${where}: modifiers are missing`];
  return Object.entries(modifiers)
    .filter(([key, amount]) => !Object.hasOwn(PLAYER_STATS, key) || !Number.isInteger(amount))
    .map(([key]) => `${where}: modifier ${key} must be a known stat with a whole number`);
}
