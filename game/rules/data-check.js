/**
 * @module rules/data-check
 * Responsibility: verify that static game data is complete and consistent before a session starts.
 * Owns state: none.
 * Public API: validateGameData(data) -> void
 * Depends on: core/errors, rules/movement
 *
 * Called once at startup by app/ and by tests/data; never per frame (standard 6.6).
 */
import { FatalError } from "../core/errors.js";
import { isBodyBlocked } from "./movement.js";

/**
 * @param {object} data Assembled game data.
 * @throws {FatalError} Listing every problem found.
 */
export function validateGameData(data) {
  const problems = [];
  const config = data?.config;
  if (!config) {
    throw new FatalError("Game data has no config", { code: "data.invalid" });
  }
  for (const key of ["playerSpeed", "playerHalfSize", "logicalWidth", "logicalHeight"]) {
    if (!(config[key] > 0)) problems.push(`config.${key} must be positive`);
  }
  if (config.logicalWidth * 9 !== config.logicalHeight * 16) {
    problems.push("config logical size must be 16:9");
  }
  if (!(config.autopilot?.stallStepLimit > 0)) problems.push("config.autopilot.stallStepLimit must be positive");
  if (!(config.autopilot?.progressEpsilon > 0)) problems.push("config.autopilot.progressEpsilon must be positive");
  if (!data.checkpoints?.[config.startCheckpointId]) {
    problems.push(`start checkpoint ${config.startCheckpointId} is missing`);
  }

  const half = config.playerHalfSize;
  for (const checkpoint of Object.values(data.checkpoints ?? {})) {
    const area = data.areas?.[checkpoint.areaId];
    if (!area) {
      problems.push(`checkpoint ${checkpoint.id}: area ${checkpoint.areaId} is missing`);
      continue;
    }
    if (isBodyBlocked(checkpoint.position.x, checkpoint.position.y, half, area)) {
      problems.push(`checkpoint ${checkpoint.id}: start position is blocked`);
    }
    const route = data.autopilotRoutes?.[checkpoint.autopilotRouteId];
    if (!route) {
      problems.push(`checkpoint ${checkpoint.id}: route ${checkpoint.autopilotRouteId} is missing`);
    } else if (route.areaId !== checkpoint.areaId) {
      problems.push(`route ${route.id} belongs to ${route.areaId}, not ${checkpoint.areaId}`);
    }
  }

  for (const route of Object.values(data.autopilotRoutes ?? {})) {
    const area = data.areas?.[route.areaId];
    if (!area) {
      problems.push(`route ${route.id}: area ${route.areaId} is missing`);
      continue;
    }
    if (!Array.isArray(route.waypoints) || route.waypoints.length === 0) {
      problems.push(`route ${route.id}: has no waypoints`);
      continue;
    }
    if (!area.markers.some((marker) => marker.id === route.targetMarkerId)) {
      problems.push(`route ${route.id}: target marker ${route.targetMarkerId} is missing`);
    }
    route.waypoints.forEach((waypoint, index) => {
      if (!(waypoint.tolerance > 0)) problems.push(`route ${route.id} waypoint ${index}: tolerance must be positive`);
      if (isBodyBlocked(waypoint.x, waypoint.y, half, area)) {
        problems.push(`route ${route.id} waypoint ${index}: position is blocked`);
      }
    });
  }

  if (problems.length > 0) {
    throw new FatalError(`Invalid game data: ${problems.join("; ")}`, {
      code: "data.invalid",
      context: { problems },
    });
  }
}
