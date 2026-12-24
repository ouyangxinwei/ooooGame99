import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { validateVectors } from "../../scripts/validate-cross-engine-vectors.mjs";

function fixture(t, expected, actual = null) {
  const root = mkdtempSync(join(tmpdir(), "cross-engine-vectors-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const vectorsDir = join(root, "vectors");
  const actualDir = join(root, "actual");
  mkdirSync(vectorsDir);
  if (actual) mkdirSync(actualDir);
  const vector = {
    vectorVersion: 1,
    profile: "TEST-PROFILE",
    caseId: "CASE-01",
    source: { repository: "test/repo" },
    input: {},
    expected,
    assertions: [],
  };
  const bytes = Buffer.from(`${JSON.stringify(vector, null, 2)}\n`);
  writeFileSync(join(vectorsDir, "CASE-01.json"), bytes);
  writeFileSync(join(vectorsDir, "manifest.json"), `${JSON.stringify({
    vectorVersion: 1,
    profile: "TEST-PROFILE",
    cases: ["CASE-01.json"],
    sha256: { "CASE-01.json": createHash("sha256").update(bytes).digest("hex") },
  }, null, 2)}\n`);
  if (actual) writeFileSync(join(actualDir, "CASE-01.json"), `${JSON.stringify(actual, null, 2)}\n`);
  return { vectorsDir, actualDir };
}

test("validates manifest checksum and vector metadata without an actual replay", (t) => {
  const dirs = fixture(t, { state: { x: 2 }, events: [] });
  const result = validateVectors({ vectorsDir: dirs.vectorsDir });
  assert.equal(result.passed, true);
  assert.equal(result.cases[0].integrity, "passed");
  assert.equal(result.cases[0].comparison, "not-run");
});

test("compares replay output while ignoring object key order", (t) => {
  const dirs = fixture(t, { state: { x: 2, y: 3 }, events: [] }, { events: [], state: { y: 3, x: 2 } });
  const result = validateVectors({ vectorsDir: dirs.vectorsDir, actualDir: dirs.actualDir });
  assert.equal(result.passed, true);
  assert.equal(result.cases[0].comparison, "passed");
});

test("reports precise JSON paths and preserves array order", (t) => {
  const dirs = fixture(t, { state: { x: 2 }, events: ["entered", "completed"] }, { state: { x: 4 }, events: ["completed", "entered"] });
  const result = validateVectors({ vectorsDir: dirs.vectorsDir, actualDir: dirs.actualDir });
  assert.equal(result.passed, false);
  assert.deepEqual(result.cases[0].differences.map((item) => item.path), ["$.events[0]", "$.events[1]", "$.state.x"]);
});

test("rejects a modified vector whose manifest checksum no longer matches", (t) => {
  const dirs = fixture(t, { state: { x: 2 } });
  writeFileSync(join(dirs.vectorsDir, "CASE-01.json"), "{}\n");
  assert.throws(() => validateVectors({ vectorsDir: dirs.vectorsDir }), /SHA-256 mismatch/);
});
