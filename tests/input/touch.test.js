import test from "node:test";
import assert from "node:assert/strict";
import { TOUCH_ACTION, createTouchInput } from "../../game/input/touch.js";

function make(active = true) {
  const box = { active };
  return { box, touch: createTouchInput({ isActive: () => box.active }) };
}

test("the stick gives a full-speed direction while held, and stops when let go", () => {
  const { touch } = make();
  touch.startStick();
  assert.deepEqual(touch.takeIntents(), [], "a touch alone does not move");
  touch.moveStick(0.3, 0.4);
  const [move] = touch.takeIntents();
  assert.equal(move.type, "move");
  assert.ok(Math.abs(move.dx - 0.6) < 1e-9 && Math.abs(move.dy - 0.8) < 1e-9);
  assert.equal(touch.takeIntents().length, 1, "still held");
  touch.moveStick(0.1, -0.1);
  assert.deepEqual(touch.takeIntents(), [], "back in the dead zone");
  touch.moveStick(1, 0);
  touch.endStick();
  assert.deepEqual(touch.takeIntents(), []);
});

test("each press acts once", () => {
  const { touch } = make();
  for (const [action, type] of [[TOUCH_ACTION.INTERACT, "interact"], [TOUCH_ACTION.ADVANCE, "advance_dialogue"], [TOUCH_ACTION.ATTACK, "attack"], [TOUCH_ACTION.SKILL, "skill"]]) {
    touch.press(action);
    assert.deepEqual(touch.takeIntents(), [{ type }]);
    assert.deepEqual(touch.takeIntents(), []);
  }
});

test("after clear a thumb still on the stick does not move the character until it touches again", () => {
  const { touch } = make();
  touch.startStick();
  touch.moveStick(1, 0);
  touch.press(TOUCH_ACTION.ATTACK);
  touch.clear();
  touch.moveStick(1, 0);
  assert.deepEqual(touch.takeIntents(), []);
  touch.startStick();
  touch.moveStick(1, 0);
  assert.equal(touch.takeIntents().length, 1);
});

test("nothing is taken while the game is not running in manual mode", () => {
  const { box, touch } = make(false);
  touch.startStick();
  touch.moveStick(1, 0);
  touch.press(TOUCH_ACTION.INTERACT);
  box.active = true;
  assert.deepEqual(touch.takeIntents(), []);
});
