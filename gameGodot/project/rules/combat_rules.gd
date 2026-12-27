class_name CombatRules
extends RefCounted
## Port of game/rules/combat.js for one enemy and the normal attack. Not here: skills, stamina, several enemies and
## water devices. state.encounter is null, or { status, player, enemy } while a fight runs; after a failure it stays
## with status "failed" until TrialRun goes back to the last save. The same inputs always give the same fight.


static func is_running(state: Dictionary) -> bool:
	return state["encounter"] != null


## The player cannot walk: attacking, or the fight is lost.
static func is_movement_locked(state: Dictionary) -> bool:
	var encounter: Variant = state["encounter"]
	return encounter != null and (is_attacking(state) or encounter["status"] == "failed")


static func is_attacking(state: Dictionary) -> bool:
	return state["encounter"] != null and state["encounter"]["player"]["attackPhase"] != "none"


## The player's attack area: a rectangle in front of the player's centre along its facing.
static func player_attack_rect(x: float, y: float, facing: String, stats: Dictionary) -> Dictionary:
	var reach: float = stats["attackReach"]
	var width: float = stats["attackWidth"]
	var half := width / 2.0
	match facing:
		"east":
			return {"x": x, "y": y - half, "w": reach, "h": width}
		"west":
			return {"x": x - reach, "y": y - half, "w": reach, "h": width}
		"north":
			return {"x": x - half, "y": y - reach, "w": width, "h": reach}
	return {"x": x - half, "y": y, "w": width, "h": reach}


## Shared by the hit and the autopilot, so that the autopilot never guesses differently.
static func is_enemy_in_attack_range(state: Dictionary, data: Dictionary) -> bool:
	var enemy: Dictionary = state["encounter"]["enemy"]
	var half: float = data["enemyType"]["halfSize"]
	var body := {"x": enemy["x"] - half, "y": enemy["y"] - half, "w": half * 2.0, "h": half * 2.0}
	return GeometryRules.rects_overlap(player_attack_rect(state["x"], state["y"], state["facing"], data["playerStats"]), body)


## The fight starts when the player's centre is in its trigger, once.
static func start_if_entered(state: Dictionary, data: Dictionary) -> Array[Dictionary]:
	var encounter: Dictionary = data["encounter"]
	if is_running(state) or encounter["areaId"] != state["areaId"] or state["events"].has(encounter["eventId"]):
		return []
	if not GeometryRules.is_inside(state["x"], state["y"], encounter["trigger"]):
		return []
	state["events"][encounter["eventId"]] = "in_progress"
	state["encounter"] = {
		"status": "active",
		"player": {"hp": data["playerStats"]["maxHp"], "attackPhase": "none", "attackSteps": 0, "invulnSteps": 0, "flashSteps": 0},
		"enemy": EnemyRules.create(encounter["enemy"], data["enemyType"]),
	}
	return [{"type": "encounter.started"}]


## One step of a running fight, in this fixed order: timers and the player's attack; the enemy; hits, the player's
## first; the result. Changes state in place.
static func advance(state: Dictionary, attack: bool, data: Dictionary) -> Array[Dictionary]:
	var events: Array[Dictionary] = []
	if not is_running(state) or state["encounter"]["status"] != "active":
		return events
	var fighter: Dictionary = state["encounter"]["player"]
	var enemy: Dictionary = state["encounter"]["enemy"]
	var type: Dictionary = data["enemyType"]
	var stats: Dictionary = data["playerStats"]
	var combat: Dictionary = data["config"]["combat"]

	fighter["invulnSteps"] = EnemyRules.count_down(fighter["invulnSteps"])
	fighter["flashSteps"] = EnemyRules.count_down(fighter["flashSteps"])
	var player_strikes := false
	match fighter["attackPhase"]:
		"windup":
			fighter["attackSteps"] += 1
			if fighter["attackSteps"] >= stats["attackWindupSteps"]:
				player_strikes = true
				fighter["attackPhase"] = "recovery"
				fighter["attackSteps"] = 0
		"recovery":
			fighter["attackSteps"] += 1
			if fighter["attackSteps"] >= stats["attackRecoverySteps"]:
				fighter["attackPhase"] = "none"
				fighter["attackSteps"] = 0
		_:
			if attack:
				fighter["attackPhase"] = "windup"
				fighter["attackSteps"] = 0
				events.append({"type": "attack.started"})

	var before: String = enemy["phase"]
	var enemy_strikes := EnemyRules.advance(enemy, type, state["x"], state["y"], data["areas"][state["areaId"]], state["flags"])
	if enemy["phase"] != before:
		events.append({"type": "combat.enemy.phase.changed", "from": before, "to": enemy["phase"]})

	# A body that is invulnerable takes no damage; each blow is judged in one step only.
	if player_strikes and enemy["invulnSteps"] == 0 and is_enemy_in_attack_range(state, data):
		enemy["hp"] = maxf(0.0, enemy["hp"] - stats["attackDamage"])
		enemy["invulnSteps"] = type["invulnSteps"]
		enemy["flashSteps"] = combat["hitFlashSteps"]
		events.append({"type": "combat.hit", "target": "enemy", "damage": stats["attackDamage"], "hp": enemy["hp"]})
	if enemy_strikes and enemy["hp"] > 0 and fighter["invulnSteps"] == 0 and GeometryRules.is_body_in_telegraph(state["x"], state["y"], data["config"]["playerHalfSize"], enemy["telegraph"]):
		fighter["hp"] = maxf(0.0, fighter["hp"] - type["damage"])
		fighter["invulnSteps"] = combat["playerInvulnSteps"]
		fighter["flashSteps"] = combat["hitFlashSteps"]
		events.append({"type": "combat.hit", "target": "player", "damage": type["damage"], "hp": fighter["hp"]})

	if enemy["hp"] <= 0:
		events.append({"type": "encounter.completed", "playerHp": fighter["hp"]})
		state["events"][data["encounter"]["eventId"]] = "completed"
		for flag: String in data["encounter"]["setFlags"]:
			state["flags"][flag] = true
		state["encounter"] = null
	elif fighter["hp"] <= 0:
		events.append({"type": "encounter.failed", "enemyHp": enemy["hp"]})
		state["encounter"]["status"] = "failed"
	return events
