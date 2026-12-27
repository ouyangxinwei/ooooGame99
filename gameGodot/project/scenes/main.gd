extends Node2D
## Runs the rules at 60 steps a second and shows their state. It starts by itself and plays from A01 to the exit of
## A03; Tab changes to the keyboard and back. Nodes never decide movement, talks, hits or exits.

const DATA_FILE := "res://data/trial.json"
const EXIT_NAME_DISTANCE := 110.0
const NOTICE_SECONDS := 2.5
const HINT_SECONDS := 4.5
const KEYS := {
	true: "自动行走　P 暂停或继续　R 重新开始　Tab 改用键盘　F1 显示碰撞范围",
	false: "WASD 移动　E 交互　空格 继续　J 攻击　P 暂停　R 重新开始　Tab 改回自动　F1 碰撞范围",
}
const VERBS := {"npc": "交谈", "observable": "查看", "mechanism": "操作"}
const COVER_ALPHA := 0.55
const ACTION_KEYS := {"trial_attack": KEY_J, "trial_interact": KEY_E, "trial_advance": KEY_SPACE, "trial_left": KEY_A, "trial_right": KEY_D, "trial_up": KEY_W, "trial_down": KEY_S}

var data: Dictionary
var run: TrialRun
var state: Dictionary:
	get:
		return run.state
var automatic := true
var paused := false
var show_shapes := false
var _notice_left := 0.0
var _clip_time := 0.0
var _ended := false
## The gate that is opening now: { closed, open, y, time, seconds }, or {}.
var _opening := {}
## The quest the notice speaks of, or "".
var _told_quest := ""
## Kept, so that a new area does not have to wait for its pictures.
var _textures: Array[Texture2D] = []

@onready var backdrop: Sprite2D = $Backdrop
@onready var props: Node2D = $Props
@onready var player: Sprite2D = $Player
@onready var details: DetailsView = $Details
@onready var fight: FightView = $Fight
@onready var shapes: Node2D = $Shapes
@onready var covers: Node2D = $Covers
@onready var exit_name: Label = $ExitName
@onready var objective: Label = $Objective
@onready var talk: Panel = $Talk
@onready var title: Label = $Title
@onready var notice: Label = $Notice
@onready var banner: Label = $Banner
@onready var keys: Label = $Keys


func _ready() -> void:
	data = JSON.parse_string(FileAccess.get_file_as_string(DATA_FILE))
	for id: String in data["assets"]:
		_textures.append(Pictures.texture(id, data))
	for action: String in ACTION_KEYS:
		if not InputMap.has_action(action):
			InputMap.add_action(action)
			var key := InputEventKey.new()
			key.physical_keycode = ACTION_KEYS[action]
			InputMap.action_add_event(action, key)
	shapes.draw.connect(_draw_shapes)
	run = TrialRun.new(data)
	restart()


## Back to the start of A01, playing on in the same way as before.
func restart() -> void:
	run.restart()
	paused = false
	_ended = false
	_show_notice("")
	_show_area()
	_show_banner()


func set_paused(value: bool) -> void:
	paused = value
	_show_banner()


func set_automatic(value: bool) -> void:
	automatic = value
	if automatic:
		state["autopilot"] = AutopilotRules.take_over(state, data)
	_show_notice("自动行走" if automatic else "改用键盘")
	_show_banner()


func _unhandled_key_input(event: InputEvent) -> void:
	if not event.pressed or event.echo:
		return
	if event.physical_keycode == KEY_R:
		restart()
	elif event.physical_keycode == KEY_P or event.physical_keycode == KEY_ESCAPE:
		set_paused(not paused)
	elif event.physical_keycode == KEY_TAB:
		set_automatic(not automatic)
	elif event.physical_keycode == KEY_F1:
		show_shapes = not show_shapes
		shapes.queue_redraw()


func _physics_process(delta: float) -> void:
	if paused:
		return
	var keyboard: Variant = null if automatic else {
		"dx": _held("trial_right") - _held("trial_left"),
		"dy": _held("trial_down") - _held("trial_up"),
		"attack": Input.is_action_just_pressed("trial_attack"),
		"interact": Input.is_action_just_pressed("trial_interact"),
		"advance": Input.is_action_just_pressed("trial_advance"),
	}
	var events := run.step(keyboard)
	_notice_left -= delta
	if _notice_left <= 0.0:
		notice.hide()
	for event in events:
		_tell(event)
	_clip_time += delta
	details.show_step(state, events, _move_gate(delta), delta)
	fight.show_step(state, events, delta)
	_show_player()
	_show_story()
	_show_end()
	if show_shapes:
		shapes.queue_redraw()


