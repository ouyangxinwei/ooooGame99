"""R3.10 per-slot save concurrency model. Abstract state only; no filesystem I/O."""
from __future__ import annotations
import copy
import hashlib
import json


class SlotWriteError(RuntimeError):
    pass


class SlotWriteModel:
    FIFO = "fifo"
    LATEST_WINS = "latest_wins"
    ORDERED_COMMIT = "ordered_commit"
    TERMINAL = {"committed", "failed", "cancelled", "interrupted", "superseded"}

    def __init__(self, policy=FIFO):
        if policy not in {self.FIFO, self.LATEST_WINS, self.ORDERED_COMMIT}:
            raise ValueError("unsupported policy")
        self.policy = policy
        self.generation = 0
        self.next_id = 1
        self.sequences = {}
        self.requests = {}
        self.temps = {}
        self.slots = {}

    @staticmethod
    def digest(value):
        raw = json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
        return hashlib.sha256(raw.encode("utf-8")).hexdigest()

    def begin_save(self, slot, payload):
        if not isinstance(slot, str) or not slot:
            raise ValueError("slot required")
        snapshot = copy.deepcopy(payload)
        checksum = self.digest(snapshot)
        seq = self.sequences.get(slot, 0) + 1
        self.sequences[slot] = seq
        rid = self.next_id
        self.next_id += 1
        self.requests[rid] = {
            "id": rid, "slot": slot, "seq": seq, "generation": self.generation,
            "snapshot": snapshot, "checksum": checksum, "status": "queued",
        }
        if self.policy == self.LATEST_WINS:
            for old in self.requests.values():
                if old["slot"] == slot and old["id"] != rid and old["status"] not in self.TERMINAL:
                    old["status"] = "superseded"
                    self.temps.pop(old["id"], None)
        return rid

    def _request(self, rid):
        request = self.requests.get(rid)
        if request is None:
            raise SlotWriteError("unknown request")
        if request["status"] not in {"queued", "writing"}:
            raise SlotWriteError("request is not active")
        return request

    def begin_temp_write(self, rid):
        request = self._request(rid)
        if self.policy == self.FIFO and any(
            old["slot"] == request["slot"] and old["seq"] < request["seq"]
            and old["status"] not in self.TERMINAL for old in self.requests.values()
        ):
            raise SlotWriteError("waiting_for_earlier")
        request["status"] = "writing"
        self.temps[rid] = {
            "slot": request["slot"], "seq": request["seq"],
            "generation": request["generation"],
            "payload": copy.deepcopy(request["snapshot"]),
            "checksum": request["checksum"], "complete": False, "validated": False,
        }

    def finish_temp_write(self, rid):
        request = self._request(rid)
        temp = self.temps.get(rid)
        if temp is None or request["status"] != "writing":
            raise SlotWriteError("write not started")
        temp["complete"] = True

    def write_temp(self, rid):
        self.begin_temp_write(rid)
        self.finish_temp_write(rid)

    def validate_temp(self, rid):
        request = self._request(rid)
        temp = self.temps.get(rid)
        if temp is None or not temp["complete"]:
            raise SlotWriteError("temporary record incomplete")
        if self.digest(temp["payload"]) != temp["checksum"]:
            request["status"] = "failed"
            raise SlotWriteError("temporary checksum mismatch")
        if temp["slot"] != request["slot"] or temp["seq"] != request["seq"]:
            request["status"] = "failed"
            raise SlotWriteError("temporary metadata mismatch")
        temp["validated"] = True
        request["status"] = "validated"

    def corrupt_temp(self, rid, payload=None):
        if rid not in self.temps:
            raise SlotWriteError("temporary record missing")
        self.temps[rid]["payload"] = copy.deepcopy(payload if payload is not None else {"corrupt": True})

    def interrupt(self, rid, stage):
        request = self.requests.get(rid)
        if request is None:
            raise SlotWriteError("unknown request")
        if request["status"] in self.TERMINAL:
            return False
        if stage not in {"partial_write", "after_write", "after_validation", "before_replace"}:
            raise ValueError("unknown interruption stage")
        request["status"] = "interrupted"
        self.temps.pop(rid, None)
        return True

    def cancel(self, rid):
        request = self.requests.get(rid)
        if request is None:
            raise SlotWriteError("unknown request")
        if request["status"] in self.TERMINAL:
            return False
        request["status"] = "cancelled"
        self.temps.pop(rid, None)
        return True

    def invalidate_generation(self, reason="lifecycle_change"):
        if not isinstance(reason, str) or not reason:
            raise ValueError("reason required")
        self.generation += 1
        return self.generation

    def commit(self, rid, replace_fails=False):
        request = self.requests.get(rid)
        if request is None:
            raise SlotWriteError("unknown request")
        if request["status"] in self.TERMINAL:
            reason = request["status"] if request["status"] == "superseded" else "already_" + request["status"]
            return {"committed": False, "reason": reason}
        if request["status"] not in {"queued", "writing", "validated"}:
            raise SlotWriteError("invalid request state")
        temp = self.temps.get(rid)
        if temp is None or not temp["validated"]:
            raise SlotWriteError("temporary record not validated")
        if request["generation"] != self.generation or temp["generation"] != self.generation:
            request["status"] = "superseded"
            self.temps.pop(rid, None)
            return {"committed": False, "reason": "stale_generation"}
        if self.policy == self.LATEST_WINS:
            newest = max(x["seq"] for x in self.requests.values() if x["slot"] == request["slot"])
            if request["seq"] != newest:
                request["status"] = "superseded"
                self.temps.pop(rid, None)
                return {"committed": False, "reason": "superseded"}
        if self.policy in {self.FIFO, self.ORDERED_COMMIT} and any(
            x["slot"] == request["slot"] and x["seq"] < request["seq"]
            and x["status"] not in self.TERMINAL for x in self.requests.values()
        ):
            return {"committed": False, "reason": "waiting_for_earlier"}
        current = self.slots.get(request["slot"])
        if current and request["seq"] <= current["seq"]:
            request["status"] = "superseded"
            self.temps.pop(rid, None)
            return {"committed": False, "reason": "older_than_committed"}
        if replace_fails:
            request["status"] = "failed"
            self.temps.pop(rid, None)
            return {"committed": False, "reason": "replace_failed"}
        # One abstract in-memory state transition; not an OS/filesystem guarantee.
        self.slots[request["slot"]] = {
            "seq": request["seq"], "payload": copy.deepcopy(temp["payload"]),
            "checksum": temp["checksum"],
        }
        request["status"] = "committed"
        self.temps.pop(rid, None)
        return {"committed": True, "seq": request["seq"]}

    def recover(self, slot):
        record = self.slots.get(slot)
        if record is None:
            return {"available": False, "reason": "no_committed_record"}
        if self.digest(record["payload"]) != record["checksum"]:
            return {"available": False, "reason": "committed_record_corrupt"}
        return {"available": True, "record": copy.deepcopy(record)}

    def corrupt_committed(self, slot, payload=None):
        if slot not in self.slots:
            raise SlotWriteError("no committed record")
        self.slots[slot]["payload"] = copy.deepcopy(payload if payload is not None else {"corrupt": True})

    def restore_into(self, slot, active_state):
        result = self.recover(slot)
        if not result["available"]:
            return {"restored": False, "reason": result["reason"], "state": copy.deepcopy(active_state)}
        return {"restored": True, "state": copy.deepcopy(result["record"]["payload"])}
