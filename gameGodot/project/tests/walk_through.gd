extends SceneTree
## Plays the real scene by hand from A02 into A03 by pressing the movement keys, and fails if it does not arrive.
## Godot --path gameGodot/project --script res://tests/walk_through.gd [-- <folder for pictures>]
## With --headless it checks the way only.

const POINTS: Array[Vector2] = [Vector2(392, 130), Vector2(392, 195), Vector2(508, 195), Vector2(508, 130), Vector2(944, 130)]
const LIMIT := 60 * 40

var _main: Node
var _next := 0
var _steps := 0
var _after := -1
var _blocked := false


func _initialize() -> void:
	_main = load("res://scenes/main.tscn").instantiate()
	root.add_child(_main)
	if not _main.has_method("restart"):
		_finish(false, "the scene script does not load")
		return
	_main.automatic = false
	_begin.call_deferred()
	physics_frame.connect(_drive)


## The walk starts where the player comes out of the village.
func _begin() -> void:
	_main.state.merge({"areaId": "CH01-A02", "x": 30.0, "y": 130.0, "stage": "creek_trail", "quests": {"CH01-Q002": "active"}}, true)
	_main._show_area()


func _drive() -> void:
	if _main.state["areaId"] == "CH01-A01":
		return
	_steps += 1
	if _steps == 30:
		_take("1-a02-start")
	if _steps == 60 * 6:
		_take("2-a02-log")
	if _main.state["areaId"] == "CH01-A03":
		_after += 1
		if _after == 0:
			_press(Vector2.ZERO)
		elif _after == 20:
			_take("3-a03-arrival")
		elif _after == 40:
			# Up the path to the barrier, which has to stop the player.
			_main.state["x"] = 700.0
			_main.state["y"] = 140.0
			_main.show_shapes = true
			_press(Vector2(944, 140) - Vector2(700, 140))
		elif _after == 160:
			_blocked = _main.state["x"] < 760.0 and _main.state["x"] > 745.0
			_take("4-a03-barrier")
		elif _after == 180:
			_finish(_blocked, "arrived in A03 after %d steps; barrier stops the player: %s" % [_steps - _after, _blocked])
		return
	if _steps > LIMIT:
		_finish(false, "stuck at %s, %s" % [_main.state["x"], _main.state["y"]])
		return
	var gap: Vector2 = POINTS[_next] - Vector2(_main.state["x"], _main.state["y"])
	if gap.length() < 3.0 and _next < POINTS.size() - 1:
		_next += 1
		gap = POINTS[_next] - Vector2(_main.state["x"], _main.state["y"])
	_press(gap)


func _press(way: Vector2) -> void:
	for pair: Array in [["trial_left", -way.x], ["trial_right", way.x], ["trial_up", -way.y], ["trial_down", way.y]]:
		if pair[1] > 1.5:
			Input.action_press(pair[0])
		else:
			Input.action_release(pair[0])


func _take(name: String) -> void:
	var arguments := OS.get_cmdline_user_args()
	if arguments.is_empty() or DisplayServer.get_name() == "headless":
		return
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png(arguments[0].path_join(name + ".png"))


func _finish(good: bool, words: String) -> void:
	print("%s: %s" % ["OK" if good else "FAILED", words])
	print("frames per second: %d" % Engine.get_frames_per_second())
	quit(0 if good else 1)
