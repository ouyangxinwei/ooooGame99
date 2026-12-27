extends SceneTree
## Presses the real keys in the real scene: pause, go on, start again, change to the keyboard and back, and lose a fight.
## Godot --path gameGodot/project --script res://tests/controls.gd [-- <folder for pictures>]

const LIMIT := 60 * 150
const PLACES := 12

var _main: Node
var _steps := 0
var _problems: Array[String] = []


func _initialize() -> void:
	_main = load("res://scenes/main.tscn").instantiate()
	root.add_child(_main)
	if not _main.has_method("restart"):
		_problems.append("the scene script does not load")
		_finish()
		return
	physics_frame.connect(func() -> void: _steps += 1)
	_play()


func _play() -> void:
	await _wait(60)
	var here := _place()
	_expect(here != _start(), "it walks by itself")
	await _tap(KEY_P)
	here = _place()
	await _wait(60)
	_expect(_place() == here and _main.banner.text == "已暂停" and _main.banner.visible, "P pauses")
	await _tap(KEY_R)
	_expect(not _main.paused and _place().distance_to(_start()) < 10, "R starts again, also from a pause")
	await _tap(KEY_P)
	await _tap(KEY_P)
	here = _place()
	await _wait(30)
	_expect(_place() != here and not _main.banner.visible, "P goes on")

	await _tap(KEY_TAB)
	here = _place()
	await _wait(30)
	_expect(not _main.automatic and _place() == here, "nobody walks on the keyboard without a key")
	_key(KEY_D, true)
	await _wait(20)
	_key(KEY_D, false)
	await _wait(2)
	_expect(absf(_place().x - here.x - 30) < 4, "D walks: %s" % (_place().x - here.x))
	# Beside Eve: talk, read three lines, and the quest is done.
	_main.state["x"] = 512.0
	await _tap(KEY_E)
	_expect(_main.talk.visible, "E talks")
	_key(KEY_D, true)
	here = _place()
	await _wait(10)
	_key(KEY_D, false)
	_expect(_place() == here, "nobody walks while reading")
	await _take("13-talk-by-hand")
	for i in 3:
		await _tap(KEY_SPACE)
	_expect(not _main.talk.visible and _main.state["quests"]["CH01-Q001"] == "completed", "Space reads on to the end")
	await _tap(KEY_R)
	_expect(not _main.automatic, "R keeps the keyboard")
	await _tap(KEY_TAB)

	# The autopilot walks to the fight; there the player takes over and stands still.
	await _until(func() -> bool: return _main.state["encounter"] != null, "the fight")
	await _tap(KEY_TAB)
	await _until(func() -> bool: return _main.state["encounter"]["player"]["hp"] == 2, "the first wound")
	await _wait(2)
	await _take("10-wounded")
	await _tap(KEY_J)
	_expect(_main.state["encounter"]["player"]["attackPhase"] != "none", "J strikes")
	await _until(func() -> bool: return _main.state["encounter"]["status"] == "failed", "the lost fight")
	await _wait(2)
	_expect(_main.state["encounter"] == null and _main.state["checkpointId"] == "CH01-CP04" and _place().distance_to(Vector2(106, 300)) < 10, "back at CP04 after the lost fight: %s" % _place())
	_expect(not _main.state["events"].has("CH01-E004") and _main.notice.visible and _main.notice.text == _main.data["text"]["encounterRestarted"], "the lost fight is told and can be fought again")
	await _take("11-lost")
	await _tap(KEY_F1)
	await _wait(2)
	await _take("12-shapes")
	await _tap(KEY_F1)
	await _tap(KEY_TAB)
	await _until(func() -> bool: return _main.state["flags"].get("ch01_forest_gate_open", false), "the open gate")
	_expect(not _main.notice.visible, "the quest just done is no longer told as new")
	await _wait(10)
	await _tap(KEY_P)
	var share: float = _main._opening["time"]
	await _wait(60)
	_expect(share > 0.0 and _main._opening["time"] == share, "the gate stands still in a pause")
	await _tap(KEY_P)
	await _until(func() -> bool: return _main.banner.visible, "the end")
	_expect(_main.banner.text == "演示结束" and _main.state["events"]["CH01-E004"] == "completed", "the autopilot goes on and wins")
	await _tap(KEY_R)
	await _wait(30)
	_expect(not _main.banner.visible and _main.state["areaId"] == "CH01-A01" and _place() != _start() and _main.state["events"].size() == 1, "R after the end starts again")
	_expect(_main.data["start"]["events"].size() == 1 and _main.data["start"]["flags"].is_empty(), "a run leaves the data as it was")
	_take_over()
	_finish()


## The autopilot takes over wherever a player has walked to by hand.
func _take_over() -> void:
	var run := TrialRun.new(_main.data)
	var random := RandomNumberGenerator.new()
	random.seed = 1
	var stuck: Array[String] = []
	for n in PLACES:
		run.restart()
		var way := {}
		for i in random.randi_range(100, 2400):
			if i % 90 == 0:
				way = {"dx": random.randi_range(-1, 2), "dy": random.randi_range(-1, 1), "attack": false, "interact": i % 60 == 0, "advance": i % 60 == 30}
				way["dx"] = mini(way["dx"], 1)
			run.step(way)
		var from := "%s %d, %d" % [run.state["areaId"], run.state["x"], run.state["y"]]
		run.state["autopilot"] = AutopilotRules.take_over(run.state, _main.data)
		for i in 9000:
			run.step()
			if run.ended or run.state["autopilot"]["phase"] == "stuck":
				break
		if not run.ended:
			stuck.append("%s -> %d, %d: %s, step %s" % [from, run.state["x"], run.state["y"], run.state["autopilot"]["stuckReason"], run.state["autopilot"]["stepIndex"]])
	print("taking over from %d places: %d stuck %s" % [PLACES, stuck.size(), stuck])
	_expect(stuck.is_empty(), "the autopilot goes on from everywhere")


func _start() -> Vector2:
	return Vector2(_main.data["start"]["x"], _main.data["start"]["y"])


func _place() -> Vector2:
	return Vector2(_main.state["x"], _main.state["y"])


func _wait(steps: int) -> void:
	for i in steps:
		await physics_frame


func _until(is_so: Callable, what: String) -> void:
	while not is_so.call():
		await physics_frame
		if _steps > LIMIT:
			_problems.append("never came to %s" % what)
			_finish()
			return


func _key(code: Key, pressed: bool) -> void:
	var event := InputEventKey.new()
	event.physical_keycode = code
	event.pressed = pressed
	Input.parse_input_event(event)


func _tap(code: Key) -> void:
	_key(code, true)
	await _wait(2)
	_key(code, false)
	await _wait(1)


func _expect(good: bool, words: String) -> void:
	if not good:
		_problems.append(words)


func _take(name: String) -> void:
	var arguments := OS.get_cmdline_user_args()
	if arguments.is_empty() or DisplayServer.get_name() == "headless":
		return
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png(arguments[0].path_join(name + ".png"))


func _finish() -> void:
	for problem in _problems:
		print("FAILED: ", problem)
	if _problems.is_empty():
		print("OK: pause, start again, keyboard and the lost fight, %d steps" % _steps)
	quit(0 if _problems.is_empty() else 1)
