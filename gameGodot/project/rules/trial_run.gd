class_name TrialRun
extends RefCounted
## Run control around the steps, as game/app/controller.js and session-saves.js do it: who gives the input, and going
## back to the last save after a lost fight. The save is a copy in memory.

var data: Dictionary
var state: Dictionary
## The last exit leads into an area the trial does not have: the player stays here, with the objective of here, and the run is over.
var stays_at_end := true
var ended := false
var _saved: Dictionary
var _restart_pending := false


func _init(trial: Dictionary) -> void:
	data = trial
	restart()


func restart() -> void:
	state = TrialStep.create_state(data)
	_saved = state.duplicate(true)
	_restart_pending = false
	ended = false


## keyboard: { dx, dy, attack, interact, advance }, or null to let the autopilot play this step.
func step(keyboard: Variant = null) -> Array[Dictionary]:
	var events: Array[Dictionary] = []
	if ended:
		return events
	# A lost fight is seen for one step, then the last save comes back before anything else happens.
	if _restart_pending:
		_restart_pending = false
		state = _saved.duplicate(true)
		events.append({"type": "encounter.restarted"})
	var plan := {"input": keyboard, "autopilot": state["autopilot"]} if keyboard != null else AutopilotRules.plan(state, data)
	var before := {"areaId": state["areaId"], "x": state["x"], "y": state["y"], "stage": state["stage"], "objectiveId": state["objectiveId"]}
	events.append_array(TrialStep.advance(state, plan["input"], plan["autopilot"], data))
	if stays_at_end and not data["areas"].has(state["areaId"]):
		ended = true
		state.merge(before, true)
		events = events.filter(func(event: Dictionary) -> bool: return event["type"] != "area.entered")
	for event in events:
		if event["type"] == "checkpoint.reached" and event["saveable"]:
			_save(keyboard != null)
		elif event["type"] == "encounter.failed":
			_restart_pending = true
	return events


## A save holds its checkpoint's own step of the plan, unless the autopilot is on that step already.
func _save(by_hand: bool) -> void:
	_saved = state.duplicate(true)
	for checkpoint: Dictionary in data["checkpoints"]:
		if checkpoint["id"] != state["checkpointId"]:
			continue
		var its: Dictionary = checkpoint["autopilot"]
		if by_hand or its["planId"] != state["autopilot"]["planId"] or its["stepIndex"] != state["autopilot"]["stepIndex"]:
			_saved["autopilot"] = its.duplicate()
