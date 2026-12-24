import sys, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts"))
from cross_engine_host_stub import FixedStepScheduler, HostStub, HostError, StepResult, STEP_MS

class HostStubTests(unittest.TestCase):
    def make_host(self):
        return HostStub({"n": 0}, lambda state, intents: StepResult({"n": state["n"] + 1, "intents": intents}, []))
    def test_frame_advances_zero_through_five_steps(self):
        for count in range(6):
            host = self.make_host(); host.start()
            result = host.advance(count * STEP_MS)
            self.assertEqual(result["steps"], count)
    def test_scheduler_drops_backlog_and_reset_clears_accumulator(self):
        scheduler = FixedStepScheduler(10, 5)
        self.assertEqual(scheduler.advance(1000), {"steps": 5, "dropped": True})
        self.assertEqual(scheduler.advance(10), {"steps": 1, "dropped": False})
        scheduler.advance(9); scheduler.reset()
        self.assertEqual(scheduler.advance(2), {"steps": 0, "dropped": False})
    def test_one_shot_consumed_once_held_movement_repeats(self):
        consumed = []
        host = HostStub({"n": 0}, lambda state, intents: (consumed.append(intents) or StepResult({"n": state["n"] + 1}, [])))
        host.start(); host.enqueue_intent({"type":"interact"})
        host.set_held_intents([{"type":"move","dx":1,"dy":0}])
        host.advance(STEP_MS); host.advance(STEP_MS)
        self.assertEqual(consumed[0], [{"type":"interact"}, {"type":"move","dx":1,"dy":0}])
        self.assertEqual(consumed[1], [{"type":"move","dx":1,"dy":0}])
        self.assertEqual(host.state["n"], 2)
    def test_presentation_failure_does_not_rollback_committed_state(self):
        host = self.make_host(); host.start()
        host.subscribe(lambda *_: (_ for _ in ()).throw(RuntimeError("view failed")))
        host.advance(STEP_MS)
        self.assertEqual(host.state["n"], 1); self.assertEqual(host.presentation_errors, ["view failed"])
    def test_pause_resume_clears_accumulator_and_input(self):
        host = self.make_host(); host.start(); host.advance(STEP_MS/2)
        host.enqueue_intent({"type":"interact"}); host.pause(); host.resume()
        self.assertEqual(host.advance(STEP_MS/2)["steps"], 0)
        self.assertEqual(host.state["n"], 0)
    def test_replace_state_invalidates_generation_and_clears_input(self):
        host = self.make_host(); host.start(); old = host.generation
        host.enqueue_intent({"type":"interact"}); host.replace_state({"n": 10})
        self.assertFalse(host.accept_async_result(old, lambda h: h.replace_state({"n":99})))
        self.assertEqual(host.state, {"n":10})
    def test_shutdown_is_idempotent_and_rejects_new_work(self):
        host = self.make_host(); host.start(); host.shutdown(); host.shutdown()
        self.assertEqual(host.lifecycle, host.SHUTDOWN)
        self.assertEqual(host.advance(STEP_MS), {"steps":0,"dropped":False})
        with self.assertRaises(HostError): host.enqueue_intent({"type":"move"})
    def test_invalid_restore_does_not_replace_active_state(self):
        host = self.make_host(); host.start(); before = dict(host.state)
        invalid_save = {"rng":{"state":1.5}}
        def validate(candidate):
            if not isinstance(candidate["rng"]["state"], int): raise ValueError("invalid RNG state")
        with self.assertRaises(ValueError): host.restore_state(invalid_save, validate)
        self.assertEqual(host.state, before)

    def test_rule_failure_keeps_prior_steps_and_invalidates_host_work(self):
        calls = []
        def step(state, intents):
            calls.append(state["n"])
            if state["n"] == 1:
                raise RuntimeError("second step failed")
            return StepResult({"n": state["n"] + 1}, [{"id": f"event-{state['n'] + 1}"}])
        host = HostStub({"n": 0}, step)
        host.start()
        host.enqueue_intent({"type": "interact"})
        host.set_held_intents([{"type": "move", "dx": 1, "dy": 0}])
        old_generation = host.generation
        with self.assertRaisesRegex(RuntimeError, "second step failed"):
            host.advance(3 * STEP_MS)
        self.assertEqual(calls, [0, 1])
        self.assertEqual(host.state, {"n": 1})
        self.assertEqual(host.step_index, 1)
        self.assertEqual(host.failed_step, 2)
        self.assertEqual(host.lifecycle, host.FAILED)
        self.assertEqual(host.generation, old_generation + 1)
        self.assertEqual(host.scheduler.accumulator, 0.0)
        self.assertEqual(host.input._one_shot, [])
        self.assertEqual(host.input._held, [])
        self.assertEqual(host.diagnostics[-1]["committed"], 1)
        self.assertEqual(host.last_events, [{"id": "event-1"}])
        self.assertEqual(host.advance(STEP_MS), {"steps": 0, "dropped": False})

if __name__ == "__main__": unittest.main()
