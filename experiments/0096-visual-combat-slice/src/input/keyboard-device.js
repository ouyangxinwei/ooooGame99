/**
 * @module input/keyboard-device
 * Responsibility: turn keyboard state into the slice's intents (move / attack / skill) once per logic
 *   step, and report run-control keys (restart) to the app through a callback.
 * Owns state: held keys and not-yet-consumed presses (device state, never game state).
 * Public API: createKeyboardDevice({ target, onRestart }) -> { collectIntents(), dispose() }
 * Depends on: none (browser keyboard events)
 *
 * Attack and skill are edge-triggered: one press gives exactly one intent, consumed by the next step.
 */

const MOVE_KEYS = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};
const ATTACK_KEYS = new Set(["KeyJ", "Space"]);
const SKILL_KEYS = new Set(["KeyK"]);
const RESTART_KEYS = new Set(["KeyR"]);

/**
 * @param {{ target: EventTarget, onRestart: () => void }} options
 */
export function createKeyboardDevice({ target, onRestart }) {
  const held = new Set();
  let attackPressed = false;
  let skillPressed = false;

  function onKeyDown(event) {
    const code = event.code;
    if (MOVE_KEYS[code] || ATTACK_KEYS.has(code) || SKILL_KEYS.has(code) || RESTART_KEYS.has(code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    if (MOVE_KEYS[code]) held.add(code);
    if (ATTACK_KEYS.has(code)) attackPressed = true;
    if (SKILL_KEYS.has(code)) skillPressed = true;
    if (RESTART_KEYS.has(code)) onRestart();
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onBlur() {
    held.clear();
  }

  target.addEventListener("keydown", onKeyDown);
  target.addEventListener("keyup", onKeyUp);
  target.addEventListener("blur", onBlur);

  return {
    /** @returns {Array<{type: string, dx?: number, dy?: number}>} Intents for one logic step. */
    collectIntents() {
      const intents = [];
      let dx = 0;
      let dy = 0;
      for (const code of held) {
        dx += MOVE_KEYS[code][0];
        dy += MOVE_KEYS[code][1];
      }
      dx = Math.sign(dx);
      dy = Math.sign(dy);
      if (attackPressed) intents.push({ type: "attack" });
      if (skillPressed) intents.push({ type: "skill" });
      intents.push({ type: "move", dx, dy });
      attackPressed = false;
      skillPressed = false;
      return intents;
    },
    dispose() {
      target.removeEventListener("keydown", onKeyDown);
      target.removeEventListener("keyup", onKeyUp);
      target.removeEventListener("blur", onBlur);
    },
  };
}
