import test from "node:test";
import assert from "node:assert/strict";
import { createController } from "../../game/app/controller.js";
import { getRecentLogs, createLogger, resetLogs } from "../../game/core/logger.js";
import { AUTOPILOT_PHASE, STEP_MS } from "../../game/rules/constants.js";
import { getCurrentTarget } from "../../game/rules/queries.js";
import { loadGameData, withExtraObstacles } from "../fixtures/game-data.js";

const MAX_FRAMES = 60 * 60; // one minute of logic at one step per frame

test.beforeEach(() => resetLogs());

function startController(data) {
  const controller = createController({
    data,
    checkpointId: "CH01-CP01",
    seed: data.config.defaultSeed,
    logger: createLogger("app/controller"),
  });
  controller.start();
  return controller;
}

function runUntil(controller, predicate) {
  for (let frame = 0; frame < MAX_FRAMES; frame += 1) {
    if (predicate(controller.getSnapshot().state)) return frame;
    controller.advance(STEP_MS);
  }
  return null;
}

test("autopilot walks the real map from the opening checkpoint to Eve, then moves on to the interact step", () => {
  const data = loadGameData();
  const controller = startController(data);
  const route = data.autopilotRoutes["CH01-A01-R01"];
  const area = data.areas["CH01-A01"];
  const half = data.config.playerHalfSize;
  let previous = controller.getSnapshot().state.player;
  const frames = runUntil(controller, (state) => {
    // Never teleports: each step moves at most one step length.
    const step = Math.hypot(state.player.x - previous.x, state.player.y - previous.y);
    assert.ok(step <= data.config.playerSpeed / 60 + 1e-9, `jumped ${step}`);
    for (const o of area.obstacles) {
      const overlaps = state.player.x + half > o.x && state.player.x - half < o.x + o.w
        && state.player.y + half > o.y && state.player.y - half < o.y + o.h;
      assert.equal(overlaps, false, `overlaps ${o.id}`);
    }
    previous = state.player;
    return state.autopilot.stepIndex === 1;
  });
  assert.notEqual(frames, null, "did not reach Eve within the step limit");

  const state = controller.getSnapshot().state;
  const last = route.waypoints.at(-1);
  assert.ok(Math.hypot(state.player.x - last.x, state.player.y - last.y) <= last.tolerance);

  const target = getCurrentTarget(state, data);
  const eve = area.markers.find((m) => m.id === "CH01-A01-NPC-EVE");
  assert.equal(target.kind, "npc");
  assert.deepEqual({ x: target.x, y: target.y }, { x: eve.x, y: eve.y }, "after the walk the target is Eve");

  const phases = getRecentLogs(500)
    .filter((e) => e.event === "autopilot.phase.changed")
    .map((e) => `${e.context.from}->${e.context.to}`);
  assert.deepEqual(phases, ["idle->running"]);
  assert.ok(getRecentLogs(500).some((e) => e.event === "area.entered" && e.context.areaId === "CH01-A01"));

  // From here on the player stands still: interact, then the dialogue.
  const before = controller.getSnapshot().state.player;
  for (let i = 0; i < 30; i += 1) controller.advance(STEP_MS);
  assert.deepEqual(controller.getSnapshot().state.player, { ...before, moving: false });
});

test("the same seed and number of steps give exactly the same final state", () => {
  const data = loadGameData();
  const runOnce = () => {
    const controller = startController(data);
    for (let i = 0; i < 300; i += 1) controller.advance(STEP_MS);
    return JSON.stringify(controller.getSnapshot().state);
  };
  assert.equal(runOnce(), runOnce());
});

test("a blocked main road makes the autopilot stuck, never crossing the wall or looping forever", () => {
  const wall = { id: "test-wall", kind: "house", x: 300, y: 0, w: 20, h: 540 };
  const data = withExtraObstacles("CH01-A01", [wall]);
  const controller = startController(data);
  const half = data.config.playerHalfSize;
  const frames = runUntil(controller, (state) => {
    assert.ok(state.player.x + half <= wall.x, "crossed the wall");
    return state.autopilot.phase === AUTOPILOT_PHASE.STUCK;
  });
  assert.notEqual(frames, null, "never reported stuck");

  const stuck = getRecentLogs(500).find((e) => e.event === "autopilot.stuck");
  assert.equal(stuck.level, "WARN");
  assert.equal(stuck.context.areaId, "CH01-A01");
  assert.equal(stuck.context.reason, "no_progress");
  assert.deepEqual(stuck.context.target, { x: 512, y: 350 });

  // Stuck is final for this run: no more movement and no repeated stuck logs.
  for (let i = 0; i < 120; i += 1) controller.advance(STEP_MS);
  assert.equal(getRecentLogs(500).filter((e) => e.event === "autopilot.stuck").length, 1);
});
