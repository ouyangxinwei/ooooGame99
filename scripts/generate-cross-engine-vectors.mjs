/**
 * Generate deterministic cross-engine behavior vectors from the current game implementation.
 * This script is read-only with respect to game source and fixtures. It writes only under
 * todoCommon/26-cross-engine-development/vectors/.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { deepFreeze } from "../game/core/freeze.js";
import { createRngState, nextRandom } from "../game/core/rng.js";
import { STEP_MS } from "../game/rules/constants.js";
import { createMoveIntent } from "../game/rules/intents.js";
import { createInitialState } from "../game/rules/state.js";
import { stepGame } from "../game/rules/step.js";
import { createStepScheduler } from "../game/app/step-scheduler.js";
import {
  deserializeSave,
  parseSaveText,
  readSaveText,
  saveToText,
  serializeSave,
} from "../game/save/save-codec.js";
import { SAVE_ERROR } from "../game/save/save-errors.js";
import { loadGameData } from "../tests/fixtures/game-data.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PROFILE = "CH01-BASELINE-2026-12-24";
const OUTPUT_DIR = resolve(ROOT, "todoCommon/26-cross-engine-development/vectors", PROFILE);
const SOURCE_COMMIT = process.env.GITHUB_SHA || process.env.CROSS_ENGINE_SOURCE_COMMIT || "unresolved-local";
const data = loadGameData();
mkdirSync(OUTPUT_DIR, { recursive: true });

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, canonicalize(value[key])]));
  }
  if (typeof value === "number" && !Number.isFinite(value)) {
    throw new TypeError("Non-finite numbers are not valid behavior-vector values");
  }
  if (value === undefined || typeof value === "function" || typeof value === "bigint") {
    throw new TypeError(`Unsupported behavior-vector value: ${typeof value}`);
  }
  return value;
}

function writeJson(path, value) {
  const text = `${JSON.stringify(canonicalize(value), null, 2)}\n`;
  writeFileSync(path, text, "utf8");
  return createHash("sha256").update(text).digest("hex");
}

function vector(caseId, input, expected, assertions) {
  return {
    vectorVersion: 1,
    profile: PROFILE,
    caseId,
    source: {
      repository: "ouyangxinwei/ooooGame99",
      sourceCommit: SOURCE_COMMIT,
      generator: "scripts/generate-cross-engine-vectors.mjs",
      nodeVersion: process.version,
    },
    input,
    expected,
    assertions,
  };
}

function initialState() {
  return deepFreeze(createInitialState({ data, checkpointId: "CH01-CP01", seed: 1 }));
}

// CASE-01: one move and two ordered moves, including a full before/after snapshot.
{
  const state = initialState();
  const before = structuredClone(state);
  const single = stepGame(state, {
    intents: [createMoveIntent(1, 0)],
    autopilot: state.autopilot,
  }, data);
  const orderedState = initialState();
  const orderedBefore = structuredClone(orderedState);
  const ordered = stepGame(orderedState, {
    intents: [createMoveIntent(1, 0), createMoveIntent(1, 0)],
    autopilot: orderedState.autopilot,
  }, data);
  const hash = writeJson(resolve(OUTPUT_DIR, "CASE-01.json"), vector(
    "CASE-01",
    {
      checkpointId: "CH01-CP01",
      seed: 1,
      singleIntent: [{ type: "move", dx: 1, dy: 0 }],
      orderedIntents: [{ type: "move", dx: 1, dy: 0 }, { type: "move", dx: 1, dy: 0 }],
      movementProfile: {
        player: { x: state.player.x, y: state.player.y, facing: state.player.facing },
        speed: data.config.playerSpeed,
        stepSeconds: 1 / 60,
        halfSize: data.config.playerHalfSize,
        area: {
          width: data.areas[state.progress.areaId].width,
          height: data.areas[state.progress.areaId].height,
          obstacles: data.areas[state.progress.areaId].obstacles,
        },
        flags: state.flags,
      },
    },
    {
      single: {
        inputStateBefore: before,
        inputStateAfter: state,
        nextState: single.state,
        events: single.events,
      },
      ordered: {
        inputStateBefore: orderedBefore,
        inputStateAfter: orderedState,
        nextState: ordered.state,
        events: ordered.events,
      },
    },
    [
      "input state remains unchanged",
      "single move advances the player",
      "intent array order is preserved",
      "state and ordered events are emitted as plain JSON data",
    ],
  ));
  console.log(`CASE-01 ${hash}`);
}

// CASE-02: first entry emits the opening events once; the following step emits none.
{
  const state = initialState();
  const first = stepGame(state, { intents: [], autopilot: state.autopilot }, data);
  const secondInput = deepFreeze(first.state);
  const second = stepGame(secondInput, { intents: [], autopilot: secondInput.autopilot }, data);
  const hash = writeJson(resolve(OUTPUT_DIR, "CASE-02.json"), vector(
    "CASE-02",
    {
      checkpointId: "CH01-CP01",
      seed: 1,
      areaId: state.progress.areaId,
      intentsPerStep: [[], []],
      areaEnterEvents: Object.values(data.events)
        .filter((event) => event.kind === "area_enter" && event.areaId === state.progress.areaId)
        .map((event) => event.id),
    },
    {
      first: { state: first.state, events: first.events },
      second: { state: second.state, events: second.events },
    },
    [
      "first step reports area.entered before event.completed",
      "opening event CH01-E001 is completed",
      "second step emits no duplicate events",
    ],
  ));
  console.log(`CASE-02 ${hash}`);
}

// CASE-03: capture every Mulberry32 output and intermediate state.
{
  let rng = createRngState(42);
  const sequence = [];
  for (let index = 0; index < 20; index += 1) {
    const result = nextRandom(rng);
    sequence.push({ index, value: result.value, rng: result.rng });
    rng = result.rng;
  }
  const seed7 = createRngState(7);
  const oneFrom7 = nextRandom(seed7);
  const hash = writeJson(resolve(OUTPUT_DIR, "CASE-03.json"), vector(
    "CASE-03",
    { sequences: [{ seed: 42, count: 20 }, { seed: 7, count: 1 }], rejectedSeed: 1.5 },
    {
      seed42: { initial: createRngState(42), sequence, final: rng },
      seed7: { initial: seed7, result: oneFrom7 },
      rejectedSeed: (() => {
        try {
          createRngState(1.5);
          return { accepted: true };
        } catch (error) {
          return { accepted: false, errorName: error.name, message: error.message };
        }
      })(),
    },
    [
      "all intermediate RNG states are captured",
      "every generated value is in [0, 1)",
      "input RNG state is not mutated",
      "non-integer seeds are rejected",
    ],
  ));
  console.log(`CASE-03 ${hash}`);
}

// CASE-04: capture scheduler traces, including the full 600-step fixed-delta sequence.
{
  function trace(stepMs, maxStepsPerFrame, actions) {
    const scheduler = createStepScheduler({ stepMs, maxStepsPerFrame });
    return actions.map((action, index) => {
      if (action.type === "reset") {
        scheduler.reset();
        return { index, operation: "reset" };
      }
      return {
        index,
        operation: "advance",
        elapsedMs: action.elapsedMs,
        result: scheduler.advance(action.elapsedMs),
      };
    });
  }
  const fixed600 = createStepScheduler({ stepMs: STEP_MS, maxStepsPerFrame: 5 });
  const fixed600Results = Array.from({ length: 600 }, (_, index) => ({
    index,
    result: fixed600.advance(STEP_MS),
  }));
  const hash = writeJson(resolve(OUTPUT_DIR, "CASE-04.json"), vector(
    "CASE-04",
    {
      partialAccumulation: { stepMs: 10, maxStepsPerFrame: 5, elapsed: [6, 6] },
      backlogDrop: { stepMs: 10, maxStepsPerFrame: 5, elapsed: [1000, 10] },
      reset: { stepMs: 10, maxStepsPerFrame: 5, actions: [9, "reset", 2] },
      fixedStep: { stepMs: STEP_MS, maxStepsPerFrame: 5, count: 600 },
    },
    {
      partialAccumulation: trace(10, 5, [{ type: "advance", elapsedMs: 6 }, { type: "advance", elapsedMs: 6 }]),
      backlogDrop: trace(10, 5, [{ type: "advance", elapsedMs: 1000 }, { type: "advance", elapsedMs: 10 }]),
      reset: trace(10, 5, [
        { type: "advance", elapsedMs: 9 },
        { type: "reset" },
        { type: "advance", elapsedMs: 2 },
      ]),
      fixedStep: fixed600Results,
    },
    [
      "partial elapsed time accumulates across frames",
      "backlog is capped and excess time is dropped",
      "reset clears accumulated time",
      "all 600 fixed-delta advances produce exactly one step",
    ],
  ));
  console.log(`CASE-04 ${hash}`);
}

// CASE-05: migrate both historical fixtures, round-trip current save, and capture a rejection code.
{
  const fixtureV1Text = readFileSync(resolve(ROOT, "tests/fixtures/saves/v1-ch01-cp02.json"), "utf8");
  const fixtureV2Text = readFileSync(resolve(ROOT, "tests/fixtures/saves/v2-ch01-cp02.json"), "utf8");
  const migratedV1 = readSaveText(fixtureV1Text, data);
  const migratedV2 = readSaveText(fixtureV2Text, data);
  const meta = { createdAt: "2026-12-20T00:00:00.000Z", gameVersion: "test" };
  const serialized = serializeSave(migratedV2.state, meta);
  const serializedText = saveToText(serialized);
  const parsed = parseSaveText(serializedText);
  const restored = deserializeSave(parsed, data);
  const roundTrip = readSaveText(serializedText, data);

  const invalid = structuredClone(migratedV2.save);
  invalid.state.rng.state = 1.5;
  let rejection;
  try {
    readSaveText(JSON.stringify(invalid), data);
    rejection = { rejected: false };
  } catch (error) {
    rejection = { rejected: true, errorName: error.name, code: error.code ?? null };
  }
  if (rejection.rejected !== true || rejection.code !== SAVE_ERROR.RNG_INVALID) {
    throw new Error(`CASE-05 expected ${SAVE_ERROR.RNG_INVALID}, got ${JSON.stringify(rejection)}`);
  }

  const hash = writeJson(resolve(OUTPUT_DIR, "CASE-05.json"), vector(
    "CASE-05",
    {
      fixtures: {
        v1: "tests/fixtures/saves/v1-ch01-cp02.json",
        v2: "tests/fixtures/saves/v2-ch01-cp02.json",
      },
      metadata: meta,
      invalidRngState: 1.5,
    },
    {
      v1: { save: migratedV1.save, state: migratedV1.state, migratedFrom: migratedV1.migratedFrom },
      v2: { save: migratedV2.save, state: migratedV2.state, migratedFrom: migratedV2.migratedFrom },
      roundTrip: {
        serialized: parsed,
        serializedText,
        restored,
        restoredIsIndependent: restored !== migratedV2.state,
        readBack: roundTrip,
      },
      invalidRng: rejection,
    },
    [
      "V1 fixture migrates to current schema and restores",
      "V2 fixture migrates to current schema and restores",
      "serialize-text-parse-deserialize preserves the state",
      "restored state is an independent object",
      "invalid RNG state is rejected with the stable SAVE_ERROR code",
    ],
  ));
  console.log(`CASE-05 ${hash}`);
}

const files = ["CASE-01.json", "CASE-02.json", "CASE-03.json", "CASE-04.json", "CASE-05.json"];
const checksums = Object.fromEntries(files.map((name) => [
  name,
  createHash("sha256").update(readFileSync(resolve(OUTPUT_DIR, name))).digest("hex"),
]));
const manifest = {
  vectorVersion: 1,
  profile: PROFILE,
  source: {
    repository: "ouyangxinwei/ooooGame99",
    sourceCommit: SOURCE_COMMIT,
    generator: "scripts/generate-cross-engine-vectors.mjs",
    nodeVersion: process.version,
  },
  cases: files,
  sha256: checksums,
};
mkdirSync(OUTPUT_DIR, { recursive: true });
writeJson(resolve(OUTPUT_DIR, "manifest.json"), manifest);
console.log(`Generated ${files.length} vectors in ${OUTPUT_DIR}`);
console.log(`Source commit: ${SOURCE_COMMIT}; Node: ${process.version}`);
