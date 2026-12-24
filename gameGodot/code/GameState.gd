# Status: reference draft only; not imported, parsed, run, or tested in Godot.
# Source: game/rules/state.js at e957a057c41c16bbb87a4fc941238cab0d615395
# Purpose: represent the eight plain-data partitions of the current JavaScript GameState.
# This class is a data-shape reference, not a complete state factory, save system, or game runtime.

extends RefCounted
class_name GameStateData

# Chapter / area / checkpoint / quest / objective progress.
# Current source fields: chapterId, areaId, enteredAreaId, checkpointId,
# quests, objectiveId, stage.
var progress: Dictionary = {}

# Player position and facing, movement marker, build and inventory.
# Current source fields: x, y, facing, moving, build, items.
var player: Dictionary = {}

# Story and puzzle flags: { flagId: true }.
var flags: Dictionary = {}

# Event state by stable event ID. Runtime may contain in_progress entries;
# those entries are not eligible for the current save format.
var events: Dictionary = {}

# Temporary runtime world state (for example encounter/perception).
# The current V4 save boundary requires world to be empty.
var world: Dictionary = {}

# Puzzle ID -> part ID -> logical position.
var puzzles: Dictionary = {}

# Autopilot plan and route progress. This is logical progress, not a Node/Actor reference.
# Current fields: planId, stepIndex, phase, routeId, waypointIndex,
# bestDistance, stallSteps, stuckReason, actionSent, waitSteps, seenLineIndex.
var autopilot: Dictionary = {}

# Deterministic RNG state: seed and state.
var rng: Dictionary = {}


# Returns a new data object with independent nested Dictionary/Array values.
# This is a data-copy helper; it does not clone engine objects or external resources.
func duplicate_state() -> GameStateData:
    var copy := GameStateData.new()
    copy.progress = progress.duplicate(true)
    copy.player = player.duplicate(true)
    copy.flags = flags.duplicate(true)
    copy.events = events.duplicate(true)
    copy.world = world.duplicate(true)
    copy.puzzles = puzzles.duplicate(true)
    copy.autopilot = autopilot.duplicate(true)
    copy.rng = rng.duplicate(true)
    return copy


# Produces the plain Dictionary shape used by the current JS state/save contract.
# Save eligibility rules (checkpoint, empty world, completed events, etc.) are
# intentionally not implemented here; they belong to a separate save adapter.
func to_dictionary() -> Dictionary:
    return {
        "progress": progress.duplicate(true),
        "player": player.duplicate(true),
        "flags": flags.duplicate(true),
        "events": events.duplicate(true),
        "world": world.duplicate(true),
        "puzzles": puzzles.duplicate(true),
        "autopilot": autopilot.duplicate(true),
        "rng": rng.duplicate(true),
    }
