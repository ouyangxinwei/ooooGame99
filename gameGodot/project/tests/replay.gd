extends SceneTree
## Plays tests/generated/cases*.json through the rules. tools/check-parity.js writes those files and compares.
## Godot --headless --path gameGodot/project --script res://tests/replay.gd -- <part>

const FOLDER := "res://tests/generated/"


func _init() -> void:
	var part := OS.get_cmdline_user_args()[0]
	var data: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://data/trial.json"))
	var results := []
	for case: Dictionary in JSON.parse_string(FileAccess.get_file_as_string(FOLDER + "cases-%s.json" % part)):
		results.append(_play(case, data))
	var file := FileAccess.open(FOLDER + "results-%s.json" % part, FileAccess.WRITE)
	# Full precision: rounding here would hide differences.
	file.store_string(JSON.stringify(results, "", false, true))
	file.close()
	quit()


func _play(case: Dictionary, data: Dictionary) -> Array:
	var its_data := data.duplicate()
	its_data["start"] = case["start"]
	var run := TrialRun.new(its_data)
	run.stays_at_end = false
	if case["start"].has("encounter"):
		run.state["encounter"] = case["start"]["encounter"].duplicate(true)
		run.state["events"][data["encounter"]["eventId"]] = "in_progress"
	var rows := []
	for input: Array in case["inputs"]:
		# [steps] is the autopilot, [steps, dx, dy, attack, interact, advance] the keyboard.
		var keyboard: Variant = null if input.size() == 1 else {"dx": input[1], "dy": input[2], "attack": input[3], "interact": input[4], "advance": input[5]}
		for i in int(input[0]):
			if keyboard == null:
				var before := run.state.hash()
				AutopilotRules.plan(run.state, its_data)
				if run.state.hash() != before:
					push_error("the autopilot changed the state itself")
			var told := []
			for event in run.step(keyboard):
				told.append(event.values())
			rows.append(_row(run.state, told, data["interactables"]))
			if not data["areas"].has(run.state["areaId"]):
				return rows
	return rows


## [numbers that may differ by rounding, whole numbers and words, events]. Same order as in check-parity.js.
func _row(state: Dictionary, told: Array, things: Array) -> Array:
	var auto: Dictionary = state["autopilot"]
	var numbers := [state["x"], state["y"], auto["bestDistance"]]
	var exact := [
		state["facing"], state["moving"], state["areaId"], state["stage"], state["objectiveId"], state["checkpointId"],
		state["events"].get("CH01-E004"), state["flags"].get("ch01_forest_encounter_done", false),
		auto["planId"], auto["stepIndex"], auto["phase"], auto["routeId"], auto["waypointIndex"], auto["stallSteps"], auto["stuckReason"],
		auto["actionSent"], auto["waitSteps"], auto["seenLineIndex"],
	]
	var talks := []
	for target: Dictionary in things:
		var id: String = target["eventId"]
		var reads: bool = state["dialogue"] != null and state["dialogue"]["eventId"] == id
		talks.append([state["events"].get(id), state["dialogue"]["lineIndex"] if reads else null])
	exact.append(talks)
	exact.append(["CH01-Q001", "CH01-Q002", "CH01-Q003"].map(func(id: String) -> Variant: return state["quests"].get(id)))
	if state["encounter"] != null:
		var fighter: Dictionary = state["encounter"]["player"]
		var enemy: Dictionary = state["encounter"]["enemy"]
		numbers.append_array([enemy["x"], enemy["y"]])
		if enemy["telegraph"] != null:
			numbers.append_array([enemy["telegraph"]["x"], enemy["telegraph"]["y"], enemy["telegraph"]["radius"]])
		exact.append(state["encounter"]["status"])
		for key: String in ["hp", "attackPhase", "attackSteps", "invulnSteps", "flashSteps"]:
			exact.append(fighter[key])
		for key: String in ["hp", "facing", "phase", "phaseSteps", "cooldownSteps", "invulnSteps", "flashSteps"]:
			exact.append(enemy[key])
	return [numbers, exact, told]
