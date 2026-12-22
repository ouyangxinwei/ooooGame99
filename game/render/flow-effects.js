/**
 * @module render/flow-effects
 * Responsibility: water that is seen to run somewhere (0167): when a flag has just let it in, it fills its
 *   channel from one end; when an operation was refused, it comes part of the way and falls back.
 * Owns state: when each flag was set and each operation refused on this page (presentation only).
 * Public API: createFlowEffects(getNow) -> { handleEvents(events), getAppearing(item, now), getRefused(flow, now), isRefusing(eventId, flows, now) }
 * Depends on: rules/constants
 *
 * Without an event seen on this page (a save was loaded) water is simply where the flags say.
 */
import { RULE_EVENT } from "../rules/constants.js";

/** @param {() => number} getNow Milliseconds on the renderer's clock. */
export function createFlowEffects(getNow) {
  const flagsSet = new Map();
  const refusals = new Map();

  function handleEvents(events) {
    for (const { type, context } of events) {
      if (type === RULE_EVENT.FLAG_SET) flagsSet.set(context.flagId, getNow());
      if (type === RULE_EVENT.INTERACTION_REJECTED && context.reason === "precondition") refusals.set(context.eventId, getNow());
    }
  }

  /** The part of a decor item to draw: all of it, or less while it is still filling. */
  function getAppearing(item, now) {
    const since = item.appearMs === undefined ? undefined : flagsSet.get(item.showWhenFlag);
    return since === undefined ? item : partOf(item, item.appearFrom, (now - since) / item.appearMs);
  }

  /** Where the water of a refused operation is now, or null. */
  function getRefused(flow, now) {
    const since = refusals.get(flow.eventId);
    const p = since === undefined ? 1 : (now - since) / flow.ms;
    // In quickly, stopped for a moment, then slowly back.
    return p >= 1 ? null : partOf(flow, flow.from, p < 0.35 ? p / 0.35 : p < 0.55 ? 1 : (1 - p) / 0.45);
  }

  /** Whether the device of a refused operation is still away from its rest position. */
  function isRefusing(eventId, flows = [], now) {
    const flow = flows.find((entry) => entry.eventId === eventId);
    return flow !== undefined && refusals.has(eventId) && now - refusals.get(eventId) < flow.ms * 0.55;
  }

  return Object.freeze({ handleEvents, getAppearing, getRefused, isRefusing });
}

function partOf(item, from, fraction) {
  const part = Math.min(1, Math.max(0, fraction));
  if (from === "west") return { ...item, w: item.w * part };
  if (from === "east") return { ...item, x: item.x + item.w * (1 - part), w: item.w * part };
  if (from === "north") return { ...item, h: item.h * part };
  return { ...item, y: item.y + item.h * (1 - part), h: item.h * part };
}
