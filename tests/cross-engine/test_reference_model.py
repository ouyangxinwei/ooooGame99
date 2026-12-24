import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts"))

from cross_engine_reference_model import next_random, rng_state, replay_case, validate_vectors

class ReferenceModelTests(unittest.TestCase):
    def test_mulberry32_seed_profile_and_immutability(self):
        initial = rng_state(42)
        self.assertEqual(initial, {"accepted": True, "state": {"seed": 42, "state": 42}})
        result = next_random(initial["state"])
        self.assertEqual(result["rng"]["state"], (42 + 0x6D2B79F5) & 0xFFFFFFFF)
        self.assertGreaterEqual(result["value"], 0)
        self.assertLess(result["value"], 1)
        self.assertEqual(initial["state"], {"seed": 42, "state": 42})

    def test_non_integer_seed_error_projection(self):
        self.assertEqual(rng_state(1.5), {"accepted": False, "errorName": "TypeError", "message": "RNG seed must be an integer, got 1.5"})

    def test_scheduler_boundaries_and_600_fixed_steps(self):
        data = {
            "partialAccumulation": {"stepMs": 10, "maxStepsPerFrame": 5, "elapsed": [6, 6]},
            "backlogDrop": {"stepMs": 10, "maxStepsPerFrame": 5, "elapsed": [1000, 10]},
            "reset": {"stepMs": 10, "maxStepsPerFrame": 5, "actions": [9, "reset", 2]},
            "fixedStep": {"stepMs": 1000 / 60, "maxStepsPerFrame": 5, "count": 600},
        }
        result = replay_case("CASE-04", data)
        self.assertEqual([x["result"]["steps"] for x in result["partialAccumulation"]], [0, 1])
        self.assertEqual([x["result"] for x in result["backlogDrop"]], [{"steps": 5, "dropped": True}, {"steps": 1, "dropped": False}])
        self.assertEqual(result["reset"][2]["result"], {"steps": 0, "dropped": False})
        self.assertTrue(all(x["result"] == {"steps": 1, "dropped": False} for x in result["fixedStep"]))

    def test_case01_replays_move_intent_order_and_collision_contract(self):
        profile = {
            "player": {"x": 60, "y": 350, "facing": "east"},
            "speed": 90, "stepSeconds": 1 / 60, "halfSize": 8,
            "area": {"width": 960, "height": 540, "obstacles": []}, "flags": {},
        }
        result = replay_case("CASE-01", {
            "movementProfile": profile,
            "singleIntent": [{"type": "move", "dx": 1, "dy": 0}],
            "orderedIntents": [{"type": "move", "dx": 1, "dy": 0}, {"type": "move", "dx": 1, "dy": 0}],
        })
        self.assertEqual(result["single"]["player"], {"x": 61.5, "y": 350, "facing": "east", "moving": True})
        self.assertEqual(result["ordered"]["player"]["x"], 63.0)

    def test_case02_completes_area_entry_events_once_in_order(self):
        result = replay_case("CASE-02", {"areaId": "CH01-A01", "areaEnterEvents": ["CH01-E001"]})
        self.assertEqual(result["first"]["eventTypes"], ["area.entered", "event.completed"])
        self.assertEqual(result["second"]["eventTypes"], [])
        self.assertEqual(result["second"]["stateEvents"], {"CH01-E001": {"status": "completed"}})

    def test_generated_vectors_match_python_replay(self):
        directory = Path(__file__).resolve().parents[2] / "todoCommon/26-cross-engine-development/vectors/CH01-BASELINE-2026-12-24"
        if not (directory / "manifest.json").exists(): self.skipTest("vectors not generated")
        self.assertEqual(validate_vectors(directory), ["CASE-01", "CASE-02", "CASE-03", "CASE-04"])

if __name__ == "__main__": unittest.main()
