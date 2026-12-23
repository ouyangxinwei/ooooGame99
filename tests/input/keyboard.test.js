import test from "node:test";
import assert from "node:assert/strict";
import { createKeyboardInput } from "../../game/input/keyboard.js";

function make({ active = true } = {}) {
  const box = { active, toggles: 0 };
  const keyboard = createKeyboardInput({ isActive: () => box.active, onPauseToggle: () => { box.toggles += 1; return true; } });
  return { box, keyboard };
}

function key(code, extra = {}) {
  return { code, repeat: false, target: { tagName: "BODY" }, prevented: false, preventDefault() { this.prevented = true; }, ...extra };
}

const move = (dx, dy) => ({ type: "move", dx, dy });

test("W/A/S/D move while held and stop on keyup", () => {
  for (const [code, dx, dy] of [["KeyW", 0, -1], ["KeyA", -1, 0], ["KeyS", 0, 1], ["KeyD", 1, 0]]) {
    const { keyboard } = make();
    const down = key(code);
    keyboard.handleKeyDown(down);
    assert.ok(down.prevented);
    assert.deepEqual(keyboard.takeIntents(), [move(dx, dy)]);
    assert.deepEqual(keyboard.takeIntents(), [move(dx, dy)], "still held");
    keyboard.handleKeyUp(key(code));
    assert.deepEqual(keyboard.takeIntents(), []);
  }
});

test("two keys give a diagonal, opposite keys cancel out", () => {
  const { keyboard } = make();
  keyboard.handleKeyDown(key("KeyW"));
  keyboard.handleKeyDown(key("KeyD"));
  assert.deepEqual(keyboard.takeIntents(), [move(1, -1)]);
  keyboard.handleKeyDown(key("KeyA"));
  assert.deepEqual(keyboard.takeIntents(), [move(0, -1)]);
});

test("letters released while Cmd is held do not stay pressed, though macOS never reports it", () => {
  for (const code of ["MetaLeft", "MetaRight"]) {
    const { keyboard } = make();
    keyboard.handleKeyDown(key("KeyW"));
    keyboard.handleKeyDown(key(code, { metaKey: true }));
    assert.deepEqual(keyboard.takeIntents(), []);
    keyboard.handleKeyUp(key(code));
    assert.deepEqual(keyboard.takeIntents(), []);
    keyboard.handleKeyDown(key("KeyW"));
    assert.equal(keyboard.takeIntents().length, 1, "and the key works again");
  }
});

test("a tap shorter than one step moves exactly one step", () => {
  const { keyboard } = make();
  keyboard.handleKeyDown(key("KeyD"));
  keyboard.handleKeyUp(key("KeyD"));
  assert.deepEqual(keyboard.takeIntents(), [move(1, 0)]);
  assert.deepEqual(keyboard.takeIntents(), []);
});

test("E, Space and J act once per press, not on key repeat", () => {
  for (const [code, type] of [["KeyE", "interact"], ["Space", "advance_dialogue"], ["KeyJ", "attack"]]) {
    const { keyboard } = make();
    keyboard.handleKeyDown(key(code));
    keyboard.handleKeyDown(key(code, { repeat: true }));
    assert.deepEqual(keyboard.takeIntents(), [{ type }]);
    keyboard.handleKeyDown(key(code, { repeat: true }));
    assert.deepEqual(keyboard.takeIntents(), []);
  }
});

test("clear drops held keys and presses, and a repeat of the still held key does not bring them back", () => {
  const { keyboard } = make();
  keyboard.handleKeyDown(key("KeyD"));
  keyboard.handleKeyDown(key("KeyE"));
  keyboard.clear();
  keyboard.handleKeyDown(key("KeyD", { repeat: true }));
  assert.deepEqual(keyboard.takeIntents(), []);
});

test("lost focus and a hidden page clear the keys", () => {
  const { keyboard } = make();
  const listeners = {};
  const add = (type, fn) => { listeners[type] = fn; };
  keyboard.attach({ addEventListener: add, document: { addEventListener: add } });
  for (const type of ["blur", "visibilitychange"]) {
    listeners.keydown(key("KeyD"));
    listeners[type]();
    assert.deepEqual(keyboard.takeIntents(), [], type);
  }
});

test("while the game does not take keys nothing is captured, except Esc", () => {
  const { keyboard, box } = make({ active: false });
  for (const code of ["KeyW", "KeyE", "Space", "KeyJ"]) {
    const event = key(code);
    keyboard.handleKeyDown(event);
    assert.equal(event.prevented, false, code);
  }
  box.active = true;
  assert.deepEqual(keyboard.takeIntents(), []);
  keyboard.handleKeyDown(key("Escape"));
  keyboard.handleKeyDown(key("Escape", { repeat: true }));
  assert.equal(box.toggles, 1);
});

test("text fields, browser shortcuts and Space on a focused button keep their own meaning", () => {
  const { keyboard } = make();
  const events = [
    key("KeyW", { target: { tagName: "INPUT" } }),
    key("KeyS", { ctrlKey: true }),
    key("Space", { target: { tagName: "BUTTON" } }),
  ];
  for (const event of events) {
    keyboard.handleKeyDown(event);
    assert.equal(event.prevented, false);
  }
  assert.deepEqual(keyboard.takeIntents(), []);
});

test("B asks app/ for the bag, once per press, also while the game takes no character keys", () => {
  let asked = 0;
  const keyboard = createKeyboardInput({ isActive: () => false, onPauseToggle: () => false, onBagToggle: () => { asked += 1; return true; } });
  const down = key("KeyB");
  keyboard.handleKeyDown(down);
  keyboard.handleKeyDown(key("KeyB", { repeat: true }));
  assert.equal(asked, 1);
  assert.ok(down.prevented);
  assert.deepEqual(keyboard.takeIntents(), []);
});
