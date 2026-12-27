class_name TrialStep
extends RefCounted
## One fixed logic step of the trial, in the order of game/rules/step.js: the move, talking, the running fight, a fight that
## starts here, checkpoints, exits.

const STEP_SECONDS := 1.0 / 60.0


static func create_state(data: Dictionary) -> Dictionary:
	var state: Dictionary = data["start"].duplicate(true)
	state["moving"] = false
	state["encounter"] = null
	state["dialogue"] = null
	return state


## input: { dx, dy, attack, interact, advance }, the same from the keyboard and the autopilot. autopilot: its next notes.
## Changes state in place and returns the events of this step.
static func advance(state: Dictionary, input: Dictionary, autopilot: Dictionary, data: Dictionary) -> Array[Dictionary]:
	var config: Dictionary = data["config"]
	var from_x: float = state["x"]
	var from_y: float = state["y"]
	state["moving"] = false
	# The player stands still while reading, during an attack and after a lost fight.
	if state["dialogue"] == null and not CombatRules.is_movement_locked(state):
		var distance: float = config["playerSpeed"] * STEP_SECONDS
		var moved := MovementRules.move_body(from_x, from_y, input["dx"], input["dy"], distance, config["playerHalfSize"], data["areas"][state["areaId"]], state["flags"])
		state["x"] = moved["x"]
		state["y"] = moved["y"]
		state["moving"] = moved["moved"]
		state["facing"] = MovementRules.facing_for(input["dx"], input["dy"], state["facing"])
	var events: Array[Dictionary] = []
	if input["interact"]:
		events.append_array(StoryRules.interact(state, data))
	if input["advance"]:
		events.append_array(StoryRules.advance_dialogue(state, data))
	events.append_array(CombatRules.advance(state, input["attack"], data))
	events.append_array(CombatRules.start_if_entered(state, data))
	events.append_array(CheckpointRules.check(state, from_x, from_y, data))
	events.append_array(ExitRules.check(state, from_x, from_y, data))
	state["autopilot"] = autopilot
	return events
