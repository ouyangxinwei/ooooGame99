#!/usr/bin/env python3
"""Independent Python replay for CASE-03 and CASE-04; standard library only."""
import argparse, json, math
from pathlib import Path
UINT32_MASK = 0xFFFFFFFF
UINT32_RANGE = 0x100000000
RNG_INCREMENT = 0x6D2B79F5
EPSILON_MS = 1e-6

def u32(value): return value & UINT32_MASK
def i32(value):
    value = u32(value)
    return value if value < 0x80000000 else value - UINT32_RANGE
def imul(left, right): return i32(u32(left) * u32(right))
def urshift(value, bits): return u32(value) >> bits

def rng_state(seed):
    if isinstance(seed, bool) or not isinstance(seed, (int, float)) or not math.isfinite(seed) or not float(seed).is_integer():
        return {"accepted": False, "errorName": "TypeError", "message": f"RNG seed must be an integer, got {seed}"}
    normalized = u32(int(seed))
    return {"accepted": True, "state": {"seed": normalized, "state": normalized}}

def next_random(rng):
    state = u32(rng["state"] + RNG_INCREMENT)
    mixed = imul(u32(state ^ urshift(state, 15)), state | 1)
    right = imul(u32(mixed ^ urshift(mixed, 7)), mixed | 61)
    mixed = i32(i32(mixed) ^ i32(mixed + right))
    value = u32(mixed ^ urshift(mixed, 14)) / UINT32_RANGE
    return {"value": value, "rng": {"seed": rng["seed"], "state": state}}

def replay_rng(data):
    sequences = {}
    for request in data["sequences"]:
        initialized = rng_state(request["seed"])
        if not initialized["accepted"]: raise ValueError("Reference profile contains an invalid sequence seed")
        rng = initialized["state"]
        initial = dict(rng)
        sequence = []
        for index in range(request["count"]):
            result = next_random(rng)
            sequence.append({"index": index, "value": result["value"], "rng": result["rng"]})
            rng = result["rng"]
        sequences[request["seed"]] = {"initial": initial, "sequence": sequence, "final": rng}
    seed42, seed7 = sequences.get(42), sequences.get(7)
    if seed42 is None or seed7 is None: raise ValueError("CASE-03 currently requires seed 42 and seed 7 profiles")
    rejected = rng_state(data["rejectedSeed"])
    return {
        "seed42": seed42,
        "seed7": {"initial": seed7["initial"], "result": ({"value": seed7["sequence"][0]["value"], "rng": seed7["sequence"][0]["rng"]} if seed7["sequence"] else None)},
        "rejectedSeed": ({"accepted": True} if rejected["accepted"] else {"accepted": False, "errorName": rejected["errorName"], "message": rejected["message"]}),
    }

def scheduler_trace(step_ms, maximum, actions):
    accumulator, trace = 0.0, []
    for index, action in enumerate(actions):
        if action["type"] == "reset":
            accumulator = 0.0
            trace.append({"index": index, "operation": "reset"})
            continue
        elapsed = action["elapsedMs"]
        if isinstance(elapsed, (int, float)) and not isinstance(elapsed, bool) and math.isfinite(elapsed) and elapsed > 0:
            accumulator += elapsed
        due = math.floor((accumulator + EPSILON_MS) / step_ms)
        if due > maximum:
            accumulator = 0.0
            result = {"steps": maximum, "dropped": True}
        else:
            accumulator = max(0.0, accumulator - due * step_ms)
            result = {"steps": due, "dropped": False}
        trace.append({"index": index, "operation": "advance", "elapsedMs": elapsed, "result": result})
    return trace

