/**
 * @module save/save-validation
 * Responsibility: complete structural and semantic validation of a current-version save.
 * Owns state: none.
 * Public API: validateSave(saveObject, data) -> void
 * Depends on: rules/constants, rules/movement, save/save-errors, save/save-migrations
 *
 * Called on every external save (import, localStorage) before any state is replaced (standard 9.2).
 */
import { AUTOPILOT_PHASE } from "../rules/constants.js";
import { isBodyBlocked } from "../rules/movement.js";
import { SAVE_ERROR, rejectSave } from "./save-errors.js";
import { SAVE_SCHEMA_VERSION } from "./save-migrations.js";

const PARTITIONS = ["progress", "player", "flags", "events", "world", "autopilot", "rng"];
// Schema version 1 is closed: every object accepts exactly these keys (0030: "v1 is fixed at delivery").
const TOP_KEYS = ["schemaVersion", "createdAt", "gameVersion", "checkpointId", "state"];
const KEYS = {
  progress: ["chapterId", "areaId", "enteredAreaId", "checkpointId"],
  player: ["x", "y", "facing", "moving"],
  autopilot: ["phase", "routeId", "waypointIndex", "bestDistance", "stallSteps", "stuckReason"],
  rng: ["seed", "state"],
};
// Nothing writes flags, events or world before 0031; until a schema version defines them they stay empty.
const EMPTY_PARTITIONS = ["flags", "events", "world"];
const FACINGS = new Set(["east", "west", "north", "south"]);
const PHASES = new Set(Object.values(AUTOPILOT_PHASE));
const UINT32_MAX = 0xffffffff;

/**
 * @param {object} saveObject A save already migrated to SAVE_SCHEMA_VERSION.
 * @param {object} data Frozen game data.
 * @throws {RecoverableError} With a SAVE_ERROR code describing the first problem found.
 */
export function validateSave(saveObject, data) {
  requireObject(saveObject, "save");
  if (saveObject.schemaVersion !== SAVE_SCHEMA_VERSION) {
    rejectSave(SAVE_ERROR.VERSION_INVALID, "validateSave needs a migrated save", {
      schemaVersion: saveObject.schemaVersion,
    });
  }
  requireOnlyKeys(saveObject, TOP_KEYS, "save");
  requireString(saveObject, "createdAt");
  requireString(saveObject, "gameVersion");
  requireString(saveObject, "checkpointId");
  requireField(saveObject, "state");
  const state = saveObject.state;
  requireObject(state, "state");
  for (const key of PARTITIONS) {
    requireField(state, key, `state.${key}`);
    requireObject(state[key], `state.${key}`);
  }
  requireOnlyKeys(state, PARTITIONS, "state");
  for (const [partition, keys] of Object.entries(KEYS)) {
    requireOnlyKeys(state[partition], keys, `state.${partition}`);
  }
  for (const partition of EMPTY_PARTITIONS) {
    if (Object.keys(state[partition]).length > 0) invalidType(`state.${partition}`);
  }

  const { progress, player, autopilot, rng } = state;
  requireString(progress, "chapterId", "state.progress.chapterId");
  requireString(progress, "areaId", "state.progress.areaId");
  requireString(progress, "checkpointId", "state.progress.checkpointId");
  requireField(progress, "enteredAreaId", "state.progress.enteredAreaId");
  if (progress.enteredAreaId !== null && typeof progress.enteredAreaId !== "string") {
    invalidType("state.progress.enteredAreaId");
  }
  requireFinite(player, "x", "state.player.x");
  requireFinite(player, "y", "state.player.y");
  requireField(player, "facing", "state.player.facing");
  if (!FACINGS.has(player.facing)) invalidType("state.player.facing");
  requireField(player, "moving", "state.player.moving");
  if (typeof player.moving !== "boolean") invalidType("state.player.moving");

  validateRng(rng);

  const checkpoint = ownValue(data.checkpoints, saveObject.checkpointId);
  if (!checkpoint) {
    rejectSave(SAVE_ERROR.CHECKPOINT_UNKNOWN, `Unknown checkpoint ${saveObject.checkpointId}`, {
      checkpointId: saveObject.checkpointId,
    });
  }
  if (checkpoint.saveable !== true) {
    rejectSave(SAVE_ERROR.CHECKPOINT_NOT_SAVEABLE, `Checkpoint ${checkpoint.id} is not saveable`, {
      checkpointId: checkpoint.id,
    });
  }
  if (
    progress.checkpointId !== saveObject.checkpointId ||
    checkpoint.areaId !== progress.areaId ||
    checkpoint.chapterId !== progress.chapterId ||
    (progress.enteredAreaId !== null && progress.enteredAreaId !== progress.areaId)
  ) {
    rejectSave(SAVE_ERROR.CHECKPOINT_MISMATCH, "Save checkpoint does not match the saved state", {
      checkpointId: saveObject.checkpointId,
      stateCheckpointId: progress.checkpointId,
    });
  }
  const area = ownValue(data.areas, progress.areaId);
  if (!area) {
    rejectSave(SAVE_ERROR.AREA_UNKNOWN, `Unknown area ${progress.areaId}`, { areaId: progress.areaId });
  }
  if (isBodyBlocked(player.x, player.y, data.config.playerHalfSize, area)) {
    rejectSave(SAVE_ERROR.POSITION_BLOCKED, "Saved position is blocked", { areaId: area.id });
  }
  validateAutopilot(autopilot, data, area.id);
  if (autopilot.routeId !== checkpoint.autopilotRouteId) {
    rejectSave(SAVE_ERROR.CHECKPOINT_MISMATCH, "Saved route does not belong to the checkpoint", {
      checkpointId: checkpoint.id,
      routeId: autopilot.routeId,
    });
  }
}

