/**
 * @module input/gamepad-device
 * Responsibility: turn a gamepad with the standard layout into the same intents as the keyboard, and into
 *   commands for the windows (0170, UI design section 10).
 * Owns state: which buttons were down at the last poll, the stick's direction, waiting presses.
 * Public API: createGamepadInput({ getPads, isActive, isTalking, isFighting, commands, onUsed }) -> { poll(), takeIntents(), clear() }
 * Depends on: rules/intents
 *
 * The browser gives gamepads only when asked: app/ calls poll() once a frame. A press counts once.
 */
import { createAdvanceDialogueIntent, createAttackIntent, createCarriedSkillIntent, createInteractIntent, createMoveIntent, createPerceiveIntent, createSkillIntent, createUseItemIntent } from "../rules/intents.js";

const BUTTON = Object.freeze({ A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, VIEW: 8, MENU: 9, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 });
const DEAD_ZONE = 0.3;
// How far the stick must go to move the focus in a window.
const FOCUS_ZONE = 0.6;
const ACTIONS = Object.freeze({
  [BUTTON.X]: createAttackIntent,
  [BUTTON.Y]: createSkillIntent,
  [BUTTON.LB]: () => createUseItemIntent(),
});

/**
 * @param {{ getPads: () => (object|null)[], isActive: () => boolean, isTalking: () => boolean, isFighting: () => boolean,
 *   commands: { isWindowOpen(): boolean, focus(step: number): void, press(): void, back(): void,
 *     togglePause(): void, toggleBag(): void, toggleMap(): void }, onUsed: () => void }} options
 */
export function createGamepadInput({ getPads, isActive, isTalking, isFighting, commands, onUsed }) {
  let down = new Set();
  let direction = null;
  let focusStep = 0;
  let actions = [];
  // Buttons and stick held since clear() count only after they were let go.
  let ignored = false;

  function poll() {
    const pads = [...getPads()].filter((item) => item?.connected && item.mapping === "standard");
    // The one in the player's hands, when several are connected.
    const pad = pads.find(isUsed) ?? pads[0];
    if (!pad) {
      down = new Set();
      direction = null;
      return;
    }
    const now = new Set(Object.values(BUTTON).filter((index) => pad.buttons[index]?.pressed));
    const pressed = [...now].filter((index) => !down.has(index));
    down = now;
    const stick = readDirection(pad, now);
    if (pressed.length > 0 || stick) onUsed();
    if (ignored && !stick) ignored = false;
    direction = ignored || !isActive() ? null : stick;
    for (const index of pressed) handlePress(index);
    if (commands.isWindowOpen()) moveFocus(stick, pressed);
    // A stick already pushed when a window opens must not move the focus in it.
    else focusStep = readPush(stick);
  }

  function handlePress(index) {
    if (index === BUTTON.MENU) return commands.togglePause();
    if (index === BUTTON.VIEW) return commands.toggleMap();
    if (commands.isWindowOpen()) {
      if (index === BUTTON.A) commands.press();
      else if (index === BUTTON.B) commands.back();
      return undefined;
    }
    if (index === BUTTON.RB) return commands.toggleBag();
    if (!isActive()) return undefined;
    if (index === BUTTON.A) actions.push(isTalking() ? createAdvanceDialogueIntent : createInteractIntent);
    // Perceiving is not possible in a fight, so the button is free there (0152).
    else if (index === BUTTON.B) actions.push(isFighting() ? createCarriedSkillIntent : createPerceiveIntent);
    else if (ACTIONS[index]) actions.push(ACTIONS[index]);
    return undefined;
  }

  /** One step for each push of the stick or the cross. */
  function moveFocus(stick, pressed) {
    const cross = pressed.includes(BUTTON.DOWN) || pressed.includes(BUTTON.RIGHT) ? 1 : pressed.includes(BUTTON.UP) || pressed.includes(BUTTON.LEFT) ? -1 : 0;
    const pushed = readPush(stick);
    if (cross !== 0) commands.focus(cross);
    else if (pushed !== 0 && focusStep === 0) commands.focus(pushed);
    focusStep = pushed;
  }

  function takeIntents() {
    const intents = direction ? [createMoveIntent(direction.dx, direction.dy)] : [];
    for (const create of actions) intents.push(create());
    actions = [];
    return intents;
  }

  function clear() {
    direction = null;
    actions = [];
    ignored = true;
  }

  return Object.freeze({ poll, takeIntents, clear });
}

/** @returns {number} 1 down or right, -1 up or left, 0 not far enough. */
function readPush(stick) {
  if (!stick || stick.length < FOCUS_ZONE) return 0;
  return Math.sign(Math.abs(stick.dy) >= Math.abs(stick.dx) ? stick.dy : stick.dx);
}

function isUsed(pad) {
  return pad.buttons.some((button) => button.pressed) || Math.hypot(pad.axes[0] ?? 0, pad.axes[1] ?? 0) > DEAD_ZONE;
}

/** @returns {{ dx: number, dy: number, length: number }|null} A direction of length 1 and how far it was pushed. */
function readDirection(pad, down) {
  let dx = (down.has(BUTTON.RIGHT) ? 1 : 0) - (down.has(BUTTON.LEFT) ? 1 : 0);
  let dy = (down.has(BUTTON.DOWN) ? 1 : 0) - (down.has(BUTTON.UP) ? 1 : 0);
  if (dx === 0 && dy === 0) [dx, dy] = [pad.axes[0] ?? 0, pad.axes[1] ?? 0];
  const length = Math.hypot(dx, dy);
  return length > DEAD_ZONE ? { dx: dx / length, dy: dy / length, length } : null;
}
