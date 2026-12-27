class_name FightView
extends Node2D
## Draws the fight: the enemy, its marked area, blows, health and what a hit does. Poses and colours follow
## game/render/combat-sprites.js and combat-layer.js. It only reads the state and never decides a hit.

const FALL_SECONDS := 0.65
const HURT_SECONDS := 0.7
const SPARK_SECONDS := 0.13
const RED := Color(0.78, 0.16, 0.16)
const SWING := Color(1, 0.96, 0.84)
const HP_BACK := Color("1b1c17")
const HP_PLAYER := Color("7fc97a")
const HP_ENEMY := Color("d9534f")
const FACING_ANGLE := {"east": 0.0, "south": PI / 2, "west": PI, "north": -PI / 2}
const PHASE_NAMES := {"approach": "靠近", "windup": "蓄力", "strike": "出手", "recovery": "收招"}

var data: Dictionary
var state: Dictionary
var _time := 0.0
## The enemy as last seen standing, for its fall after it has left the state.
var _last: Dictionary
var _fall_time := -1.0
## { at, time, text }: numbers rising from a body that was hit.
var _hurts: Array[Dictionary] = []

@onready var ground: Node2D = $Ground
@onready var enemy_sprite: Sprite2D = $Enemy
@onready var over: Node2D = $Over


func _ready() -> void:
	ground.draw.connect(_draw_ground)
	over.draw.connect(_draw_over)


## After a new area, a restart or a return to the last save.
func reset(trial: Dictionary) -> void:
	data = trial
	_last = {}
	_fall_time = -1.0
	_hurts.clear()
	var id: String = data["enemyType"]["sprite"]
	Pictures.set_up(enemy_sprite, id, data, 0.0)
	enemy_sprite.reset_physics_interpolation.call_deferred()


func show_step(new_state: Dictionary, events: Array[Dictionary], delta: float) -> void:
	state = new_state
	_time += delta
	for event in events:
		if event["type"] == "combat.hit":
			var hit_player: bool = event["target"] == "player"
			var at := Vector2(state["x"], state["y"]) if hit_player else Vector2(_last["x"], _last["y"])
			_hurts.append({"at": at, "time": _time, "text": "-%d" % event["damage"], "player": hit_player})
		elif event["type"] == "encounter.completed":
			_fall_time = _time
	_hurts = _hurts.filter(func(hurt: Dictionary) -> bool: return _time - hurt["time"] < HURT_SECONDS)
	_show_enemy()
	ground.queue_redraw()
	over.queue_redraw()


## Where the player's picture is drawn, and how solid, while fighting.
func player_pose() -> Dictionary:
	if state.is_empty() or state["encounter"] == null:
		return {"offset": Vector2.ZERO, "alpha": 1.0}
	var fighter: Dictionary = state["encounter"]["player"]
	var reach := 0.0
	if fighter["attackPhase"] == "windup":
		reach = -3.0 * _attack_progress(fighter)
	elif fighter["attackPhase"] == "recovery":
		reach = 8.0 * maxf(0.0, 1.0 - _attack_progress(fighter) * 1.4)
	var way := Vector2.from_angle(FACING_ANGLE[state["facing"]])
	var shake := sin(_time * 1000.0 / 14.0) * 2.0 if fighter["flashSteps"] > 0 else 0.0
	# Blinks for as long as another blow would do nothing.
	var alpha := 0.45 if fighter["invulnSteps"] > 0 and int(_time * 1000.0 / 70.0) % 2 == 0 else 1.0
	return {"offset": way * reach + Vector2(shake, 0), "alpha": alpha}


func _attack_progress(fighter: Dictionary) -> float:
	return fighter["attackSteps"] / data["playerStats"]["attackWindupSteps" if fighter["attackPhase"] == "windup" else "attackRecoverySteps"]


