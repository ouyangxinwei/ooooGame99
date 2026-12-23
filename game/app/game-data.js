/**
 * @module app/game-data
 * Responsibility: assemble the static data modules into one frozen, id-indexed object.
 * Owns state: none.
 * Public API: buildGameData({ trial }?) -> GameData, TRIAL_NAMES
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
import { AREA_CH01_A06 } from "../data/areas/ch01-a06-return-to-village.js";
import { AREA_CH02_A01 } from "../data/areas/ch02-a01-old-trade-road.js";
import { AREA_CH02_A02 } from "../data/areas/ch02-a02-post-canyon.js";
import { AREA_CH02_A03 } from "../data/areas/ch02-a03-city-outskirts.js";
import { AREA_CH02_A04 } from "../data/areas/ch02-a04-living-quarter.js";
import { AREA_CH02_A05 } from "../data/areas/ch02-a05-regulating-station.js";
import { AREA_CH02_A06 } from "../data/areas/ch02-a06-water-corridor.js";
import { AREA_CH02_A07 } from "../data/areas/ch02-a07-water-chamber.js";
import { AREA_CH02_A08 } from "../data/areas/ch02-a08-guard-hall.js";
import { AREA_CH03_A01 } from "../data/areas/ch03-a01-main-gallery.js";
import { AREA_CH03_A02 } from "../data/areas/ch03-a02-divide-station.js";
import { AREA_CH03_A03 } from "../data/areas/ch03-a03-dry-edge.js";
import { AREA_CH03_A04 } from "../data/areas/ch03-a04-old-node-settlement.js";
import { AREA_CH03_A05 } from "../data/areas/ch03-a05-keepers-records.js";
import { AREA_CH03_A06 } from "../data/areas/ch03-a06-proving-ground.js";
import { AREA_CH03_A07 } from "../data/areas/ch03-a07-second-node.js";
import { AREA_CH04_A01 } from "../data/areas/ch04-a01-core-outskirts.js";
import { AREA_CH04_A02 } from "../data/areas/ch04-a02-repairers-camp.js";
import { AREA_CH04_A03 } from "../data/areas/ch04-a03-outer-works.js";
import { AREA_CH04_A04 } from "../data/areas/ch04-a04-control-room.js";
import { AREA_CH04_A05 } from "../data/areas/ch04-a05-guard-hall.js";
import { AREA_CH04_A06 } from "../data/areas/ch04-a06-confluence.js";
import { AREA_CH04_A07 } from "../data/areas/ch04-a07-home.js";
import { ASSETS } from "../data/assets.js";
import { AUTOPILOT_PLANS, AUTOPILOT_ROUTES } from "../data/autopilot-routes.js";
import { ENCOUNTERS, ENEMY_TYPES } from "../data/ch01-encounters.js";
import { DIALOGUES, EVENTS, FLAGS, INTERACTABLES, OBJECTIVES, QUESTS, STAGES } from "../data/ch01-story.js";
import { CH02_PLAY } from "../data/ch02-play.js";
import { CH02_STORY } from "../data/ch02-story.js";
import { CH02_WALKS } from "../data/ch02-walks.js";
import { CH03_PLAY } from "../data/ch03-play.js";
import { CH03_STORY } from "../data/ch03-story.js";
import { CH03_WALKS } from "../data/ch03-walks.js";
import { CH04_PLAY } from "../data/ch04-play.js";
import { CH04_STORY } from "../data/ch04-story.js";
import { CH04_WALKS } from "../data/ch04-walks.js";
import { CHECKPOINTS } from "../data/checkpoints.js";
import { ENEMY_KINDS } from "../data/enemy-kinds.js";
import { EQUIPMENT, EQUIPMENT_SLOTS } from "../data/equipment.js";
import { GAME_CONFIG } from "../data/game-config.js";
import { LEVELS } from "../data/growth.js";
import { ITEMS } from "../data/items.js";
import { PUZZLE_HINTS } from "../data/puzzle-hints.js";
import { REWARDS } from "../data/rewards.js";
import { SHOPS } from "../data/shops.js";
import { SKILL_TREE } from "../data/skill-tree.js";
import { SKILLS } from "../data/skills.js";
import { SOUNDS, SOUND_CUES, SOUND_LOOPS } from "../data/sounds.js";
import { TRIALS } from "../data/trial.js";
import { TRIAL_BOSS } from "../data/trial-boss.js";
import { TRIAL_DEVICES } from "../data/trial-devices.js";
import { TRIAL_ENEMIES } from "../data/trial-enemies.js";
import { TRIAL_EXPLORE } from "../data/trial-explore.js";
import { TRIAL_FOES } from "../data/trial-foes.js";
import { TRIAL_PUZZLES } from "../data/trial-puzzles.js";
import { UI_TEXT } from "../data/ui-text.js";
import { WEAPONS } from "../data/weapons.js";
import { WORLD_MAPS } from "../data/world-map.js";

/** Trials with a place of their own, by the name in ?trial=. */
const TRIAL_PLACES = { enemies: TRIAL_ENEMIES, boss: TRIAL_BOSS, puzzles: TRIAL_PUZZLES, devices: TRIAL_DEVICES, foes: TRIAL_FOES, explore: TRIAL_EXPLORE };
/** Every name of ?trial=. */
export const TRIAL_NAMES = Object.freeze([...Object.keys(TRIALS), ...Object.keys(TRIAL_PLACES)]);

