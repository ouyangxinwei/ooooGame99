/**
 * @module core/control-mode
 * Responsibility: who produces the character's intents during a run (0040 section 3.2).
 * Owns state: none.
 * Public API: CONTROL_MODE
 * Depends on: none
 *
 * Chosen on the start screen and locked while a run exists; never part of GameState or a save.
 */
export const CONTROL_MODE = Object.freeze({ MANUAL: "manual", AUTOPILOT: "autopilot" });
