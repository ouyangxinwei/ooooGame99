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
  },
};
