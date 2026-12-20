/**
 * @module rules/queries
 * Responsibility: read-only accessors over GameState for input/, render/ and ui/ (standard 4.2.3).
 * Owns state: none.
 * Public API: getArea(state, data), getPlayer(state), getAutopilot(state), getCurrentTarget(state, data)
 * Depends on: rules/constants
 */
import { AUTOPILOT_PHASE } from "./constants.js";

/** @returns {object|null} Static data of the current area. */
export function getArea(state, data) {
  return data.areas[state.progress.areaId] ?? null;
}

/** @returns {{ x: number, y: number, facing: string, moving: boolean }} */
export function getPlayer(state) {
  return state.player;
}

/** @returns {object} The autopilot partition. */
export function getAutopilot(state) {
  return state.autopilot;
}

/**
 * The waypoint the autopilot is currently heading to; after arrival, the destination marker.
 * @returns {{ x: number, y: number, tolerance: number, index: number, count: number,
 *   isFinal: boolean, arrived: boolean, label: string } | null}
 */
export function getCurrentTarget(state, data) {
  const autopilot = state.autopilot;
  const route = data.autopilotRoutes[autopilot.routeId];
  if (!route) {
    return null;
  }
  const index = Math.min(autopilot.waypointIndex, route.waypoints.length - 1);
  const arrived = autopilot.phase === AUTOPILOT_PHASE.ARRIVED;
  const waypoint = route.waypoints[index];
  // After arrival the target is the destination marker itself (Eve), not the last waypoint.
  const marker = arrived ? getArea(state, data)?.markers.find((m) => m.id === route.targetMarkerId) : null;
  return {
    ...waypoint,
    ...(marker ? { x: marker.x, y: marker.y } : {}),
    index,
    count: route.waypoints.length,
    isFinal: index === route.waypoints.length - 1,
    arrived,
    label: route.targetLabel,
  };
}
