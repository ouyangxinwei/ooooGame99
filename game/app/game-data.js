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
import { AREA_CH01_A02 } from "../data/areas/ch01-a02-dry-creek-trail.js";
import { AREA_CH01_A03 } from "../data/areas/ch01-a03-dry-creek-forest.js";
import { AREA_CH01_A04 } from "../data/areas/ch01-a04-old-waterway-ruins.js";
import { AREA_CH01_A05 } from "../data/areas/ch01-a05-sourceflow-node.js";
import { AUTOPILOT_PLANS, AUTOPILOT_ROUTES } from "../data/autopilot-routes.js";
import { ENCOUNTERS, ENEMY_TYPES } from "../data/ch01-encounters.js";
import { DIALOGUES, EVENTS, FLAGS, INTERACTABLES, OBJECTIVES, QUESTS, STAGES } from "../data/ch01-story.js";
import { CHECKPOINTS } from "../data/checkpoints.js";
import { GAME_CONFIG } from "../data/game-config.js";
import { UI_TEXT } from "../data/ui-text.js";

/**
 * @returns {{ areas, checkpoints, autopilotRoutes, autopilotPlans, interactables, flags, quests, objectives,
 *   events, dialogues, encounters, enemyTypes: object, stages: string[], stageInfo: object, config: object, text: object }}
 *   Deep-frozen; every collection except stages (stage ids in run order) is keyed by id. Object key order is data order, which
 *   rules rely on for "definition order" (standard 5.5.4).
 * @throws {FatalError} On a duplicate id.
 */
export function buildGameData() {
  return deepFreeze({
    areas: indexById([AREA_CH01_A01, AREA_CH01_A02, AREA_CH01_A03, AREA_CH01_A04, AREA_CH01_A05]),
    checkpoints: indexById(CHECKPOINTS),
    autopilotRoutes: indexById(AUTOPILOT_ROUTES),
    autopilotPlans: indexById(AUTOPILOT_PLANS),
    interactables: indexById(INTERACTABLES),
    flags: indexById(FLAGS),
    quests: indexById(QUESTS),
    objectives: indexById(OBJECTIVES),
    events: indexById(EVENTS),
    dialogues: indexById(DIALOGUES),
    encounters: indexById(ENCOUNTERS),
    enemyTypes: indexById(ENEMY_TYPES),
    stages: STAGES.map((stage) => stage.id),
    stageInfo: indexById(STAGES),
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
