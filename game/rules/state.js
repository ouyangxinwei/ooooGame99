/**
 * @module rules/state
 * Responsibility: the only constructor of a new GameState (standard 5.1.4).
 * Owns state: none (returns new plain data).
 * Public API: createInitialState({ data, checkpointId, seed }) -> GameState,
 *   createCheckpointAutopilot(checkpoint, data) -> autopilot partition
 * Depends on: core/errors, core/rng, rules/constants, rules/geometry, rules/puzzles
 *
 * GameState top-level partitions (standard 5.1) and their fields (save schema 4):
 * - progress: chapterId, areaId, enteredAreaId (null before the first step), checkpointId,
 *   quests ({ questId: "active"|"completed" }), objectiveId, stage
 * - player: x, y, facing, moving, build ({ weaponId, equipment: { slot: pieceId }, level, exp,
 *   weaponLevels, learnedSkills, carriedSkillId }; see data/game-config), items ({ id: count }; what the player
 *   owns, worn pieces included) (0132, 0152)
 * - flags: { flagId: true } (set by events, or following the parts of a puzzle)
 * - events: { eventId: { status: "completed" } | { status: "in_progress", dialogueId, lineIndex, replies? } }
 * - world: {} in a save; the running encounter and what is perceived now live here
 * - puzzles: { puzzleId: { partId: position } }, only for puzzles the player has touched (0152)
 * - autopilot: planId, stepIndex, phase, routeId, waypointIndex, bestDistance, stallSteps, stuckReason,
 *   actionSent (interact step: intent already sent), waitSteps (steps the current dialogue line has
 *   been shown), seenLineIndex (dialogue line the autopilot is waiting on, or null)
 * - rng: seed, state
 */
import { FatalError } from "../core/errors.js";
import { createRngState } from "../core/rng.js";
import { AUTOPILOT_PHASE } from "./constants.js";
import { segmentIntersectsRect } from "./geometry.js";
import { withPuzzleFlags } from "./puzzles.js";

/**
 * The autopilot state of a run standing at a checkpoint: on the plan step the checkpoint is bound to,
 * heading for the first waypoint after its trigger. Saves of a keyboard run use it (0040): the autopilot
 * did not move along with the player, and every save must also be playable by the autopilot.
 * @param {object} checkpoint
 * @param {object} data Frozen game data.
 * @returns {object} A new autopilot partition.
 */
export function createCheckpointAutopilot(checkpoint, data) {
  const { routeId = null } = data.autopilotPlans[checkpoint.planId].steps[checkpoint.planStepIndex];
  const waypoints = routeId === null ? [] : data.autopilotRoutes[routeId].waypoints;
  const crossed = checkpoint.trigger
    ? waypoints.findIndex((to, index) => index > 0 && segmentIntersectsRect(waypoints[index - 1], to, checkpoint.trigger))
    : -1;
  return {
    planId: checkpoint.planId,
    stepIndex: checkpoint.planStepIndex,
    phase: AUTOPILOT_PHASE.IDLE,
    routeId,
    waypointIndex: Math.max(0, crossed),
    bestDistance: null,
    stallSteps: 0,
    stuckReason: null,
    actionSent: false,
    waitSteps: 0,
    seenLineIndex: null,
  };
}

/**
 * @param {{ data: object, checkpointId: string, seed: number }} options
 * @returns {object} A new, unfrozen GameState placed at the checkpoint.
 * @throws {FatalError} When the checkpoint, its area or its autopilot plan step is missing from data.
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
  const step = data.autopilotPlans[checkpoint.planId]?.steps[checkpoint.planStepIndex];
  if (!step) {
    throw new FatalError(`Checkpoint ${checkpointId} refers to a missing autopilot plan step`, {
      code: "data.plan.missing",
      context: { checkpointId, planId: checkpoint.planId, stepIndex: checkpoint.planStepIndex },
    });
  }
  const quests = {};
  for (const quest of Object.values(data.quests)) {
    if (quest.initialStatus === "active") quests[quest.id] = "active";
  }
  return {
    progress: {
      chapterId: checkpoint.chapterId,
      areaId: checkpoint.areaId,
      // Area whose entry has already been reported; null until the first logic step.
      enteredAreaId: null,
      checkpointId: checkpoint.id,
      quests,
      objectiveId: data.config.startObjectiveId,
      stage: data.stages[0],
    },
    player: {
      x: checkpoint.position.x,
      y: checkpoint.position.y,
      facing: checkpoint.facing,
      moving: false,
      build: structuredClone(data.config.startBuild),
      items: { ...data.config.startItems },
    },
    flags: withPuzzleFlags({}, {}, data, checkpoint.chapterId),
    events: {},
    world: {},
    // Where the movable parts of each puzzle stand (0149): puzzle id -> { part id: position }.
    puzzles: {},
    // A new run stands on the checkpoint's own position, before the route's first waypoint.
    autopilot: { ...createCheckpointAutopilot(checkpoint, data), waypointIndex: 0 },
    rng: createRngState(seed),
  };
}
