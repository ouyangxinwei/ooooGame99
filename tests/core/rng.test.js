import test from "node:test";
import assert from "node:assert/strict";
import { createRngState, nextRandom } from "../../game/core/rng.js";

function sequence(seed, count) {
  let rng = createRngState(seed);
  const values = [];
  for (let i = 0; i < count; i += 1) {
    const result = nextRandom(rng);
    values.push(result.value);
    rng = result.rng;
  }
  return values;
}

test("same seed gives the same sequence", () => {
  assert.deepEqual(sequence(42, 20), sequence(42, 20));
});

test("different seeds give different sequences", () => {
  assert.notDeepEqual(sequence(1, 5), sequence(2, 5));
});

test("values are in [0, 1) and the input state is not mutated", () => {
  const rng = Object.freeze(createRngState(7));
  const { value, rng: next } = nextRandom(rng);
  assert.ok(value >= 0 && value < 1);
  assert.notEqual(next.state, rng.state);
  assert.equal(next.seed, 7);
});

test("non-integer seeds are rejected", () => {
  assert.throws(() => createRngState(1.5), TypeError);
});