function validateAutopilot(autopilot, data, areaId) {
  if (!PHASES.has(autopilot.phase)) {
    rejectSave(SAVE_ERROR.AUTOPILOT_INVALID, `Unknown autopilot phase ${autopilot.phase}`, {});
  }
  const route = ownValue(data.autopilotRoutes, autopilot.routeId);
  if (!route || route.areaId !== areaId) {
    rejectSave(SAVE_ERROR.ROUTE_INVALID, `Route ${autopilot.routeId} is not valid in ${areaId}`, {
      routeId: autopilot.routeId,
    });
  }
  const index = autopilot.waypointIndex;
  if (!Number.isInteger(index) || index < 0 || index >= route.waypoints.length) {
    rejectSave(SAVE_ERROR.ROUTE_INVALID, `Waypoint index ${index} is out of range`, { routeId: route.id });
  }
  const best = autopilot.bestDistance;
  const stall = autopilot.stallSteps;
  const reason = autopilot.stuckReason;
  if (
    !(best === null || (Number.isFinite(best) && best >= 0)) ||
    !(Number.isInteger(stall) && stall >= 0) ||
    !(reason === null || typeof reason === "string")
  ) {
    rejectSave(SAVE_ERROR.AUTOPILOT_INVALID, "Autopilot progress fields are invalid", { routeId: route.id });
  }
}

function validateRng(rng) {
  const ok = [rng.seed, rng.state].every((v) => Number.isInteger(v) && v >= 0 && v <= UINT32_MAX);
  if (!ok) rejectSave(SAVE_ERROR.RNG_INVALID, "Random generator state is invalid", {});
}

/** Own-property lookup, so untrusted ids like "__proto__" never reach the prototype. */
function ownValue(table, key) {
  return typeof key === "string" && Object.hasOwn(table, key) ? table[key] : undefined;
}

function requireOnlyKeys(object, allowed, label) {
  for (const key of Object.keys(object)) {
    if (!allowed.includes(key)) {
      rejectSave(SAVE_ERROR.INVALID_TYPE, `Unexpected field in ${label}`, { field: `${label}.${key}` });
    }
  }
}

function requireField(object, key, label = key) {
  if (!Object.hasOwn(object, key)) {
    rejectSave(SAVE_ERROR.MISSING_FIELD, `Missing field ${label}`, { field: label });
  }
}

function requireObject(value, label) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) invalidType(label);
}

function requireString(object, key, label = key) {
  requireField(object, key, label);
  if (typeof object[key] !== "string" || object[key].length === 0) invalidType(label);
}

function requireFinite(object, key, label) {
  requireField(object, key, label);
  if (!Number.isFinite(object[key])) invalidType(label);
}

function invalidType(label) {
  rejectSave(SAVE_ERROR.INVALID_TYPE, `Invalid type for ${label}`, { field: label });
}
