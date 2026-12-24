/**
 * Engine-agnostic reference replay for the narrow deterministic contracts.
 * Deliberately does not import production game modules.
 */
const UINT32_RANGE = 0x1_0000_0000;
const RNG_INCREMENT = 0x6d2b79f5;
const SCHEDULER_EPSILON_MS = 1e-6;

function referenceRngState(seed) {
  if (!Number.isInteger(seed)) {
    return { accepted: false, errorName: "TypeError", message: `RNG seed must be an integer, got ${seed}` };
  }
  const normalized = seed >>> 0;
  return { accepted: true, state: { seed: normalized, state: normalized } };
}

function referenceNextRandom(rng) {
  const nextState = (rng.state + RNG_INCREMENT) >>> 0;
  let mixed = Math.imul(nextState ^ (nextState >>> 15), nextState | 1);
  mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
  const value = ((mixed ^ (mixed >>> 14)) >>> 0) / UINT32_RANGE;
  return { value, rng: { seed: rng.seed, state: nextState } };
}

function replayRng(input) {
  const sequences = {};
  for (const request of input.sequences) {
    const initialized = referenceRngState(request.seed);
    if (!initialized.accepted) throw new Error("Reference profile contains an invalid sequence seed");
    let rng = initialized.state;
    const initial = structuredClone(rng);
    const sequence = [];
    for (let index = 0; index < request.count; index += 1) {
      const next = referenceNextRandom(rng);
      sequence.push({ index, value: next.value, rng: next.rng });
      rng = next.rng;
    }
    sequences[request.seed] = { initial, sequence, final: rng };
  }
  const seed42 = sequences[42];
  const seed7 = sequences[7];
  if (!seed42 || !seed7) throw new Error("CASE-03 currently requires seed 42 and seed 7 profiles");
  const rejected = referenceRngState(input.rejectedSeed);
  return {
    seed42,
    seed7: { initial: seed7.initial, result: seed7.sequence[0] && { value: seed7.sequence[0].value, rng: seed7.sequence[0].rng } },
    rejectedSeed: rejected.accepted
      ? { accepted: true }
      : { accepted: false, errorName: rejected.errorName, message: rejected.message },
  };
}

function replaySchedulerTrace(stepMs, maxStepsPerFrame, actions) {
  let accumulatedMs = 0;
  return actions.map((action, index) => {
    if (action.type === "reset") {
      accumulatedMs = 0;
      return { index, operation: "reset" };
    }
    const elapsedMs = action.elapsedMs;
    if (Number.isFinite(elapsedMs) && elapsedMs > 0) accumulatedMs += elapsedMs;
    const due = Math.floor((accumulatedMs + SCHEDULER_EPSILON_MS) / stepMs);
    if (due > maxStepsPerFrame) {
      accumulatedMs = 0;
      return { index, operation: "advance", elapsedMs, result: { steps: maxStepsPerFrame, dropped: true } };
    }
    accumulatedMs = Math.max(0, accumulatedMs - due * stepMs);
    return { index, operation: "advance", elapsedMs, result: { steps: due, dropped: false } };
  });
}

function replayScheduler(input) {
  const fixedStepMs = 1000 / 60;
  let accumulator = 0;
  const fixedStep = Array.from({ length: input.fixedStep.count }, (_, index) => {
    accumulator += input.fixedStep.stepMs;
    const due = Math.floor((accumulator + SCHEDULER_EPSILON_MS) / input.fixedStep.stepMs);
    let result;
    if (due > input.fixedStep.maxStepsPerFrame) {
      accumulator = 0;
      result = { steps: input.fixedStep.maxStepsPerFrame, dropped: true };
    } else {
      accumulator = Math.max(0, accumulator - due * input.fixedStep.stepMs);
      result = { steps: due, dropped: false };
    }
    return { index, result };
  });
  if (input.fixedStep.stepMs !== fixedStepMs) throw new Error("CASE-04 fixed-step profile must use 1000/60 ms");
  return {
    partialAccumulation: replaySchedulerTrace(
      input.partialAccumulation.stepMs,
      input.partialAccumulation.maxStepsPerFrame,
      input.partialAccumulation.elapsed.map((elapsedMs) => ({ type: "advance", elapsedMs })),
    ),
    backlogDrop: replaySchedulerTrace(
      input.backlogDrop.stepMs,
      input.backlogDrop.maxStepsPerFrame,
      input.backlogDrop.elapsed.map((elapsedMs) => ({ type: "advance", elapsedMs })),
    ),
    reset: replaySchedulerTrace(
      input.reset.stepMs,
      input.reset.maxStepsPerFrame,
      input.reset.actions.map((value) => value === "reset" ? { type: "reset" } : { type: "advance", elapsedMs: value }),
    ),
    fixedStep,
  };
}

export function replayReferenceCase(caseId, input) {
  if (caseId === "CASE-03") return replayRng(input);
  if (caseId === "CASE-04") return replayScheduler(input);
  throw new Error(`No independent reference model is implemented for ${caseId}`);
}