func _show_enemy() -> void:
	var encounter: Dictionary = data["encounter"]
	enemy_sprite.visible = false
	if state["areaId"] != encounter["areaId"]:
		return
	var enemy: Dictionary
	var pose := {"offset": Vector2.ZERO, "scale": Vector2.ONE, "turn": 0.0}
	var hit := false
	var alpha := 1.0
	if state["encounter"] != null:
		enemy = state["encounter"]["enemy"]
		_last = enemy.duplicate()
		pose = _enemy_pose(enemy)
		hit = enemy["flashSteps"] > 0
	elif not state["events"].has(encounter["eventId"]):
		enemy = encounter["enemy"]
		pose["scale"] = Vector2(1, 1 + 0.025 * sin(_time * 1000.0 / 420.0))
	elif _fall_time >= 0.0 and _time - _fall_time < FALL_SECONDS:
		# It sinks down where it was hit.
		var p := (_time - _fall_time) / FALL_SECONDS
		enemy = _last
		pose["scale"] = Vector2(1 + 0.25 * p, 1 - 0.75 * p)
		hit = p < 0.2
		alpha = 1.0 - p
	else:
		return
	var id: String = data["enemyType"]["sprite"]
	var asset: Dictionary = data["assets"][id]
	var size := Vector2(asset["draw"]["width"] / asset["cell"][0], asset["draw"]["height"] / asset["cell"][1])
	enemy_sprite.position = Vector2(enemy["x"], enemy["y"] + asset["draw"]["feetBelow"]) + pose["offset"]
	enemy_sprite.scale = size * pose["scale"]
	enemy_sprite.rotation = pose["turn"]
	enemy_sprite.flip_h = enemy["facing"] == asset["mirrorFacing"]
	enemy_sprite.modulate.a = alpha
	Pictures.set_frame(enemy_sprite, id, "hit" if hit else "idle", data)
	# Whoever stands further south is drawn over the other.
	enemy_sprite.z_index = 4 if enemy["y"] > state["y"] else 2
	enemy_sprite.visible = true


func _enemy_pose(enemy: Dictionary) -> Dictionary:
	var now := _time * 1000.0
	var type: Dictionary = data["enemyType"]
	var way := Vector2.from_angle(FACING_ANGLE[enemy["facing"]])
	if enemy["telegraph"] != null:
		way = (Vector2(enemy["telegraph"]["x"], enemy["telegraph"]["y"]) - Vector2(enemy["x"], enemy["y"])).normalized()
	var pose := {"offset": Vector2.ZERO, "scale": Vector2.ONE, "turn": 0.0}
	match enemy["phase"]:
		"approach":
			pose = {"offset": Vector2(0, -absf(sin(now / 130.0)) * 3.0), "scale": Vector2.ONE, "turn": sin(now / 130.0) * 0.07}
		"windup":
			# Rears up and away from the blow; trembles just before it.
			var p: float = enemy["phaseSteps"] / type["windupSteps"]
			var tremble := sin(now / 18.0) * 1.2 if p > 0.65 else 0.0
			pose = {"offset": Vector2(-way.x * 6.0 * p + tremble, -way.y * 4.0 * p), "scale": Vector2(1 - 0.07 * p, 1 + 0.14 * p), "turn": -way.x * 0.14 * p}
		"strike":
			pose = {"offset": way * Vector2(15, 11), "scale": Vector2(1.14, 0.88), "turn": way.x * 0.2}
		"recovery":
			# Slides back and stays bent: the opening for a blow.
			var back := maxf(0.0, 1.0 - enemy["phaseSteps"] / type["recoverySteps"] * 2.5)
			pose = {"offset": way * Vector2(15, 11) * back, "scale": Vector2(1.05, 0.9 + 0.02 * sin(now / 160.0)), "turn": way.x * 0.2 * back}
	if enemy["flashSteps"] > 0:
		pose["offset"] += Vector2(sin(now / 14.0) * 2.0, 0)
	return pose


## Under the bodies: the shadow and the marked area, darker and darker until the blow.
func _draw_ground() -> void:
	if enemy_sprite.visible:
		var asset: Dictionary = data["assets"][data["enemyType"]["sprite"]]
		var radius := Vector2(asset["shadow"][0], asset["shadow"][1])
		ground.draw_set_transform(enemy_sprite.position - Vector2(0, 1), 0.0, Vector2(1, radius.y / radius.x))
		ground.draw_circle(Vector2.ZERO, radius.x, Color(0.07, 0.09, 0.05, 0.38 * enemy_sprite.modulate.a))
		ground.draw_set_transform(Vector2.ZERO)
	_draw_telegraph(ground, 0.15, 0.45, 0.75)


func _draw_telegraph(on: Node2D, low: float, more: float, strike: float) -> void:
	if state.is_empty() or state["encounter"] == null or state["encounter"]["enemy"]["telegraph"] == null:
		return
	var enemy: Dictionary = state["encounter"]["enemy"]
	var mark: Dictionary = enemy["telegraph"]
	var alpha: float = strike if enemy["phase"] == "strike" else low + more * enemy["phaseSteps"] / data["enemyType"]["windupSteps"]
	on.draw_circle(Vector2(mark["x"], mark["y"]), mark["radius"], Color(RED, alpha))
	on.draw_arc(Vector2(mark["x"], mark["y"]), mark["radius"], 0, TAU, 48, Color(RED, 0.95), 2.0, true)


