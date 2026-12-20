import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Fails fast when tests run on a Node major version other than the one
// declared in package.json engines.node (single source of truth, D-002).
test("Node major version matches package.json engines.node", () => {
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  const expectedMajor = Number(String(pkg.engines.node).split(".")[0]);
  const actualMajor = Number(process.versions.node.split(".")[0]);
  assert.ok(Number.isInteger(expectedMajor), `Cannot parse engines.node: ${pkg.engines.node}`);
  assert.equal(actualMajor, expectedMajor, `Expected Node ${expectedMajor}.x, got ${process.versions.node}`);
});
