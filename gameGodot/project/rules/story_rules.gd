class_name StoryRules
extends RefCounted
## Port of talking, looking and operating in game/rules/story.js. Not here: offers, choices, puzzles, shops, replies
## and other lines by flag; tools/export-data.js refuses data that needs them.
## state.dialogue is null, or { eventId, lineIndex, review } while something is read.


## The nearest thing of this area, or {}; of equals the first in the data.
static func nearest(state: Dictionary, data: Dictionary) -> Dictionary:
	var best := {}
	var best_distance := INF
	for target: Dictionary in data["interactables"]:
		if target["areaId"] != state["areaId"]:
			continue
		var distance := distance_to(state, target, data)
		if distance < best_distance:
			best = target
			best_distance = distance
	return best


static func distance_to(state: Dictionary, target: Dictionary, data: Dictionary) -> float:
	for marker: Dictionary in data["areas"][target["areaId"]]["markers"]:
		if marker["id"] == target["markerId"]:
			return GeometryRules.distance(state["x"], state["y"], marker["x"], marker["y"])
	return INF


## Why interacting would do nothing now, or "".
static func explain(state: Dictionary, target: Dictionary, data: Dictionary) -> String:
	if target.is_empty() or target["areaId"] != state["areaId"]:
		return "no_target"
	if distance_to(state, target, data) > target["interactRadius"]:
		return "too_far"
	if state["events"].values().has("in_progress"):
		return "busy"
	if state["events"].get(target["eventId"], "") == "completed":
		return "already_completed"
	var requires: Dictionary = data["events"][target["eventId"]].get("requires", {})
	var quests: Dictionary = requires.get("quests", {})
	for quest: String in quests:
		if state["quests"].get(quest, "inactive") != quests[quest]:
			return "precondition"
	for flag: String in requires.get("flags", []):
		if not MovementRules.is_set(state["flags"], flag):
			return "precondition"
	for flag: String in requires.get("flagsNot", []):
		if MovementRules.is_set(state["flags"], flag):
			return "precondition"
	return ""


## A clue can be read again until what it describes is gone.
static func can_review(state: Dictionary, target: Dictionary) -> bool:
	return target["kind"] == "observable" and not (target.has("reviewUntilFlag") and MovementRules.is_set(state["flags"], target["reviewUntilFlag"]))


static func interact(state: Dictionary, data: Dictionary) -> Array[Dictionary]:
	var target := nearest(state, data)
	var problem := explain(state, target, data)
	var review := problem == "already_completed" and can_review(state, target)
	if problem != "" and not review:
		var text := refusal_text(state, data["events"][target["eventId"]]) if problem == "precondition" else ""
		return [{"type": "interaction.rejected", "reason": problem, "text": text}]
	var event: Dictionary = data["events"][target["eventId"]]
	if event["kind"] == "operate":
		return complete(state, event["id"], data)
	state["events"][event["id"]] = "in_progress"
	state["dialogue"] = {"eventId": event["id"], "lineIndex": 0, "review": review}
	return []


## The next line; after the last one the event is done.
static func advance_dialogue(state: Dictionary, data: Dictionary) -> Array[Dictionary]:
	if state["dialogue"] == null:
		return []
	var id: String = state["dialogue"]["eventId"]
	if state["dialogue"]["lineIndex"] < lines(state, data).size() - 1:
		state["dialogue"]["lineIndex"] += 1
		return []
	var review: bool = state["dialogue"]["review"]
	state["dialogue"] = null
	if review:
		state["events"][id] = "completed"
		return []
	return complete(state, id, data)


static func lines(state: Dictionary, data: Dictionary) -> Array:
	return data["dialogues"][data["events"][state["dialogue"]["eventId"]]["dialogueId"]]["lines"]


static func complete(state: Dictionary, event_id: String, data: Dictionary) -> Array[Dictionary]:
	var events: Array[Dictionary] = [{"type": "event.completed", "eventId": event_id}]
	var result: Dictionary = data["events"][event_id].get("onComplete", {})
	state["events"][event_id] = "completed"
	for flag: String in result.get("setFlags", []):
		state["flags"][flag] = true
	for quest: String in result.get("completeQuests", []):
		if state["quests"].get(quest, "inactive") != "completed":
			state["quests"][quest] = "completed"
			events.append({"type": "quest.completed", "questId": quest})
	events.append_array(start_quests(state, result.get("startQuests", [])))
	state["objectiveId"] = result.get("objectiveId", state["objectiveId"])
	return events


static func start_quests(state: Dictionary, quests: Array) -> Array[Dictionary]:
	var events: Array[Dictionary] = []
	for quest: String in quests:
		if not state["quests"].has(quest):
			state["quests"][quest] = "active"
			events.append({"type": "quest.started", "questId": quest})
	return events


## What the player is told about a missing condition: the first hint whose flag is not set yet, or "".
static func refusal_text(state: Dictionary, holder: Dictionary) -> String:
	for hint: Dictionary in holder.get("refusalHints", []):
		if not MovementRules.is_set(state["flags"], hint["flag"]):
			return hint["text"]
	return ""
