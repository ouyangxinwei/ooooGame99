class_name TrialStep
extends RefCounted
## One fixed logic step of the trial: the move, then the exits, in the order of game/rules/step.js.

const STEP_SECONDS := 1.0 / 60.0


static func create_state(data: Dictionary) -> Dictionary:
	var state: Dictionary = data["start"].duplicate(true)
	state["moving"] = false
	return state


## Changes state in place and returns the events of this step.
static func advance(state: Dictionary, dx: float, dy: float, data: Dictionary) -> Array[Dictionary]:
	var config: Dictionary = data["config"]
	var from_x: float = state["x"]
	var from_y: float = state["y"]
	var distance: float = config["playerSpeed"] * STEP_SECONDS
	var moved := MovementRules.move_body(from_x, from_y, dx, dy, distance, config["playerHalfSize"], data["areas"][state["areaId"]], state["flags"])
	state["x"] = moved["x"]
	state["y"] = moved["y"]
	state["moving"] = moved["moved"]
	state["facing"] = MovementRules.facing_for(dx, dy, state["facing"])
	return ExitRules.check(state, from_x, from_y, data)
