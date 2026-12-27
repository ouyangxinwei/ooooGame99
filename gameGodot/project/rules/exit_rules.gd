class_name ExitRules
extends RefCounted
## Port of the walking exits of checkExit in game/rules/story.js. Not here: closed ways, exits into the
## next chapter or after an event and commissions; tools/export-data.js refuses data that needs them.


## Why the exit is closed: { code, detail }, or {}. Flags come before quests.
static func explain(exit: Dictionary, state: Dictionary) -> Dictionary:
	for flag: String in exit.get("requiresFlags", []):
		if not MovementRules.is_set(state["flags"], flag):
			return {"code": "flag_missing", "detail": flag}
	var quests: Dictionary = exit.get("requiresQuests", {})
	for quest: String in quests:
		if state["quests"].get(quest, "inactive") != quests[quest]:
			return {"code": "quest_missing", "detail": "%s %s" % [quest, quests[quest]]}
	return {}


## Changes state in place. from_x, from_y: where the player stood before this step.
static func check(state: Dictionary, from_x: float, from_y: float, data: Dictionary) -> Array[Dictionary]:
	var events: Array[Dictionary] = []
	for exit: Dictionary in data["areas"][state["areaId"]]["exits"]:
		var reach: Dictionary = exit["onReach"]
		if not GeometryRules.is_inside(state["x"], state["y"], exit["trigger"]):
			continue
		if state["stage"] == reach["stage"] and not reach.has("transition"):
			continue
		# Nobody leaves in the middle of a fight.
		var fighting := CombatRules.is_running(state) and reach.has("transition")
		var problem := {"code": "fighting"} if fighting else explain(exit, state)
		if not problem.is_empty():
			# Told once, when the player comes in.
			if not GeometryRules.is_inside(from_x, from_y, exit["trigger"]):
				events.append({"type": "exit.blocked", "exitId": exit["id"], "reason": problem["code"], "text": StoryRules.refusal_text(state, exit)})
			continue
		events.append({"type": "exit.reached", "exitId": exit["id"]})
		events.append_array(StoryRules.start_quests(state, reach.get("startQuests", [])))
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
