# Status: L2 — GDScript structure draft; not imported or run.
# Source: game/rules/state.js at e957a057c41c16bbb87a4fc941238cab0d615395
extends RefCounted
class_name GameStateData

# Mirrors the eight top-level partitions returned by the current JS state factory.
var progress: Dictionary = {}
var player: Dictionary = {}
var flags: Dictionary = {}
var events: Dictionary = {}
var world: Dictionary = {}
var puzzles: Dictionary = {}
var autopilot: Dictionary = {}
var rng: Dictionary = {}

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
