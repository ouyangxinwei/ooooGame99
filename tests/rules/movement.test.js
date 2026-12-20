import test from "node:test";
import assert from "node:assert/strict";
import { facingFor, isBodyBlocked, moveBody } from "../../game/rules/movement.js";

const area = {
  width: 100,
  height: 100,
  obstacles: [{ x: 50, y: 0, w: 10, h: 100 }],
};
const options = { speed: 60, stepSeconds: 1 / 60, halfSize: 5, area };

test("moves by speed * step along the intent", () => {
  const result = moveBody({ x: 20, y: 20 }, { dx: 1, dy: 0 }, options);
  assert.equal(result.x, 21);
  assert.equal(result.y, 20);
  assert.equal(result.moved, true);
});

test("diagonal movement is normalized, not faster", () => {
  const result = moveBody({ x: 20, y: 20 }, { dx: 1, dy: 1 }, options);
  const travelled = Math.hypot(result.x - 20, result.y - 20);
  assert.ok(Math.abs(travelled - 1) < 1e-9);
});

test("area bounds block the body", () => {
  const result = moveBody({ x: 5, y: 50 }, { dx: -1, dy: 0 }, options);
  assert.equal(result.x, 5);
  assert.equal(result.moved, false);
});

test("obstacles block the body", () => {
  // Right edge at 45 + 5 = 50 touches the wall; one more step would overlap it.
  const result = moveBody({ x: 45, y: 50 }, { dx: 1, dy: 0 }, options);
  assert.equal(result.x, 45);
  assert.equal(isBodyBlocked(46, 50, 5, area), true);
});

test("the body slides along a wall on the free axis", () => {
  const result = moveBody({ x: 45, y: 50 }, { dx: 1, dy: 1 }, options);
  assert.equal(result.x, 45);
  assert.ok(result.y > 50);
});

test("zero intent does not move", () => {
  assert.equal(moveBody({ x: 20, y: 20 }, { dx: 0, dy: 0 }, options).moved, false);
});

test("facing follows the dominant axis and keeps the previous value at rest", () => {
  assert.equal(facingFor(1, 0.2, "north"), "east");
  assert.equal(facingFor(-0.1, -1, "east"), "north");
  assert.equal(facingFor(0, 0, "west"), "west");
});
