/**
 * @module rules/world-map
 * Responsibility: what the map window may show for a state (0170, UI design section 4): explored places in
 *   outline, the next ones only as unknown, never more.
 * Owns state: none (pure functions).
 * Public API: getMapView(state, data) -> { width, height, places, ways } | null
 * Depends on: rules/constants
 *
 * A place counts as explored when the player is in it, has passed its stage or something in one of its areas has
 * happened. That follows from the saved state, so old saves show their map too and the save format needs nothing new.
 * A mark without a name for "before" is shown only once its flag is set (0184: hidden places, shortcuts).
 */
import { EVENT_STATUS } from "./constants.js";

/** @returns {Set<string>} Ids of the areas the player has been to. */
function getExploredAreas(state, data) {
  const passed = data.stages.slice(0, data.stages.indexOf(state.progress.stage) + 1).map((stage) => data.stageInfo[stage].areaId);
  const explored = new Set([state.progress.areaId, ...passed]);
  for (const { eventId, areaId } of [...Object.values(data.interactables), ...Object.values(data.encounters)]) {
    if (state.events[eventId]?.status === EVENT_STATUS.COMPLETED) explored.add(areaId);
  }
  return explored;
}

/**
 * @returns {{ width: number, height: number,
 *   places: { id, name: string|null, x, y, w, h, areaId: string|null, player: { x, y }|null, marks: { x, y, label }[] }[],
 *   ways: { from: string, to: string }[] }|null} name and areaId are null for a place that is only known to be there.
 */
export function getMapView(state, data) {
  const map = data.worldMaps[state.progress.chapterId];
  if (!map) return null;
  const areas = getExploredAreas(state, data);
  const here = (node) => node.areaIds.includes(state.progress.areaId);
  const explored = new Set(map.nodes.filter((node) => node.areaIds.some((id) => areas.has(id))).map((node) => node.id));
  const ways = map.ways.filter((way) => explored.has(way.from));
  const known = new Set(ways.map((way) => way.to));
  const places = [];
  for (const node of map.nodes) {
    const { id, x, y, w, h } = node;
    if (explored.has(id)) {
      const areaId = here(node) ? state.progress.areaId : node.areaIds.findLast((area) => areas.has(area));
      const marks = (node.marks ?? []).filter((mark) => mark.before || state.flags[mark.flag] === true).map((mark) => ({ x: mark.x, y: mark.y, label: state.flags[mark.flag] ? mark.after : mark.before }));
      places.push({ id, name: node.name, x, y, w, h, areaId, player: here(node) ? { x: state.player.x, y: state.player.y } : null, marks });
    } else if (known.has(id)) {
      places.push({ id, name: null, x, y, w, h, areaId: null, player: null, marks: [] });
    }
  }
  return { width: map.width, height: map.height, places, ways: ways.map(({ from, to }) => ({ from, to })) };
}
