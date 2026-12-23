import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { checkLinks } from "../../scripts/check-links.js";
import { makeSave } from "../../scripts/make-save.js";

test("every link between the documents leads to a file", () => {
  const { count, broken } = checkLinks();
  assert.deepEqual(broken, []);
  assert.ok(count > 1000);
});

test("the link check finds a missing file and a wrong letter case, and leaves good links and websites alone", () => {
  const folder = mkdtempSync(join(tmpdir(), "links-"));
  try {
    mkdirSync(join(folder, "计划 a"));
    writeFileSync(join(folder, "计划 a", "B.md"), "[up](../README.md#x) [case](../readme.md) [gone](none.md)");
    writeFileSync(join(folder, "README.md"), "[a](计划%20a/B.md) [folder](计划%20a/) [self](#x) [web](https://example.com/none.md) [mail](mailto:a@example.com)");
    assert.deepEqual(checkLinks(pathToFileURL(`${folder}/`)), { count: 5, broken: ["计划 a/B.md: ../readme.md", "计划 a/B.md: none.md"] });
  } finally {
    rmSync(folder, { recursive: true });
  }
});

test("a save is made for a checkpoint of any chapter, and an unknown one is refused", () => {
  for (const id of ["CH01-CP02", "CH02-CP01", "CH03-CP04", "CH04-CP01"]) assert.equal(JSON.parse(makeSave(id)).checkpointId, id);
  assert.throws(() => makeSave("CH09-CP01"), /CH09-CP01/);
});
