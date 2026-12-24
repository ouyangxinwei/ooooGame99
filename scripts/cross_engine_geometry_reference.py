"""Independent standard-library replay for CASE-06; does not import game modules."""
from __future__ import annotations
import argparse
import hashlib
import json
from pathlib import Path

def rects_overlap(a, b):
    return (a["x"] < b["x"] + b["w"] and b["x"] < a["x"] + a["w"]
            and a["y"] < b["y"] + b["h"] and b["y"] < a["y"] + a["h"])

def grow_rect(rect, by):
    return {"x": rect["x"] - by, "y": rect["y"] - by,
            "w": rect["w"] + 2 * by, "h": rect["h"] + 2 * by}

def segment_intersects_rect(a, b, rect):
    dx, dy = b["x"] - a["x"], b["y"] - a["y"]
    t0, t1 = 0.0, 1.0
    edges = [(-dx, a["x"] - rect["x"]),
             (dx, rect["x"] + rect["w"] - a["x"]),
             (-dy, a["y"] - rect["y"]),
             (dy, rect["y"] + rect["h"] - a["y"])]
    for p, q in edges:
        if p == 0:
            if q < 0:
                return False
        else:
            ratio = q / p
            if p < 0:
                t0 = max(t0, ratio)
            else:
                t1 = min(t1, ratio)
            if t0 > t1:
                return False
    return True

def replay(vector):
    actual = {"rectsOverlap": [], "growRect": [], "segmentIntersectsRect": []}
    for item in vector["groups"]["rectsOverlap"]:
        actual["rectsOverlap"].append({"id": item["id"], "actual": rects_overlap(item["input"]["a"], item["input"]["b"])})
    for item in vector["groups"]["growRect"]:
        actual["growRect"].append({"id": item["id"], "actual": grow_rect(item["input"]["rect"], item["input"]["by"])})
    for item in vector["groups"]["segmentIntersectsRect"]:
        value = item["input"]
        actual["segmentIntersectsRect"].append({"id": item["id"], "actual": segment_intersects_rect(value["a"], value["b"], value["rect"])})
    return actual

def validate(directory: Path):
    manifest = json.loads((directory / "manifest.json").read_text(encoding="utf-8"))
    raw = (directory / "CASE-06.json").read_bytes()
    digest = hashlib.sha256(raw).hexdigest()
    if manifest["files"]["CASE-06.json"] != digest:
        raise AssertionError("CASE-06 SHA-256 mismatch")
    vector = json.loads(raw)
    actual = replay(vector)
    checked = 0
    for group, rows in actual.items():
        expected = {item["id"]: item["expected"] for item in vector["groups"][group]}
        if len(rows) != len(expected):
            raise AssertionError(f"{group}: vector count mismatch")
        for row in rows:
            if row["actual"] != expected[row["id"]]:
                raise AssertionError(f'{row["id"]}: {row["actual"]!r} != {expected[row["id"]]!r}')
            checked += 1
    if checked != 27:
        raise AssertionError(f"Expected 27 vectors, checked {checked}")
    return checked, digest

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--vectors-dir", type=Path, required=True)
    args = parser.parse_args()
    count, digest = validate(args.vectors_dir)
    print(f"CASE-06 independent Python replay passed: {count}/27; SHA-256 {digest}")

if __name__ == "__main__":
    main()
