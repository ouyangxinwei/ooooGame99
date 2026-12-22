/**
 * @module app/reward-notice
 * Responsibility: one line telling the player what a logic step gave them (0133, 0135).
 * Owns state: none.
 * Public API: describeRewards(events, data) -> string|null
 * Depends on: rules/constants, rules/player-items
 */
import { RULE_EVENT } from "../rules/constants.js";
import { getItemInfo } from "../rules/player-items.js";

/**
 * @param {Array<{ type: string, context: object }>} events Rule events of one step.
 * @param {object} data Frozen game data.
 * @returns {string|null} Null when nothing was gained.
 */
export function describeRewards(events, data) {
  const text = data.text.rewards;
  // Several enemies may give the same thing: it is named once, with the whole amount.
  const items = new Map();
  let exp = 0;
  let level = null;
  for (const { type, context } of events) {
    if (type === RULE_EVENT.ITEM_GAINED) items.set(context.itemId, (items.get(context.itemId) ?? 0) + context.count);
    if (type === RULE_EVENT.EXP_GAINED) exp += context.amount;
    if (type === RULE_EVENT.LEVEL_UP) level = context.to;
  }
  const parts = [...items].map(([id, count]) => `${getItemInfo(id, data).entry.name}${count > 1 ? ` ×${count}` : ""}`);
  if (exp > 0) parts.push(`${text.exp} +${exp}`);
  if (level !== null) parts.push(`${text.levelUp} ${level}${text.skillPoint}`);
  return parts.length > 0 ? `${text.gained}：${parts.join("、")}` : null;
}
