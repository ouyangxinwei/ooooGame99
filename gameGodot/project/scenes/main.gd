extends Node2D
## Runs the rules at 60 steps a second and shows their state. Nodes never decide movement or exits.

const DATA_FILE := "res://data/trial.json"
const EXIT_NAME_DISTANCE := 110.0
const NOTICE_SECONDS := 2.5
const MOVE_KEYS := {"trial_left": KEY_A, "trial_right": KEY_D, "trial_up": KEY_W, "trial_down": KEY_S}

var data: Dictionary
var state: Dictionary
var show_shapes := false
var _notice_left := 0.0
var _clip_time := 0.0

@onready var backdrop: Sprite2D = $Backdrop
@onready var props: Node2D = $Props
@onready var player: Sprite2D = $Player
@onready var shapes: Node2D = $Shapes
@onready var exit_name: Label = $ExitName
@onready var title: Label = $Title
@onready var notice: Label = $Notice


func _ready() -> void:
	data = JSON.parse_string(FileAccess.get_file_as_string(DATA_FILE))
	for action: String in MOVE_KEYS:
		if not InputMap.has_action(action):
			InputMap.add_action(action)
			var key := InputEventKey.new()
			key.physical_keycode = MOVE_KEYS[action]
			InputMap.action_add_event(action, key)
	shapes.draw.connect(_draw_shapes)
	restart()


func restart() -> void:
	state = TrialStep.create_state(data)
	_show_notice("")
	_show_area()


func _unhandled_key_input(event: InputEvent) -> void:
	if not event.pressed or event.echo:
		return
	if event.physical_keycode == KEY_R:
		restart()
	elif event.physical_keycode == KEY_F1:
		show_shapes = not show_shapes
		shapes.queue_redraw()


func _physics_process(delta: float) -> void:
	var dx := _held("trial_right") - _held("trial_left")
	var dy := _held("trial_down") - _held("trial_up")
	for event in TrialStep.advance(state, dx, dy, data):
		if event["type"] == "area.entered":
			_show_area()
		elif event["type"] == "exit.blocked":
			_show_notice("出口未开放")
	_clip_time += delta
	_show_player()
	_notice_left -= delta
	if _notice_left <= 0.0:
		notice.hide()
	if show_shapes:
		shapes.queue_redraw()


## A tap shorter than one step still counts.
func _held(action: String) -> float:
	return 1.0 if Input.is_action_pressed(action) or Input.is_action_just_pressed(action) else 0.0


func _show_area() -> void:
	var area: Dictionary = data["areas"][state["areaId"]]
	title.text = area["name"]
	backdrop.texture = _picture(area["backdrop"])
	backdrop.scale = Vector2(area["width"], area["height"]) / backdrop.texture.get_size()
	for old in props.get_children():
		old.queue_free()
	for obstacle: Dictionary in area["obstacles"]:
		if obstacle.has("sprite"):
			var clip := "open" if MovementRules.is_obstacle_open(obstacle, state["flags"]) else "closed"
			var prop := Sprite2D.new()
			_set_up_sprite(prop, obstacle["sprite"])
			_set_frame(prop, obstacle["sprite"], clip)
			prop.position = Vector2(obstacle["x"] + obstacle["w"] / 2, obstacle["y"] + obstacle["h"] / 2)
			props.add_child(prop)
	_set_up_sprite(player, data["config"]["playerSprite"])
	_show_player()
	# Otherwise the picture glides across the map from the old place to the new one.
	player.reset_physics_interpolation()
	shapes.queue_redraw()


func _show_player() -> void:
	player.position = Vector2(state["x"], state["y"])
	_set_frame(player, data["config"]["playerSprite"], "%s.%s" % ["walk" if state["moving"] else "idle", state["facing"]])
	exit_name.hide()
	for marker: Dictionary in data["areas"][state["areaId"]]["markers"]:
		if player.position.distance_to(Vector2(marker["x"], marker["y"])) <= EXIT_NAME_DISTANCE:
			exit_name.text = marker["label"]
			exit_name.reset_size()
			var width := exit_name.size.x
			exit_name.position = Vector2(clampf(marker["x"] - width / 2, 4, data["config"]["logicalWidth"] - width - 4), marker["y"] - 38)
			exit_name.show()


func _show_notice(text: String) -> void:
	notice.text = text
	notice.visible = text != ""
	_notice_left = NOTICE_SECONDS


func _picture(id: String) -> Texture2D:
	return load("res://" + data["assets"][id]["file"].replace("asset/", "assets/"))


## The feet of the picture stand feetBelow units under the node.
func _set_up_sprite(sprite: Sprite2D, id: String) -> void:
	var asset: Dictionary = data["assets"][id]
	var cell := Vector2(asset["cell"][0], asset["cell"][1])
	sprite.texture = _picture(id)
	sprite.region_enabled = true
	sprite.centered = false
	sprite.scale = Vector2(asset["draw"]["width"], asset["draw"]["height"]) / cell
	sprite.offset = Vector2(-cell.x / 2, asset["draw"]["feetBelow"] / sprite.scale.y - cell.y)


func _set_frame(sprite: Sprite2D, id: String, clip_name: String) -> void:
	var asset: Dictionary = data["assets"][id]
	var clip: Dictionary = asset["clips"][clip_name]
	var index := 0
	if clip.has("frameMs"):
		index = int(_clip_time * 1000.0 / clip["frameMs"]) % int(clip["frames"].size())
	var cell := Vector2(asset["cell"][0], asset["cell"][1])
	sprite.region_rect = Rect2(Vector2(clip["frames"][index][0], clip["frames"][index][1]) * cell, cell)


## F1: what the rules see, over the picture.
func _draw_shapes() -> void:
	if not show_shapes:
		return
	var area: Dictionary = data["areas"][state["areaId"]]
	for o: Dictionary in area["obstacles"]:
		if not MovementRules.is_obstacle_open(o, state["flags"]):
			shapes.draw_rect(Rect2(o["x"], o["y"], o["w"], o["h"]), Color(1, 0.2, 0.2, 0.4))
	for exit: Dictionary in area["exits"]:
		var t: Dictionary = exit["trigger"]
		shapes.draw_rect(Rect2(t["x"], t["y"], t["w"], t["h"]), Color(0.2, 0.6, 1, 0.45))
	var half: float = data["config"]["playerHalfSize"]
	shapes.draw_rect(Rect2(state["x"] - half, state["y"] - half, half * 2, half * 2), Color.YELLOW, false, 1.5)
