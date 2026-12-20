import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkServerVersion, compareVersion, parseVersionText } from "../../game/app/version-check.js";
import { GAME_VERSION } from "../../game/core/version.js";
import { createRecordingLogger } from "../fixtures/game-data.js";

const versionSource = readFileSync(new URL("../../game/core/version.js", import.meta.url), "utf8");

test("the real version file can be parsed and matches the loaded module", () => {
  assert.equal(parseVersionText(versionSource), GAME_VERSION);
  assert.deepEqual(compareVersion(GAME_VERSION, versionSource), { status: "ok", serverVersion: GAME_VERSION });
});

test("a different server version is a mismatch and is logged as WARN", async () => {
  const logger = createRecordingLogger();
  const fetchFn = async (url, options) => {
    assert.equal(options.cache, "no-store");
    return { ok: true, status: 200, text: async () => 'export const GAME_VERSION = "9.9.9";' };
  };
  const result = await checkServerVersion({ fetchFn, url: "./core/version.js", loadedVersion: "0.1.1", logger });
  assert.deepEqual(result, { status: "mismatch", serverVersion: "9.9.9" });
  assert.equal(logger.entries[0].level, "WARN");
  assert.equal(logger.entries[0].event, "version.mismatch");
});

test("a failed request is recoverable: unknown status and a WARN, never a rejection", async () => {
  const logger = createRecordingLogger();
  const fetchFn = async () => ({ ok: false, status: 404, text: async () => "" });
  const result = await checkServerVersion({ fetchFn, url: "x", loadedVersion: "0.1.1", logger });
  assert.deepEqual(result, { status: "unknown", serverVersion: null });
  assert.equal(logger.entries[0].event, "version.check.failed");
});
