class_name MovementRules
extends RefCounted
## Port of game/rules/movement.js. Pure functions: no nodes, no engine physics.
## Lengths use sqrt on floats (64 bit): Vector2 is 32 bit and drifts from the JavaScript result.


static func is_obstacle_open(obstacle: Dictionary, flags: Dictionary) -> bool:
	return obstacle.has("openWhenFlag") and is_set(flags, obstacle["openWhenFlag"])


static func is_set(flags: Dictionary, flag: String) -> bool:
	var value: Variant = flags.get(flag, false)
	return value is bool and value


static func is_body_blocked(x: float, y: float, half_size: float, area: Dictionary, flags: Dictionary) -> bool:
	var left := x - half_size
	var right := x + half_size
	var top := y - half_size
	var bottom := y + half_size
	if left < 0.0 or top < 0.0 or right > area["width"] or bottom > area["height"]:
		return true
	for o: Dictionary in area["obstacles"]:
		if is_obstacle_open(o, flags):
			continue
		if right > o["x"] and left < o["x"] + o["w"] and bottom > o["y"] and top < o["y"] + o["h"]:
			return true
	return false


## One fixed step. Each axis on its own, so the body slides along walls.
static func move_body(x: float, y: float, dx: float, dy: float, distance: float, half_size: float, area: Dictionary, flags: Dictionary) -> Dictionary:
	var length := sqrt(dx * dx + dy * dy)
	if length == 0.0:
		return {"x": x, "y": y, "moved": false}
	if length > 1.0:
		dx /= length
		dy /= length
	var to_x := x
	var to_y := y
	if not is_body_blocked(x + dx * distance, y, half_size, area, flags):
		to_x = x + dx * distance
	if not is_body_blocked(to_x, y + dy * distance, half_size, area, flags):
		to_y = y + dy * distance
	return {"x": to_x, "y": to_y, "moved": to_x != x or to_y != y}


static func facing_for(dx: float, dy: float, previous: String) -> String:
	if dx == 0.0 and dy == 0.0:
		return previous
	if absf(dx) >= absf(dy):
		return "east" if dx > 0.0 else "west"
	return "south" if dy > 0.0 else "north"
