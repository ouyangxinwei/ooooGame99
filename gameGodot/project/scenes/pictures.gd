class_name Pictures
extends RefCounted
## Shows the pictures of data/trial.json on Sprite2D nodes.


static func texture(id: String, data: Dictionary) -> Texture2D:
	return load("res://" + data["assets"][id]["file"].replace("asset/", "assets/"))


## The feet of the picture stand feet_below units under the node.
static func set_up(sprite: Sprite2D, id: String, data: Dictionary, feet_below: float) -> void:
	var asset: Dictionary = data["assets"][id]
	var cell := Vector2(asset["cell"][0], asset["cell"][1])
	sprite.texture = texture(id, data)
	sprite.region_enabled = true
	sprite.centered = false
	sprite.scale = Vector2(asset["draw"]["width"], asset["draw"]["height"]) / cell
	sprite.offset = Vector2(-cell.x / 2, feet_below / sprite.scale.y - cell.y)


static func set_frame(sprite: Sprite2D, id: String, clip_name: String, data: Dictionary, seconds := 0.0) -> void:
	var asset: Dictionary = data["assets"][id]
	var clip: Dictionary = asset["clips"][clip_name]
	var index := 0
	if clip.has("frameMs"):
		index = int(seconds * 1000.0 / clip["frameMs"]) % int(clip["frames"].size())
	var cell := Vector2(asset["cell"][0], asset["cell"][1])
	sprite.region_rect = Rect2(Vector2(clip["frames"][index][0], clip["frames"][index][1]) * cell, cell)
