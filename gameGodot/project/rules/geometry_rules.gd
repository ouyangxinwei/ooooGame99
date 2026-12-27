class_name GeometryRules
extends RefCounted
## Port of game/rules/geometry.js. The attack area is always a plain circle here; halves, rings and lanes belong to
## other enemies, which tools/export-data.js refuses.

const FACING_VECTOR := {"east": [1.0, 0.0], "west": [-1.0, 0.0], "north": [0.0, -1.0], "south": [0.0, 1.0]}


static func distance(ax: float, ay: float, bx: float, by: float) -> float:
	var dx := bx - ax
	var dy := by - ay
	return sqrt(dx * dx + dy * dy)


## The centre of a body decides. Left and top edges belong to the rectangle, right and bottom do not.
static func is_inside(x: float, y: float, rect: Dictionary) -> bool:
	return x >= rect["x"] and x < rect["x"] + rect["w"] and y >= rect["y"] and y < rect["y"] + rect["h"]


## Whether two rectangles share more than an edge.
static func rects_overlap(a: Dictionary, b: Dictionary) -> bool:
	return a["x"] < b["x"] + b["w"] and b["x"] < a["x"] + a["w"] and a["y"] < b["y"] + b["h"] and b["y"] < a["y"] + a["h"]


static func grow_rect(r: Dictionary, by: float) -> Dictionary:
	return {"x": r["x"] - by, "y": r["y"] - by, "w": r["w"] + 2.0 * by, "h": r["h"] + 2.0 * by}


## Whether a square body touches the attack area (null: there is none), grown by margin.
static func is_body_in_telegraph(x: float, y: float, half_size: float, telegraph: Variant, margin := 0.0) -> bool:
	if telegraph == null:
		return false
	var nearest_x := clampf(telegraph["x"], x - half_size, x + half_size)
	var nearest_y := clampf(telegraph["y"], y - half_size, y + half_size)
	return distance(nearest_x, nearest_y, telegraph["x"], telegraph["y"]) <= telegraph["radius"] + margin


## Liang-Barsky clipping: does the segment from a to b touch the rectangle?
static func segment_intersects_rect(ax: float, ay: float, bx: float, by: float, rect: Dictionary) -> bool:
	var dx := bx - ax
	var dy := by - ay
	var t0 := 0.0
	var t1 := 1.0
	var p: Array[float] = [-dx, dx, -dy, dy]
	var q: Array[float] = [ax - rect["x"], rect["x"] + rect["w"] - ax, ay - rect["y"], rect["y"] + rect["h"] - ay]
	for i in 4:
		if p[i] == 0.0:
			if q[i] < 0.0:
				return false
		else:
			var r := q[i] / p[i]
			if p[i] < 0.0:
				t0 = maxf(t0, r)
			else:
				t1 = minf(t1, r)
			if t0 > t1:
				return false
	return true
