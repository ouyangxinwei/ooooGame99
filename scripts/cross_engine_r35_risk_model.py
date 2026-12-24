"""R3.5 executable risk scenarios layered on the engine-agnostic host contract."""
from __future__ import annotations
import copy
import math
from cross_engine_host_stub import HostStub, StepResult, HostError

class IntentArbiter:
    PRIORITY = {"move": 0, "interact": 10, "confirm": 20, "cancel": 30}
    def __init__(self):
        self.held = {}
        self.one_shot = []

    def ingest(self, source, action, kind, value=None, sequence=0):
        if not source or action not in self.PRIORITY:
            raise ValueError("unknown source/action")
        if kind == "held":
            if action != "move" or not isinstance(value, (list, tuple)) or len(value) != 2:
                raise ValueError("invalid held input")
            x, y = value
            if any(isinstance(v, bool) or not isinstance(v, (int, float)) or
                   not math.isfinite(v) or v not in (-1, 0, 1) for v in (x, y)):
                raise ValueError("movement axes must be finite discrete values in {-1, 0, 1}")
            self.held[(source, action)] = (max(-1, min(1, x)), max(-1, min(1, y)))
        elif kind == "one-shot":
            if isinstance(sequence, bool) or not isinstance(sequence, int) or sequence < 0:
                raise ValueError("invalid sequence")
            self.one_shot.append((action, sequence))
        else:
            raise ValueError("invalid input kind")

    def disconnect(self, source):
        self.held = {key: value for key, value in self.held.items() if key[0] != source}

    def clear(self):
        self.held.clear()
        self.one_shot.clear()

    def snapshot(self):
        values = list(self.held.values())
        dx = max(-1, min(1, sum(v[0] for v in values)))
        dy = max(-1, min(1, sum(v[1] for v in values)))
        result = [{"type": "move", "dx": dx, "dy": dy}] if dx or dy else []
        chosen = {}
        for action, sequence in self.one_shot:
            chosen[action] = min(sequence, chosen.get(action, sequence))
        result.extend({"type": action} for action in sorted(chosen, key=lambda a: (self.PRIORITY[a], chosen[a])))
        self.one_shot.clear()
        return result

class RiskHost:
    """Small deterministic host harness for R34-04..07 failure semantics."""
    def __init__(self, initial_state, step_once):
        self.state = copy.deepcopy(initial_state)
        self.step_once = step_once
        self.lifecycle = "CREATED"
        self.generation = 0
        self.step_index = 0
        self.failed_step = None
        self.subscribers = []
        self.presentation_errors = []
        self.diagnostics = []

    def start(self):
        if self.lifecycle != "CREATED":
            raise HostError("invalid start")
        self.lifecycle = "RUNNING"

    def subscribe(self, subscriber_id, callback):
        if any(item[0] == subscriber_id for item in self.subscribers):
            raise HostError("duplicate subscriber")
        self.subscribers.append((subscriber_id, callback))

    def advance_steps(self, count, input_provider=None):
        if self.lifecycle != "RUNNING":
            raise HostError("host is not running")
        completed = 0
        for _ in range(count):
            candidate = copy.deepcopy(self.state)
            intents = input_provider() if input_provider else []
            try:
                result = self.step_once(candidate, intents)
                if not isinstance(result, StepResult):
                    raise HostError("step must return StepResult")
            except Exception as exc:
                self.lifecycle = "FAILED"
                self.failed_step = self.step_index + 1
                self.generation += 1
                self.diagnostics.append({"type": "rule-step-failed", "step": self.failed_step,
                                         "committed": completed, "error": str(exc)})
                raise
            self.state = copy.deepcopy(result.state)
            self.step_index += 1
            completed += 1
            for subscriber_id, callback in tuple(self.subscribers):
                try:
                    callback(copy.deepcopy(self.state), copy.deepcopy(result.events))
                except Exception as exc:
                    self.presentation_errors.append(str(exc))
                    self.diagnostics.append({"type": "presentation-failed",
                                             "subscriberId": subscriber_id,
                                             "step": self.step_index, "error": str(exc)})
        return completed
