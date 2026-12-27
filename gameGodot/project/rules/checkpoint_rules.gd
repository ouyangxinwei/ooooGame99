class_name CheckpointRules
extends RefCounted
## Port of findReachedCheckpoint in game/rules/checkpoints.js and of how game/rules/step.js reports it. TrialRun keeps
## the state of a saveable one in memory, only to go back there after a lost fight; nothing is written to disk.


static func check(state: Dictionary, from_x: float, from_y: float, data: Dictionary) -> Array[Dictionary]:
	for checkpoint: Dictionary in data["checkpoints"]:
		var trigger: Dictionary = checkpoint["trigger"]
		if checkpoint["areaId"] != state["areaId"] or not GeometryRules.is_inside(state["x"], state["y"], trigger):
			continue
		# The current one counts again only when the player walks into it again.
		if checkpoint["id"] == state["checkpointId"] and GeometryRules.is_inside(from_x, from_y, trigger):
			continue
		if not checkpoint["requiresFlags"].all(func(flag: String) -> bool: return MovementRules.is_set(state["flags"], flag)):
			continue
		state["checkpointId"] = checkpoint["id"]
		return [{"type": "checkpoint.reached", "checkpointId": checkpoint["id"], "saveable": checkpoint["saveable"] and not CombatRules.is_running(state) and state["dialogue"] == null}]
	return []
