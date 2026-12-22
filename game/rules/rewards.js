/**
 * @module rules/rewards
 * Responsibility: give the player the items and experience of what happened in a step, and raise the level
 *   (0133, 0135).
 * Owns state: none (pure function; writes the new player.items and player.build).
 * Public API: grantRewards(player, stepEvents, data) -> { player, events }, raiseLevel(player, data) -> player
 * Depends on: rules/constants, rules/player-items
 *
 * The one place where anything is gained: a new source (a chest, a quest) only has to be named in
 * data/rewards and reported as a rule event here.
 */
import { RULE_EVENT } from "./constants.js";
import { changeItemCount } from "./player-items.js";

/**
 * @param {object} player The player at the end of the step.
 * @param {Array<{ type: string, context: object }>} stepEvents Everything that happened in the step.
 * @param {object} data Frozen game data.
 * @returns {{ player: object, events: object[] }} The same player object when nothing is gained.
 */
export function grantRewards(player, stepEvents, data) {
  let next = player;
  const events = [];
  for (const { type, context } of stepEvents) {
    for (const sourceId of rewardSources(type, context, data)) {
      if (!Object.hasOwn(data.rewards, sourceId)) continue;
      const { exp = 0, items = {} } = data.rewards[sourceId];
      for (const [itemId, count] of Object.entries(items)) {
        next = changeItemCount(next, itemId, count);
        events.push(info(RULE_EVENT.ITEM_GAINED, { sourceId, itemId, count, total: next.items[itemId] }));
      }
      if (exp > 0) next = gainExp(next, exp, sourceId, data, events);
    }
  }
  return { player: next, events };
}

/** Every enemy of a won fight gives its own reward. */
function rewardSources(type, context, data) {
  if (type === RULE_EVENT.EVENT_COMPLETED) return [context.eventId];
  if (type === RULE_EVENT.ENCOUNTER_COMPLETED) return data.encounters[context.encounterId].enemies.map((enemy) => enemy.typeId);
  return [];
}

function gainExp(player, amount, sourceId, data, events) {
  const { level: from } = player.build;
  const exp = player.build.exp + amount;
  const next = raiseLevel({ ...player, build: { ...player.build, exp } }, data);
  const { level } = next.build;
  events.push(info(RULE_EVENT.EXP_GAINED, { sourceId, amount, total: exp }));
  if (level > from) events.push(info(RULE_EVENT.LEVEL_UP, { from, to: level }));
  return next;
}

/**
 * The highest level the player's experience is enough for. Never lowers a level, also when the thresholds were
 * raised after the save was made.
 */
export function raiseLevel(player, data) {
  const { exp, level: from } = player.build;
  const level = data.levels.reduce((best, entry) => (exp >= entry.exp ? Math.max(best, entry.level) : best), from);
  return level === from ? player : { ...player, build: { ...player.build, level } };
}

function info(type, context) {
  return { type, level: "INFO", context };
}
