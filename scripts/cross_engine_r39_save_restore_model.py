"""R3.9 engine-agnostic async Save/Restore and generation-race model."""
from __future__ import annotations
import copy
import math


class SaveRestoreError(RuntimeError):
    pass


class SaveRestoreHost:
    ACTIVE = "ACTIVE"
    SHUTDOWN = "SHUTDOWN"

    def __init__(self, initial_state):
        self.state = copy.deepcopy(initial_state)
        self.lifecycle = self.ACTIVE
        self.generation = 0
        self.scheduler_accumulator = 0.0
        self.one_shot_inputs = []
        self.held_inputs = []
        self.last_events = []
        self._next_save_id = 1
        self._next_restore_id = 1
        self._pending_saves = {}
        self._pending_restores = {}
        self._latest_restore_id = None
        self.accepted_save_callbacks = []
        self.rejected_save_callbacks = []
        self.accepted_restore_callbacks = []
        self.rejected_restore_callbacks = []

    def queue_input(self, intent, held=False):
        self._require_active()
        (self.held_inputs if held else self.one_shot_inputs).append(copy.deepcopy(intent))

    def set_scheduler_accumulator(self, value):
        self._require_active()
        if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value) or value < 0:
            raise ValueError("scheduler accumulator must be finite and non-negative")
        self.scheduler_accumulator = float(value)

    def begin_save(self):
        self._require_active()
        save_id = self._next_save_id
        self._next_save_id += 1
        token = {"save_id": save_id, "generation": self.generation}
        self._pending_saves[save_id] = self.generation
        return {"token": token, "snapshot": copy.deepcopy(self.state)}

    def complete_save(self, token, success=True):
        save_id = token.get("save_id") if isinstance(token, dict) else None
        generation = token.get("generation") if isinstance(token, dict) else None
        if save_id not in self._pending_saves:
            self.rejected_save_callbacks.append({"save_id": save_id, "reason": "unknown_or_duplicate"})
            return {"accepted": False, "reason": "unknown_or_duplicate"}
        captured_generation = self._pending_saves.pop(save_id)
        if generation != captured_generation or generation != self.generation or self.lifecycle != self.ACTIVE:
            self.rejected_save_callbacks.append({"save_id": save_id, "reason": "stale_generation"})
            return {"accepted": False, "reason": "stale_generation"}
        result = {"accepted": True, "saved": bool(success)}
        self.accepted_save_callbacks.append({"save_id": save_id, **result})
        return result

    def begin_restore(self):
        self._require_active()
        request_id = self._next_restore_id
        self._next_restore_id += 1
        token = {"request_id": request_id, "generation": self.generation}
        self._pending_restores[request_id] = self.generation
        self._latest_restore_id = request_id
        return token

    def complete_restore(self, token, candidate, validator):
        request_id = token.get("request_id") if isinstance(token, dict) else None
        generation = token.get("generation") if isinstance(token, dict) else None
        if request_id not in self._pending_restores:
            return self._reject_restore(request_id, "unknown_or_duplicate")
        captured_generation = self._pending_restores[request_id]
        if generation != captured_generation or generation != self.generation:
            self._pending_restores.pop(request_id, None)
            return self._reject_restore(request_id, "stale_generation")
        if self.lifecycle != self.ACTIVE:
            self._pending_restores.pop(request_id, None)
            return self._reject_restore(request_id, "inactive_host")
        if request_id != self._latest_restore_id:
            self._pending_restores.pop(request_id, None)
            return self._reject_restore(request_id, "superseded")
        detached = copy.deepcopy(candidate)
        try:
            validator(detached)
        except Exception as exc:
            self._pending_restores.pop(request_id, None)
            self._latest_restore_id = None
            return self._reject_restore(request_id, "invalid_candidate", str(exc))
        self.state = detached
        self.generation += 1
        self.scheduler_accumulator = 0.0
        self.one_shot_inputs.clear()
        self.held_inputs.clear()
        self.last_events.clear()
        self._pending_restores.clear()
        self._latest_restore_id = None
        self.accepted_restore_callbacks.append(request_id)
        return {"accepted": True, "generation": self.generation}

    def replace_state(self, candidate):
        self._require_active()
        self.state = copy.deepcopy(candidate)
        self._invalidate_pending()

    def invalidate_generation(self, reason="world_transition"):
        if not isinstance(reason, str) or not reason:
            raise ValueError("invalidation reason is required")
        self.generation += 1
        self._pending_restores.clear()
        self._latest_restore_id = None
        return self.generation

    def shutdown(self):
        if self.lifecycle == self.SHUTDOWN:
            return
        self.lifecycle = self.SHUTDOWN
        self.generation += 1
        self._pending_saves.clear()
        self._pending_restores.clear()
        self._latest_restore_id = None
        self.scheduler_accumulator = 0.0
        self.one_shot_inputs.clear()
        self.held_inputs.clear()
        self.last_events.clear()

    def _invalidate_pending(self):
        self.generation += 1
        self._pending_restores.clear()
        self._latest_restore_id = None
        self.scheduler_accumulator = 0.0
        self.one_shot_inputs.clear()
        self.held_inputs.clear()
        self.last_events.clear()

    def _reject_restore(self, request_id, reason, error=None):
        item = {"request_id": request_id, "reason": reason}
        if error is not None:
            item["error"] = error
        self.rejected_restore_callbacks.append(item)
        result = {"accepted": False, "reason": reason}
        if error is not None:
            result["error"] = error
        return result

    def _require_active(self):
        if self.lifecycle != self.ACTIVE:
            raise SaveRestoreError("host is not active")