def replay_scheduler(data):
    fixed = data["fixedStep"]
    accumulator, fixed_trace = 0.0, []
    for index in range(fixed["count"]):
        accumulator += fixed["stepMs"]
        due = math.floor((accumulator + EPSILON_MS) / fixed["stepMs"])
        if due > fixed["maxStepsPerFrame"]:
            accumulator = 0.0
            result = {"steps": fixed["maxStepsPerFrame"], "dropped": True}
        else:
            accumulator = max(0.0, accumulator - due * fixed["stepMs"])
            result = {"steps": due, "dropped": False}
        fixed_trace.append({"index": index, "result": result})
    if fixed["stepMs"] != 1000 / 60: raise ValueError("CASE-04 fixed-step profile must use 1000/60 ms")
    partial, backlog, reset = data["partialAccumulation"], data["backlogDrop"], data["reset"]
    return {
        "partialAccumulation": scheduler_trace(partial["stepMs"], partial["maxStepsPerFrame"], [{"type": "advance", "elapsedMs": x} for x in partial["elapsed"]]),
        "backlogDrop": scheduler_trace(backlog["stepMs"], backlog["maxStepsPerFrame"], [{"type": "advance", "elapsedMs": x} for x in backlog["elapsed"]]),
        "reset": scheduler_trace(reset["stepMs"], reset["maxStepsPerFrame"], [{"type": "reset"} if x == "reset" else {"type": "advance", "elapsedMs": x} for x in reset["actions"]]),
        "fixedStep": fixed_trace,
    }


def _body_blocked(x, y, half_size, area, flags):
    if x - half_size < 0 or y - half_size < 0 or x + half_size > area["width"] or y + half_size > area["height"]:
        return True
    for obstacle in area["obstacles"]:
        flag = obstacle.get("openWhenFlag")
        if flag is not None and flags.get(flag) is True:
            continue
        if (x + half_size > obstacle["x"] and x - half_size < obstacle["x"] + obstacle["w"]
                and y + half_size > obstacle["y"] and y - half_size < obstacle["y"] + obstacle["h"]):
            return True
    return False


def _move_player(player, intent, profile, moving):
    dx, dy = intent["dx"], intent["dy"]
    length = math.hypot(dx, dy)
    if length == 0:
        return player, moving
    if length > 1:
        dx, dy = dx / length, dy / length
    distance = profile["speed"] * profile["stepSeconds"]
    x, y = player["x"], player["y"]
    next_x = x + dx * distance
    if not _body_blocked(next_x, y, profile["halfSize"], profile["area"], profile["flags"]):
        x = next_x
    next_y = y + dy * distance
    if not _body_blocked(x, next_y, profile["halfSize"], profile["area"], profile["flags"]):
        y = next_y
    moved = x != player["x"] or y != player["y"]
    facing = player["facing"]
    if abs(dx) >= abs(dy):
        facing = "east" if dx > 0 else "west"
    else:
        facing = "south" if dy > 0 else "north"
    return {"x": x, "y": y, "facing": facing}, moving or moved


def replay_case01(data):
    profile = data["movementProfile"]
    def run(intents):
        player, moving = dict(profile["player"]), False
        for intent in intents:
            if intent.get("type") != "move":
                raise ValueError("CASE-01 profile currently contains move intents only")
            player, moving = _move_player(player, intent, profile, moving)
        return {"player": {**player, "moving": moving}}
    return {"single": run(data["singleIntent"]), "ordered": run(data["orderedIntents"])}


def expected_projection_case01(expected):
    return {
        "single": {"player": {key: expected["single"]["nextState"]["player"][key] for key in ("x", "y", "facing", "moving")}},
        "ordered": {"player": {key: expected["ordered"]["nextState"]["player"][key] for key in ("x", "y", "facing", "moving")}},
    }


def replay_case02(data):
    area_id, event_ids = data["areaId"], data["areaEnterEvents"]
    events = [{"type": "area.entered", "context": {"areaId": area_id}}]
    completed = {}
    for event_id in event_ids:
        events.append({"type": "event.completed", "context": {
            "areaId": area_id, "eventId": event_id, "from": "not_started",
            "to": "completed", "cause": "area_entered",
        }})
        completed[event_id] = {"status": "completed"}
    return {
        "first": {"eventTypes": [item["type"] for item in events], "events": events, "stateEvents": completed},
        "second": {"eventTypes": [], "events": [], "stateEvents": completed},
    }


