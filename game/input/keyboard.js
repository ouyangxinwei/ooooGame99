/**
 * @module input/keyboard
 * Responsibility: turn keyboard events into the intents of each logic step (0040): WASD moves while held,
 *   E interacts, Space advances the dialogue, J attacks (once per press),
 *   K uses the weapon's skill, L the learned one, Q an item, Esc asks app/ to pause or resume, B to open or
 *   close the bag (0136).
 * Owns state: held movement keys and presses not yet taken (interface state only, never saved).
 * Public API: createKeyboardInput({ isActive, onPauseToggle, onBagToggle? }) ->
 *   { handleKeyDown(event), handleKeyUp(event), takeIntents(), clear(), attach(win) }
 * Depends on: rules/intents
 *
 * It never reads or changes GameState: rules decide what an intent does. Keys are matched by
 * event.code, so they work with any keyboard layout and while a Chinese input method is on.
 */
import { createAdvanceDialogueIntent, createAttackIntent, createCarriedSkillIntent, createInteractIntent, createMoveIntent, createPerceiveIntent, createSkillIntent, createUseItemIntent } from "../rules/intents.js";

const MOVE_KEYS = Object.freeze({ KeyW: [0, -1], KeyA: [-1, 0], KeyS: [0, 1], KeyD: [1, 0] });
const ACTION_KEYS = Object.freeze({ KeyE: createInteractIntent, Space: createAdvanceDialogueIntent, KeyJ: createAttackIntent, KeyK: createSkillIntent, KeyL: createCarriedSkillIntent, KeyF: createPerceiveIntent, KeyQ: () => createUseItemIntent() });
// In a window the arrows go from button to button.
const FOCUS_KEYS = Object.freeze({ ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 });
const META_KEYS = new Set(["MetaLeft", "MetaRight"]);
const TEXT_FIELDS = new Set(["INPUT", "TEXTAREA", "SELECT"]);

/**
 * @param {{ isActive: () => boolean, onPauseToggle: () => boolean, onBagToggle?: () => boolean }} options isActive: whether the game
 *   takes character keys now (manual mode, running). onPauseToggle and onBagToggle return whether they did anything.
 */
export function createKeyboardInput({ isActive, onPauseToggle, onBagToggle = () => false, onMapToggle = () => false, onFocusMove = () => false }) {
  const held = new Set();
  // Movement keys pressed since the last step: a tap shorter than one step still moves once.
  const tapped = new Set();
  let actions = [];

  function handleKeyDown(event) {
    // macOS tells nothing about letters released while Cmd is down: they would stay held.
    if (META_KEYS.has(event.code)) clear();
    if (event.ctrlKey || event.metaKey || event.altKey || isTextField(event.target)) return;
    if (event.code === "Escape") {
      if (!event.repeat && onPauseToggle()) event.preventDefault();
      return;
    }
    if (event.code === "KeyB") {
      if (!event.repeat && onBagToggle()) event.preventDefault();
      return;
    }
    if (event.code === "KeyM") {
      if (!event.repeat && onMapToggle()) event.preventDefault();
      return;
    }
    if (Object.hasOwn(FOCUS_KEYS, event.code)) {
      if (onFocusMove(FOCUS_KEYS[event.code])) event.preventDefault();
      return;
    }
    if (!isActive()) return;
    if (Object.hasOwn(MOVE_KEYS, event.code)) {
      event.preventDefault();
      // A repeat without a known press (the keys were cleared meanwhile) must not start moving again.
      if (event.repeat) return;
      held.add(event.code);
      tapped.add(event.code);
      return;
    }
    if (!Object.hasOwn(ACTION_KEYS, event.code)) return;
    // Space on a button the player has tabbed to still presses that button.
    if (event.code === "Space" && event.target?.tagName === "BUTTON") return;
    event.preventDefault();
    if (!event.repeat) actions.push(event.code);
  }

  /** Always handled, so a key released while paused never stays held. */
  function handleKeyUp(event) {
    if (META_KEYS.has(event.code)) clear();
    held.delete(event.code);
  }

  /** @returns {object[]} The intents of one logic step; each action press is returned once. */
  function takeIntents() {
    let dx = 0;
    let dy = 0;
    for (const code of new Set([...held, ...tapped])) {
      dx += MOVE_KEYS[code][0];
      dy += MOVE_KEYS[code][1];
    }
    const intents = dx !== 0 || dy !== 0 ? [createMoveIntent(dx, dy)] : [];
    for (const code of actions) intents.push(ACTION_KEYS[code]());
    tapped.clear();
    actions = [];
    return intents;
  }

  /** Forget everything: on pause, restart, restore, import, lost focus and hidden page. */
  function clear() {
    held.clear();
    tapped.clear();
    actions = [];
  }

  /** @param {Window} win */
  function attach(win) {
    win.addEventListener("keydown", handleKeyDown);
    win.addEventListener("keyup", handleKeyUp);
    win.addEventListener("blur", clear);
    win.document.addEventListener("visibilitychange", clear);
  }

  return Object.freeze({ handleKeyDown, handleKeyUp, takeIntents, clear, attach });
}

function isTextField(target) {
  return TEXT_FIELDS.has(target?.tagName) || target?.isContentEditable === true;
}
