"""R3.9 versioned logical-to-target coordinate profile and calibration model."""
from __future__ import annotations
import math

AXES = ("x", "y", "z")
PROFILE_KEYS = {
    "schema_version", "profile_id", "logical_size", "anchor", "target_origin",
    "x_axis", "y_axis", "scale", "target_unit", "invert_y", "bounds_policy",
    "round_trip_tolerance", "calibration_samples",
}


def _finite(value):
    return not isinstance(value, bool) and isinstance(value, (int, float)) and math.isfinite(value)


def _vector(value, length, label):
    if not isinstance(value, (list, tuple)) or len(value) != length:
        raise ValueError(f"{label} must contain {length} values")
    if not all(_finite(item) for item in value):
        raise ValueError(f"{label} values must be finite numbers")
    return tuple(float(item) for item in value)


def validate_profile(profile):
    if not isinstance(profile, dict) or set(profile) != PROFILE_KEYS:
        raise ValueError("profile fields do not match R3.9 schema")
    version = profile["schema_version"]
    if isinstance(version, bool) or not isinstance(version, int) or version != 1:
        raise ValueError("unsupported mapping profile schema version")
    if not isinstance(profile["profile_id"], str) or not profile["profile_id"]:
        raise ValueError("profile_id is required")
    width, height = _vector(profile["logical_size"], 2, "logical_size")
    if width <= 0 or height <= 0:
        raise ValueError("logical_size values must be positive")
    _vector(profile["target_origin"], 3, "target_origin")
    if profile["x_axis"] not in AXES or profile["y_axis"] not in AXES:
        raise ValueError("unsupported target axis")
    if profile["x_axis"] == profile["y_axis"]:
        raise ValueError("target axes must be distinct")
    sx, sy = _vector(profile["scale"], 2, "scale")
    if sx <= 0 or sy <= 0:
        raise ValueError("scale values must be positive")
    if profile["anchor"] not in ("top_left", "center"):
        raise ValueError("anchor must be top_left or center")
    if not isinstance(profile["target_unit"], str) or not profile["target_unit"]:
        raise ValueError("target_unit is required")
    if not isinstance(profile["invert_y"], bool):
        raise ValueError("invert_y must be boolean")
    if profile["bounds_policy"] not in ("allow", "clamp", "reject"):
        raise ValueError("unsupported bounds_policy")
    tolerance = profile["round_trip_tolerance"]
    if not _finite(tolerance) or tolerance < 0:
        raise ValueError("round_trip_tolerance must be finite and non-negative")
    samples = profile["calibration_samples"]
    if not isinstance(samples, list):
        raise ValueError("calibration_samples must be an array")
    for sample in samples:
        if not isinstance(sample, dict) or set(sample) != {"logical", "expected_target"}:
            raise ValueError("invalid calibration sample shape")
        _vector(sample["logical"], 2, "calibration logical point")
        _vector(sample["expected_target"], 3, "calibration expected target")
    return True


def _apply_bounds(profile, point):
    width, height = profile["logical_size"]
    x, y = point
    if profile["bounds_policy"] == "reject" and not (0 <= x <= width and 0 <= y <= height):
        raise ValueError("logical point is outside configured bounds")
    if profile["bounds_policy"] == "clamp":
        x, y = min(width, max(0.0, x)), min(height, max(0.0, y))
    return x, y


def _anchor_offset(profile):
    if profile["anchor"] == "center":
        return profile["logical_size"][0] / 2.0, profile["logical_size"][1] / 2.0
    return 0.0, 0.0


def logical_to_target(profile, point):
    validate_profile(profile)
    x, y = _apply_bounds(profile, _vector(point, 2, "logical point"))
    anchor_x, anchor_y = _anchor_offset(profile)
    sx, sy = profile["scale"]
    dx = (x - anchor_x) * sx
    dy = (y - anchor_y) * sy * (-1.0 if profile["invert_y"] else 1.0)
    result = list(profile["target_origin"])
    xi, yi = AXES.index(profile["x_axis"]), AXES.index(profile["y_axis"])
    result[xi] += dx
    result[yi] += dy
    if not all(math.isfinite(value) for value in result):
        raise ValueError("mapped target coordinates must remain finite")
    return tuple(result)


def target_to_logical(profile, point):
    validate_profile(profile)
    target = _vector(point, 3, "target point")
    xi, yi = AXES.index(profile["x_axis"]), AXES.index(profile["y_axis"])
    plane = next(index for index in range(3) if index not in (xi, yi))
    if abs(target[plane] - profile["target_origin"][plane]) > profile["round_trip_tolerance"]:
        raise ValueError("target point is outside configured plane")
    sx, sy = profile["scale"]
    anchor_x, anchor_y = _anchor_offset(profile)
    x = (target[xi] - profile["target_origin"][xi]) / sx + anchor_x
    dy = (target[yi] - profile["target_origin"][yi]) / sy
    y = (-dy if profile["invert_y"] else dy) + anchor_y
    if not math.isfinite(x) or not math.isfinite(y):
        raise ValueError("mapped logical coordinates must remain finite")
    return _apply_bounds(profile, (x, y))


def validate_calibration(profile):
    validate_profile(profile)
    samples = profile["calibration_samples"]
    if not samples:
        raise ValueError("at least one calibration sample is required")
    tolerance = profile["round_trip_tolerance"]
    results = []
    for index, sample in enumerate(samples):
        actual = logical_to_target(profile, sample["logical"])
        expected = sample["expected_target"]
        error = max(abs(actual[axis] - expected[axis]) for axis in range(3))
        results.append({"sample": index, "max_axis_error": error, "passed": error <= tolerance})
    return {"passed": all(item["passed"] for item in results), "samples": results}
