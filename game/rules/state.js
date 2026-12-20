/**
 * @module rules/state
 * Responsibility: the only constructor of a new GameState (standard 5.1.4).
 * Owns state: none (returns new plain data).
 * Public API: createInitialState({ data, checkpointId, seed }) -> GameState
 * Depends on: core/errors, core/rng, rules/constants
 *
 * GameState top-level partitions (standard 5.1): progress, player, flags, events, world, autopilot, rng.
 * flags/events/world are empty in 0029 and are filled by later tasks.
 */
import { FatalError } from "../core/errors.js";
import { createRngState } from "../core/rng.js";
import { AUTOPILOT_PHASE } from "./constants.js";

/**
 * @param {{ data: object, checkpointId: string, seed: number }} options
 * @returns {object} A new, unfrozen GameState placed at the checkpoint.
 * @throws {FatalError} When the checkpoint, its area or its autopilot route is missing from data.
 */
export function createInitialState({ data, checkpointId, seed }) {
  const checkpoint = data.checkpoints[checkpointId];
  if (!checkpoint) {
    throw new FatalError(`Unknown checkpoint: ${checkpointId}`, {
      code: "data.checkpoint.missing",
      context: { checkpointId },
    });
  }
  if (!data.areas[checkpoint.areaId]) {
    throw new FatalError(`Checkpoint ${checkpointId} refers to missing area ${checkpoint.areaId}`, {
      code: "data.area.missing",
      context: { checkpointId, areaId: checkpoint.areaId },
    });
  }
  if (!data.autopilotRoutes[checkpoint.autopilotRouteId]) {
    throw new FatalError(
      `Checkpoint ${checkpointId} refers to missing route ${checkpoint.autopilotRouteId}`,
      { code: "data.route.missing", context: { checkpointId, routeId: checkpoint.autopilotRouteId } },
    );
  }
  return {
    progress: {
      chapterId: checkpoint.chapterId,
      areaId: checkpoint.areaId,
      // Area whose entry has already been reported; null until the first logic step.
      enteredAreaId: null,
      checkpointId: checkpoint.id,
    },
    player: {
      x: checkpoint.position.x,
      y: checkpoint.position.y,
      facing: checkpoint.facing,
      moving: false,
    },
    flags: {},
    events: {},
    world: {},
    autopilot: {
      phase: AUTOPILOT_PHASE.IDLE,
      routeId: checkpoint.autopilotRouteId,
      waypointIndex: 0,
      bestDistance: null,
      stallSteps: 0,
      stuckReason: null,
    },
    rng: createRngState(seed),
  };
}
