/**
 * @module core/input-device
 * Responsibility: names of the devices whose controls are shown to the player (0170).
 * Owns state: none.
 * Public API: DEVICE
 * Depends on: none
 *
 * Only texts and buttons on the screen differ by device; rules never know it. data/ui-text uses the same names.
 */
export const DEVICE = Object.freeze({ KEYBOARD: "keyboard", TOUCH: "touch", GAMEPAD: "gamepad" });
