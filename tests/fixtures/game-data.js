// Test helpers for building game data; not a test file itself.
import { buildGameData } from "../../game/app/game-data.js";
import { deepFreeze } from "../../game/core/freeze.js";

export function loadGameData() {
  return buildGameData();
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
