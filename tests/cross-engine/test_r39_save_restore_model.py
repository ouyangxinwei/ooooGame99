import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts"))
from cross_engine_r39_save_restore_model import SaveRestoreHost
from cross_engine_r39_mapping_profile import validate_profile, logical_to_target, target_to_logical, validate_calibration


def accept_object(candidate):
    if not isinstance(candidate, dict) or candidate.get("valid") is not True:
        raise ValueError("save.invalid")


class R39SaveRestoreTests(unittest.TestCase):
    def make_host(self):
        return SaveRestoreHost({"checkpoint": "cp-01", "value": 1})

    def test_save_snapshot_is_detached_from_later_live_state_changes(self):
        host = self.make_host()
        operation = host.begin_save()
        host.state["value"] = 99
        self.assertEqual(operation["snapshot"]["value"], 1)
        self.assertEqual(host.complete_save(operation["token"]), {"accepted": True, "saved": True})

    def test_save_completion_after_state_replacement_is_stale(self):
        host = self.make_host()
        operation = host.begin_save()
        host.replace_state({"checkpoint": "cp-02"})
        self.assertEqual(host.complete_save(operation["token"]),
                         {"accepted": False, "reason": "stale_generation"})

    def test_save_completion_after_shutdown_is_rejected(self):
        host = self.make_host()
        operation = host.begin_save()
        host.shutdown()
        self.assertEqual(host.complete_save(operation["token"])["accepted"], False)

    def test_latest_restore_request_wins_even_when_older_finishes_later(self):
        host = self.make_host()
        older, newer = host.begin_restore(), host.begin_restore()
        self.assertTrue(host.complete_restore(newer, {"valid": True, "value": 3}, accept_object)["accepted"])
        self.assertEqual(host.complete_restore(older, {"valid": True, "value": 2}, accept_object)["reason"],
                         "unknown_or_duplicate")
        self.assertEqual(host.state, {"valid": True, "value": 3})

    def test_older_restore_is_rejected_as_superseded_before_newer_finishes(self):
        host = self.make_host()
        older, newer = host.begin_restore(), host.begin_restore()
        self.assertEqual(host.complete_restore(older, {"valid": True}, accept_object)["reason"], "superseded")
        self.assertTrue(host.complete_restore(newer, {"valid": True}, accept_object)["accepted"])

    def test_restore_from_invalidated_world_generation_is_rejected(self):
        host = self.make_host()
        token = host.begin_restore()
        host.invalidate_generation("world-transition")
        self.assertEqual(host.complete_restore(token, {"valid": True}, accept_object)["reason"],
                         "unknown_or_duplicate")
        self.assertEqual(host.state, {"checkpoint": "cp-01", "value": 1})

    def test_invalid_restore_preserves_state_generation_scheduler_and_inputs(self):
        host = self.make_host()
        host.set_scheduler_accumulator(0.012)
        host.queue_input({"type": "confirm"})
        host.queue_input({"type": "move"}, held=True)
        before = (host.state.copy(), host.generation, host.scheduler_accumulator,
                  list(host.one_shot_inputs), list(host.held_inputs))
        token = host.begin_restore()
        self.assertEqual(host.complete_restore(token, {"valid": False}, accept_object)["reason"],
                         "invalid_candidate")
        self.assertEqual((host.state, host.generation, host.scheduler_accumulator,
                          host.one_shot_inputs, host.held_inputs), before)

    def test_valid_restore_commits_atomically_and_invalidates_old_save_callback(self):
        host = self.make_host()
        host.set_scheduler_accumulator(0.02)
        host.queue_input({"type": "confirm"})
        host.queue_input({"type": "move"}, held=True)
        pending_save = host.begin_save()
        token = host.begin_restore()
        result = host.complete_restore(token, {"valid": True, "value": 8}, accept_object)
        self.assertTrue(result["accepted"])
        self.assertEqual(host.state, {"valid": True, "value": 8})
        self.assertEqual(host.generation, 1)
        self.assertEqual(host.scheduler_accumulator, 0.0)
        self.assertEqual(host.one_shot_inputs, [])
        self.assertEqual(host.held_inputs, [])
        self.assertEqual(host.complete_save(pending_save["token"])["reason"], "stale_generation")

    def test_duplicate_restore_callback_is_rejected(self):
        host = self.make_host()
        token = host.begin_restore()
        self.assertTrue(host.complete_restore(token, {"valid": True}, accept_object)["accepted"])
        self.assertEqual(host.complete_restore(token, {"valid": True}, accept_object)["reason"],
                         "unknown_or_duplicate")

    def test_restore_callback_after_shutdown_is_rejected(self):
        host = self.make_host()
        token = host.begin_restore()
        host.shutdown()
        self.assertEqual(host.complete_restore(token, {"valid": True}, accept_object)["reason"],
                         "unknown_or_duplicate")

    def test_failed_save_callback_does_not_mutate_game_state(self):
        host = self.make_host()
        before = host.state.copy()
        result = host.complete_save(host.begin_save()["token"], False)
        self.assertEqual(result, {"accepted": True, "saved": False})
        self.assertEqual(host.state, before)

    def test_scheduler_accumulator_rejects_non_finite_values(self):
        host = self.make_host()
        for value in (float("nan"), float("inf"), -1, True):
            with self.subTest(value=value), self.assertRaises(ValueError):
                host.set_scheduler_accumulator(value)


