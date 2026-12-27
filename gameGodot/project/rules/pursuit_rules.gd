class_name PursuitRules
extends RefCounted
## Port of game/rules/pursuit.js: the shortest way round the corners of the obstacles. Obstacles are grown by half the
## body, so that the body can be treated as a point. No engine navigation: it would choose other ways.

# A body touching an obstacle is not inside it. Ways keep a little further out, so that rounding never makes a body
# graze an obstacle and stop.
const TOUCH := 1e-6
const GRAZE := 0.5
const CLEARANCE := 1.5


## The point to walk to in a straight line now: the target itself when nothing is in the way or no way exists.
## near: being this close to the target is enough.
static func next_point(from_x: float, from_y: float, target_x: float, target_y: float, near: float, half_size: float, area: Dictionary, flags: Dictionary) -> Dictionary:
	var target := {"x": target_x, "y": target_y}
	var solid: Array[Dictionary] = []
	for o: Dictionary in area["obstacles"]:
		if not MovementRules.is_obstacle_open(o, flags):
			solid.append(o)
	# Straight on whenever that brings it close enough, also to a target beside an obstacle.
	var part := maxf(0.0, 1.0 - (near - 1.0) / GeometryRules.distance(from_x, from_y, target_x, target_y))
	var stop_x := from_x + (target_x - from_x) * part
	var stop_y := from_y + (target_y - from_y) * part
	if not MovementRules.is_body_blocked(stop_x, stop_y, half_size, area, flags) and _is_clear(from_x, from_y, stop_x, stop_y, _grown(solid, half_size + GRAZE)):
		return target
	var walls := _grown(solid, half_size - TOUCH)
	# Its centre cannot be closer to the edge of the map than half its size.
	var wanted := {
		"x": minf(half_size + (area["width"] - 2.0 * half_size), maxf(half_size, target_x)),
		"y": minf(half_size + (area["height"] - 2.0 * half_size), maxf(half_size, target_y)),
	}
	var outer := _grown(solid, half_size + CLEARANCE)
	var close: Array[Dictionary] = []
	for o in outer:
		if wanted["x"] > o["x"] and wanted["x"] < o["x"] + o["w"] and wanted["y"] > o["y"] and wanted["y"] < o["y"] + o["h"]:
			close.append(o)
	if close.is_empty() and _is_clear(from_x, from_y, wanted["x"], wanted["y"], walls):
		return wanted

	# Beside an obstacle the target may stand where this body cannot: any free place next to it will do.
	var open: Array[Dictionary] = []
	if close.is_empty():
		open.append(_node(wanted["x"], wanted["y"], true))
	for place in _places_beside(close, wanted):
		if not MovementRules.is_body_blocked(place[0], place[1], half_size, area, flags) and GeometryRules.distance(target_x, target_y, place[0], place[1]) <= near:
			open.append(_node(place[0], place[1], true))
	if open.is_empty():
		return wanted
	for o in outer:
		for corner: Array in [[o["x"], o["y"]], [o["x"] + o["w"], o["y"]], [o["x"], o["y"] + o["h"]], [o["x"] + o["w"], o["y"] + o["h"]]]:
			if not MovementRules.is_body_blocked(corner[0], corner[1], half_size, area, flags):
				open.append(_node(corner[0], corner[1], false))
	return _search(from_x, from_y, open, walls, wanted)


## Dijkstra over the corners; every goal ends the search. Of equals the first in the list is taken.
static func _search(from_x: float, from_y: float, open: Array[Dictionary], walls: Array[Dictionary], wanted: Dictionary) -> Dictionary:
	var current := {"x": from_x, "y": from_y, "cost": 0.0, "first": null}
	while not open.is_empty():
		for node in open:
			var length := GeometryRules.distance(current["x"], current["y"], node["x"], node["y"])
			# The corner it stands on is behind it.
			if current["first"] == null and length < 0.01:
				continue
			if current["cost"] + length < node["cost"] and _is_clear(current["x"], current["y"], node["x"], node["y"], walls):
				node["cost"] = current["cost"] + length
				node["first"] = [node["x"], node["y"]] if current["first"] == null else current["first"]
		var best := 0
		for i in open.size():
			if open[i]["cost"] < open[best]["cost"]:
				best = i
		current = open[best]
		open.remove_at(best)
		if current["cost"] == INF:
			return wanted
		if current["goal"]:
			return {"x": current["first"][0], "y": current["first"][1]}
	return wanted


static func _node(x: float, y: float, goal: bool) -> Dictionary:
	return {"x": x, "y": y, "goal": goal, "cost": INF, "first": null}


static func _grown(rects: Array[Dictionary], by: float) -> Array[Dictionary]:
	var result: Array[Dictionary] = []
	for r in rects:
		result.append(GeometryRules.grow_rect(r, by))
	return result


static func _is_clear(ax: float, ay: float, bx: float, by: float, walls: Array[Dictionary]) -> bool:
	for wall in walls:
		if GeometryRules.segment_intersects_rect(ax, ay, bx, by, wall):
			return false
	return true


## Every meeting point of the edges around a target and the lines through it.
static func _places_beside(close: Array[Dictionary], at: Dictionary) -> Array:
	var places := []
	if close.is_empty():
		return places
	var xs: Array[float] = [at["x"]]
	var ys: Array[float] = [at["y"]]
	for o in close:
		xs.append_array([o["x"], o["x"] + o["w"]])
		ys.append_array([o["y"], o["y"] + o["h"]])
	for x in xs:
		for y in ys:
			places.append([x, y])
	return places
