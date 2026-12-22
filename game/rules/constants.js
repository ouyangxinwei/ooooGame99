/**
 * @module rules/constants
 * Responsibility: timing and phase constants shared by rules, autopilot and the app step scheduler.
 * Owns state: none.
 * Public API: STEP_SECONDS, STEP_MS, AUTOPILOT_PHASE, RULE_EVENT, EVENT_STATUS, QUEST_STATUS, STUCK_REASON
 * Depends on: none
 */

/** Fixed logic step (D-012): 1/60 s, independent of the render frame rate. */
export const STEP_SECONDS = 1 / 60;
export const STEP_MS = 1000 / 60;

/**
 * Autopilot phases stored in GameState.autopilot.phase. "paused" is deliberately absent:
 * pausing is run control owned by app/ and never enters game state (standard 5.4.3).
 * "arrived" exists only in schema 1 saves (0029/0030 ended at Eve); the save migration maps it,
 * and schema 2 states use "completed" when the whole plan is done.
 */
export const AUTOPILOT_PHASE = Object.freeze({
  IDLE: "idle",
  RUNNING: "running",
  ARRIVED: "arrived",
  COMPLETED: "completed",
  STUCK: "stuck",
});

/** 0093: which steps the autopilot follows; chosen at startup, never saved. */
export const AUTOPILOT_ROUTE = Object.freeze({
  // The main line only (the default): detour steps are skipped.
  MAIN: "main",
  // The full-content demo: the main line plus every detour step (optional content).
  FULL: "full",
});

/** Phases a schema 2 GameState may hold. */
export const LIVE_AUTOPILOT_PHASES = Object.freeze(["idle", "running", "completed", "stuck"]);

/** Status of an entry in GameState.events; events not yet started have no entry. */
export const EVENT_STATUS = Object.freeze({ IN_PROGRESS: "in_progress", COMPLETED: "completed" });

/** Status of an entry in GameState.progress.quests. */
export const QUEST_STATUS = Object.freeze({ ACTIVE: "active", COMPLETED: "completed" });

/** Reason codes in GameState.autopilot.stuckReason (a detail may follow after ":"). */
export const STUCK_REASON = Object.freeze({
  NO_PROGRESS: "no_progress",
  INTERACTION_REJECTED: "interaction_rejected",
  DIALOGUE_NOT_ADVANCING: "dialogue_not_advancing",
  EXIT_BLOCKED: "exit_blocked",
  // A finished plan has a next plan, but rules have not moved the player into its area.
  PLAN_AREA_MISMATCH: "plan_area_mismatch",
  // 0036: a combat step ran longer than config.autopilot.encounterStuckSteps.
  ENCOUNTER_NOT_FINISHED: "encounter_not_finished",
  // 0093: a probe step's interact was not refused (its event started).
  PROBE_NOT_REFUSED: "probe_not_refused",
  // 0149: a part never reached the position its operate step names.
  PUZZLE_NOT_MOVING: "puzzle_not_moving",
});

/** Event types returned by rules/step; the debug panel's "recent events" shows only these. */
export const RULE_EVENT = Object.freeze({
  AREA_ENTERED: "area.entered",
  AREA_EXITED: "area.exited",
  CHECKPOINT_REACHED: "checkpoint.reached",
  AUTOPILOT_PHASE_CHANGED: "autopilot.phase.changed",
  AUTOPILOT_STUCK: "autopilot.stuck",
  AUTOPILOT_WAYPOINT_REACHED: "autopilot.waypoint.reached",
  AUTOPILOT_STEP_CHANGED: "autopilot.step.changed",
  INTERACTION_REJECTED: "interaction.rejected",
  EVENT_STARTED: "event.started",
  EVENT_COMPLETED: "event.completed",
  // 0168: a clue read before was read again; it gives and changes nothing.
  EVENT_REVIEWED: "event.reviewed",
  PERCEPTION_USED: "perception.used",
  DIALOGUE_ADVANCED: "dialogue.advanced",
  FLAG_SET: "flag.set",
  QUEST_STARTED: "quest.started",
  QUEST_COMPLETED: "quest.completed",
  OBJECTIVE_CHANGED: "objective.changed",
  EXIT_REACHED: "exit.reached",
  EXIT_BLOCKED: "exit.blocked",
  // 0184: the last line of an offer waits for a yes or no; the chapter's end asks about an unfinished commission.
  OFFER_ASKED: "offer.asked",
  OFFER_DECLINED: "offer.declined",
  EXIT_ASKED: "exit.asked",
  // 0036 combat. Enemy phase changes are DEBUG; the others INFO.
  ENCOUNTER_STARTED: "encounter.started",
  ENCOUNTER_COMPLETED: "encounter.completed",
  ENCOUNTER_FAILED: "encounter.failed",
  COMBAT_HIT: "combat.hit",
  // 0167: a blow the enemy blocked, and an enemy changing to its second round of attacks.
  COMBAT_BLOCKED: "combat.blocked",
  ENCOUNTER_FORM_CHANGED: "encounter.form.changed",
  ENCOUNTER_STAGE_CHANGED: "encounter.stage.changed",
  // 0182 (rules/combat): a device of the fight is worked, its water runs, someone is carried off, or it is not ready.
  DEVICE_USED: "device.used",
  DEVICE_FLOWING: "device.flowing",
  DEVICE_REJECTED: "device.rejected",
  COMBAT_SWEPT: "combat.swept",
  // 0133, 0135: what the player gains (rules/rewards).
  ITEM_GAINED: "item.gained",
  EXP_GAINED: "exp.gained",
  LEVEL_UP: "level.up",
  // 0134 (rules/player-build).
  EQUIPMENT_CHANGED: "equipment.changed",
  EQUIP_REJECTED: "equip.rejected",
  // 0152 (rules/weapon-upgrades).
  WEAPON_UPGRADED: "weapon.upgraded",
  UPGRADE_REJECTED: "weapon.upgrade.rejected",
  // 0137 (rules/item-effects), 0138 (rules/shops), 0140 (rules/combat).
  ITEM_USED: "item.used",
  ITEM_USE_REJECTED: "item.use.rejected",
  SHOP_OPENED: "shop.opened",
  TRADE_DONE: "trade.done",
  TRADE_REJECTED: "trade.rejected",
  SKILL_STARTED: "skill.started",
  // 0152 (rules/combat, rules/skill-tree): a skill without enough stamina; learning and choosing.
  SKILL_REJECTED: "skill.rejected",
  SKILL_LEARNED: "skill.learned",
  SKILL_CARRIED: "skill.carried",
  SKILLS_RESET: "skill.reset",
  SKILL_TREE_REJECTED: "skill.tree.rejected",
  // 0173: a plain attack begins (DEBUG).
  ATTACK_STARTED: "attack.started",
  // 0149 (rules/puzzles): a part moved, all put back, refused; a flag that follows the parts went out.
  PUZZLE_MOVED: "puzzle.moved",
  PUZZLE_RESET: "puzzle.reset",
  PUZZLE_REJECTED: "puzzle.rejected",
  FLAG_CLEARED: "flag.cleared",
  ENEMY_PHASE_CHANGED: "combat.enemy.phase.changed",
});
