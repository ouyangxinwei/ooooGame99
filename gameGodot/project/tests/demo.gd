extends SceneTree
## Starts the real scene, presses nothing and waits for the end of the demo. Fails when a step on the way is missing.
## Godot --path gameGodot/project --script res://tests/demo.gd [-- <folder for pictures>]

const LIMIT := 60 * 150
const EXIT_LEFT := 915.0

var _main: Node
var _steps := 0
var _after := 0
var _slowest := 0
var _slowest_step := 0
var _last_frame := 0
var _areas: Array[String] = []
var _read: Array[String] = []
var _phases: Array[String] = []
var _least := {"player": INF, "enemy": INF}
var _pictures := {}


func _initialize() -> void:
	_main = load("res://scenes/main.tscn").instantiate()
	root.add_child(_main)
	if not _main.has_method("restart"):
		_finish("the scene script does not load")
		return
	physics_frame.connect(_watch)
	process_frame.connect(_time_frame)


func _watch() -> void:
	_steps += 1
	for action in InputMap.get_actions():
		if Input.is_action_pressed(action):
			_finish("something pressed %s" % action)
			return
	var state: Dictionary = _main.state
	if _areas.is_empty() or _areas[-1] != state["areaId"]:
		_areas.append(state["areaId"])
	if _steps == 30:
		_take("01-start")
	if state["dialogue"] != null:
		var id: String = state["dialogue"]["eventId"]
		if not _read.has(id):
			_read.append(id)
		_take("talk-" + id, 30)
	if state["flags"].get("ch01_forest_gate_open", false):
		_take("gate-opening", 15)
		_take("gate-open", 60)
	if state["areaId"] == "CH01-A01" and state["y"] < 60:
		_take("village-exit")
	if state["areaId"] == "CH01-A02" and state["x"] > 600:
		_take("a02-details")
	if state["areaId"] == "CH01-A01" and state["x"] > 700 and state["y"] < 215:
		_take("under-the-tree")
	if state["areaId"] == "CH01-A03":
		_take("02-a03-arrival")
	if state["encounter"] != null:
		_watch_fight(state["encounter"])
	elif state["events"].get("CH01-E004") == "completed":
		_take("08-victory", 12)
	if _main.banner.visible:
		_after += 1
		_take("09-end")
		if _after == 30:
			_check(state)
	elif _steps > LIMIT:
		_finish("no end after %d steps, at %s, %s" % [_steps, state["x"], state["y"]])


func _watch_fight(encounter: Dictionary) -> void:
	var enemy: Dictionary = encounter["enemy"]
	var phase: String = enemy["phase"]
	if _phases.is_empty() or _phases[-1] != phase:
		_phases.append(phase)
	_least["player"] = minf(_least["player"], encounter["player"]["hp"])
	_least["enemy"] = minf(_least["enemy"], enemy["hp"])
	if phase == "approach":
		_take("03-approach", 20)
	if phase == "windup" and enemy["phaseSteps"] > 30:
		_take("04-windup")
	if phase == "strike":
		_take("05-strike", 2)
	if encounter["player"]["attackPhase"] == "windup":
		_take("06-blow", 8)
	if enemy["flashSteps"] > 0:
		_take("07-hit", 1)


func _check(state: Dictionary) -> void:
	var problems: Array[String] = []
	if _main.banner.text != "演示结束":
		problems.append("the banner says %s" % _main.banner.text)
	if _areas != ["CH01-A01", "CH01-A02", "CH01-A03"]:
		problems.append("areas %s" % [_areas])
	if state["events"].get("CH01-E004") != "completed" or not state["flags"].get("ch01_forest_encounter_done", false):
		problems.append("the fight is not won")
	for phase in ["approach", "windup", "strike", "recovery"]:
		if not _phases.has(phase):
			problems.append("the enemy never came to %s" % phase)
	if _main.objective.text != "目标：进入旧水道入口":
		problems.append(_main.objective.text)
	if _read != ["CH01-E002", "CH01-E011", "CH01-E012"]:
		problems.append("read %s" % [_read])
	if state["events"].get("CH01-E005") != "completed" or state["quests"] != {"CH01-Q001": "completed", "CH01-Q002": "completed", "CH01-Q003": "completed"}:
		problems.append("the gate or the quests: %s" % [state["quests"]])
	if state["x"] < EXIT_LEFT or state["areaId"] != "CH01-A03":
		problems.append("stands at %s, %s" % [state["x"], state["y"]])
	_finish(", ".join(problems))


func _time_frame() -> void:
	var now := Time.get_ticks_usec()
	if _steps > 60:
		if now - _last_frame > _slowest:
			_slowest = now - _last_frame
			_slowest_step = _steps
	_last_frame = now


## Each picture once, some steps after its moment has come.
func _take(name: String, wait := 0) -> void:
	_pictures[name] = _pictures.get(name, -1) + 1
	var arguments := OS.get_cmdline_user_args()
	if _pictures[name] != wait or arguments.is_empty() or DisplayServer.get_name() == "headless":
		return
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png(arguments[0].path_join(name + ".png"))


func _finish(problem: String) -> void:
	var state: Dictionary = _main.state
	print("%s: %d steps, at %.1f, %.1f, player health never below %d, slowest frame %d ms at step %d, %d frames a second" % ["OK" if problem == "" else "FAILED: " + problem, _steps, state["x"], state["y"], _least["player"], _slowest / 1000, _slowest_step, Engine.get_frames_per_second()])
	quit(0 if problem == "" else 1)
