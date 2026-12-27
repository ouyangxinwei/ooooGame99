/**
 * Generate CASE-06 from the production geometry module.
 * Writes only to todoCommon/优先做/26-cross-engine-development/vectors/CASE-06/.
 */
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { rectsOverlap, growRect, segmentIntersectsRect } from "../game/rules/geometry.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const output = resolve(root, "todoCommon/优先做/26-cross-engine-development/vectors/CASE-06");
const sourceCommit = process.env.CROSS_ENGINE_SOURCE_COMMIT || process.env.GITHUB_SHA || "unresolved-local";
const baseRect = { x: 0, y: 0, w: 10, h: 10 };

const overlapCases = [
  ["G06A-01", {x:5,y:5,w:2,h:2}],
  ["G06A-02", {x:10,y:0,w:2,h:2}],
  ["G06A-03", {x:10,y:10,w:2,h:2}],
  ["G06A-04", {x:11,y:0,w:2,h:2}],
  ["G06A-05", {x:2,y:2,w:2,h:2}],
  ["G06A-06", {x:5,y:0,w:0,h:10}],
  ["G06A-07", {x:-2,y:2,w:4,h:4}],
  ["G06A-08", {x:0,y:0,w:-2,h:2}],
  ["G06A-09", {x:0,y:0,w:10,h:-2}],
].map(([id, b]) => ({ id, input: { a: baseRect, b }, expected: rectsOverlap(baseRect, b) }));

const growInput = { x: 10, y: 20, w: 30, h: 40 };
const growCases = [5, 0, -5, -15, -20, -25].map((by, index) => ({
  id: `G06B-${String(index + 1).padStart(2, "0")}`,
  input: { rect: growInput, by },
  expected: growRect(growInput, by),
}));

const segmentCases = [
  ["G06C-01", [-5,5], [15,5], baseRect],
  ["G06C-02", [-5,0], [15,0], baseRect],
  ["G06C-03", [-1,-1], [0,0], baseRect],
  ["G06C-04", [-5,-1], [15,-1], baseRect],
  ["G06C-05", [5,5], [5,5], baseRect],
  ["G06C-06", [0,5], [0,5], baseRect],
  ["G06C-07", [-1,5], [-1,5], baseRect],
  ["G06C-08", [5,-1], [5,11], baseRect],
  ["G06C-09", [10 + 1e-9,0], [10 + 1e-9,10], baseRect],
  ["G06C-10", [0,5], [10,5], {x:0,y:0,w:0,h:10}],
  ["G06C-11", [0,5], [10,5], {x:0,y:0,w:-2,h:10}],
  ["G06C-12", [5,0], [5,10], {x:0,y:0,w:10,h:-2}],
].map(([id, from, to, rect]) => {
  const a = { x: from[0], y: from[1] };
  const b = { x: to[0], y: to[1] };
  return { id, input: { a, b, rect }, expected: segmentIntersectsRect(a, b, rect) };
});

const payload = {
  vectorVersion: 1,
  caseId: "CASE-06",
  source: {
    repository: "ouyangxinwei/ooooGame99",
    sourceCommit,
    generator: "scripts/generate-cross-engine-geometry-vectors.mjs",
    productionModule: "game/rules/geometry.js",
  },
  groups: {
    rectsOverlap: overlapCases,
    growRect: growCases,
    segmentIntersectsRect: segmentCases,
  },
};
mkdirSync(output, { recursive: true });
const vectorText = `${JSON.stringify(payload)}\n`;
writeFileSync(resolve(output, "CASE-06.json"), vectorText, "utf8");
const digest = createHash("sha256").update(vectorText).digest("hex");
const counts = {
  rectsOverlap: overlapCases.length,
  growRect: growCases.length,
  segmentIntersectsRect: segmentCases.length,
  total: overlapCases.length + growCases.length + segmentCases.length,
};
const manifest = {
  vectorVersion: 1,
  caseId: "CASE-06",
  source: payload.source,
  files: { "CASE-06.json": digest },
  counts,
};
writeFileSync(resolve(output, "manifest.json"), `${JSON.stringify(manifest)}\n`, "utf8");
console.log(JSON.stringify({ sha256: digest, counts, sourceCommit }));
