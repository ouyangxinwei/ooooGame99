/**
 * @module save/save-validation-build
 * Responsibility: validation of what a saved player holds, wears, has become and owns (0132).
 * Owns state: none.
 * Public API: validateBuild(player, data) -> void
 * Depends on: rules/player-items, rules/skill-tree, save/save-errors
 *
 * Ids of released weapons, equipment and items must therefore never be removed from data/: a save that
 * names an unknown one is rejected, not silently changed.
 */
import { getItemInfo, isWeaponOwned } from "../rules/player-items.js";
import { hasLearnedInOrder } from "../rules/skill-tree.js";
import { SAVE_ERROR, rejectSave } from "./save-errors.js";

const BUILD_KEYS = ["weaponId", "equipment", "level", "exp", "weaponLevels", "learnedSkills", "carriedSkillId"];
// Far more than a game can give, and far below where adding stops being exact.
const MAX_COUNT = 1_000_000_000;

/**
 * @param {{ build: unknown, items: unknown }} player Saved player partition, content not yet trusted.
 * @param {object} data Frozen game data.
 * @throws {RecoverableError} save.missing_field / save.build_invalid.
 */
export function validateBuild(player, data) {
  for (const key of ["build", "items"]) {
    if (!Object.hasOwn(player, key)) rejectSave(SAVE_ERROR.MISSING_FIELD, `Missing field state.player.${key}`, { field: `state.player.${key}` });
  }
  const { build, items } = player;
  check(isObject(items) && Object.entries(items).every(([id, count]) => getItemInfo(id, data) && isCount(count) && count > 0), "items");
  check(isObject(build) && Object.keys(build).length === BUILD_KEYS.length && BUILD_KEYS.every((key) => Object.hasOwn(build, key)), "build");
  check(isIdIn(data.weapons, build.weaponId) && isWeaponOwned(player, build.weaponId, data), "build.weaponId");
  check(isObject(build.equipment), "build.equipment");
  for (const [slot, id] of Object.entries(build.equipment)) {
    // The slots are known through the pieces: data-check ties every piece to an existing slot.
    check(isIdIn(data.equipment, id) && data.equipment[id].slot === slot && Object.hasOwn(items, id), "build.equipment");
  }
  check(data.levels.some((entry) => entry.level === build.level), "build.level");
  // Not compared with the level: thresholds may be tuned later without rejecting older saves.
  check(isCount(build.exp), "build.exp");
  check(isObject(build.weaponLevels), "build.weaponLevels");
  for (const [id, level] of Object.entries(build.weaponLevels)) {
    check(Object.hasOwn(data.weapons, id) && isWeaponOwned(player, id, data) && isCount(level) && level > 0 && level <= (data.weapons[id].upgrades?.length ?? 0), "build.weaponLevels");
  }
  check(Array.isArray(build.learnedSkills) && build.learnedSkills.length < build.level && hasLearnedInOrder(build.learnedSkills, data), "build.learnedSkills");
  check(build.carriedSkillId === null || (isIdIn(data.skills, build.carriedSkillId) && build.learnedSkills.includes(build.carriedSkillId)), "build.carriedSkillId");
}

function check(ok, field) {
  if (!ok) rejectSave(SAVE_ERROR.BUILD_INVALID, `Invalid player ${field}`, { field: `state.player.${field}` });
}

function isCount(value) {
  return Number.isInteger(value) && value >= 0 && value <= MAX_COUNT;
}

/** The id must be text before it is looked up: anything else would be turned into text first, which can throw. */
function isIdIn(table, id) {
  return typeof id === "string" && Object.hasOwn(table, id);
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
