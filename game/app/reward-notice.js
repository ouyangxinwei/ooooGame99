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
  const parts = [];
  for (const { type, context } of events) {
    if (type === RULE_EVENT.ITEM_GAINED) parts.push(`${getItemInfo(context.itemId, data).entry.name}${context.count > 1 ? ` ×${context.count}` : ""}`);
    if (type === RULE_EVENT.EXP_GAINED) parts.push(`${text.exp} +${context.amount}`);
    if (type === RULE_EVENT.LEVEL_UP) parts.push(`${text.levelUp} ${context.to}`);
  }
  return parts.length > 0 ? `${text.gained}：${parts.join("、")}` : null;
}
