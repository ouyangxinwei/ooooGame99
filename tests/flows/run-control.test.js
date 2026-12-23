import test from "node:test";
import assert from "node:assert/strict";
import { createController } from "../../game/app/controller.js";
import { createGameSession } from "../../game/app/session.js";
import { deepFreeze } from "../../game/core/freeze.js";
import { createLogger, getRecentLogs, resetLogs } from "../../game/core/logger.js";
import { RUN_STATUS } from "../../game/core/run-status.js";
import { STEP_MS } from "../../game/rules/constants.js";
import { createInitialState } from "../../game/rules/state.js";
import { loadGameData, withChanges } from "../fixtures/game-data.js";

const data = loadGameData();

test.beforeEach(() => resetLogs());

function newController() {
  return createController({
    data,
    checkpointId: "CH01-CP01",
    seed: data.config.defaultSeed,
    logger: createLogger("app/controller"),
  });
}

function frames(controller, count, elapsed = STEP_MS) {
  for (let i = 0; i < count; i += 1) controller.advance(elapsed);
}

test("before start the character waits at the start point and no logic runs", () => {
  const controller = newController();
  const before = controller.getSnapshot().state;
  frames(controller, 60);
  assert.equal(controller.getSnapshot().runStatus, RUN_STATUS.NOT_STARTED);
  assert.equal(controller.getSnapshot().state, before);
});

test("pause stops logic whatever real time passes; resume matches an uninterrupted run", () => {
  const paused = newController();
  paused.start();
  frames(paused, 120);
  paused.pause();
  const atPause = paused.getSnapshot().state;
  frames(paused, 10, 60_000); // ten minutes of real time while paused
  assert.equal(paused.getSnapshot().state, atPause, "state changed while paused");
  assert.equal(paused.getSnapshot().runStatus, RUN_STATUS.PAUSED);
  paused.resume();
  frames(paused, 120);

  const straight = newController();
  straight.start();
  frames(straight, 240);

  assert.deepEqual(paused.getSnapshot().state, straight.getSnapshot().state);
});

test("after a long pause the first resumed frame does not replay paused time", () => {
  const controller = newController();
  controller.start();
  frames(controller, 30);
  controller.pause();
  frames(controller, 1, 600_000);
  controller.resume();
  const before = controller.getSnapshot().state.player;
  controller.advance(STEP_MS);
  const after = controller.getSnapshot().state.player;
  assert.ok(Math.hypot(after.x - before.x, after.y - before.y) <= data.config.playerSpeed / 60 + 1e-9);
});

test("resume discards time accumulated before the pause", () => {
  const controller = newController();
  controller.start();
  controller.advance(STEP_MS * 0.9); // not yet a full step
  const before = controller.getSnapshot().state;
  controller.pause();
  controller.resume();
  controller.advance(STEP_MS * 0.2); // would complete a step if the 0.9 had been kept
  assert.equal(controller.getSnapshot().state, before);
});

test("restart rebuilds exactly the opening state and keeps running", () => {
  const controller = newController();
  controller.start();
  frames(controller, 200);
  assert.equal(controller.restart(), true);
  const opening = deepFreeze(createInitialState({ data, checkpointId: "CH01-CP01", seed: data.config.defaultSeed }));
  assert.deepEqual(controller.getSnapshot().state, opening);
  assert.equal(controller.getSnapshot().runStatus, RUN_STATUS.RUNNING);
  assert.ok(getRecentLogs(50).some((e) => e.event === "game.restarted" && e.context.mode === "from_opening"));
});

test("snapshots are deep-frozen: nested changes throw", () => {
  const controller = newController();
  controller.start();
  frames(controller, 5);
  const { state } = controller.getSnapshot();
  assert.throws(() => {
    state.player.x = 0;
  }, TypeError);
  assert.throws(() => {
    state.autopilot.phase = "arrived";
  }, TypeError);
});

test("commands log the run-control flow", () => {
  const controller = newController();
  controller.start();
  controller.pause();
  controller.resume();
  const events = getRecentLogs(50).map((e) => e.event);
  assert.deepEqual(events, ["game.started", "game.paused", "game.resumed"]);
});

test("a long frame logs one WARN when dropping starts and one when it ends", () => {
  const controller = newController();
  controller.start();
  frames(controller, 3, 1000);
  frames(controller, 60, STEP_MS);
  const warnings = getRecentLogs(50).filter((e) => e.level === "WARN").map((e) => e.event);
  assert.deepEqual(warnings, ["loop.steps.dropped.started", "loop.steps.dropped.ended"]);
});

test("a device that is always a little too slow logs one WARN, not one every other frame", () => {
  const controller = newController();
  controller.start();
  frames(controller, 120, 95);
  const warnings = getRecentLogs(200).filter((e) => e.level === "WARN").map((e) => e.event);
  assert.deepEqual(warnings.filter((event) => event.startsWith("loop.")), ["loop.steps.dropped.started"]);
});

test("missing scene data fails startup with an ERROR log instead of throwing", () => {
  const broken = withChanges((copy) => {
    delete copy.areas["CH01-A01"];
  });
  const result = createGameSession({ data: broken, logger: createLogger("app/controller") });
  assert.equal(result.ok, false);
  const error = getRecentLogs(10).find((e) => e.level === "ERROR");
  assert.equal(error.event, "app.boot.failed");
  assert.equal(error.module, "app/session");
  assert.match(error.error.message, /CH01-A01/);
});

test("the real data starts a session", () => {
  const result = createGameSession({ data, logger: createLogger("app/controller") });
  assert.equal(result.ok, true);
});
