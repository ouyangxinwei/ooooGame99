/**
 * @module rules/step
 * Responsibility: advance the game by one fixed logic step; the only producer of new GameState
 *   besides createInitialState (standard 4.4).
 * Owns state: none (pure function).
 * Public API: stepGame(state, { intents, autopilot }, data) -> { state, events }
 * Depends on: core/errors, rules/checkpoints, rules/constants, rules/intents, rules/movement
 */
import { FatalError } from "../core/errors.js";
import { findReachedCheckpoint } from "./checkpoints.js";
import { AUTOPILOT_PHASE, RULE_EVENT, STEP_SECONDS } from "./constants.js";
import { INTENT_TYPE } from "./intents.js";
import { facingFor, moveBody } from "./movement.js";

/**
 * @typedef {{ type: string, level: "DEBUG"|"INFO"|"WARN", context: object }} StepEvent
 */

/**
 * @param {object} state Current GameState held by app/ (deep-frozen; never mutated here).
 * @param {{ intents?: Array<object>, autopilot?: object }} input Intents in production order, and the
 *   new autopilot state returned by input/autopilot (written into state.autopilot by this function).
 * @param {object} data Frozen game data.
 * @returns {{ state: object, events: StepEvent[] }} A brand-new state object and the events of this step.
 * @throws {FatalError} On a missing area, missing input fields or an unknown intent type (programming errors).
 */
export function stepGame(state, input, data) {
  const { intents, autopilot: nextAutopilot } = input;
  if (!Array.isArray(intents) || !nextAutopilot) {
    throw new FatalError("stepGame needs an intents array and the next autopilot state", {
      code: "step.input.invalid",
    });
  }
  const areaId = state.progress.areaId;
  const area = data.areas[areaId];
  if (!area) {
    throw new FatalError(`State refers to missing area ${areaId}`, {
      code: "state.area.missing",
      context: { areaId },
    });
  }

  const events = [];
  let progress = state.progress;
  if (progress.enteredAreaId !== areaId) {
    progress = { ...progress, enteredAreaId: areaId };
    events.push({ type: RULE_EVENT.AREA_ENTERED, level: "INFO", context: { areaId } });
  }

  let player = { ...state.player, moving: false };
  for (const intent of intents) {
    if (intent.type !== INTENT_TYPE.MOVE) {
      throw new FatalError(`Unknown intent type: ${intent.type}`, {
        code: "intent.unknown",
        context: { type: intent.type },
      });
    }
    const moved = moveBody(player, intent, {
      speed: data.config.playerSpeed,
      stepSeconds: STEP_SECONDS,
      halfSize: data.config.playerHalfSize,
      area,
    });
    player = {
      ...player,
      x: moved.x,
      y: moved.y,
      moving: player.moving || moved.moved,
      facing: facingFor(intent.dx, intent.dy, player.facing),
    };
  }

  // Checkpoints are evaluated on the position at the end of this logic step.
  const reached = findReachedCheckpoint(state, player, data);
  if (reached) {
    progress = { ...progress, checkpointId: reached.id };
    events.push({
      type: RULE_EVENT.CHECKPOINT_REACHED,
      level: "INFO",
      context: { checkpointId: reached.id, areaId, saveable: reached.saveable === true },
    });
  }

  events.push(...autopilotEvents(state.autopilot, nextAutopilot, areaId, data));

  return {
    state: { ...state, progress, player, autopilot: { ...nextAutopilot } },
    events,
  };
}

function autopilotEvents(previous, next, areaId, data) {
  const events = [];
  if (next.waypointIndex !== previous.waypointIndex) {
    events.push({
      type: RULE_EVENT.AUTOPILOT_WAYPOINT_REACHED,
      level: "DEBUG",
      context: { areaId, routeId: next.routeId, fromIndex: previous.waypointIndex, toIndex: next.waypointIndex },
    });
  }
  if (next.phase !== previous.phase) {
    events.push({
      type: RULE_EVENT.AUTOPILOT_PHASE_CHANGED,
      level: "INFO",
      context: { areaId, routeId: next.routeId, from: previous.phase, to: next.phase },
    });
    if (next.phase === AUTOPILOT_PHASE.STUCK) {
      const waypoint = data.autopilotRoutes[next.routeId]?.waypoints[next.waypointIndex] ?? null;
      events.push({
        type: RULE_EVENT.AUTOPILOT_STUCK,
        level: "WARN",
        context: {
          areaId,
          routeId: next.routeId,
          waypointIndex: next.waypointIndex,
          target: waypoint ? { x: waypoint.x, y: waypoint.y } : null,
          reason: next.stuckReason,
        },
      });
    }
  }
  return events;
}
