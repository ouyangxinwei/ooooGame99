import test from "node:test";
import assert from "node:assert/strict";
import { deepFreeze } from "../../game/core/freeze.js";
import { planAutopilot } from "../../game/input/autopilot.js";
import { AUTOPILOT_PHASE, STUCK_REASON } from "../../game/rules/constants.js";
import { INTENT_TYPE } from "../../game/rules/intents.js";
import { createInitialState } from "../../game/rules/state.js";
import { stepGame } from "../../game/rules/step.js";
import { loadGameData } from "../fixtures/game-data.js";

const data = loadGameData();
const { dialogueReadSteps, dialogueStuckSteps, stallStepLimit } = data.config.autopilot;

/** A state on the interact step, standing at the end of R01 next to Eve. */
function atInteractStep(changes = {}) {
  const s = createInitialState({ data, checkpointId: "CH01-CP01", seed: 1 });
  return deepFreeze({
    ...s,
    progress: { ...s.progress, enteredAreaId: "CH01-A01", ...changes.progress },
    player: { ...s.player, x: 512, y: 350, ...changes.player },
    flags: changes.flags ?? {},
    events: { "CH01-E001": { status: "completed" }, ...changes.events },
    autopilot: { ...s.autopilot, stepIndex: 1, routeId: null, phase: AUTOPILOT_PHASE.RUNNING, ...changes.autopilot },
  });
}

/** One full logic step: autopilot plan, then rules. */
function tick(state) {
  const plan = planAutopilot(state, data);
  const result = stepGame(state, plan, data);
  return { state: deepFreeze(result.state), intents: plan.intents, events: result.events };
}

const stepOf = (routeId) => data.autopilotPlans["CH01-A01-PLAN"].steps.findIndex((step) => step.routeId === routeId);

test("the interact step sends one interact and moves on only when the event really starts and completes", () => {
  let state = atInteractStep();
  const first = tick(state);
  assert.deepEqual(first.intents.map((i) => i.type), [INTENT_TYPE.INTERACT]);
  assert.equal(first.state.events["CH01-E002"].status, "in_progress", "rules started the event");
  state = first.state;
  assert.equal(state.autopilot.stepIndex, 1, "still on the interact step while the dialogue runs");

  const advances = [];
  for (let i = 0; i < 3 * dialogueReadSteps + 10 && state.events["CH01-E002"].status !== "completed"; i += 1) {
    const result = tick(state);
    if (result.intents.some((x) => x.type === INTENT_TYPE.ADVANCE_DIALOGUE)) advances.push(i);
    assert.notEqual(result.state.autopilot.phase, AUTOPILOT_PHASE.STUCK, "a normal dialogue is never stuck");
    state = result.state;
  }
  assert.equal(state.events["CH01-E002"].status, "completed");
  // Every line, the last one included, stays for the full reading time before it is advanced.
  assert.deepEqual(advances, [dialogueReadSteps - 1, 2 * dialogueReadSteps - 1, 3 * dialogueReadSteps - 1]);
  assert.equal(state.autopilot.stepIndex, 1, "the next step is chosen by the next plan call");
  const next = tick(state);
  assert.equal(next.state.autopilot.stepIndex, stepOf("CH01-A01-R03"), "past the detours");
  assert.equal(next.state.autopilot.routeId, "CH01-A01-R03");
  assert.equal(next.state.autopilot.waitSteps, 0);
  assert.equal(next.state.autopilot.seenLineIndex, null);
});

test("a rejected interact makes the autopilot stuck with the reason and it never retries", () => {
  let state = atInteractStep({ player: { x: 440, y: 350 } });
  const first = tick(state);
  assert.deepEqual(first.intents.map((i) => i.type), [INTENT_TYPE.INTERACT]);
  state = first.state;
  const second = tick(state);
  assert.equal(second.state.autopilot.phase, AUTOPILOT_PHASE.STUCK);
  assert.match(second.state.autopilot.stuckReason, new RegExp(`^${STUCK_REASON.INTERACTION_REJECTED}:too_far`));
  assert.ok(second.events.some((e) => e.type === "autopilot.stuck" && e.level === "WARN"));
  for (let i = 0; i < 10; i += 1) assert.deepEqual(tick(second.state).intents, []);
});

test("a dialogue that does not advance is stuck only after the stuck limit", () => {
  // Simulate an advance that rules ignore by keeping the line fixed in the snapshot.
  let state = atInteractStep({
    events: { "CH01-E002": { status: "in_progress", dialogueId: "CH01-DLG-001", lineIndex: 0 } },
    autopilot: { actionSent: true },
  });
  let phase = null;
  let steps = 0;
  while (phase !== AUTOPILOT_PHASE.STUCK) {
    const plan = planAutopilot(state, data);
    steps += 1;
    phase = plan.autopilot.phase;
    state = deepFreeze({ ...state, autopilot: plan.autopilot });
    assert.ok(steps <= dialogueStuckSteps + 1);
  }
  assert.equal(steps, dialogueStuckSteps + 1);
  assert.equal(state.autopilot.stuckReason, STUCK_REASON.DIALOGUE_NOT_ADVANCING);
});

test("at the end of R02 with the exit closed, the autopilot waits, then reports the missing flag", () => {
  const s = createInitialState({ data, checkpointId: "CH01-CP01", seed: 1 });
  let state = deepFreeze({
    ...s,
    progress: { ...s.progress, enteredAreaId: "CH01-A01" },
    player: { ...s.player, x: 822, y: 20 },
    events: { "CH01-E001": { status: "completed" } },
    autopilot: { ...s.autopilot, stepIndex: stepOf("CH01-A01-R02"), routeId: "CH01-A01-R02", waypointIndex: 4, phase: AUTOPILOT_PHASE.RUNNING },
  });
  let steps = 0;
  while (state.autopilot.phase !== AUTOPILOT_PHASE.STUCK) {
    state = tick(state).state;
    steps += 1;
    assert.ok(steps <= stallStepLimit + 5, "never reported stuck");
  }
  assert.ok(steps > stallStepLimit);
  assert.equal(state.autopilot.stuckReason, `${STUCK_REASON.EXIT_BLOCKED}:flag_missing ch01_investigation_started`);
});