/**
 * @param {{ trial?: string|null }} [options] A name of TRIAL_NAMES; an unknown one changes nothing.
 * @returns {{ areas, checkpoints, autopilotRoutes, autopilotPlans, interactables, flags, quests, objectives,
 *   events, dialogues, encounters, enemyTypes: object, stages: string[], stageInfo: object, weapons: object, equipment: object,
 *   equipmentSlots: string[], levels: object[], items: object, rewards: object, skills: object, skillTree: object[], shops: object, sounds: object, soundCues: object[], soundLoops: object, puzzles: object, puzzleHints: object, assets: object, config: object, text: object }}
 *   Deep-frozen; every collection except stages (stage ids in run order) is keyed by id. Object key order is data order, which
 *   rules rely on for "definition order" (standard 5.5.4).
 * @throws {FatalError} On a duplicate id.
 */
export function buildGameData({ trial = null } = {}) {
  const { merchants = {}, startItems = GAME_CONFIG.startItems } = trial !== null && Object.hasOwn(TRIALS, trial) ? TRIALS[trial] : {};
  // Each chapter goes on where the one before ends (0186).
  const stages = [...STAGES, ...CH02_STORY.stages, ...CH03_STORY.stages, ...CH04_STORY.stages];
  const data = {
    areas: indexById([AREA_CH01_A01, AREA_CH01_A02, AREA_CH01_A03, AREA_CH01_A04, AREA_CH01_A05, assembleReturnVillage(), AREA_CH02_A01, AREA_CH02_A02, AREA_CH02_A03, AREA_CH02_A04, AREA_CH02_A05, AREA_CH02_A06, AREA_CH02_A07, AREA_CH02_A08, AREA_CH03_A01, AREA_CH03_A02, AREA_CH03_A03, AREA_CH03_A04, AREA_CH03_A05, AREA_CH03_A06, AREA_CH03_A07, AREA_CH04_A01, AREA_CH04_A02, AREA_CH04_A03, AREA_CH04_A04, AREA_CH04_A05, AREA_CH04_A06, assembleHomeVillage()]),
    checkpoints: indexById([...CHECKPOINTS, ...CH02_WALKS.checkpoints, ...CH03_WALKS.checkpoints, ...CH04_WALKS.checkpoints]),
    autopilotRoutes: indexById([...AUTOPILOT_ROUTES, ...CH02_WALKS.routes, ...CH03_WALKS.routes, ...CH04_WALKS.routes]),
    autopilotPlans: indexById([...AUTOPILOT_PLANS, ...CH02_WALKS.plans, ...CH03_WALKS.plans, ...CH04_WALKS.plans]),
    interactables: indexById([...INTERACTABLES, ...CH02_STORY.interactables, ...CH02_PLAY.interactables, ...CH03_STORY.interactables, ...CH03_PLAY.interactables, ...CH04_STORY.interactables, ...CH04_PLAY.interactables].map((target) => (merchants[target.id] ? { ...target, shopId: merchants[target.id] } : target))),
    flags: indexById([...FLAGS, ...CH02_STORY.flags, ...CH03_STORY.flags, ...CH04_STORY.flags]),
    quests: indexById([...QUESTS, ...CH02_STORY.quests, ...CH03_STORY.quests, ...CH04_STORY.quests]),
    objectives: indexById([...OBJECTIVES, ...CH02_STORY.objectives, ...CH03_STORY.objectives, ...CH04_STORY.objectives]),
    events: indexById([...EVENTS, ...CH02_STORY.events, ...CH03_STORY.events, ...CH04_STORY.events]),
    dialogues: indexById([...DIALOGUES, ...CH02_STORY.dialogues, ...CH03_STORY.dialogues, ...CH04_STORY.dialogues]),
    encounters: indexById([...ENCOUNTERS, ...CH02_PLAY.encounters, ...CH03_PLAY.encounters, ...CH04_PLAY.encounters]),
    enemyTypes: indexById([...ENEMY_TYPES, ...ENEMY_KINDS, ...CH02_PLAY.enemyTypes, ...CH03_PLAY.enemyTypes, ...CH04_PLAY.enemyTypes]),
    stages: stages.map((stage) => stage.id),
    stageInfo: indexById(stages),
    weapons: indexById(WEAPONS),
    equipment: indexById(EQUIPMENT),
    equipmentSlots: EQUIPMENT_SLOTS,
    items: indexById(ITEMS),
    levels: LEVELS,
    rewards: indexById(REWARDS),
    skills: indexById(SKILLS),
    skillTree: SKILL_TREE,
    shops: indexById(SHOPS),
    sounds: indexById(SOUNDS),
    soundCues: SOUND_CUES,
    soundLoops: indexById(SOUND_LOOPS),
    puzzles: indexById([...CH02_PLAY.puzzles, ...CH03_PLAY.puzzles, ...CH04_PLAY.puzzles]),
    puzzleHints: indexById([...PUZZLE_HINTS, ...CH02_PLAY.puzzleHints, ...CH03_PLAY.puzzleHints, ...CH04_PLAY.puzzleHints]),
    worldMaps: indexById(WORLD_MAPS),
    assets: indexById(ASSETS),
    config: { ...GAME_CONFIG, startItems },
    text: UI_TEXT,
  };
  return deepFreeze(trial !== null && Object.hasOwn(TRIAL_PLACES, trial) ? moveToTrialPlace(data, TRIAL_PLACES[trial]) : data);
}

