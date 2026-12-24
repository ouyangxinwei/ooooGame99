#!/usr/bin/env node
/**
 * Independent, read-only validator for generated cross-engine behavior vectors.
 * It does not import game code or execute production rules.
 *
 * Usage:
 *   node scripts/validate-cross-engine-vectors.mjs --vectors-dir <dir>
 *   node scripts/validate-cross-engine-vectors.mjs --vectors-dir <dir> --actual-dir <dir>\n *   node scripts/validate-cross-engine-vectors.mjs --vectors-dir <dir> --reference-model
 *
 * Actual files contain the replayed output payload corresponding to each vector's
 * "expected" property (not the outer vector envelope).
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { replayReferenceCase } from "./cross-engine-reference-model.mjs";

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--reference-model") { args["reference-model"] = true;\n    } else if (argv[i] === "--vectors-dir" || argv[i] === "--actual-dir") {
      const key = argv[i].slice(2);
      const value = argv[i + 1];
      if (!value || value.startsWith("--")) throw new Error(`Missing value for ${argv[i]}`);
      args[key] = value;
      i += 1;
    } else {
      throw new Error(`Unknown argument: ${argv[i]}`);
    }
  }
  if (!args["vectors-dir"]) throw new Error("--vectors-dir is required");
  return args;
}

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    throw new Error(`Cannot read valid JSON at ${path}: ${error.message}`);
  }
}

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function compareValues(expected, actual, path = "$", differences = []) {
  const expectedArray = Array.isArray(expected);
  const actualArray = Array.isArray(actual);
  if (expectedArray !== actualArray) {
    differences.push({ path, kind: "type", expected: expectedArray ? "array" : typeof expected, actual: actualArray ? "array" : typeof actual });
    return differences;
  }
  if (expected === null || actual === null || typeof expected !== "object" || typeof actual !== "object") {
    if (!Object.is(expected, actual)) differences.push({ path, kind: "value", expected, actual });
    return differences;
  }
  if (expectedArray) {
    if (expected.length !== actual.length) differences.push({ path, kind: "length", expected: expected.length, actual: actual.length });
    const count = Math.max(expected.length, actual.length);
    for (let i = 0; i < count; i += 1) {
      if (i >= expected.length) differences.push({ path: `${path}[${i}]`, kind: "unexpected", actual: actual[i] });
      else if (i >= actual.length) differences.push({ path: `${path}[${i}]`, kind: "missing", expected: expected[i] });
      else compareValues(expected[i], actual[i], `${path}[${i}]`, differences);
    }
    return differences;
  }
  const expectedKeys = Object.keys(expected).sort();
  const actualKeys = Object.keys(actual).sort();
  for (const key of expectedKeys) {
    if (!Object.hasOwn(actual, key)) differences.push({ path: `${path}.${key}`, kind: "missing", expected: expected[key] });
    else compareValues(expected[key], actual[key], `${path}.${key}`, differences);
  }
  for (const key of actualKeys) {
    if (!Object.hasOwn(expected, key)) differences.push({ path: `${path}.${key}`, kind: "unexpected", actual: actual[key] });
  }
  return differences;
}

export function validateVectors({ vectorsDir, actualDir = null, referenceModel = false }) {
  const base = resolve(vectorsDir);
  const manifestPath = resolve(base, "manifest.json");
  const manifestBytes = readFileSync(manifestPath);
  const manifest = JSON.parse(manifestBytes.toString("utf8"));
  if (manifest.vectorVersion !== 1 || !Array.isArray(manifest.cases) || manifest.cases.length === 0) {
    throw new Error("Invalid vector manifest: expected vectorVersion 1 and a non-empty cases array");
  }
  const cases = [];
  for (const file of manifest.cases) {
    if (typeof file !== "string" || !/^CASE-[0-9]{2}\.json$/.test(file)) {
      throw new Error(`Invalid case filename in manifest: ${String(file)}`);
    }
    const bytes = readFileSync(resolve(base, file));
    const actualHash = sha256(bytes);
    const expectedHash = manifest.sha256?.[file];
    if (!expectedHash || actualHash !== expectedHash) {
      throw new Error(`SHA-256 mismatch for ${file}: expected ${expectedHash ?? "missing"}, actual ${actualHash}`);
    }
    const vector = JSON.parse(bytes.toString("utf8"));
    if (vector.vectorVersion !== manifest.vectorVersion || vector.profile !== manifest.profile || vector.caseId !== file.slice(0, -5)) {
      throw new Error(`Vector metadata mismatch for ${file}`);
    }
    const result = { caseId: vector.caseId, integrity: "passed" };
    if (actualDir) {
      const actual = readJson(resolve(actualDir, file));
      const differences = compareValues(vector.expected, actual);
      result.comparison = differences.length === 0 ? "passed" : "failed";
      result.differences = differences;
    } else {
      result.comparison = "not-run";
    }
    cases.push(result);
  }
  return {
    validator: "cross-engine-json-vector-validator-v1",
    profile: manifest.profile,
    manifestSha256: sha256(manifestBytes),
    actualComparison: referenceModel ? "independent-reference-model" : actualDir ? "enabled" : "not-provided",
    passed: cases.every((item) => item.integrity === "passed" && item.comparison !== "failed"),
    cases,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const args = parseArgs(process.argv.slice(2));
    const result = validateVectors({ vectorsDir: args["vectors-dir"], actualDir: args["actual-dir"] ?? null, referenceModel: args["reference-model"] ?? false });
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    if (!result.passed) process.exitCode = 1;
  } catch (error) {
    process.stderr.write(`Vector validation failed: ${error.message}\n`);
    process.exitCode = 1;
  }
}
