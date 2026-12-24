import copy
import math
import sys
import unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts"))
from cross_engine_r36_transition_model import (
    WorldTransitionHost, TransitionError, validate_mapping_profile,
    map_logical_to_target, map_target_to_logical,
)


class R36TransitionTests(unittest.TestCase):
    def make_host(self):
        return WorldTransitionHost(
            {"game_state": {"chapter": 1, "x": 12}, "rng_state": 1234,
             "save_checkpoint": {"id": "cp-02"}},
            world_id="world-A", owner_id="owner-A")

    def test_r34_08_transition_invalidates_old_callbacks_and_owner(self):
        host = self.make_host()
        old_token = host.capture_callback_token()
        self.assertTrue(host.transition("world-B", "owner-B", "PRESERVE_SESSION"))
        self.assertEqual(host.lifecycle, "ACTIVE")
        self.assertEqual(host.generation, 1)
        self.assertFalse(host.complete_async_callback(old_token, "late-load-A"))
        self.assertEqual(host.rejected_callbacks, ["late-load-A"])
        with self.assertRaisesRegex(TransitionError, "owner mismatch"):
            host.advance("owner-A", 1)
        self.assertEqual(host.advance("owner-B", 1), 1)

    def test_r34_08_transition_order_and_no_advance_during_transition(self):
        host = self.make_host()
        observed = []
        old_token = host.capture_callback_token()

        def observe_stage(stage):
            self.assertEqual(host.lifecycle, "TRANSITIONING")
            with self.assertRaisesRegex(TransitionError, "not active"):
                host.advance("owner-A", 1)
            self.assertFalse(host.complete_async_callback(old_token, f"late-{stage}"))
            observed.append(stage)

        self.assertEqual(host.STAGES, (
            "pause_old", "invalidate_old_generation", "detach_old_world",
            "attach_new_world", "apply_session_policy", "reset_scheduler",
            "resume_new_world"))
        self.assertTrue(host.transition("world-B", "owner-B", "PRESERVE_SESSION",
                                        stage_observer=observe_stage))
        self.assertEqual(observed, list(host.STAGES))
        self.assertEqual(host.transition_log, list(host.STAGES))
        self.assertEqual(host.advance_count, 0)
        self.assertEqual(host.rejected_callbacks, [f"late-{stage}" for stage in host.STAGES])

    def test_r34_09_preserve_session_keeps_state_rng_and_checkpoint_but_resets_scheduler(self):
        host = self.make_host()
        host.scheduler_accumulator = 0.025
        before = copy.deepcopy(host.session)
        self.assertTrue(host.transition("world-B", "owner-B", "PRESERVE_SESSION"))
        self.assertEqual(host.session, before)
        self.assertEqual(host.scheduler_accumulator, 0.0)

    def test_r34_09_replace_session_replaces_state_and_resets_scheduler(self):
        host = self.make_host()
        host.scheduler_accumulator = 0.04
        replacement = {"game_state": {"chapter": 2, "x": 0},
                       "rng_state": 77, "save_checkpoint": None}
        self.assertTrue(host.transition("world-B", "owner-B", "REPLACE_SESSION", replacement))
        self.assertEqual(host.session, replacement)
        self.assertEqual(host.scheduler_accumulator, 0.0)
        replacement["game_state"]["x"] = 999
        self.assertEqual(host.session["game_state"]["x"], 0)

    def test_r34_09_failed_transition_stays_failed_and_does_not_resume(self):
        host = self.make_host()
        self.assertFalse(host.transition("world-B", "owner-B", "PRESERVE_SESSION",
                                         fail_at="attach_new_world"))
        self.assertEqual(host.lifecycle, "FAILED")
        self.assertEqual(host.world_id, "world-A")
        self.assertEqual(host.owner_id, "owner-A")
        with self.assertRaisesRegex(TransitionError, "not active"):
            host.advance("owner-A", 1)

    def test_r34_10_mapping_profile_round_trip_and_axis_mapping(self):
        profile = {"origin": [100.0, 200.0, 30.0], "x_axis": "x", "y_axis": "z",
                   "scale": [2.0, 0.5], "invert_y": True}
        target = map_logical_to_target(profile, (12.5, 40.0))
        self.assertEqual(target, (125.0, 200.0, 10.0))
        logical = map_target_to_logical(profile, target)
        self.assertAlmostEqual(logical[0], 12.5)
        self.assertAlmostEqual(logical[1], 40.0)

    def test_r34_10_invalid_profiles_are_rejected(self):
        base = {"origin": [0, 0, 0], "x_axis": "x", "y_axis": "y",
                "scale": [1, 1], "invert_y": False}
        invalid = []
        for change in (
            {"x_axis": "q"}, {"x_axis": "x", "y_axis": "x"},
            {"scale": [0, 1]}, {"scale": [1, float("nan")]},
            {"origin": [0, 0, float("inf")]}, {"invert_y": 1},
            {"extra": "not-in-schema"},
        ):
            profile = dict(base); profile.update(change); invalid.append(profile)
        for profile in invalid:
            with self.subTest(profile=profile), self.assertRaises(ValueError):
                validate_mapping_profile(profile)

    def test_r34_10_non_finite_points_are_rejected(self):
        profile = {"origin": [0, 0, 0], "x_axis": "x", "y_axis": "y",
                   "scale": [1, 1], "invert_y": False}
        with self.assertRaises(ValueError):
            map_logical_to_target(profile, (math.nan, 2))
        with self.assertRaises(ValueError):
            map_target_to_logical(profile, (1, 2, math.inf))


    def test_r34_09_failure_at_each_transition_stage_is_fail_closed(self):
        replacement = {"game_state": {"chapter": 2}, "rng_state": 77,
                       "save_checkpoint": {"id": "cp-new"}}
        for failed_stage in WorldTransitionHost.STAGES:
            with self.subTest(failed_stage=failed_stage):
                host = self.make_host()
                host.scheduler_accumulator = 0.025
                self.assertFalse(host.transition(
                    "world-B", "owner-B", "REPLACE_SESSION",
                    replacement, fail_at=failed_stage))
                failed_index = host.STAGES.index(failed_stage)
                self.assertEqual(host.lifecycle, "FAILED")
                self.assertEqual(host.generation, 1)
                self.assertEqual(host.transition_log, list(host.STAGES[:failed_index + 1]))
                self.assertEqual(host.world_id == "world-B",
                                 failed_index > host.STAGES.index("attach_new_world"))
                self.assertEqual(host.session == replacement,
                                 failed_index > host.STAGES.index("apply_session_policy"))
                self.assertEqual(host.scheduler_accumulator == 0.0,
                                 failed_index > host.STAGES.index("reset_scheduler"))
                with self.assertRaises(TransitionError):
                    host.advance(host.owner_id, 1)

    def test_r34_10_rejects_finite_inputs_that_overflow_mapping_results(self):
        profile = {"origin": [0.0, 0.0, 0.0], "x_axis": "x", "y_axis": "y",
                   "scale": [1e308, 1.0], "invert_y": False}
        with self.assertRaisesRegex(ValueError, "remain finite"):
            map_logical_to_target(profile, (2.0, 0.0))
        inverse_profile = {"origin": [-1e308, 0.0, 0.0], "x_axis": "x", "y_axis": "y",
                           "scale": [1.0, 1.0], "invert_y": False}
        with self.assertRaisesRegex(ValueError, "remain finite"):
            map_target_to_logical(inverse_profile, (1e308, 0.0, 0.0))

if __name__ == "__main__":
    unittest.main()