func _tell(event: Dictionary) -> void:
	match event["type"]:
		"area.entered":
			_show_area()
		"exit.blocked":
			var closed: String = event["text"] if event["text"] != "" else "出口未开放"
			_show_notice(data["text"]["fightExit"] if event["reason"] == "fighting" else closed)
		"interaction.rejected":
			if event["text"] != "":
				_show_notice(event["text"])
		"quest.started":
			_show_notice("新任务：" + data["questNames"][event["questId"]])
			_told_quest = event["questId"]
		"quest.completed":
			# Done already: no longer news.
			if _told_quest == event["questId"]:
				_show_notice("")
		"event.completed":
			_open_gates()
		"encounter.started":
			_show_notice(data["encounter"]["startHint"], HINT_SECONDS)
		"encounter.completed":
			_show_notice("胜利！%s被打倒了。" % data["enemyType"]["name"], HINT_SECONDS)
		"encounter.restarted":
			_show_area()
			_show_notice(data["text"]["encounterRestarted"], HINT_SECONDS)


## Said once, when the autopilot has finished or cannot go on.
func _show_end() -> void:
	var phase: String = state["autopilot"]["phase"]
	var ended := run.ended or (automatic and (phase == "completed" or phase == "stuck"))
	if ended == _ended:
		return
	_ended = ended
	_show_banner()
	if ended:
		print("演示结束" if run.ended or phase == "completed" else "自动行走停住了：%s" % state["autopilot"]["stuckReason"])


func _show_banner() -> void:
	keys.text = KEYS[automatic]
	if paused:
		banner.text = "已暂停"
	elif _ended and (run.ended or state["autopilot"]["phase"] == "completed"):
		banner.text = "演示结束"
	elif _ended:
		banner.text = "自动行走停住了，按 R 重新开始"
	else:
		banner.text = ""
	banner.visible = banner.text != ""


## A tap shorter than one step still counts.
func _held(action: String) -> float:
	return 1.0 if Input.is_action_pressed(action) or Input.is_action_just_pressed(action) else 0.0


func _show_area() -> void:
	var area: Dictionary = data["areas"][state["areaId"]]
	title.text = area["name"]
	backdrop.texture = Pictures.texture(area["backdrop"], data)
	backdrop.scale = Vector2(area["width"], area["height"]) / backdrop.texture.get_size()
	_opening = {}
	details.show_area(area, state)
	for old in props.get_children():
		old.queue_free()
	for obstacle: Dictionary in area["obstacles"]:
		if obstacle.has("sprite"):
			var clip := "open" if MovementRules.is_obstacle_open(obstacle, state["flags"]) else "closed"
			var prop := Sprite2D.new()
			Pictures.set_up(prop, obstacle["sprite"], data, data["assets"][obstacle["sprite"]]["draw"]["feetBelow"])
			Pictures.set_frame(prop, obstacle["sprite"], clip, data)
			prop.set_meta("obstacle", obstacle)
			prop.set_meta("clip", clip)
			prop.position = Vector2(obstacle["x"] + obstacle["w"] / 2, obstacle["y"] + obstacle["h"] / 2)
			props.add_child(prop)
	for marker: Dictionary in area["markers"]:
		if marker.has("sprite"):
			var person := NpcView.new()
			person.set_up(marker, data)
			props.add_child(person)
	_show_covers(area)
	var hero: String = data["config"]["playerSprite"]
	Pictures.set_up(player, hero, data, data["assets"][hero]["draw"]["feetBelow"])
	fight.reset(data)
	fight.show_step(state, [], 0.0)
	_show_player()
	_show_story()
	# Otherwise the picture glides across the map from the old place to the new one.
	player.reset_physics_interpolation()
	shapes.queue_redraw()


func _show_player() -> void:
	var pose := fight.player_pose()
	player.position = Vector2(state["x"], state["y"]) + pose["offset"]
	player.modulate.a = pose["alpha"]
	Pictures.set_frame(player, data["config"]["playerSprite"], "%s.%s" % ["walk" if state["moving"] else "idle", state["facing"]], data, _clip_time)
	for prop in props.get_children():
		if prop is NpcView:
			prop.look_at_player(state["x"], state["y"])
	for cover in covers.get_children():
		cover.visible = state["y"] < cover.get_meta("baseY")
	_show_name()


## What the objective is, and the line being read.
func _show_story() -> void:
	objective.text = "目标：" + data["objectives"][state["objectiveId"]]
	talk.visible = state["dialogue"] != null
	if not talk.visible:
		return
	var lines := StoryRules.lines(state, data)
	var line: Dictionary = lines[int(state["dialogue"]["lineIndex"])]
	$Talk/Speaker.text = line["speaker"]
	$Talk/Line.text = line["text"]
	$Talk/Count.text = "%d/%d%s" % [state["dialogue"]["lineIndex"] + 1, lines.size(), "" if automatic else "　空格 继续"]