def expected_projection_case02(expected):
    def project(events):
        output = []
        for event in events:
            context = event.get("context", {})
            output.append({"type": event["type"], "context": {
                key: context[key] for key in ("areaId", "eventId", "from", "to", "cause") if key in context
            }})
        return output
    return {
        "first": {
            "eventTypes": [event["type"] for event in expected["first"]["events"]],
            "events": project(expected["first"]["events"]),
            "stateEvents": expected["first"]["state"]["events"],
        },
        "second": {
            "eventTypes": [event["type"] for event in expected["second"]["events"]],
            "events": project(expected["second"]["events"]),
            "stateEvents": expected["second"]["state"]["events"],
        },
    }



def _migrate_fixture(fixture):
    save = json.loads(json.dumps(fixture))
    original_version = save.get("schemaVersion")
    if original_version not in (1, 2):
        raise ValueError("CASE-05 supports only the pinned V1 and V2 fixtures")
    if original_version == 1:
        state = save.get("state", {})
        progress = state.get("progress", {})
        autopilot = state.get("autopilot", {})
        opened = progress.get("enteredAreaId") is not None
        arrived = autopilot.get("phase") == "arrived"
        progress = {**progress, "quests": {"CH01-Q001": "active"},
                    "objectiveId": "CH01-OBJ-TALK-EVE", "stage": "village"}
        events = dict(state.get("events", {}))
        if opened:
            events["CH01-E001"] = {"status": "completed"}
        autopilot = {
            "planId": "CH01-A01-PLAN", "stepIndex": 0, **autopilot,
            **({"phase": "running", "bestDistance": None, "stallSteps": 0} if arrived else {}),
            "actionSent": False, "waitSteps": 0, "seenLineIndex": None,
        }
        save["state"] = {**state, "progress": progress, "events": events, "autopilot": autopilot}
        save["schemaVersion"] = 2
    state = save.get("state", {})
    player = state.get("player", {})
    build = {"weaponId": "weapon.basic", "equipment": {}, "level": 1, "exp": 0}
    save["state"] = {**state, "player": {"build": build, "items": {}, **player}}
    save["schemaVersion"] = 3
    state = save["state"]
    player = state["player"]
    build = {"weaponLevels": {}, "learnedSkills": [], "carriedSkillId": None, **player["build"]}
    save["state"] = {**state, "puzzles": {}, "player": {**player, "build": build}}
    save["schemaVersion"] = 4
    return save, original_version


def _state_projection(state):
    return {key: state[key] for key in ("progress", "player", "events", "autopilot", "rng", "puzzles", "world")}


def _save_projection(save):
    return {key: save[key] for key in ("schemaVersion", "createdAt", "gameVersion", "checkpointId")} | {
        "state": _state_projection(save["state"])
    }


def replay_case05(data):
    migrated = {}
    for label in ("v1", "v2"):
        save, original_version = _migrate_fixture(data["fixtures"][label])
        migrated[label] = {
            "save": _save_projection(save),
            "state": _state_projection(save["state"]),
            "migratedFrom": original_version,
        }
    v2_state = migrated["v2"]["state"]
    serialized = {
        "schemaVersion": 4,
        "createdAt": data["metadata"]["createdAt"],
        "gameVersion": data["metadata"]["gameVersion"],
        "checkpointId": v2_state["progress"]["checkpointId"],
        "state": json.loads(json.dumps(v2_state)),
    }
    restored = json.loads(json.dumps(serialized["state"]))
    invalid_state = data["invalidRngState"]
    rejected = not (isinstance(invalid_state, int) and not isinstance(invalid_state, bool)
                    and 0 <= invalid_state <= 0xFFFFFFFF)
    return {
        "v1": migrated["v1"],
        "v2": migrated["v2"],
        "roundTrip": {
            "serialized": serialized,
            "restored": _state_projection(restored),
            "restoredIsIndependent": restored is not serialized["state"],
            "readBack": _save_projection({"schemaVersion": serialized["schemaVersion"],
                "createdAt": serialized["createdAt"], "gameVersion": serialized["gameVersion"],
                "checkpointId": serialized["checkpointId"], "state": restored}),
        },
        "invalidRng": {"rejected": rejected, "code": "save.rng_invalid" if rejected else None},
    }


