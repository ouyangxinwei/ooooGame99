import test from "node:test";
import assert from "node:assert/strict";
import {
  configureLogging,
  createLogger,
  exportLogs,
  getRecentLogs,
  resetLogs,
} from "../../game/core/logger.js";

test.beforeEach(() => resetLogs());

test("entries carry the standard fields", () => {
  configureLogging({ now: () => "2026-12-20T00:00:00.000Z" });
  const log = createLogger("rules/step");
  log.warn("save.import.failed", { areaId: "CH01-A01" }, new Error("bad file"));
  const [entry] = getRecentLogs(1);
  assert.equal(entry.time, "2026-12-20T00:00:00.000Z");
  assert.equal(entry.level, "WARN");
  assert.equal(entry.module, "rules/step");
  assert.equal(entry.event, "save.import.failed");
  assert.deepEqual(entry.context, { areaId: "CH01-A01" });
  assert.equal(entry.error.message, "bad file");
  assert.ok(Object.isFrozen(entry));
});

test("without configuration entries are buffered with a null time and no output", () => {
  createLogger("m").info("a.b", {});
  assert.equal(getRecentLogs(1)[0].time, null);
});

test("ring buffer keeps only the newest entries up to capacity", () => {
  configureLogging({ capacity: 3 });
  const log = createLogger("m");
  for (let i = 0; i < 5; i += 1) log.info("tick.logged", { i });
  const entries = getRecentLogs(10);
  assert.deepEqual(entries.map((e) => e.context.i), [2, 3, 4]);
});

test("default capacity is 500", () => {
  const log = createLogger("m");
  for (let i = 0; i < 520; i += 1) log.info("tick.logged", { i });
  assert.equal(getRecentLogs(1000).length, 500);
});

test("sink receives only entries at or above the configured level", () => {
  const seen = [];
  configureLogging({ level: "INFO", sink: (entry) => seen.push(entry.level) });
  const log = createLogger("m");
  log.debug("a.debug");
  log.info("a.info");
  log.error("a.error", {}, new Error("x"));
  assert.deepEqual(seen, ["INFO", "ERROR"]);
  assert.equal(getRecentLogs(10).length, 3, "the buffer still keeps DEBUG entries");
});

test("exportLogs returns JSON and resetLogs clears the buffer", () => {
  createLogger("m").info("a.b", { x: 1 });
  assert.equal(JSON.parse(exportLogs())[0].event, "a.b");
  resetLogs();
  assert.equal(getRecentLogs(10).length, 0);
});

test("unknown level is rejected", () => {
  assert.throws(() => configureLogging({ level: "TRACE" }), TypeError);
});
