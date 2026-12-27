class_name AutopilotRules
extends RefCounted
## Port of the walk, interact and combat steps of game/input/autopilot.js. It only reads the state: plan() returns the same kind
## of input the keyboard gives (direction, attack, interact, next line) and its own next notes, which TrialStep stores.


## { "input": { dx, dy, attack, interact, advance }, "autopilot": Dictionary }
static func plan(state: Dictionary, data: Dictionary) -> Dictionary:
	var autopilot: Dictionary = state["autopilot"].duplicate()
	if autopilot["phase"] == "completed" or autopilot["phase"] == "stuck":
		return _result(autopilot)
	var step: Dictionary = data["autopilotPlans"][autopilot["planId"]]["steps"][int(autopilot["stepIndex"])]
	if step["kind"] == "combat":
		return _fight(state, autopilot, step, data)
	if step["kind"] == "interact":
		return _interact(state, autopilot, step, data)
	return _walk(state, autopilot, step, data)


## One interact, then every line for its reading time.
static func _interact(state: Dictionary, autopilot: Dictionary, step: Dictionary, data: Dictionary) -> Dictionary:
	var status: String = state["events"].get(step["eventId"], "")
	if status == "completed":
		return _next_step(state, autopilot, data)
	autopilot["phase"] = "running"
	if status == "in_progress":
		var limits: Dictionary = data["config"]["autopilot"]
		var line: float = state["dialogue"]["lineIndex"]
		autopilot["waitSteps"] = autopilot["waitSteps"] + 1 if autopilot["seenLineIndex"] != null and autopilot["seenLineIndex"] == line else 1
		autopilot["seenLineIndex"] = line
		if autopilot["waitSteps"] > limits["dialogueStuckSteps"]:
			return _stuck(autopilot, "dialogue_not_advancing")
		var result := _result(autopilot)
		result["input"]["advance"] = autopilot["waitSteps"] == limits["dialogueReadSteps"]
		return result
	if not autopilot["actionSent"]:
		autopilot["actionSent"] = true
		var result := _result(autopilot)
		result["input"]["interact"] = true
		return result
	# It was sent and nothing has started: the rules refused it. Never tried again.
	return _stuck(autopilot, "interaction_rejected:%s" % StoryRules.explain(state, StoryRules.nearest(state, data), data))


static func _walk(state: Dictionary, autopilot: Dictionary, step: Dictionary, data: Dictionary) -> Dictionary:
	if step.has("untilStage") and state["stage"] == step["untilStage"]:
		return _next_step(state, autopilot, data)
	var waypoints: Array = data["autopilotRoutes"][step["routeId"]]["waypoints"]
	var limits: Dictionary = data["config"]["autopilot"]
	var index := int(autopilot["waypointIndex"])
	var best: Variant = autopilot["bestDistance"]
	var stall: float = autopilot["stallSteps"]
	# Skip every waypoint already within its tolerance.
	while index < waypoints.size() and _distance_to(state, waypoints[index]) <= waypoints[index]["tolerance"]:
		index += 1
		best = null
		stall = 0
		autopilot.erase("findsWay")

	autopilot["phase"] = "running"
	if index >= waypoints.size():
		if not step.has("untilStage"):
			return _next_step(state, autopilot, data)
		# At the end of the route, but the rules have not let the player through: wait, then say why.
		var last := waypoints.size() - 1
		var waited: float = autopilot["stallSteps"] + 1 if autopilot["waypointIndex"] == last and autopilot["bestDistance"] == null else 0.0
		autopilot.merge({"waypointIndex": last, "bestDistance": null, "stallSteps": waited}, true)
		if waited > limits["stallStepLimit"]:
			return _stuck(autopilot, _exit_reason(state, step, data))
		return _result(autopilot)

	var remaining := _distance_to(state, waypoints[index])
	if best == null or remaining < best - limits["progressEpsilon"]:
		best = remaining
		stall = 0
	elif autopilot.has("findsWay") and state["moving"]:
		# Going round something is no standing still.
		stall = 0
	else:
		stall += 1
	autopilot.merge({"waypointIndex": index, "bestDistance": best, "stallSteps": stall}, true)
	if stall > limits["stallStepLimit"]:
		return _stuck(autopilot, "no_progress")
	if autopilot.has("findsWay"):
		# Looking for a way is slow where much stands around: only at the start, at each corner, or when held up.
		var corner: Variant = autopilot["findsWay"]
		if corner is Dictionary and _distance_to(state, corner) > 1.0 and state["moving"]:
			return _towards(autopilot, state, corner)
		var to: Dictionary = waypoints[index]
		autopilot["findsWay"] = PursuitRules.next_point(state["x"], state["y"], to["x"], to["y"], to["tolerance"], data["config"]["playerHalfSize"], data["areas"][state["areaId"]], state["flags"])
		return _towards(autopilot, state, autopilot["findsWay"])
	return _towards(autopilot, state, waypoints[index])


