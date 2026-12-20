/**
 * @module app/game-data
 * Responsibility: assemble the static data modules into one frozen, id-indexed object.
 * Owns state: none.
 * Public API: buildGameData() -> GameData
 * Depends on: core/errors, core/freeze, data/*
 *
 * data/ files cannot import each other (standard 6.1), so assembly happens here.
 */
import { FatalError } from "../core/errors.js";
import { deepFreeze } from "../core/freeze.js";
import { AREA_CH01_A01 } from "../data/areas/ch01-a01-border-village.js";
import { AUTOPILOT_ROUTES } from "../data/autopilot-routes.js";
import { CHECKPOINTS } from "../data/checkpoints.js";
import { GAME_CONFIG } from "../data/game-config.js";
import { UI_TEXT } from "../data/ui-text.js";

/**
 * @returns {{ areas: object, checkpoints: object, autopilotRoutes: object, config: object, text: object }}
 *   Deep-frozen; every collection is keyed by id.
 * @throws {FatalError} On a duplicate id.
 */
export function buildGameData() {
  return deepFreeze({
    areas: indexById([AREA_CH01_A01]),
    checkpoints: indexById(CHECKPOINTS),
    autopilotRoutes: indexById(AUTOPILOT_ROUTES),
    config: GAME_CONFIG,
    text: UI_TEXT,
  });
}

function indexById(items) {
  const result = {};
  for (const item of items) {
    if (Object.hasOwn(result, item.id)) {
      throw new FatalError(`Duplicate data id: ${item.id}`, { code: "data.id.duplicate", context: { id: item.id } });
    }
    result[item.id] = item;
  }
  return result;
}
