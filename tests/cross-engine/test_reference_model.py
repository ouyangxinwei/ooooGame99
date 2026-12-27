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


    def test_case05_migrates_v1_v2_and_checks_round_trip_and_rng_rejection(self):
        v1 = {"schemaVersion": 1, "createdAt": "t", "gameVersion": "0.1.2",
              "checkpointId": "CH01-CP02", "state": {
                  "progress": {"chapterId": "CH01", "areaId": "CH01-A01",
                               "enteredAreaId": "CH01-A01", "checkpointId": "CH01-CP02"},
                  "player": {"x": 381, "y": 315, "facing": "east", "moving": True},
                  "flags": {}, "events": {}, "world": {},
                  "autopilot": {"phase": "running", "routeId": "CH01-A01-R01",
                                "waypointIndex": 1, "bestDistance": 60.5,
                                "stallSteps": 0, "stuckReason": None},
                  "rng": {"seed": 20261220, "state": 20261220}}}
        v2 = {"schemaVersion": 2, "createdAt": "t", "gameVersion": "0.1.3",
              "checkpointId": "CH01-CP02", "state": {
                  "progress": {"chapterId": "CH01", "areaId": "CH01-A01",
                               "enteredAreaId": "CH01-A01", "checkpointId": "CH01-CP02",
                               "quests": {"CH01-Q001": "active"},
                               "objectiveId": "CH01-OBJ-TALK-EVE", "stage": "village"},
                  "player": {"x": 381, "y": 315, "facing": "east", "moving": True},
                  "flags": {}, "events": {"CH01-E001": {"status": "completed"}}, "world": {},
                  "autopilot": {"planId": "CH01-A01-PLAN", "stepIndex": 0, "phase": "running",
                                "routeId": "CH01-A01-R01", "waypointIndex": 1, "bestDistance": 60.5,
                                "stallSteps": 0, "stuckReason": None, "actionSent": False,
                                "waitSteps": 0, "seenLineIndex": None},
                  "rng": {"seed": 20261220, "state": 20261220}}}
        result = replay_case("CASE-05", {"fixtures": {"v1": v1, "v2": v2}, "metadata": {"createdAt": "t", "gameVersion": "test"},
                                         "invalidRngState": 1.5})
        self.assertEqual(result["v1"]["migratedFrom"], 1)
        self.assertEqual(result["v2"]["migratedFrom"], 2)
        self.assertEqual(result["v1"]["save"]["schemaVersion"], 4)
        self.assertEqual(result["v2"]["save"]["schemaVersion"], 4)
        self.assertTrue(result["roundTrip"]["restoredIsIndependent"])
        self.assertEqual(result["invalidRng"], {"rejected": True, "code": "save.rng_invalid"})
        self.assertEqual(result["roundTrip"]["restoredIsIndependent"], True)

    def test_generated_vectors_match_python_replay(self):
        directory = Path(__file__).resolve().parents[2] / "todoCommon/优先做/26-cross-engine-development/vectors/CH01-BASELINE-2026-12-24"
        if not (directory / "manifest.json").exists(): self.skipTest("vectors not generated")
        self.assertEqual(validate_vectors(directory), ["CASE-01", "CASE-02", "CASE-03", "CASE-04", "CASE-05"])

if __name__ == "__main__": unittest.main()