func _draw_over() -> void:
	if state.is_empty():
		return
	# Once more, faint: a picture standing in the marked area must not hide it.
	_draw_telegraph(over, 0.1, 0.22, 0.32)
	if state["encounter"] != null:
		var fighter: Dictionary = state["encounter"]["player"]
		var enemy: Dictionary = state["encounter"]["enemy"]
		_draw_swing(fighter)
		var max_hp: float = data["playerStats"]["maxHp"]
		_draw_bar(Vector2(enemy["x"], enemy["y"] - 59), enemy["hp"] / data["enemyType"]["hp"], HP_ENEMY)
		_draw_bar(Vector2(state["x"], state["y"] - 50), fighter["hp"] / max_hp, HP_PLAYER)
		_draw_panel(fighter, enemy)
	for hurt in _hurts:
		_draw_hurt(hurt)


## The blow on the steps after it is judged, as large as the attack area.
func _draw_swing(fighter: Dictionary) -> void:
	if fighter["attackPhase"] != "recovery" or _attack_progress(fighter) > 0.75:
		return
	var p := _attack_progress(fighter) / 0.75
	var reach: float = data["playerStats"]["attackReach"]
	var middle: float = FACING_ANGLE[state["facing"]]
	var spread := asin(minf(1.0, data["playerStats"]["attackWidth"] / 2.0 / reach))
	var from := middle - spread
	var to := from + 2.0 * spread * minf(1.0, 0.45 + p * 1.4)
	var at := Vector2(state["x"], state["y"])
	var points := PackedVector2Array()
	for i in 13:
		points.append(at + Vector2.from_angle(lerpf(from, to, i / 12.0)) * reach)
	for i in 13:
		points.append(at + Vector2.from_angle(middle) * reach * 0.16 + Vector2.from_angle(lerpf(to, from, i / 12.0)) * reach * 0.62)
	over.draw_colored_polygon(points, Color(SWING, 0.9 * (1.0 - p)))


func _draw_bar(at: Vector2, share: float, color: Color) -> void:
	over.draw_rect(Rect2(at.x - 16, at.y - 3, 32, 7), HP_BACK)
	over.draw_rect(Rect2(at.x - 15, at.y - 2, 30 * share, 5), color)


## Both health bars once more, large, with names and what the enemy is doing.
func _draw_panel(fighter: Dictionary, enemy: Dictionary) -> void:
	var font := ThemeDB.fallback_font
	over.draw_rect(Rect2(270, 6, 420, 46), Color(0.08, 0.09, 0.07, 0.8))
	var phase: String = PHASE_NAMES[enemy["phase"]]
	over.draw_string(font, Vector2(284, 25), "你", HORIZONTAL_ALIGNMENT_LEFT, -1, 15)
	over.draw_string(font, Vector2(494, 25), "%s · %s" % [data["enemyType"]["name"], phase], HORIZONTAL_ALIGNMENT_LEFT, -1, 15)
	_draw_pieces(Vector2(284, 34), fighter["hp"], data["playerStats"]["maxHp"], HP_PLAYER)
	_draw_pieces(Vector2(494, 34), enemy["hp"], data["enemyType"]["hp"], HP_ENEMY)


func _draw_pieces(at: Vector2, hp: float, max_hp: float, color: Color) -> void:
	var width := 180.0 / max_hp
	for i in int(max_hp):
		var piece := Rect2(at + Vector2(i * width, 0), Vector2(width - 4, 10))
		over.draw_rect(piece, color if i < hp else HP_BACK)
		over.draw_rect(piece, Color(1, 1, 1, 0.6), false, 1.0)


func _draw_hurt(hurt: Dictionary) -> void:
	var age: float = _time - hurt["time"]
	var at: Vector2 = hurt["at"]
	if age < SPARK_SECONDS:
		for i in 6:
			var way := Vector2.from_angle(i * PI / 3.0 + 0.3)
			over.draw_line(at + Vector2(0, -14) + way * 7, at + Vector2(0, -14) + way * 15, Color("fff3c4"), 2.0)
	var place := at + Vector2(16, -30 - 26 * age / HURT_SECONDS)
	var color := Color("ff6b5e") if hurt["player"] else Color("fff3c4")
	color.a = 1.0 - age / HURT_SECONDS * 0.7
	over.draw_string_outline(ThemeDB.fallback_font, place, hurt["text"], HORIZONTAL_ALIGNMENT_LEFT, -1, 20, 5, Color(0.1, 0.1, 0.08, color.a))
	over.draw_string(ThemeDB.fallback_font, place, hurt["text"], HORIZONTAL_ALIGNMENT_LEFT, -1, 20, color)
