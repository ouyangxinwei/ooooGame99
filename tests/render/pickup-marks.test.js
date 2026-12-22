// 0148: things that can be taken lie on the map until their event is completed.
import assert from "node:assert/strict";
import test from "node:test";
import { createPickupMarks, PICKUP_SHAPES } from "../../game/render/pickup-marks.js";
import { validateGameData } from "../../game/rules/data-check.js";
import { createInitialState } from "../../game/rules/state.js";
import { loadGameData, withChanges } from "../fixtures/game-data.js";

const data = loadGameData();
const A02 = data.areas["CH01-A02"];

function recordingContext() {
  const moves = [];
  const context = new Proxy({}, { get: (target, name) => (name in target ? target[name] : name === "translate" ? (x, y) => moves.push([x, y]) : () => {}), set: (target, name, value) => { target[name] = value; return true; } });
  return { context, moves };
}
/** Where things are drawn. */
function drawn(marks, state, now, area = A02) {
  const { context, moves } = recordingContext();
  marks.draw(context, area, state, now);
  return moves;
}
const withDone = (...eventIds) => {
  const state = createInitialState({ data, checkpointId: "CH01-CP03", seed: 1 });
  for (const id of eventIds) state.events[id] = { status: "completed" };
  return state;
};

test("each thing is there until its own event is completed, also in a save from before", () => {
  const [herb, pole] = A02.pickups;
  const marks = createPickupMarks();
  assert.deepEqual(drawn(marks, withDone(), 0), [[herb.x, herb.y], [pole.x, pole.y]]);
  const reading = withDone();
  reading.events["CH01-E011"] = { status: "in_progress" };
  assert.equal(drawn(marks, reading, 0).length, 2, "while its text is read it still lies there");
  assert.deepEqual(drawn(marks, withDone("CH01-E011"), 0), [[pole.x, pole.y]]);
  assert.deepEqual(drawn(marks, withDone("CH01-E011", "CH01-E013"), 0), []);
});

test("a thing seen to be taken rises and fades for a moment", () => {
  const [herb] = A02.pickups;
  const marks = createPickupMarks();
  marks.handleEvents([{ type: "event.completed", context: { eventId: "CH01-E011" } }], data, 1000);
  const state = withDone("CH01-E011", "CH01-E013");
  const [[x, y]] = drawn(marks, state, 1200);
  assert.ok(x === herb.x && y < herb.y);
  assert.deepEqual(drawn(marks, state, 1500), []);
});

test("every thing has a shape, and wrong pickup data is reported at startup", () => {
  for (const { pickups = [] } of Object.values(data.areas)) for (const { itemId } of pickups) assert.ok(PICKUP_SHAPES[itemId], itemId);
  for (const [change, message] of [
    [(c) => { c.areas["CH01-A02"].pickups[0].eventId = "CH01-E014"; }, "is not looked at in this area"],
    [(c) => { c.areas["CH01-A02"].pickups[0].itemId = "item.coin"; }, "does not give item.coin"],
    [(c) => { c.areas["CH01-A02"].pickups[0].x = 9999; }, "is outside the area"],
  ]) assert.throws(() => validateGameData(withChanges(change)), (e) => e.context.problems.some((p) => p.includes(message)), message);
});
