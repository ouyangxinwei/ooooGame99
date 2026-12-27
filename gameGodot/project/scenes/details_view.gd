class_name DetailsView
extends Node2D
## Small things on the ground that the pictures lack: puddles, the gauge stone, things to take, and the dust of an
## opening barrier. Shapes and colours follow game/render/backdrop-layer.js and pickup-marks.js. Only drawn, never decided.

const TAKEN_SECONDS := 0.45
const STONE := Color("a8a294")
const STONE_LIGHT := Color("c9c3b2")
const STONE_FACE := Color("7c776a")
const STONE_EDGE := Color("3f3b33")
const CARVED := Color("2f2c26")
const PUDDLE := Color(0.29, 0.5, 0.56, 0.72)
const PUDDLE_EDGE := Color(0.27, 0.18, 0.1, 0.55)
const EDGE := Color("2f2216")
const CORD := Color("6b3f2a")

var _area: Dictionary
var _events: Dictionary
var _time := 0.0
## Pickup id -> when it was taken.
var _taken := {}
## { at, share } of a barrier that is opening now, share 0..1, or {}.
var _dust := {}


func show_area(area: Dictionary, state: Dictionary) -> void:
	_area = area
	_events = state["events"]
	_taken.clear()
	_dust = {}
	queue_redraw()


func show_step(state: Dictionary, events: Array[Dictionary], dust: Dictionary, delta: float) -> void:
	_events = state["events"]
	_dust = dust
	_time += delta
	for event in events:
		if event["type"] == "event.completed":
			for thing: Dictionary in _area["pickups"]:
				if thing["eventId"] == event["eventId"]:
					_taken[thing["id"]] = _time
	queue_redraw()


func _draw() -> void:
	for item: Dictionary in _area.get("backdropDecor", []):
		if item["kind"] == "puddles":
			for puddle: Array in item["points"]:
				_draw_puddle(puddle[0], puddle[1], puddle[2])
		elif item["kind"] == "gaugestone":
			_draw_gauge_stone(item["x"], item["y"], item["w"], item["h"])
	for thing: Dictionary in _area.get("pickups", []):
		var share := 0.0
		if _events.get(thing["eventId"], "") == "completed":
			share = (_time - _taken.get(thing["id"], -INF)) / TAKEN_SECONDS
		if share < 1.0:
			_draw_thing(thing, share)
	if not _dust.is_empty():
		var p: float = _dust["share"]
		for i in 9:
			var way := Vector2(cos(i * 2.3) * 34.0, sin(i * 2.3) * 26.0) * p
			_ellipse(_dust["at"] + Vector2(0, 2) + way, Vector2(5 + 8 * p, 4 + 5 * p), Color(0.75, 0.64, 0.48, 0.8 * (1.0 - p)))


func _draw_puddle(x: float, y: float, half: float) -> void:
	for ring: Array in [[PUDDLE_EDGE, 2.5], [PUDDLE, 0.0]]:
		for part: Array in [[0.0, 0.0, 1.0], [half * 0.6, 1.5, 0.55], [-half * 0.55, -1.0, 0.5]]:
			_ellipse(Vector2(x + part[0], y + part[1]), Vector2(half * part[2] + ring[1], half * part[2] * 0.28 + ring[1] * 0.7), ring[0])
	var glint := sin(_time / 0.9 + x) * 2.0
	draw_line(Vector2(x - half * 0.4 + glint, y - 1), Vector2(x + half * 0.15 + glint, y - 1), Color(0.84, 0.94, 0.96, 0.6), 1.0)


func _draw_gauge_stone(x: float, y: float, w: float, h: float) -> void:
	var top := roundf(h * 0.4)
	draw_rect(Rect2(x, y, w, h), STONE_EDGE)
	draw_rect(Rect2(x + 1, y + 1, w - 2, top - 1), STONE)
	draw_rect(Rect2(x + 1, y + 1, w - 2, 1), STONE_LIGHT)
	draw_rect(Rect2(x + 1, y + top + 1, w - 2, h - top - 2), STONE_FACE)
	# The marks stand on a paler strip; every third one is longer.
	var strip := x + w - 13
	draw_rect(Rect2(strip, y + top + 1, 12, h - top - 2), STONE_LIGHT)
	var mark := y + top + 2
	var i := 0
	while mark < y + h - 1:
		draw_rect(Rect2(strip + 1, mark, 9 if i % 3 == 0 else 5, 1), CARVED)
		mark += 2
		i += 1
	draw_rect(Rect2(x + 1, y + h - 4, w - 2, 1), PUDDLE)
	# The sign of the waterway's keepers: a ring with its channel.
	var sign_at := Vector2(x + w * 0.3, y + top + (h - top) * 0.45)
	draw_arc(sign_at, 3.2, 0, TAU, 20, CARVED, 1.0)
	draw_line(sign_at - Vector2(7, 0), sign_at + Vector2(7, 0), CARVED, 1.0)


## Taken things rise a little while they fade.
func _draw_thing(thing: Dictionary, share: float) -> void:
	var at := Vector2(thing["x"], thing["y"] - 12.0 * share)
	var solid := 1.0 - share
	if share == 0.0:
		_ellipse(at + Vector2(0, 1), Vector2(8, 3), Color(0.12, 0.1, 0.07, 0.35))
	match thing["itemId"]:
		"item.herb-pouch":
			for leaf: Array in [[-3.0, -13.0, -0.5], [0.0, -15.0, 0.0], [3.0, -13.0, 0.5]]:
				_ellipse(at + Vector2(leaf[0], leaf[1]), Vector2(1.8, 4), Color(Color("4f8f3e"), solid), leaf[2])
			_ellipse(at + Vector2(0, -5), Vector2(7, 6), Color(EDGE, solid))
			_ellipse(at + Vector2(0, -5), Vector2(6, 5), Color(Color("b98a4e"), solid))
			_ellipse(at + Vector2(-2, -6.5), Vector2(2.2, 1.6), Color(Color("d9b071"), solid))
			draw_line(at + Vector2(-3.5, -10), at + Vector2(3.5, -10), Color(CORD, solid), 2.0)
		"weapon.gauging-pole":
			var tip := Vector2(9, -34)
			draw_line(at, at + tip, Color(EDGE, solid), 4.4, true)
			draw_line(at, at + tip, Color(Color("8a5a2e"), solid), 2.8, true)
			for n in 5:
				var middle := at + tip * (0.2 + 0.18 * n)
				draw_line(middle - Vector2(1.4, 0.4), middle + Vector2(1.4, 0.4), Color(Color("e9dfc4"), solid), 1.4)
		"equipment.tooth-charm":
			var cord := PackedVector2Array()
			for n in 21:
				cord.append(at + Vector2(cos(n * TAU / 20) * 5.5, -6 + sin(n * TAU / 20) * 4))
			draw_polyline(cord, Color(CORD, solid), 1.4, true)
			var tooth := PackedVector2Array([at + Vector2(-2.4, -3), at + Vector2(2.4, -3), at + Vector2(1.6, 0.5), at + Vector2(-0.6, 4.5), at + Vector2(-1.1, 0.5)])
			draw_colored_polygon(tooth, Color(Color("efe6cf"), solid))
			tooth.append(tooth[0])
			draw_polyline(tooth, Color(EDGE, solid), 0.9, true)


func _ellipse(at: Vector2, radius: Vector2, color: Color, turn := 0.0) -> void:
	var points := PackedVector2Array()
	for i in 24:
		points.append(at + (Vector2.from_angle(i * TAU / 24) * radius).rotated(turn))
	draw_colored_polygon(points, color)
