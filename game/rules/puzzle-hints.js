/**
 * @module rules/puzzle-hints
 * Responsibility: which puzzle the player could be given a hint for now (0185, design puzzle-design section 2.1), and
 *   the checks of the hint data.
 * Owns state: none (read-only; hints never change the game or a save).
 * Public API: getOpenHint(state, data) -> hint|null, checkPuzzleHints(data) -> string[] problems
 * Depends on: rules/event-status
 */
import { isEventDone } from "./event-status.js";

const HINT_LINES = 3;

/**
 * The hint of the nearest unsolved puzzle within reach (config.puzzleHints.nearDistance); none during a fight.
 * @returns {{ id: string, eventId: string, markerIds: string[], lines: string[] } | null}
 */
export function getOpenHint(state, data) {
  if (state.world.encounter) return null;
  const markers = data.areas[state.progress.areaId]?.markers ?? [];
  let best = null;
  for (const hint of Object.values(data.puzzleHints)) {
    if (hint.areaId !== state.progress.areaId || isEventDone(state.events[hint.eventId])) continue;
    if (hint.afterFlag !== undefined && state.flags[hint.afterFlag] !== true) continue;
    const distance = Math.min(...markers.filter(({ id }) => hint.markerIds.includes(id)).map(({ x, y }) => Math.hypot(x - state.player.x, y - state.player.y)));
    if (distance <= data.config.puzzleHints.nearDistance && !(best?.distance <= distance)) best = { hint, distance };
  }
  return best?.hint ?? null;
}

/** Every puzzle needs its hints, and every hint a puzzle that can be found. */
export function checkPuzzleHints(data) {
  const problems = [];
  const hints = Object.values(data.puzzleHints ?? {});
  for (const hint of hints) {
    const where = `puzzle hint ${hint.id}`;
    const { lines, markerIds } = hint;
    if (!Array.isArray(lines) || lines.length !== HINT_LINES || !lines.every((line) => typeof line === "string" && line.trim() !== "")) problems.push(`${where}: needs ${HINT_LINES} lines`);
    const known = new Set((data.areas?.[hint.areaId]?.markers ?? []).map(({ id }) => id));
    if (!Array.isArray(markerIds) || markerIds.length === 0 || !markerIds.every((id) => known.has(id))) problems.push(`${where}: a marker is missing in area ${hint.areaId}`);
    if (hint.afterFlag !== undefined && !Object.hasOwn(data.flags ?? {}, hint.afterFlag)) problems.push(`${where}: flag ${hint.afterFlag} is missing`);
    if (!Object.hasOwn(data.events ?? {}, String(hint.eventId))) problems.push(`${where}: event ${hint.eventId} is missing`);
  }
  for (const { id, areaId, eventId, isSwitch } of Object.values(data.puzzles ?? {})) {
    if (!isSwitch && !hints.some((hint) => hint.areaId === areaId && hint.eventId === eventId)) problems.push(`puzzle ${id}: has no hints`);
  }
  return problems;
}
