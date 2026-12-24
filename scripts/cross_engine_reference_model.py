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

def replay_case(case_id, data):
    if case_id == "CASE-03": return replay_rng(data)
    if case_id == "CASE-04": return replay_scheduler(data)
    raise ValueError(f"No independent Python reference model is implemented for {case_id}")

def validate_vectors(directory):
    manifest = json.loads((directory / "manifest.json").read_text(encoding="utf-8"))
    if manifest.get("vectorVersion") != 1 or not isinstance(manifest.get("cases"), list): raise ValueError("Invalid vector manifest")
    checked = []
    for filename in manifest["cases"]:
        if filename not in ("CASE-03.json", "CASE-04.json"): continue
        vector = json.loads((directory / filename).read_text(encoding="utf-8"))
        actual = replay_case(vector["caseId"], vector["input"])
        if actual != vector["expected"]: raise AssertionError(f"{vector['caseId']} Python replay differs from vector expected")
        checked.append(vector["caseId"])
    if checked != ["CASE-03", "CASE-04"]: raise AssertionError(f"Expected CASE-03 and CASE-04, validated {checked}")
    return checked

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--vectors-dir", required=True, type=Path)
    args = parser.parse_args()
    print("Python cross-language replay passed: " + ", ".join(validate_vectors(args.vectors_dir)))

if __name__ == "__main__": main()
