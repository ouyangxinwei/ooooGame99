class_name NpcView
extends Sprite2D
## A person standing in an area, who turns to a player close by, like game/render/npc-facing.js. Only the picture turns.

const TURN_DISTANCE := 60.0
const TURN_BACK_DISTANCE := 70.0
## Near a diagonal the way they look is kept until the other is clearly longer.
const CLEARLY := 1.25

var _marker: Dictionary
var _data: Dictionary
var _facing := ""


func set_up(marker: Dictionary, data: Dictionary) -> void:
	_marker = marker
	_data = data
	texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	position = Vector2(marker["x"], marker["y"])
	Pictures.set_up(self, marker["sprite"], data, data["assets"][marker["sprite"]]["draw"]["feetBelow"])


func look_at_player(x: float, y: float) -> void:
	var dx: float = x - _marker["x"]
	var dy: float = y - _marker["y"]
	if sqrt(dx * dx + dy * dy) > (TURN_DISTANCE if _facing == "" else TURN_BACK_DISTANCE):
		_facing = ""
	else:
		var beside := "west" if dx < 0 else "east"
		var along := "north" if dy < 0 else "south"
		var keeps := (_facing == beside and absf(dy) <= absf(dx) * CLEARLY) or (_facing == along and absf(dx) <= absf(dy) * CLEARLY)
		if not keeps:
			_facing = beside if absf(dx) > absf(dy) else along
	Pictures.set_frame(self, _marker["sprite"], "idle." + ("south" if _facing == "" else _facing), _data)
	# Whoever stands further south is drawn over the other.
	z_index = 4 if _marker["y"] > y else 2
