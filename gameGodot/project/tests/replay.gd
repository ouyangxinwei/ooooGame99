extends SceneTree
## Plays tests/generated/cases.json through the rules. tools/check-parity.js writes that file and compares.

const FOLDER := "res://tests/generated/"


func _init() -> void:
	var data: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://data/trial.json"))
	var results := []
	for case: Dictionary in JSON.parse_string(FileAccess.get_file_as_string(FOLDER + "cases.json")):
		results.append(_play(case, data))
	var file := FileAccess.open(FOLDER + "results.json", FileAccess.WRITE)
	# Full precision: rounding here would hide differences.
	file.store_string(JSON.stringify(results, "", false, true))
	file.close()
	quit()


func _play(case: Dictionary, data: Dictionary) -> Array:
	var state: Dictionary = case["start"].duplicate(true)
	state["moving"] = false
	var rows := []
	for input: Array in case["inputs"]:
		for i in int(input[2]):
			var told := []
			for event in TrialStep.advance(state, input[0], input[1], data):
				var words := "%s %s" % [event["type"], event["exitId"]]
				told.append(words + " " + event["reason"] if event.has("reason") else words)
			rows.append([state["x"], state["y"], state["facing"], state["moving"], state["areaId"], "%s %s" % [state["stage"], state["objectiveId"]], told])
			if not data["areas"].has(state["areaId"]):
				return rows
	return rows
