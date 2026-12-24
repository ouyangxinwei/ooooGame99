import sys
import unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts"))
from cross_engine_r35_risk_model import IntentArbiter, RiskHost
from cross_engine_host_stub import StepResult, HostError

class R35RiskModelTests(unittest.TestCase):
    def test_r34_01_merge_cancel_and_dedupe(self):
        a = IntentArbiter()
        a.ingest("keyboard", "move", "held", [1, 0])
        a.ingest("pad", "move", "held", [-1, 1])
        a.ingest("keyboard", "interact", "one-shot", sequence=3)
        a.ingest("pad", "interact", "one-shot", sequence=4)
        self.assertEqual(a.snapshot(), [{"type":"move","dx":0,"dy":1},{"type":"interact"}])
        a.ingest("a", "move", "held", [1, 0])
        a.ingest("b", "move", "held", [1, 0])
        self.assertEqual(a.snapshot(), [{"type":"move","dx":1,"dy":1}])

    def test_r34_02_step_boundary_input_is_deferred(self):
        pending = []
        def step(state, intents):
            if state["n"] == 0:
                pending.append({"type":"confirm"})
            return StepResult({"n":state["n"]+1,"intents":intents}, [])
        host = RiskHost({"n":0}, step); host.start()
        host.advance_steps(1)
        self.assertEqual(host.state["intents"], [])
        host.advance_steps(1, lambda: pending.pop(0))
        self.assertEqual(host.state["intents"], {"type":"confirm"})

    def test_r34_03_disconnect_clears_only_one_source(self):
        a = IntentArbiter()
        a.ingest("pad", "move", "held", [1,0])
        a.ingest("keyboard", "move", "held", [0,1])
        a.disconnect("pad")
        self.assertEqual(a.snapshot(), [{"type":"move","dx":0,"dy":1}])

    def test_r34_04_candidate_mutation_is_not_committed_on_failure(self):
        def fail(state, intents):
            state["n"] = 100
            raise RuntimeError("rule failed")
        h = RiskHost({"n":0}, fail); h.start()
        with self.assertRaisesRegex(RuntimeError, "rule failed"):
            h.advance_steps(1)
        self.assertEqual(h.state, {"n":0})
        self.assertEqual(h.lifecycle, "FAILED")
        self.assertEqual(h.failed_step, 1)

    def test_r34_05_prior_steps_commit_and_later_steps_stop(self):
        calls = []
        def step(state, intents):
            calls.append(state["n"])
            if len(calls) == 2:
                raise RuntimeError("step two")
            return StepResult({"n":state["n"]+1}, [{"id":"step-event"}])
        h = RiskHost({"n":0}, step); h.start()
        with self.assertRaisesRegex(RuntimeError, "step two"):
            h.advance_steps(3)
        self.assertEqual(calls, [0,1])
        self.assertEqual(h.state, {"n":1})
        self.assertEqual(h.failed_step, 2)
        self.assertEqual(h.lifecycle, "FAILED")
        self.assertEqual(h.generation, 1)

    def test_r34_06_subscriber_failure_does_not_block_next_subscriber(self):
        received = []
        h = RiskHost({"n":0}, lambda s, i: StepResult({"n":s["n"]+1}, [{"id":"e"}]))
        h.subscribe("broken", lambda *_: (_ for _ in ()).throw(RuntimeError("view down")))
        h.subscribe("healthy", lambda state, events: received.append((state["n"], events)))
        h.start(); h.advance_steps(1)
        self.assertEqual(len(received), 1)
        self.assertEqual(h.diagnostics[0]["subscriberId"], "broken")
        self.assertEqual(h.state, {"n":1})

    def test_r34_07_presentation_failure_does_not_retry_rule_step(self):
        calls = []
        h = RiskHost({"n":0}, lambda s, i: (calls.append(1) or StepResult({"n":s["n"]+1}, [])))
        h.subscribe("broken", lambda *_: (_ for _ in ()).throw(RuntimeError("view down")))
        h.subscribe("healthy", lambda *_: None)
        h.start(); h.advance_steps(1)
        self.assertEqual(len(calls), 1)
        self.assertEqual(h.lifecycle, "RUNNING")
        self.assertEqual(h.state, {"n":1})

    def test_r34_01_rejects_non_finite_and_non_discrete_axes(self):
        for value in (float("nan"), float("inf"), float("-inf"), 0.5, -0.5):
            with self.subTest(value=value):
                arbiter = IntentArbiter()
                with self.assertRaises(ValueError):
                    arbiter.ingest("pad", "move", "held", [value, 0])

    def test_r34_01_one_shot_order_uses_sequence_not_ingest_order(self):
        first = IntentArbiter()
        first.ingest("pad", "cancel", "one-shot", sequence=30)
        first.ingest("keyboard", "interact", "one-shot", sequence=10)
        first.ingest("pad", "confirm", "one-shot", sequence=20)
        second = IntentArbiter()
        second.ingest("pad", "confirm", "one-shot", sequence=20)
        second.ingest("pad", "cancel", "one-shot", sequence=30)
        second.ingest("keyboard", "interact", "one-shot", sequence=10)
        expected = [{"type":"interact"},{"type":"confirm"},{"type":"cancel"}]
        self.assertEqual(first.snapshot(), expected)
        self.assertEqual(second.snapshot(), expected)

if __name__ == "__main__":
    unittest.main()
