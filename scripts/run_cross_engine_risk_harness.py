"""Single entry point for all Python cross-engine reference and risk tests."""
from __future__ import annotations

import sys
import unittest
from pathlib import Path


def main() -> int:
    repository_root = Path(__file__).resolve().parents[1]
    test_directory = repository_root / "tests" / "cross-engine"
    suite = unittest.defaultTestLoader.discover(
        start_dir=str(test_directory),
        pattern="test_*.py",
    )
    total = suite.countTestCases()
    print(f"Discovered {total} Python cross-engine tests.", flush=True)
    result = unittest.TextTestRunner(verbosity=2).run(suite)
    print(
        f"Cross-engine Python harness: {result.testsRun} run, "
        f"{len(result.failures)} failures, {len(result.errors)} errors.",
        flush=True,
    )
    return 0 if result.wasSuccessful() else 1


if __name__ == "__main__":
    raise SystemExit(main())
