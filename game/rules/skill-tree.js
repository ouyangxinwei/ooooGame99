/**
 * @module rules/skill-tree
 * Responsibility: learning with skill points, the skill taken into fights, and which skills the player has with
 *   which numbers (0152).
 * Owns state: none (pure functions; writes the new player.build.learnedSkills and carriedSkillId).
 * Public API: SKILL_TREE_ACTION, changeSkills(player, { action, id }, { fighting }, data) -> { player, events },
 *   getSkillPoints(build), getFightSkills(player, data) -> { weapon, carried }, getSkill(build, skillId, data),
 *   hasLearnedInOrder(learned, data), getSkillTreeView(player, data)
 * Depends on: rules/constants
 *
 * Points are never stored: one for each level after the first, less one for everything learned.
 */
import { RULE_EVENT } from "./constants.js";

export const SKILL_TREE_ACTION = Object.freeze({ LEARN: "learn", CARRY: "carry", RESET: "reset" });

/** @returns {number} Points still to be used. */
export function getSkillPoints(build) {
  return build.level - 1 - build.learnedSkills.length;
}

/**
 * Learn an entry, take a learned skill into fights, or give all points back. Refused during a fight.
 * @param {{ action: string, id: string|null }} request
 * @param {{ fighting: boolean }} situation
 * @returns {{ player: object, events: object[] }} The same player when refused.
 */
export function changeSkills(player, { action, id }, { fighting }, data) {
  const { build } = player;
  const refuse = (reason) => ({ player, events: [info(RULE_EVENT.SKILL_TREE_REJECTED, { action, id, reason })] });
  const change = (part, type, context) => ({ player: { ...player, build: { ...build, ...part } }, events: [info(type, context)] });
  if (fighting) return refuse("encounter_active");
  if (action === SKILL_TREE_ACTION.RESET) {
    if (build.learnedSkills.length === 0) return refuse("nothing_learned");
    return change({ learnedSkills: [], carriedSkillId: null }, RULE_EVENT.SKILLS_RESET, { points: build.level - 1 });
  }
  if (action === SKILL_TREE_ACTION.CARRY) {
    if (!isSkill(id, data) || !build.learnedSkills.includes(id)) return refuse("not_learned");
    if (build.carriedSkillId === id) return refuse("already_carried");
    return change({ carriedSkillId: id }, RULE_EVENT.SKILL_CARRIED, { id });
  }
  const problem = action === SKILL_TREE_ACTION.LEARN ? explainLearning(build, id, data) : "unknown_action";
  if (problem) return refuse(problem);
  // The first skill is taken along at once: there is nothing to choose yet.
  const carriedSkillId = build.carriedSkillId ?? (isSkill(id, data) ? id : null);
  return change({ learnedSkills: [...build.learnedSkills, id], carriedSkillId }, RULE_EVENT.SKILL_LEARNED, { id });
}

/** @returns {string|null} Why it cannot be learned now. */
function explainLearning(build, id, data) {
  const path = data.skillTree.find(({ entries }) => entries.some((entry) => entry.id === id));
  if (!path) return "unknown";
  if (build.learnedSkills.includes(id)) return "already_learned";
  const before = path.entries.slice(0, path.entries.findIndex((entry) => entry.id === id));
  if (!before.every((entry) => build.learnedSkills.includes(entry.id))) return "order";
  return getSkillPoints(build) > 0 ? null : "no_points";
}

/** Whether these ids are all known, named once, and each path was learned from its start (for saves). */
export function hasLearnedInOrder(learned, data) {
  const known = data.skillTree.flatMap(({ entries }) => entries.map(({ id }) => id));
  return (
    new Set(learned).size === learned.length &&
    learned.every((id) => known.includes(id)) &&
    data.skillTree.every(({ entries }) => {
      const has = entries.map(({ id }) => learned.includes(id));
      return has.lastIndexOf(true) === has.filter(Boolean).length - 1;
    })
  );
}

/** The skill of the weapon in hand and the learned one taken along; null where there is none. */
export function getFightSkills({ build }, data) {
  return { weapon: getSkill(build, data.weapons[build?.weaponId]?.skillId, data), carried: getSkill(build, build?.carriedSkillId, data) };
}

/** A skill with everything learned that changes its numbers. */
export function getSkill(build, skillId, data) {
  if (!isSkill(skillId, data)) return null;
  const skill = { ...data.skills[skillId] };
  for (const { skillChanges } of getLearnedEntries(build, data)) {
    for (const [key, amount] of Object.entries(skillChanges?.[skillId] ?? {})) skill[key] = (skill[key] ?? 0) + amount;
  }
  return skill;
}

/** @returns {object[]} The learned entries of data/skill-tree. */
export function getLearnedEntries(build, data) {
  const learned = build?.learnedSkills ?? [];
  return learned.length === 0 ? [] : data.skillTree.flatMap(({ entries }) => entries).filter(({ id }) => learned.includes(id));
}

/**
 * Everything the skill page shows.
 * @returns {{ points: number, learnedCount: number, next: null | { level: number, exp: number }, paths: Array<{ id: string, name: string, entries: Array<{ id: string,
 *   name: string, description: string, isSkill: boolean, staminaCost: number|null, learned: boolean, carried: boolean, problem: string|null }> }> }}
 *   next is the next level and the experience still missing; problem is why an entry cannot be learned now.
 */
export function getSkillTreeView({ build }, data) {
  const next = data.levels[build.level];
  return {
    points: getSkillPoints(build),
    learnedCount: build.learnedSkills.length,
    next: next ? { level: next.level, exp: next.exp - build.exp } : null,
    paths: data.skillTree.map(({ id, name, entries }) => ({
      id,
      name,
      entries: entries.map((entry) => ({
        id: entry.id,
        name: data.skills[entry.id]?.name ?? entry.name,
        description: entry.description,
        isSkill: isSkill(entry.id, data),
        staminaCost: data.skills[entry.id]?.staminaCost ?? null,
        learned: build.learnedSkills.includes(entry.id),
        carried: build.carriedSkillId === entry.id,
        problem: explainLearning(build, entry.id, data),
      })),
    })),
  };
}

function isSkill(id, data) {
  return typeof id === "string" && Object.hasOwn(data.skills, id);
}

function info(type, context) {
  return { type, level: "INFO", context };
}
