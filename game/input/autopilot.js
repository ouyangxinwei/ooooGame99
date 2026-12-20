/**
 * @module input/autopilot
 * Responsibility: decide the next intents by following the current route's ordered waypoints.
 * Owns state: none (pure function; its state lives in GameState.autopilot, standard 5.3).
 * Public API: planAutopilot(snapshot, data) -> { intents, autopilot }
 * Depends on: rules/constants, rules/intents, rules/queries
 *
 * The autopilot never changes coordinates or any other state: it only returns move intents and its
 * own next state, which rules/step writes into GameState.autopilot. It reads the player's actual
 * position, so collisions resolved by rules are what decides progress, arrival and "stuck".
 * No pathfinding and no re-planning in 0029: being stuck ends the run until restart.
 */
import { AUTOPILOT_PHASE } from "../rules/constants.js";
import { createMoveIntent } from "../rules/intents.js";
import { getAutopilot, getPlayer } from "../rules/queries.js";

/**
 * @param {object} snapshot Frozen GameState.
 * @param {object} data Frozen game data.
 * @returns {{ intents: object[], autopilot: object }}
 */
export function planAutopilot(snapshot, data) {
  const autopilot = getAutopilot(snapshot);
  if (autopilot.phase === AUTOPILOT_PHASE.ARRIVED || autopilot.phase === AUTOPILOT_PHASE.STUCK) {
    return { intents: [], autopilot };
  }
  const route = data.autopilotRoutes[autopilot.routeId];
  const player = getPlayer(snapshot);
  const { stallStepLimit, progressEpsilon } = data.config.autopilot;

  let index = autopilot.waypointIndex;
  let bestDistance = autopilot.bestDistance;
  let stallSteps = autopilot.stallSteps;

  // Skip every waypoint already within its tolerance.
  while (index < route.waypoints.length) {
    const waypoint = route.waypoints[index];
    if (distance(player, waypoint) > waypoint.tolerance) break;
    index += 1;
    bestDistance = null;
    stallSteps = 0;
  }

  if (index >= route.waypoints.length) {
    return {
      intents: [],
      autopilot: {
        ...autopilot,
        phase: AUTOPILOT_PHASE.ARRIVED,
        waypointIndex: route.waypoints.length - 1,
        bestDistance: null,
        stallSteps: 0,
      },
    };
  }

  const waypoint = route.waypoints[index];
  const remaining = distance(player, waypoint);
  if (bestDistance === null || remaining < bestDistance - progressEpsilon) {
    bestDistance = remaining;
    stallSteps = 0;
  } else {
    stallSteps += 1;
  }

  if (stallSteps > stallStepLimit) {
    return {
      intents: [],
      autopilot: {
        ...autopilot,
        phase: AUTOPILOT_PHASE.STUCK,
        waypointIndex: index,
        bestDistance,
        stallSteps,
        stuckReason: "no_progress",
      },
    };
  }

  return {
    intents: [createMoveIntent((waypoint.x - player.x) / remaining, (waypoint.y - player.y) / remaining)],
    autopilot: {
      ...autopilot,
      phase: AUTOPILOT_PHASE.RUNNING,
      waypointIndex: index,
      bestDistance,
      stallSteps,
    },
  };
}

function distance(a, b) {
  return Math.hypot(b.x - a.x, b.y - a.y);
}
