/**
 * @module rules/data-check-references
 * Responsibility: consistency checks across the content of a chapter (0202): the map of the world, the status
 *   of quests and ids used twice; and what of the story cannot be finished yet.
 * Owns state: none.
 * Public API: checkReferences(data) -> string[] problems, findUnfinished(data) -> string[] notes
 * Depends on: rules/constants, rules/data-check-choices, rules/puzzles
 */
import { QUEST_STATUS } from "./constants.js";
import { getSetFlags } from "./data-check-choices.js";
import { isPuzzleFlag } from "./puzzles.js";

/**
 * @param {object} data Game data, possibly incomplete.
 * @returns {string[]} What does not fit together.
 */
export function checkReferences(data) {
  return [...checkWorldMaps(data), ...checkStatuses(data), ...checkIds(data)];
}

function checkWorldMaps(data) {
  const problems = [];
  for (const map of Object.values(data.worldMaps ?? {})) {
    const where = `world map ${map.id}`;
    const nodeIds = map.nodes.map(({ id }) => id);
    problems.push(...findRepeated(nodeIds).map((id) => `${where}: place ${id} is there twice`));
    const areaIds = map.nodes.flatMap((node) => node.areaIds);
    problems.push(...findRepeated(areaIds).map((id) => `${where}: area ${id} belongs to more than one place`));
    const ofChapter = Object.values(data.checkpoints ?? {}).filter(({ chapterId }) => chapterId === map.id).map(({ areaId }) => areaId);
    for (const id of new Set(ofChapter)) if (!areaIds.includes(id)) problems.push(`${where}: area ${id} has no place on it`);
    for (const { from, to } of map.ways ?? []) {
      for (const id of [from, to]) if (!nodeIds.includes(id)) problems.push(`${where}: way ${from} - ${to} names the unknown place ${id}`);
    }
    for (const node of map.nodes) {
      if (node.x < 0 || node.y < 0 || node.x + node.w > map.width || node.y + node.h > map.height) problems.push(`${where}: place ${node.id} lies outside the sheet`);
      const areas = node.areaIds.map((id) => data.areas?.[id]);
      if (areas.some((area) => !area)) {
        problems.push(`${where}: place ${node.id} names a missing area`);
        continue;
      }
      for (const { x, y, flag, before, after } of node.marks ?? []) {
        if (!Object.hasOwn(data.flags ?? {}, flag)) problems.push(`${where}: a mark of ${node.id} waits for the unknown flag ${flag}`);
        if (!areas.every((area) => x >= 0 && x <= area.width && y >= 0 && y <= area.height)) problems.push(`${where}: a mark of ${node.id} lies outside its area`);
        if (typeof after !== "string" || after === "" || (before !== undefined && typeof before !== "string")) problems.push(`${where}: a mark of ${node.id} has no name`);
      }
    }
  }
  return problems;
}

/** A quest is asked for by a status that exists. */
function checkStatuses(data) {
  const known = Object.values(QUEST_STATUS);
  const asked = [
    ...Object.values(data.events ?? {}).map(({ id, requires }) => [`event ${id}`, requires?.quests]),
    ...getExits(data).map(({ id, requiresQuests }) => [`exit ${id}`, requiresQuests]),
  ];
  return asked.flatMap(([where, quests]) => Object.entries(quests ?? {}).filter(([, status]) => !known.includes(status)).map(([questId, status]) => `${where}: ${status} is no status of quest ${questId}`));
}

/**
 * What a player could never bring to an end: while a chapter is being made this is normal, so it does not keep the game
 * from starting; `npm run check` tells it.
 * @param {object} data Complete game data.
 * @returns {string[]}
 */
export function findUnfinished(data) {
  const events = Object.values(data.events);
  const exits = getExits(data);
  const started = new Set([...events.map(({ onComplete }) => onComplete), ...exits.map(({ onReach }) => onReach)].flatMap((result) => result?.startQuests ?? []));
  const completed = new Set(events.flatMap(({ onComplete }) => onComplete?.completeQuests ?? []));
  const quests = Object.values(data.quests);
  const waiting = [
    ...events.map(({ id, requires }) => [id, requires?.flags]),
    ...exits.map(({ id, requiresFlags }) => [id, requiresFlags]),
    ...Object.values(data.checkpoints).map(({ id, requiresFlags }) => [id, requiresFlags]),
    ...Object.values(data.worldMaps).map(({ id, nodes }) => [id, nodes.flatMap(({ marks }) => (marks ?? []).map(({ flag }) => flag))]),
  ];
  return [
    ...quests.filter(({ id, initialStatus }) => initialStatus !== QUEST_STATUS.ACTIVE && !started.has(id)).map(({ id }) => `任务没有开始的办法 ${id}`),
    ...quests.filter(({ id }) => !completed.has(id)).map(({ id }) => `任务没有完成的办法 ${id}`),
    ...waiting.flatMap(([where, flags]) => (flags ?? []).filter((flagId) => !canBeSet(flagId, data)).map((flagId) => `条件不会成立 ${where}（${flagId}）`)),
  ];
}

function getExits(data) {
  return Object.values(data.areas ?? {}).flatMap((area) => area.exits ?? []);
}

function checkIds(data) {
  const areas = Object.values(data.areas ?? {});
  return [
    ...findRepeated(areas.flatMap(({ exits }) => (exits ?? []).map(({ id }) => id))).map((id) => `exit ${id}: the id is used twice`),
    ...areas.flatMap((area) => findRepeated((area.obstacles ?? []).map(({ id }) => id).filter((id) => id !== undefined)).map((id) => `obstacle ${area.id}/${id}: the id is used twice`)),
  ];
}

function canBeSet(flagId, data) {
  return Object.values(data.events ?? {}).some((event) => getSetFlags(event).includes(flagId)) || isPuzzleFlag(flagId, data);
}

function findRepeated(ids) {
  return [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
}
