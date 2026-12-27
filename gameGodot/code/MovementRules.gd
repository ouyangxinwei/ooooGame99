# Status: reference draft. The version that runs and is compared with the game: project/rules/movement_rules.gd.
# Source: game/rules/movement.js at e957a057c41c16bbb87a4fc941238cab0d615395
# First real-module migration experiment. Pure rules; no Node or scene dependency.
class_name MovementRules
extends RefCounted

static func is_obstacle_open(obstacle: Dictionary, flags: Dictionary = {}) -> bool:
    if not obstacle.has("openWhenFlag"):
        return false
    return flags.get(str(obstacle["openWhenFlag"]), false) == true

static func is_body_blocked(x: float, y: float, half_size: float, area: Dictionary, flags: Dictionary = {}) -> bool:
    var left := x - half_size
    var right := x + half_size
    var top := y - half_size
    var bottom := y + half_size
    if left < 0.0 or top < 0.0 or right > float(area["width"]) or bottom > float(area["height"]):
        return true
    for obstacle: Dictionary in area.get("obstacles", []):
        if is_obstacle_open(obstacle, flags):
            continue
        var ox := float(obstacle["x"])
        var oy := float(obstacle["y"])
        if right > ox and left < ox + float(obstacle["w"]) and bottom > oy and top < oy + float(obstacle["h"]):
            return true
    return false

static func move_body(position: Dictionary, intent: Dictionary, options: Dictionary) -> Dictionary:
    var dx := float(intent["dx"])
    var dy := float(intent["dy"])
    var direction_length := sqrt(dx * dx + dy * dy) # Vector2 is 32 bit and drifts from JavaScript.
    if is_zero_approx(direction_length):
        return {"x": float(position["x"]), "y": float(position["y"]), "moved": false}
    if direction_length > 1.0:
        dx /= direction_length
        dy /= direction_length
    var distance := float(options["speed"]) * float(options["step_seconds"])
    var x := float(position["x"])
    var y := float(position["y"])
    var half_size := float(options["half_size"])
    var area: Dictionary = options["area"]
    var flags: Dictionary = options.get("flags", {})
    var next_x := x + dx * distance
    if not is_body_blocked(next_x, y, half_size, area, flags):
        x = next_x
    var next_y := y + dy * distance
    if not is_body_blocked(x, next_y, half_size, area, flags):
        y = next_y
    return {"x": x, "y": y, "moved": x != float(position["x"]) or y != float(position["y"])}

static func facing_for(dx: float, dy: float, previous_facing: String) -> String:
    if is_zero_approx(dx) and is_zero_approx(dy):
        return previous_facing
    if absf(dx) >= absf(dy):
        return "east" if dx > 0.0 else "west"
    return "south" if dy > 0.0 else "north"