/**
 * The place of a trial instead of the chapter's: its content replaces the chapter's; weapons, things, enemies,
 * skills and words stay, with those it adds. What belongs to an area or event of the chapter goes with it.
 */
function moveToTrialPlace(data, place) {
  const table = (name) => indexById(place[name] ?? []);
  const areas = table("areas");
  const events = table("events");
  const soundLoops = Object.fromEntries(Object.entries(data.soundLoops).filter(([, loop]) => loop.areas === undefined));
  const rewards = Object.fromEntries(Object.entries(data.rewards).filter(([id]) => events[id] || data.enemyTypes[id]));
  return {
    ...data,
    areas,
    events,
    soundLoops,
    rewards: { ...rewards, ...table("rewards") },
    checkpoints: table("checkpoints"),
    autopilotRoutes: table("autopilotRoutes"),
    autopilotPlans: table("autopilotPlans"),
    interactables: table("interactables"),
    encounters: table("encounters"),
    enemyTypes: { ...data.enemyTypes, ...table("enemyTypes") },
    objectives: table("objectives"),
    dialogues: table("dialogues"),
    puzzles: table("puzzles"),
    puzzleHints: table("puzzleHints"),
    quests: table("quests"),
    worldMaps: table("worldMaps"),
    flags: { ...data.flags, ...table("flags") },
    stages: place.stages.map((stage) => stage.id),
    stageInfo: indexById(place.stages),
    config: { ...data.config, ...place.config, ...(place.startItems ? { startItems: place.startItems } : {}) },
  };
}

// A06 shares the physical village, with its own markers, exits and story.
function assembleReturnVillage() {
  const { changedDecor, ...village } = AREA_CH01_A06;
  const decor = AREA_CH01_A01.decor.flatMap((item) => {
    const change = changedDecor[item.kind];
    if (!change) return [item];
    // Only the one that had a name is named again.
    return [{ ...item, hideWhenFlag: change.flag }, { ...item, kind: change.kind, label: item.label ? change.label : "", showWhenFlag: change.flag }];
  });
  return { ...village, obstacles: AREA_CH01_A01.obstacles, occluders: AREA_CH01_A01.occluders, decor: [...decor, ...AREA_CH01_A06.decor] };
}

/** The same village once more, in the spring after chapter 4: what it looks like stays, its words and people are its own. */
function assembleHomeVillage() {
  const { obstacles, occluders, decor, backdrop, backdropDecor, ground, width, height } = assembleReturnVillage();
  const { moreObstacles, backdropDecor: added, ...own } = AREA_CH04_A07;
  const isNoLabel = ({ kind }) => kind !== "label";
  return {
    width, height, ground, backdrop, occluders,
    ...own,
    obstacles: [...obstacles, ...moreObstacles],
    decor: decor.filter(isNoLabel).map((item) => ({ ...item, label: "" })),
    backdropDecor: [...backdropDecor.filter(isNoLabel), ...added],
  };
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
