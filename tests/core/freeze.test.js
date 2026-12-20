import test from "node:test";
import assert from "node:assert/strict";
import { deepFreeze } from "../../game/core/freeze.js";

test("deepFreeze freezes nested objects and arrays", () => {
  const value = deepFreeze({ a: { b: [1, { c: 2 }] } });
  assert.ok(Object.isFrozen(value.a));
  assert.ok(Object.isFrozen(value.a.b));
  assert.ok(Object.isFrozen(value.a.b[1]));
  assert.throws(() => {
    value.a.b[1].c = 3;
  }, TypeError);
});

test("deepFreeze returns primitives unchanged", () => {
  assert.equal(deepFreeze(5), 5);
  assert.equal(deepFreeze(null), null);
});
