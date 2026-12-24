"""R3.6 deterministic World-transition and coordinate-mapping risk model.

This is an engine-agnostic simulation. It does not call Unreal APIs.
"""
from __future__ import annotations

import copy
import math


class TransitionError(RuntimeError):
    pass


class WorldTransitionHost:
    STAGES = ("pause_old", "invalidate_old_generation", "detach_old_world",
              "attach_new_world", "apply_session_policy", "reset_scheduler", "resume_new_world")

    def __init__(self, session, world_id="world-1", owner_id="host-1"):
        self.session = copy.deepcopy(session)
        self.world_id = world_id
        self.owner_id = owner_id
        self.generation = 0
        self.lifecycle = "ACTIVE"
        self.scheduler_accumulator = 0.0
        self.advance_count = 0
        self.transition_log = []
        self.accepted_callbacks = []
        self.rejected_callbacks = []

    def capture_callback_token(self):
        return self.generation

    def complete_async_callback(self, token, callback_id):
        if self.lifecycle != "ACTIVE" or token != self.generation:
            self.rejected_callbacks.append(callback_id)
            return False
        self.accepted_callbacks.append(callback_id)
        return True

    def advance(self, owner_id, steps=1):
        if self.lifecycle != "ACTIVE":
            raise TransitionError("host is not active")
        if owner_id != self.owner_id:
            raise TransitionError("advance owner mismatch")
        if isinstance(steps, bool) or not isinstance(steps, int) or steps < 0:
            raise ValueError("steps must be a non-negative integer")
        self.advance_count += steps
        return self.advance_count

    def transition(self, new_world_id, new_owner_id, policy, replacement_session=None,
                   fail_at=None, stage_observer=None):
        if self.lifecycle != "ACTIVE":
            raise TransitionError("transition requires an active host")
        if not new_world_id or not new_owner_id:
            raise ValueError("world and owner identifiers are required")
        if policy not in ("PRESERVE_SESSION", "REPLACE_SESSION"):
            raise ValueError("unsupported session policy")
        if policy == "REPLACE_SESSION" and replacement_session is None:
            raise ValueError("replacement session is required")
        old_session = copy.deepcopy(self.session)
        self.lifecycle = "TRANSITIONING"
        self.generation += 1
        for stage in self.STAGES:
            self.transition_log.append(stage)
            if stage_observer is not None:
                stage_observer(stage)
            if fail_at == stage:
                self.lifecycle = "FAILED"
                return False
            if stage == "apply_session_policy":
                if policy == "PRESERVE_SESSION":
                    self.session = old_session
                else:
                    self.session = copy.deepcopy(replacement_session)
            elif stage == "reset_scheduler":
                self.scheduler_accumulator = 0.0
            elif stage == "attach_new_world":
                self.world_id = new_world_id
                self.owner_id = new_owner_id
        self.lifecycle = "ACTIVE"
        return True


_AXES = ("x", "y", "z")


def validate_mapping_profile(profile):
    if not isinstance(profile, dict):
        raise ValueError("profile must be an object")
    required = {"origin", "x_axis", "y_axis", "scale", "invert_y"}
    if set(profile) != required:
        raise ValueError("profile fields do not match schema")
    origin = profile["origin"]
    scale = profile["scale"]
    if not isinstance(origin, (list, tuple)) or len(origin) != 3:
        raise ValueError("origin must contain three coordinates")
    if any(isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v)
           for v in origin):
        raise ValueError("origin coordinates must be finite numbers")
    if profile["x_axis"] not in _AXES or profile["y_axis"] not in _AXES:
        raise ValueError("unsupported target axis")
    if profile["x_axis"] == profile["y_axis"]:
        raise ValueError("target axes must be distinct")
    if not isinstance(scale, (list, tuple)) or len(scale) != 2:
        raise ValueError("scale must contain two values")
    if any(isinstance(v, bool) or not isinstance(v, (int, float)) or
           not math.isfinite(v) or v <= 0 for v in scale):
        raise ValueError("scale values must be finite and positive")
    if not isinstance(profile["invert_y"], bool):
        raise ValueError("invert_y must be boolean")
    return True


def map_logical_to_target(profile, point):
    validate_mapping_profile(profile)
    if not isinstance(point, (list, tuple)) or len(point) != 2:
        raise ValueError("logical point must contain x and y")
    if any(isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v)
           for v in point):
        raise ValueError("logical coordinates must be finite numbers")
    result = list(profile["origin"])
    x_index = _AXES.index(profile["x_axis"])
    y_index = _AXES.index(profile["y_axis"])
    result[x_index] += point[0] * profile["scale"][0]
    y_value = -point[1] if profile["invert_y"] else point[1]
    result[y_index] += y_value * profile["scale"][1]
    if any(not math.isfinite(value) for value in result):
        raise ValueError("mapped target coordinates must remain finite")
    return tuple(result)


def map_target_to_logical(profile, point):
    validate_mapping_profile(profile)
    if not isinstance(point, (list, tuple)) or len(point) != 3:
        raise ValueError("target point must contain three coordinates")
    if any(isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v)
           for v in point):
        raise ValueError("target coordinates must be finite numbers")
    x_index = _AXES.index(profile["x_axis"])
    y_index = _AXES.index(profile["y_axis"])
    x = (point[x_index] - profile["origin"][x_index]) / profile["scale"][0]
    y_delta = (point[y_index] - profile["origin"][y_index]) / profile["scale"][1]
    y = -y_delta if profile["invert_y"] else y_delta
    if not math.isfinite(x) or not math.isfinite(y):
        raise ValueError("mapped logical coordinates must remain finite")
    return (x, y)
