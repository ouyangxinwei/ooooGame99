"""CASE-06 is replayed by the independent Python geometry model."""
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts"))
from cross_engine_geometry_reference import validate

class GeometryCase06Tests(unittest.TestCase):
    def test_case06_vectors_match_independent_reference(self):
        vector_dir = ROOT / "todoCommon/优先做/26-cross-engine-development/vectors/CASE-06"
        count, _digest = validate(vector_dir)
        self.assertEqual(count, 27)

if __name__ == "__main__":
    unittest.main()