## A gate whose flag has just been set: the closed picture fades into the open one.
func _open_gates() -> void:
	for prop in props.get_children():
		if not prop.has_meta("obstacle") or prop.get_meta("clip") == "open":
			continue
		var obstacle: Dictionary = prop.get_meta("obstacle")
		if not MovementRules.is_obstacle_open(obstacle, state["flags"]):
			continue
		var open: Sprite2D = prop.duplicate()
		Pictures.set_frame(open, obstacle["sprite"], "open", data)
		open.set_meta("clip", "open")
		prop.set_meta("clip", "open")
		open.modulate.a = 0.0
		props.add_child(open)
		_opening = {"closed": prop, "open": open, "y": prop.position.y, "time": 0.0, "seconds": data["assets"][obstacle["sprite"]].get("openingMs", 700) / 1000.0}


## One step of the change, so that it stands still in a pause. Returns the dust to draw.
func _move_gate(delta: float) -> Dictionary:
	if _opening.is_empty():
		return {}
	_opening["time"] += delta
	var share := minf(1.0, _opening["time"] / _opening["seconds"])
	var closed: Sprite2D = _opening["closed"]
	closed.modulate.a = 1.0 - share
	closed.position.y = _opening["y"] + 10.0 * share
	_opening["open"].modulate.a = share
	var at := Vector2(closed.position.x, _opening["y"])
	if share >= 1.0:
		_opening = {}
	return {"at": at, "share": share}


## Parts of the picture that stand in front of a player behind them, such as the crown of the old tree.
func _show_covers(area: Dictionary) -> void:
	for old in covers.get_children():
		old.free()
	for cover: Dictionary in area["occluders"]:
		var piece := Polygon2D.new()
		var points := PackedVector2Array()
		var on_picture := PackedVector2Array()
		for point: Array in cover["points"]:
			points.append(Vector2(point[0], point[1]))
			on_picture.append(Vector2(point[0], point[1]) / backdrop.scale)
		piece.polygon = points
		piece.uv = on_picture
		piece.texture = backdrop.texture
		piece.color.a = COVER_ALPHA
		piece.set_meta("baseY", cover["baseY"])
		covers.add_child(piece)


## The name of the thing in reach, with its key, or of an exit close by.
func _show_name() -> void:
	exit_name.hide()
	var target := StoryRules.nearest(state, data)
	var problem := StoryRules.explain(state, target, data)
	var usable := problem == "" or problem == "precondition" or (problem == "already_completed" and StoryRules.can_review(state, target))
	for marker: Dictionary in data["areas"][state["areaId"]]["markers"]:
		var is_target: bool = usable and marker["id"] == target["markerId"]
		if is_target or (marker["kind"] == "exit" and Vector2(state["x"], state["y"]).distance_to(Vector2(marker["x"], marker["y"])) <= EXIT_NAME_DISTANCE):
			exit_name.text = marker["label"] if automatic or not is_target else "E %s：%s" % [VERBS[target["kind"]], target["name"]]
			exit_name.reset_size()
			var width := exit_name.size.x
			# Over the head of whoever stands there; beside the way where there is no room above.
			var at := Vector2(marker["x"] - width / 2, marker["y"] - 78)
			if at.y < 4:
				at = Vector2(marker["x"] + 28, marker["y"] - 10)
			exit_name.position = Vector2(clampf(at.x, 4, data["config"]["logicalWidth"] - width - 4), at.y)
			exit_name.show()
			if is_target:
				return


func _show_notice(text: String, seconds := NOTICE_SECONDS) -> void:
	notice.text = text
	notice.visible = text != ""
	_notice_left = seconds
	_told_quest = ""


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
	if data["encounter"]["areaId"] == area["id"] and not state["events"].has(data["encounter"]["eventId"]):
		var t: Dictionary = data["encounter"]["trigger"]
		shapes.draw_rect(Rect2(t["x"], t["y"], t["w"], t["h"]), Color(1, 0.8, 0.2, 0.25))
	if state["encounter"] != null:
		var enemy: Dictionary = state["encounter"]["enemy"]
		var size: float = data["enemyType"]["halfSize"]
		shapes.draw_rect(Rect2(enemy["x"] - size, enemy["y"] - size, size * 2, size * 2), Color.ORANGE_RED, false, 1.5)
	var half: float = data["config"]["playerHalfSize"]
	shapes.draw_rect(Rect2(state["x"] - half, state["y"] - half, half * 2, half * 2), Color.YELLOW, false, 1.5)