def expected_projection_case05(expected):
    return {
        "v1": {"save": _save_projection(expected["v1"]["save"]),
               "state": _state_projection(expected["v1"]["state"]),
               "migratedFrom": expected["v1"]["migratedFrom"]},
        "v2": {"save": _save_projection(expected["v2"]["save"]),
               "state": _state_projection(expected["v2"]["state"]),
               "migratedFrom": expected["v2"]["migratedFrom"]},
        "roundTrip": {
            "serialized": _save_projection(expected["roundTrip"]["serialized"]),
            "restored": _state_projection(expected["roundTrip"]["restored"]),
            "restoredIsIndependent": expected["roundTrip"]["restoredIsIndependent"],
            "readBack": _save_projection(expected["roundTrip"]["readBack"]["save"]),
        },
        "invalidRng": {"rejected": expected["invalidRng"]["rejected"],
                       "code": expected["invalidRng"]["code"]},
    }


def replay_case(case_id, data):
    if case_id == "CASE-01": return replay_case01(data)
    if case_id == "CASE-02": return replay_case02(data)
    if case_id == "CASE-03": return replay_rng(data)
    if case_id == "CASE-04": return replay_scheduler(data)
    if case_id == "CASE-05": return replay_case05(data)
    raise ValueError(f"No independent Python reference model is implemented for {case_id}")


def _first_difference(actual, expected, path="$"):
    if type(actual) is not type(expected):
        return f"{path}: type {type(actual).__name__} != {type(expected).__name__}"
    if isinstance(actual, dict):
        for key in sorted(set(actual) | set(expected)):
            if key not in actual: return f"{path}.{key}: missing from actual"
            if key not in expected: return f"{path}.{key}: unexpected in actual"
            difference = _first_difference(actual[key], expected[key], f"{path}.{key}")
            if difference: return difference
    elif isinstance(actual, list):
        if len(actual) != len(expected): return f"{path}: length {len(actual)} != {len(expected)}"
        for index, (left, right) in enumerate(zip(actual, expected)):
            difference = _first_difference(left, right, f"{path}[{index}]")
            if difference: return difference
    elif actual != expected:
        return f"{path}: {actual!r} != {expected!r}"
    return None


def validate_vectors(directory):
    manifest = json.loads((directory / "manifest.json").read_text(encoding="utf-8"))
    if manifest.get("vectorVersion") != 1 or not isinstance(manifest.get("cases"), list): raise ValueError("Invalid vector manifest")
    checked = []
    for filename in manifest["cases"]:
        if filename not in ("CASE-01.json", "CASE-02.json", "CASE-03.json", "CASE-04.json", "CASE-05.json"): continue
        vector = json.loads((directory / filename).read_text(encoding="utf-8"))
        actual = replay_case(vector["caseId"], vector["input"])
        expected = (expected_projection_case01(vector["expected"]) if vector["caseId"] == "CASE-01"
                    else expected_projection_case02(vector["expected"]) if vector["caseId"] == "CASE-02"
                    else expected_projection_case05(vector["expected"]) if vector["caseId"] == "CASE-05"
                    else vector["expected"])
        if actual != expected: raise AssertionError(f"{vector['caseId']} Python replay differs: {_first_difference(actual, expected)}")
        checked.append(vector["caseId"])
    if checked != ["CASE-01", "CASE-02", "CASE-03", "CASE-04", "CASE-05"]: raise AssertionError(f"Expected CASE-01 through CASE-05, validated {checked}")
    return checked

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--vectors-dir", required=True, type=Path)
    args = parser.parse_args()
    print("Python cross-language replay passed: " + ", ".join(validate_vectors(args.vectors_dir)))

if __name__ == "__main__": main()
