import test from "node:test";
import assert from "node:assert/strict";
import { createNpcFacing } from "../../game/render/npc-facing.js";

const eve = { id: "eve", x: 100, y: 100 };
const at = (dx, dy) => ({ x: 100 + dx, y: 100 + dy });

test("a person turns to whoever comes close, from every side, and back when they are gone", () => {
  const facing = createNpcFacing();
  assert.equal(facing.get(eve, at(-61, 0)), "south", "too far away");
  assert.equal(facing.get(eve, at(-60, 0)), "west");
  assert.equal(facing.get(eve, at(30, 0)), "east");
  assert.equal(facing.get(eve, at(0, -30)), "north");
  assert.equal(facing.get(eve, at(0, 30)), "south");
  assert.equal(facing.get(eve, at(70, 0)), "east", "still looking until clearly gone");
  assert.equal(facing.get(eve, at(71, 0)), "south");
  assert.equal(facing.get(eve, at(65, 0)), "south", "and not again before coming close");
});

test("near a diagonal they do not turn to and fro", () => {
  const facing = createNpcFacing();
  assert.equal(facing.get(eve, at(30, 20)), "east");
  assert.equal(facing.get(eve, at(30, 31)), "east");
  assert.equal(facing.get(eve, at(30, 29)), "east");
  assert.equal(facing.get(eve, at(30, 40)), "south");
  assert.equal(facing.get(eve, at(31, 30)), "south");
});

test("each person looks their own way", () => {
  const facing = createNpcFacing();
  const other = { id: "other", x: 160, y: 100 };
  const player = at(30, 0);
  assert.equal(facing.get(eve, player), "east");
  assert.equal(facing.get(other, player), "west");
});