class R39MappingProfileTests(unittest.TestCase):
    def profile(self, **changes):
        value = {
            "schema_version": 1, "profile_id": "CH01-UE-PLANE-A",
            "logical_size": [960, 540], "anchor": "top_left",
            "target_origin": [100, 200, 30], "x_axis": "x", "y_axis": "z",
            "scale": [0.5, 0.5], "target_unit": "cm", "invert_y": True,
            "bounds_policy": "reject", "round_trip_tolerance": 0.01,
            "calibration_samples": [
                {"logical": [0, 0], "expected_target": [100, 200, 30]},
                {"logical": [960, 540], "expected_target": [580, 200, -240]},
                {"logical": [480, 270], "expected_target": [340, 200, -105]},
            ],
        }
        value.update(changes)
        return value

    def test_profile_schema_is_closed_versioned_and_finite(self):
        profile = self.profile()
        self.assertTrue(validate_profile(profile))
        for invalid in (
            {**profile, "schema_version": 2},
            {**profile, "schema_version": True},
            {**profile, "unexpected": True},
            {**profile, "logical_size": [0, 540]},
            {**profile, "scale": [1, float("inf")]},
            {**profile, "anchor": "bottom_left"},
            {**profile, "bounds_policy": "wrap"},
            {**profile, "round_trip_tolerance": -1},
        ):
            with self.subTest(invalid=invalid), self.assertRaises(ValueError):
                validate_profile(invalid)

    def test_top_left_mapping_and_inverse_round_trip(self):
        profile = self.profile()
        target = logical_to_target(profile, (480, 270))
        self.assertEqual(target, (340.0, 200.0, -105.0))
        logical = target_to_logical(profile, target)
        self.assertAlmostEqual(logical[0], 480)
        self.assertAlmostEqual(logical[1], 270)

    def test_center_anchor_maps_logical_center_to_target_origin(self):
        profile = self.profile(anchor="center")
        self.assertEqual(logical_to_target(profile, (480, 270)), (100.0, 200.0, 30.0))

    def test_bounds_policy_reject_clamp_and_allow(self):
        with self.assertRaisesRegex(ValueError, "outside configured bounds"):
            logical_to_target(self.profile(), (-1, 0))
        clamp = self.profile(bounds_policy="clamp")
        self.assertEqual(logical_to_target(clamp, (-1, 600)), logical_to_target(clamp, (0, 540)))
        allow = self.profile(bounds_policy="allow")
        self.assertEqual(logical_to_target(allow, (-1, 600)), (99.5, 200.0, -270.0))

    def test_target_point_must_belong_to_configured_plane(self):
        with self.assertRaisesRegex(ValueError, "outside configured plane"):
            target_to_logical(self.profile(), (340, 201, -105))

    def test_calibration_samples_pass_and_detect_wrong_profile(self):
        self.assertTrue(validate_calibration(self.profile())["passed"])
        self.assertFalse(validate_calibration(self.profile(scale=[0.6, 0.5]))["passed"])

    def test_calibration_requires_at_least_one_sample(self):
        with self.assertRaisesRegex(ValueError, "at least one"):
            validate_calibration(self.profile(calibration_samples=[]))


if __name__ == "__main__":
    unittest.main()
