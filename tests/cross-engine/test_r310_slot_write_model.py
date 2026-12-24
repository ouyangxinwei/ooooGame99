import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts"))
from cross_engine_r310_slot_write_model import SlotWriteModel, SlotWriteError


class R310SlotWriteTests(unittest.TestCase):
    def ready(self, model, rid):
        model.write_temp(rid)
        model.validate_temp(rid)

    def seed(self, model):
        rid = model.begin_save("slot-A", {"version": 1})
        self.ready(model, rid)
        self.assertTrue(model.commit(rid)["committed"])

    def test_fifo_serializes_same_slot_and_commits_in_request_order(self):
        model = SlotWriteModel(SlotWriteModel.FIFO)
        first = model.begin_save("slot-A", {"version": 1})
        second = model.begin_save("slot-A", {"version": 2})
        with self.assertRaisesRegex(SlotWriteError, "waiting_for_earlier"):
            model.write_temp(second)
        self.ready(model, first)
        self.assertTrue(model.commit(first)["committed"])
        self.ready(model, second)
        self.assertTrue(model.commit(second)["committed"])
        self.assertEqual(model.recover("slot-A")["record"]["payload"], {"version": 2})

    def test_latest_wins_rejects_old_request_when_completion_order_reverses(self):
        model = SlotWriteModel(SlotWriteModel.LATEST_WINS)
        first = model.begin_save("slot-A", {"version": 1})
        second = model.begin_save("slot-A", {"version": 2})
        self.assertEqual(model.requests[first]["status"], "superseded")
        self.ready(model, second)
        self.assertEqual(model.commit(first)["reason"], "superseded")
        self.assertTrue(model.commit(second)["committed"])
        self.assertEqual(model.recover("slot-A")["record"]["payload"], {"version": 2})

    def test_latest_wins_does_not_revive_old_request_if_newest_fails(self):
        model = SlotWriteModel(SlotWriteModel.LATEST_WINS)
        old = model.begin_save("slot-A", {"version": 1})
        new = model.begin_save("slot-A", {"version": 2})
        self.ready(model, new)
        self.assertEqual(model.commit(new, replace_fails=True)["reason"], "replace_failed")
        self.assertEqual(model.requests[old]["status"], "superseded")
        self.assertFalse(model.recover("slot-A")["available"])

    def test_ordered_commit_allows_parallel_prepare_but_orders_commit(self):
        model = SlotWriteModel(SlotWriteModel.ORDERED_COMMIT)
        first = model.begin_save("slot-A", {"version": 1})
        second = model.begin_save("slot-A", {"version": 2})
        self.ready(model, second)
        self.ready(model, first)
        self.assertEqual(model.commit(second)["reason"], "waiting_for_earlier")
        self.assertTrue(model.commit(first)["committed"])
        self.assertTrue(model.commit(second)["committed"])
        self.assertEqual(model.recover("slot-A")["record"]["seq"], 2)

    def test_fifo_continues_after_earlier_request_fails(self):
        model = SlotWriteModel(SlotWriteModel.FIFO)
        first = model.begin_save("slot-A", {"version": 1})
        second = model.begin_save("slot-A", {"version": 2})
        self.ready(model, first)
        self.assertEqual(model.commit(first, replace_fails=True)["reason"], "replace_failed")
        self.ready(model, second)
        self.assertTrue(model.commit(second)["committed"])

    def test_snapshot_is_detached_from_mutable_source(self):
        model = SlotWriteModel()
        source = {"progress": {"level": 1}}
        rid = model.begin_save("slot-A", source)
        source["progress"]["level"] = 99
        self.ready(model, rid)
        self.assertTrue(model.commit(rid)["committed"])
        self.assertEqual(model.recover("slot-A")["record"]["payload"]["progress"]["level"], 1)

    def test_partial_write_interruption_preserves_old_valid_save(self):
        model = SlotWriteModel()
        self.seed(model)
        rid = model.begin_save("slot-A", {"version": 2})
        model.begin_temp_write(rid)
        model.interrupt(rid, "partial_write")
        self.assertEqual(model.recover("slot-A")["record"]["payload"], {"version": 1})

    def test_interruption_after_temp_write_preserves_old_valid_save(self):
        model = SlotWriteModel()
        self.seed(model)
        rid = model.begin_save("slot-A", {"version": 2})
        model.write_temp(rid)
        model.interrupt(rid, "after_write")
        self.assertEqual(model.recover("slot-A")["record"]["payload"], {"version": 1})

    def test_interruption_after_validation_does_not_promote_temp(self):
        model = SlotWriteModel()
        self.seed(model)
        rid = model.begin_save("slot-A", {"version": 2})
        self.ready(model, rid)
        model.interrupt(rid, "after_validation")
        self.assertEqual(model.recover("slot-A")["record"]["payload"], {"version": 1})

    def test_interruption_before_replace_preserves_old_record(self):
        model = SlotWriteModel()
        self.seed(model)
        rid = model.begin_save("slot-A", {"version": 2})
        self.ready(model, rid)
        model.interrupt(rid, "before_replace")
        self.assertEqual(model.recover("slot-A")["record"]["payload"], {"version": 1})

    def test_replace_success_commits_new_record(self):
        model = SlotWriteModel()
        self.seed(model)
        rid = model.begin_save("slot-A", {"version": 2})
        self.ready(model, rid)
        self.assertTrue(model.commit(rid)["committed"])
        self.assertEqual(model.recover("slot-A")["record"]["payload"], {"version": 2})

    def test_replace_failure_preserves_old_record(self):
        model = SlotWriteModel()
        self.seed(model)
        rid = model.begin_save("slot-A", {"version": 2})
        self.ready(model, rid)
        self.assertEqual(model.commit(rid, replace_fails=True)["reason"], "replace_failed")
        self.assertEqual(model.recover("slot-A")["record"]["payload"], {"version": 1})

    def test_corrupt_temp_is_rejected_without_touching_old_record(self):
        model = SlotWriteModel()
        self.seed(model)
        rid = model.begin_save("slot-A", {"version": 2})
        model.write_temp(rid)
        model.corrupt_temp(rid, {"version": 999})
        with self.assertRaisesRegex(SlotWriteError, "checksum"):
            model.validate_temp(rid)
        self.assertEqual(model.recover("slot-A")["record"]["payload"], {"version": 1})

    def test_corrupt_committed_record_does_not_replace_active_state(self):
        model = SlotWriteModel()
        self.seed(model)
        model.corrupt_committed("slot-A", {"broken": True})
        active = {"live": "keep"}
        result = model.restore_into("slot-A", active)
        self.assertFalse(result["restored"])
        self.assertEqual(result["reason"], "committed_record_corrupt")
        self.assertEqual(result["state"], active)

    def test_cancelled_request_cannot_write_or_commit(self):
        model = SlotWriteModel()
        rid = model.begin_save("slot-A", {"version": 1})
        self.assertTrue(model.cancel(rid))
        with self.assertRaisesRegex(SlotWriteError, "not active"):
            model.write_temp(rid)
        self.assertEqual(model.commit(rid)["reason"], "already_cancelled")

    def test_retry_is_new_request_and_old_attempt_stays_interrupted(self):
        model = SlotWriteModel()
        old = model.begin_save("slot-A", {"version": 1})
        self.ready(model, old)
        model.interrupt(old, "before_replace")
        retry = model.begin_save("slot-A", {"version": 2})
        self.ready(model, retry)
        self.assertTrue(model.commit(retry)["committed"])
        self.assertEqual(model.requests[old]["status"], "interrupted")
        self.assertEqual(model.recover("slot-A")["record"]["payload"], {"version": 2})

    def test_generation_change_rejects_old_completion(self):
        model = SlotWriteModel()
        rid = model.begin_save("slot-A", {"version": 1})
        self.ready(model, rid)
        model.invalidate_generation("world-transition")
        self.assertEqual(model.commit(rid)["reason"], "stale_generation")
        self.assertFalse(model.recover("slot-A")["available"])

    def test_failure_in_one_slot_does_not_affect_another(self):
        model = SlotWriteModel()
        a = model.begin_save("slot-A", {"version": "A"})
        b = model.begin_save("slot-B", {"version": "B"})
        self.ready(model, a)
        self.ready(model, b)
        self.assertEqual(model.commit(a, replace_fails=True)["reason"], "replace_failed")
        self.assertTrue(model.commit(b)["committed"])
        self.assertFalse(model.recover("slot-A")["available"])
        self.assertEqual(model.recover("slot-B")["record"]["payload"], {"version": "B"})

    def test_first_save_interrupted_leaves_empty_slot_unavailable(self):
        model = SlotWriteModel()
        rid = model.begin_save("empty-slot", {"version": 1})
        model.write_temp(rid)
        model.interrupt(rid, "after_write")
        self.assertEqual(model.recover("empty-slot"),
                         {"available": False, "reason": "no_committed_record"})

    def test_duplicate_commit_is_rejected(self):
        model = SlotWriteModel()
        rid = model.begin_save("slot-A", {"version": 1})
        self.ready(model, rid)
        self.assertTrue(model.commit(rid)["committed"])
        self.assertEqual(model.commit(rid)["reason"], "already_committed")

    def test_non_json_payload_is_rejected_at_acceptance(self):
        model = SlotWriteModel()
        with self.assertRaises(TypeError):
            model.begin_save("slot-A", {"bad": object()})


if __name__ == "__main__":
    unittest.main()