## Steps out of the marked area, strikes while the enemy recovers, otherwise keeps near it.
static func _fight(state: Dictionary, autopilot: Dictionary, step: Dictionary, data: Dictionary) -> Dictionary:
	if state["events"].get(step["eventId"], "") == "completed":
		return _next_step(state, autopilot, data)
	var limits: Dictionary = data["config"]["autopilot"]
	autopilot["phase"] = "running"
	autopilot["stallSteps"] += 1
	if autopilot["stallSteps"] > limits["encounterStuckSteps"]:
		return _stuck(autopilot, "encounter_not_finished")
	# Before the fight: towards the enemy, which starts it when the player enters its trigger.
	if not CombatRules.is_running(state):
		return _towards(autopilot, state, data["encounter"]["enemy"])
	if state["encounter"]["status"] == "failed" or CombatRules.is_attacking(state):
		return _result(autopilot)
	var enemy: Dictionary = state["encounter"]["enemy"]
	var threatens: bool = enemy["phase"] == "windup" or enemy["phase"] == "strike"
	if threatens and GeometryRules.is_body_in_telegraph(state["x"], state["y"], data["config"]["playerHalfSize"], enemy["telegraph"], limits["dodgeMargin"]):
		return _away(autopilot, state, enemy)
	if enemy["phase"] == "recovery":
		if CombatRules.is_enemy_in_attack_range(state, data):
			return _result(autopilot, 0.0, 0.0, true)
		return _towards(autopilot, state, enemy)
	if not threatens and _distance_to(state, enemy) > limits["keepDistance"]:
		return _towards(autopilot, state, enemy)
	return _result(autopilot)


## Away from the middle of the marked area; from the enemy when standing exactly on it.
static func _away(autopilot: Dictionary, state: Dictionary, enemy: Dictionary) -> Dictionary:
	var from: Dictionary = enemy["telegraph"] if _distance_to(state, enemy["telegraph"]) > 0.0 else enemy
	var length := _distance_to(state, from)
	if length == 0.0:
		return _result(autopilot, -1.0, 0.0)
	return _result(autopilot, (state["x"] - from["x"]) / length, (state["y"] - from["y"]) / length)


static func _towards(autopilot: Dictionary, state: Dictionary, to: Dictionary) -> Dictionary:
	var length := _distance_to(state, to)
	if length == 0.0:
		return _result(autopilot)
	return _result(autopilot, (to["x"] - state["x"]) / length, (to["y"] - state["y"]) / length)


static func _next_step(state: Dictionary, autopilot: Dictionary, data: Dictionary) -> Dictionary:
	var current: Dictionary = data["autopilotPlans"][autopilot["planId"]]
	var index := int(autopilot["stepIndex"]) + 1
	if index >= current["steps"].size():
		if current["next"] == null:
			autopilot["phase"] = "completed"
			return _result(autopilot)
		var following: Dictionary = data["autopilotPlans"][current["next"]]
		if state["areaId"] != following["areaId"]:
			return _stuck(autopilot, "plan_area_mismatch:%s != %s" % [state["areaId"], following["areaId"]])
		current = following
		index = 0
	return _result(_at(current, index, 0, "running"))


static func _at(current: Dictionary, step_index: int, waypoint_index: int, phase: String) -> Dictionary:
	return {
		"planId": current["id"], "stepIndex": step_index, "phase": phase, "routeId": current["steps"][step_index].get("routeId"),
		"waypointIndex": waypoint_index, "bestDistance": null, "stallSteps": 0, "stuckReason": null,
		"actionSent": false, "waitSteps": 0, "seenLineIndex": null,
	}


## Not in the real game, where the mode is chosen before the start: the notes to go on with after the player has walked
## by hand. Of what is still to do before the next talk or fight, the furthest waypoint in a straight free line; without any, the
## first one, and findsWay: round what stands between, as the enemy walks, until it is there.
static func take_over(state: Dictionary, data: Dictionary) -> Dictionary:
	var current: Dictionary = data["autopilotPlans"].values().filter(func(one: Dictionary) -> bool: return one["areaId"] == state["areaId"])[0]
	var steps: Array = current["steps"]
	var first := 0
	for i in steps.size():
		if steps[i].has("eventId"):
			var status: String = state["events"].get(steps[i]["eventId"], "")
			if status == "in_progress":
				return _at(current, i, 0, "running")
			if status == "completed":
				first = i + 1
	var best := _at(current, first, 0, "running")
	best["findsWay"] = true
	for i in range(first, steps.size()):
		if steps[i].has("eventId"):
			break
		var waypoints: Array = data["autopilotRoutes"][steps[i]["routeId"]]["waypoints"]
		for n in waypoints.size():
			if _is_free_way(state, waypoints[n], data):
				best = _at(current, i, n, "running")
	return best


static func _is_free_way(state: Dictionary, to: Dictionary, data: Dictionary) -> bool:
	for o: Dictionary in data["areas"][state["areaId"]]["obstacles"]:
		if not MovementRules.is_obstacle_open(o, state["flags"]) and GeometryRules.segment_intersects_rect(state["x"], state["y"], to["x"], to["y"], GeometryRules.grow_rect(o, data["config"]["playerHalfSize"])):
			return false
	return true


static func _exit_reason(state: Dictionary, step: Dictionary, data: Dictionary) -> String:
	for exit: Dictionary in data["areas"][state["areaId"]]["exits"]:
		if exit["onReach"]["stage"] == step["untilStage"]:
			var problem := ExitRules.explain(exit, state)
			return "exit_blocked:" + ("not_reached" if problem.is_empty() else "%s %s" % [problem["code"], problem["detail"]])
	return "exit_blocked:not_reached"


static func _stuck(autopilot: Dictionary, reason: String) -> Dictionary:
	autopilot["phase"] = "stuck"
	autopilot["stuckReason"] = reason
	return _result(autopilot)


static func _result(autopilot: Dictionary, dx := 0.0, dy := 0.0, attack := false) -> Dictionary:
	return {"input": {"dx": dx, "dy": dy, "attack": attack, "interact": false, "advance": false}, "autopilot": autopilot}


static func _distance_to(state: Dictionary, to: Dictionary) -> float:
	return GeometryRules.distance(state["x"], state["y"], to["x"], to["y"])
