// Test helpers for building game data; not a test file itself.
import { buildGameData } from "../../game/app/game-data.js";
import { deepFreeze } from "../../game/core/freeze.js";
import { migrateSave } from "../../game/save/save-migrations.js";

export function loadGameData() {
  return buildGameData();
}

/** The save object of a fixture of any version, brought up to the current one. */
export function currentSave(text) {
  return migrateSave(JSON.parse(text)).save;
}

/** Copy of the real data with extra obstacles added to one area, frozen like real data. */
export function withExtraObstacles(areaId, obstacles) {
  const copy = structuredClone(loadGameData());
  copy.areas[areaId].obstacles.push(...obstacles);
  return deepFreeze(copy);
}

/** Copy of the real data transformed by a mutator, frozen like real data. */
export function withChanges(mutate) {
  const copy = structuredClone(loadGameData());
  mutate(copy);
  return deepFreeze(copy);
}

/** A logger that records calls, for code that takes an injected logger. */
export function createRecordingLogger() {
  const entries = [];
  const record = (level) => (event, context, error) => entries.push({ level, event, context, error });
  return {
    entries,
    debug: record("DEBUG"),
    info: record("INFO"),
    warn: record("WARN"),
    error: record("ERROR"),
  };
}

/** In-memory stand-in for localStorage; set failWrites / failReads to simulate storage errors. */
export function createFakeStorage(initial = {}) {
  const items = new Map(Object.entries(initial));
  return {
    items,
    failWrites: false,
    failReads: false,
    writes: 0,
    getItem(key) {
      if (this.failReads) throw new Error("SecurityError: storage blocked");
      return items.has(key) ? items.get(key) : null;
    },
    setItem(key, value) {
      if (this.failWrites) throw new Error("QuotaExceededError: storage full");
      this.writes += 1;
      items.set(key, String(value));
    },
  };
}

/** 0093: the index of the step that walks routeId in a plan (plans hold detour steps too). */
export function stepOf(planId, routeId) {
  const index = loadGameData().autopilotPlans[planId].steps.findIndex((step) => step.routeId === routeId);
  if (index < 0) throw new Error(`no step walks ${routeId} in ${planId}`);
  return index;
}

/** 0093: the routes the main route walks in an area (detour steps left out). */
export function mainRoutes(areaId) {
  const data = loadGameData();
  const ids = Object.values(data.autopilotPlans)
    .filter((plan) => plan.areaId === areaId)
    .flatMap((plan) => plan.steps.filter((step) => step.kind === "walk" && !step.detour).map((step) => step.routeId));
  return ids.map((id) => data.autopilotRoutes[id]);
}
