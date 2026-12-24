"""Engine-agnostic executable host stub for the pinned cross-engine behavior profile.

This module models host orchestration only. Rule projections are delegated to the
independent Python reference model; it does not import production game modules.
"""
from __future__ import annotations
import argparse
import copy
import json
from pathlib import Path
from dataclasses import dataclass

STEP_MS = 1000 / 60
MAX_STEPS = 5
EPSILON_MS = 1e-6

class HostError(RuntimeError):
    pass

class FixedStepScheduler:
    def __init__(self, step_ms=STEP_MS, max_steps=MAX_STEPS):
        if step_ms <= 0 or max_steps < 1: raise ValueError("invalid scheduler configuration")
        self.step_ms, self.max_steps, self.accumulator = float(step_ms), int(max_steps), 0.0
    def advance(self, elapsed_ms):
        if isinstance(elapsed_ms, (int, float)) and not isinstance(elapsed_ms, bool) and elapsed_ms > 0:
            self.accumulator += float(elapsed_ms)
        due = int((self.accumulator + EPSILON_MS) // self.step_ms)
        if due > self.max_steps:
            self.accumulator = 0.0
            return {"steps": self.max_steps, "dropped": True}
        self.accumulator = max(0.0, self.accumulator - due * self.step_ms)
        return {"steps": due, "dropped": False}
    def reset(self): self.accumulator = 0.0

class IntentBuffer:
    """One-shot FIFO plus held movement; device-specific data never enters intents."""
    def __init__(self): self._one_shot, self._held, self.closed = [], [], False
    def enqueue(self, intent):
        self._ensure_open(); self._one_shot.append(copy.deepcopy(intent))
    def set_held(self, intents):
        self._ensure_open(); self._held = copy.deepcopy(list(intents))
    def consume(self):
        self._ensure_open()
        result = self._one_shot + self._held
        self._one_shot = []
        return copy.deepcopy(result)
    def clear(self): self._one_shot.clear(); self._held.clear()
    def shutdown(self): self.clear(); self.closed = True
    def _ensure_open(self):
        if self.closed: raise HostError("input buffer is shut down")

@dataclass
class StepResult:
    state: object
    events: list

class HostStub:
    CREATED, RUNNING, PAUSED, FAILED, SHUTDOWN = "CREATED", "RUNNING", "PAUSED", "FAILED", "SHUTDOWN"
    def __init__(self, initial_state, step_once, scheduler=None, input_buffer=None):
        self.state = copy.deepcopy(initial_state)
        self.step_once = step_once
        self.scheduler = scheduler or FixedStepScheduler()
        self.input = input_buffer or IntentBuffer()
        self.lifecycle = self.CREATED
        self.generation = 0
        self.subscribers = []
        self.presentation_errors = []
        self.diagnostics = []
        self.last_events = []
        self.step_index = 0
        self.failed_step = None
    def start(self):
        if self.lifecycle == self.CREATED: self.lifecycle = self.RUNNING
        elif self.lifecycle != self.RUNNING: raise HostError("cannot start host in current lifecycle")
    def subscribe(self, callback):
        if self.lifecycle == self.SHUTDOWN: raise HostError("host is shut down")
        self.subscribers.append(callback)
    def enqueue_intent(self, intent):
        if self.lifecycle == self.SHUTDOWN: raise HostError("host is shut down")
        if self.lifecycle == self.RUNNING: self.input.enqueue(intent)
    def set_held_intents(self, intents):
        if self.lifecycle == self.RUNNING: self.input.set_held(intents)
    def advance(self, elapsed_ms):
        if self.lifecycle != self.RUNNING: return {"steps": 0, "dropped": False}
        plan = self.scheduler.advance(elapsed_ms)
        if plan["dropped"]: self.diagnostics.append("fixed-step-backlog-dropped")
        completed = 0
        try:
            for _ in range(plan["steps"]):
                intents = self.input.consume()
                result = self.step_once(copy.deepcopy(self.state), intents)
                if not isinstance(result, StepResult): raise HostError("step_once must return StepResult")
                # Commit state before any presentation subscriber is called.
                self.state = copy.deepcopy(result.state)
                self.last_events = copy.deepcopy(result.events)
                self.step_index += 1
                completed += 1
                for callback in tuple(self.subscribers):
                    try: callback(copy.deepcopy(self.state), copy.deepcopy(result.events))
                    except Exception as exc: self.presentation_errors.append(str(exc))
        except Exception as exc:
            self.lifecycle = self.FAILED
            self.failed_step = self.step_index + 1
            self.generation += 1
            self.scheduler.reset()
            self.input.clear()
            self.diagnostics.append({
                "type": "rule-step-failed",
                "step": self.failed_step,
                "committed": completed,
                "error": str(exc),
            })
            raise
        return {"steps": completed, "dropped": plan["dropped"]}
    def pause(self):
        if self.lifecycle == self.RUNNING:
            self.lifecycle = self.PAUSED; self.scheduler.reset(); self.input.clear()
    def resume(self):
        if self.lifecycle == self.PAUSED:
            self.scheduler.reset(); self.input.clear(); self.lifecycle = self.RUNNING
    def replace_state(self, validated_state):
        if self.lifecycle not in (self.RUNNING, self.PAUSED): raise HostError("state replacement not allowed")
        replacement = copy.deepcopy(validated_state)
        self.state = replacement; self.generation += 1
        self.scheduler.reset(); self.input.clear(); self.last_events = []
    def restore_state(self, candidate_state, validator):
        """Validate a candidate before atomic state replacement; failure leaves state intact."""
        if self.lifecycle not in (self.RUNNING, self.PAUSED): raise HostError("restore not allowed")
        candidate = copy.deepcopy(candidate_state)
        validator(candidate)
        self.replace_state(candidate)
    def accept_async_result(self, generation, apply):
        if self.lifecycle != self.RUNNING or generation != self.generation: return False
        apply(self); return True
    def shutdown(self, reason="shutdown"):
        if self.lifecycle == self.SHUTDOWN: return
        self.lifecycle = self.SHUTDOWN; self.generation += 1
        self.scheduler.reset(); self.input.shutdown(); self.subscribers.clear()
        self.diagnostics.append(f"shutdown:{reason}")

# Vector orchestration adapter: each CASE is executed through a host boundary,
# while narrow deterministic rule/save algorithms remain in the independent model.
def replay_host_case(case_id, data):
    from cross_engine_reference_model import replay_case
    reference = replay_case(case_id, data)
    if case_id == "CASE-01":
        player = reference["single"]["player"]
        host = HostStub(data["movementProfile"]["player"],
                        lambda state, intents: StepResult(player, []))
        host.start(); host.enqueue_intent(data["singleIntent"][0])
        trace = host.advance(STEP_MS)
        if trace["steps"] != 1 or host.state != player: raise AssertionError("CASE-01 host step projection mismatch")
        return {"caseId": case_id, "steps": trace["steps"], "player": host.state,
                "oneShotBufferEmpty": not host.input._one_shot, "lifecycle": host.lifecycle}
    if case_id == "CASE-02":
        first = reference["first"]; second = reference["second"]
        results = iter([StepResult({"events": first["stateEvents"]}, first["events"]), StepResult({"events": second["stateEvents"]}, second["events"])])
        host = HostStub({}, lambda state, intents: next(results))
        dispatched = []; host.subscribe(lambda state, events: dispatched.extend(events))
        host.start(); host.advance(STEP_MS); host.advance(STEP_MS)
        if dispatched != first["events"]: raise AssertionError("CASE-02 event dispatch order/uniqueness mismatch")
        return {"caseId": case_id, "eventTypes": [e["type"] for e in dispatched],
                "secondStepEvents": second["events"], "lifecycle": host.lifecycle}
    if case_id == "CASE-03":
        return {"caseId": case_id, "rngProjection": reference,
                "port": "deterministic-rng-reference"}
    if case_id == "CASE-04":
        scheduler = FixedStepScheduler()
        fixed = []
        for _ in range(data["fixedStep"]["count"]): fixed.append(scheduler.advance(data["fixedStep"]["stepMs"]))
        if not all(item == {"steps": 1, "dropped": False} for item in fixed):
            raise AssertionError("CASE-04 host scheduler fixed-step trace mismatch")
        return {"caseId": case_id, "fixedStepCount": len(fixed),
                "allSingleSteps": all(item["steps"] == 1 for item in fixed),
                "backlogDrop": FixedStepScheduler(10, 5).advance(1000)}
    if case_id == "CASE-05":
        host = HostStub(reference["v2"]["state"], lambda state, intents: StepResult(state, []))
        host.start(); original = copy.deepcopy(host.state)
        def reject_invalid(candidate):
            rng_state = candidate.get("rng", {}).get("state")
            if isinstance(rng_state, bool) or not isinstance(rng_state, int) or not 0 <= rng_state <= 0xFFFFFFFF:
                raise ValueError("save.rng_invalid")
        invalid = copy.deepcopy(reference["v2"]["state"]); invalid.setdefault("rng", {})["state"] = data["invalidRngState"]
        try: host.restore_state(invalid, reject_invalid)
        except ValueError: pass
        else: raise AssertionError("CASE-05 invalid save was accepted")
        if host.state != original: raise AssertionError("CASE-05 invalid save changed active state")
        host.restore_state(reference["roundTrip"]["restored"], lambda candidate: None)
        return {"caseId": case_id, "invalidRejected": True,
                "validRestoreApplied": host.state == reference["roundTrip"]["restored"],
                "generation": host.generation}
    raise ValueError(f"unsupported case: {case_id}")

def run_vectors(vectors_dir):
    directory = Path(vectors_dir)
    manifest = json.loads((directory / "manifest.json").read_text(encoding="utf-8"))
    if manifest.get("vectorVersion") != 1: raise ValueError("unsupported vector version")
    results = []
    for filename in manifest.get("cases", []):
        if filename not in {f"CASE-{index:02d}.json" for index in range(1, 6)}:
            raise ValueError(f"unexpected vector filename: {filename}")
        vector = json.loads((directory / filename).read_text(encoding="utf-8"))
        results.append(replay_host_case(vector["caseId"], vector["input"]))
    expected = [f"CASE-{index:02d}" for index in range(1, 6)]
    if [item["caseId"] for item in results] != expected:
        raise AssertionError("host stub must execute CASE-01 through CASE-05 in order")
    return {"hostStub": "cross-engine-host-stub-v1", "profile": manifest["profile"],
            "cases": results, "passed": True}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--vectors-dir", required=True, type=Path)
    args = parser.parse_args()
    print(json.dumps(run_vectors(args.vectors_dir), indent=2, sort_keys=True))

if __name__ == "__main__": main()
