/**
 * @module data/game-config
 * Responsibility: tunable numbers shared by rules, autopilot and rendering.
 * Owns state: none (static content).
 * Public API: GAME_CONFIG
 * Depends on: none
 */
export const GAME_CONFIG = {
  startCheckpointId: "CH01-CP01",
  // Current objective of a new game (data/ch01-story OBJECTIVES).
  startObjectiveId: "CH01-OBJ-TALK-EVE",
  // Fixed seed for reproducible runs (D-012); app/ passes it into createInitialState.
  defaultSeed: 20261220,
  // Logical view size; must stay 16:9 (MPG plan section 2). 960x540 is a suggested value.
  logicalWidth: 960,
  logicalHeight: 540,
  // Logical units per second, and half the side of the square player body.
  playerSpeed: 90,
  playerHalfSize: 8,
  // Picture in data/assets.
  playerSprite: "player.hero",
  autopilot: {
    // Logic steps without getting closer to the current waypoint before entering "stuck" (2 s).
    stallStepLimit: 120,
    // Minimum distance gain (logical units) that counts as progress.
    progressEpsilon: 0.25,
    // Logic steps each dialogue line stays on screen before the autopilot advances it (2 s).
    dialogueReadSteps: 120,
    // A line still shown after this many steps means the dialogue is not advancing: "stuck".
    // Three times the reading time (6 s), so a normal line (120 steps) is never judged stuck.
    dialogueStuckSteps: 360,
    // How long the autopilot looks at what a part of a puzzle has changed (0149, 1 s).
    operatePauseSteps: 60,
    // A combat step still unfinished after this many logic steps is "stuck" (encounter_not_finished, 50 s).
    encounterStuckSteps: 6000,
    // Extra distance kept outside an enemy's attack area when stepping out of it.
    dodgeMargin: 4,
    // Outside the enemy's windup and recovery the autopilot keeps at most this far from it (0036
    // decision 5: "at the edge of the attack distance").
    keepDistance: 40,
  },
  // What the player starts with (0129, 0130): ids in data/weapons, data/equipment (by slot) and data/growth.
  // exp is the total ever gained (0132). weaponLevels: weapon id -> level, 0 left out; learnedSkills: ids in
  // the order learned; carriedSkillId: the one taken into fights (0152). The starting weapon needs no item: the player can always go back to it.
  startBuild: { weaponId: "weapon.basic", equipment: {}, level: 1, exp: 0, weaponLevels: {}, learnedSkills: [], carriedSkillId: null },
  // What a new game owns (0138): { id: count } of data/items, data/weapons or data/equipment.
  startItems: {},
  // The item shops are paid with.
  currencyItemId: "item.coin",
  // The perceive action (0168): learned with this flag; how long the water stays visible (3 s).
  perception: { learnedFlag: "ch01_perception_tutorial_done", showSteps: 180 },
  // Hints for puzzles (0185): how near a part they are offered, and after how long at an unsolved puzzle (90 s) or
  // how many times putting it back the player is told once that there are some.
  puzzleHints: { nearDistance: 320, remindSteps: 5400, remindResets: 3 },
  // Water let loose in a fight (0182): reach of a valve; how long the hand is on it before the water comes and after;
  // how long the channel is marked, the water runs, an enemy is left open, and until there is enough water again.
  fightDevices: { reach: 36, useSteps: 12, useEndSteps: 8, warningSteps: 30, flowSteps: 40, pushDistance: 80, stunSteps: 90, refillSteps: 480 },
  // Player combat numbers (0036): greybox placeholders awaiting play-testing. Steps are logic steps.
  combat: {
    // Health at the start of every encounter; it is never carried out of one (0036 decision 8).
    playerHp: 3,
    // After being hit, steps during which further hits do nothing.
    playerInvulnSteps: 45,
    // Several enemies (0143): where those whose turn it is not wait, the pause between two attacks, and after how
    // long an enemy that cannot get to the player gives its turn to the next.
    waitDistance: 70,
    turnGapSteps: 30,
    turnTimeoutSteps: 180,
    // Stamina (0152): full at the start of a fight, one point more every staminaRegenSteps; and the least time from
    // the start of one skill to the next.
    staminaMax: 10,
    staminaRegenSteps: 60,
    skillGapSteps: 60,
    // What the player recovers when a boss goes on to its next form (0147).
    formChangeHeal: 1,
    // Steps a body is drawn flashing after being hit (presentation, but kept in state with the hit).
    hitFlashSteps: 8,
  },
};
