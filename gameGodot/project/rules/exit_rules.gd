class_name ExitRules
extends RefCounted
## Port of the walking exits of checkExit in game/rules/story.js. Not here: closed ways, exits into the
## next chapter or after an event, fights and commissions; tools/export-data.js refuses data that needs them.


## The centre of the body decides. Left and top edges belong to the rectangle, right and bottom do not.
static func is_inside(x: float, y: float, rect: Dictionary) -> bool:
	return x >= rect["x"] and x < rect["x"] + rect["w"] and y >= rect["y"] and y < rect["y"] + rect["h"]


## Why the exit is closed, or "". Flags come before quests.
static func explain(exit: Dictionary, state: Dictionary) -> String:
	for flag: String in exit.get("requiresFlags", []):
		if not MovementRules.is_set(state["flags"], flag):
			return "flag_missing"
	var quests: Dictionary = exit.get("requiresQuests", {})
	for quest: String in quests:
		if state["quests"].get(quest, "inactive") != quests[quest]:
			return "quest_missing"
	return ""


## Changes state in place. from_x, from_y: where the player stood before this step.
static func check(state: Dictionary, from_x: float, from_y: float, data: Dictionary) -> Array[Dictionary]:
	var events: Array[Dictionary] = []
	for exit: Dictionary in data["areas"][state["areaId"]]["exits"]:
		var reach: Dictionary = exit["onReach"]
		if not is_inside(state["x"], state["y"], exit["trigger"]):
			continue
		if state["stage"] == reach["stage"] and not reach.has("transition"):
			continue
		var reason := explain(exit, state)
		if reason != "":
			# Told once, when the player comes in.
			if not is_inside(from_x, from_y, exit["trigger"]):
				events.append({"type": "exit.blocked", "exitId": exit["id"], "reason": reason})
			continue
		events.append({"type": "exit.reached", "exitId": exit["id"]})
		# A stage never goes back.
		if data["stages"].find(reach["stage"]) > data["stages"].find(state["stage"]):
			state["stage"] = reach["stage"]
			state["objectiveId"] = reach["objectiveId"]
		if reach.has("transition"):
			var to: Dictionary = reach["transition"]
			events.append({"type": "area.exited", "exitId": exit["id"]})
			events.append({"type": "area.entered", "exitId": exit["id"]})
			state["areaId"] = to["areaId"]
			state["x"] = to["position"]["x"]
			state["y"] = to["position"]["y"]
			state["facing"] = to["facing"]
			state["moving"] = false
			# The other exits belong to the area just left.
			break
	return events
