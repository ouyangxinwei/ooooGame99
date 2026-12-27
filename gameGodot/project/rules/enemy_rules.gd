class_name EnemyRules
extends RefCounted
## Port of the basic enemy ("melee") of game/rules/enemy-behaviours.js: approach, windup, strike, recovery. The enemy
## never changes health, player or story, and uses no random numbers and no time but its step counts.


static func create(place: Dictionary, type: Dictionary) -> Dictionary:
	return {
		"x": place["x"], "y": place["y"], "facing": place["facing"], "hp": type["hp"],
		"phase": "approach", "phaseSteps": 0, "cooldownSteps": 0, "invulnSteps": 0, "flashSteps": 0, "telegraph": null,
	}


## One step, in place. Returns true in the one step its attack is judged, against enemy.telegraph.
static func advance(enemy: Dictionary, type: Dictionary, player_x: float, player_y: float, area: Dictionary, flags: Dictionary) -> bool:
	enemy["invulnSteps"] = count_down(enemy["invulnSteps"])
	enemy["flashSteps"] = count_down(enemy["flashSteps"])
	enemy["phaseSteps"] += 1
	match enemy["phase"]:
		"windup":
			# Stands still; the marked area stays where it was set.
			if enemy["phaseSteps"] >= type["windupSteps"]:
				_enter(enemy, "strike")
				return true
		"strike":
			if enemy["phaseSteps"] >= type["strikeSteps"]:
				_enter(enemy, "recovery")
				enemy["telegraph"] = null
		"recovery":
			if enemy["phaseSteps"] >= type["recoverySteps"]:
				_enter(enemy, "approach")
				enemy["cooldownSteps"] = type["cooldownSteps"]
		_:
			_approach(enemy, type, player_x, player_y, area, flags)
	return false


static func _approach(enemy: Dictionary, type: Dictionary, player_x: float, player_y: float, area: Dictionary, flags: Dictionary) -> void:
	enemy["cooldownSteps"] = count_down(enemy["cooldownSteps"])
	var x: float = enemy["x"]
	var y: float = enemy["y"]
	var dx := player_x - x
	var dy := player_y - y
	var distance := sqrt(dx * dx + dy * dy)
	if distance <= type["attackStartDistance"]:
		# Close enough: wait out the cooldown, then start the windup towards where the player stands now.
		if enemy["cooldownSteps"] > 0:
			return
		var front: Array = [dx / distance, dy / distance] if distance > 0.0 else GeometryRules.FACING_VECTOR[enemy["facing"]]
		_enter(enemy, "windup")
		enemy["facing"] = MovementRules.facing_for(front[0], front[1], enemy["facing"])
		enemy["telegraph"] = {"x": x + front[0] * type["telegraphOffset"], "y": y + front[1] * type["telegraphOffset"], "radius": type["telegraphRadius"]}
		return
	# Straight on, or round what is in the way; at most as far as the point it walks to.
	var next := PursuitRules.next_point(x, y, player_x, player_y, type["attackStartDistance"], type["halfSize"], area, flags)
	var step: float = type["speed"] * TrialStep.STEP_SECONDS
	var reach := maxf(GeometryRules.distance(x, y, next["x"], next["y"]), step)
	var moved := MovementRules.move_body(x, y, (next["x"] - x) / reach, (next["y"] - y) / reach, step, type["halfSize"], area, flags)
	enemy["x"] = moved["x"]
	enemy["y"] = moved["y"]
	enemy["facing"] = MovementRules.facing_for(dx, dy, enemy["facing"])


static func _enter(enemy: Dictionary, phase: String) -> void:
	enemy["phase"] = phase
	enemy["phaseSteps"] = 0


## One step less, never below 0.
static func count_down(value: float) -> float:
	return value - 1 if value > 0 else 0.0
