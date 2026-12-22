/**
 * @module input/touch
 * Responsibility: turn the on-screen stick and buttons (ui/touch-controls) into the intents of each logic
 *   step (0125), under the same rules as input/keyboard: move while the stick is held, act once per press.
 * Owns state: the stick direction and presses not yet taken (interface state only, never saved).
 * Public API: createTouchInput({ isActive }) ->
 *   { startStick(), moveStick(dx, dy), endStick(), press(action), takeIntents(), clear() }, TOUCH_ACTION
 * Depends on: rules/intents
 *
 * The stick sets only the direction: beyond its dead zone the character walks at full speed, like with keys.
 */
import { createAdvanceDialogueIntent, createAttackIntent, createCarriedSkillIntent, createInteractIntent, createMoveIntent, createPerceiveIntent, createSkillIntent, createUseItemIntent } from "../rules/intents.js";

export const TOUCH_ACTION = Object.freeze({ INTERACT: "interact", ADVANCE: "advance", ATTACK: "attack", SKILL: "skill", CARRIED_SKILL: "carried_skill", USE_ITEM: "use_item", PERCEIVE: "perceive" });

const CREATE_INTENT = Object.freeze({
  [TOUCH_ACTION.INTERACT]: createInteractIntent,
  [TOUCH_ACTION.ADVANCE]: createAdvanceDialogueIntent,
  [TOUCH_ACTION.ATTACK]: createAttackIntent,
  [TOUCH_ACTION.SKILL]: createSkillIntent,
  [TOUCH_ACTION.CARRIED_SKILL]: createCarriedSkillIntent,
  [TOUCH_ACTION.PERCEIVE]: createPerceiveIntent,
  [TOUCH_ACTION.USE_ITEM]: () => createUseItemIntent(),
});
// Fraction of the stick radius within which a resting thumb does not move the character.
const DEAD_ZONE = 0.25;

/** @param {{ isActive: () => boolean }} options Whether the game takes character input now. */
export function createTouchInput({ isActive }) {
  let held = false;
  let direction = null;
  let actions = [];

  function startStick() {
    held = isActive();
    direction = null;
  }

  /**
   * @param {number} dx Thumb offset from the stick centre, in stick radii.
   * @param {number} dy
   */
  function moveStick(dx, dy) {
    // After clear() the stick needs a new touch, so nothing moves by itself after a pause or restart.
    if (!held) return;
    const length = Math.hypot(dx, dy);
    direction = length > DEAD_ZONE ? { dx: dx / length, dy: dy / length } : null;
  }

  function endStick() {
    held = false;
    direction = null;
  }

  /** @param {string} action One of TOUCH_ACTION. */
  function press(action) {
    if (isActive()) actions.push(action);
  }

  /** @returns {object[]} The intents of one logic step; each press is returned once. */
  function takeIntents() {
    const intents = direction ? [createMoveIntent(direction.dx, direction.dy)] : [];
    for (const action of actions) intents.push(CREATE_INTENT[action]());
    actions = [];
    return intents;
  }

  function clear() {
    endStick();
    actions = [];
  }

  return Object.freeze({ startStick, moveStick, endStick, press, takeIntents, clear });
}
