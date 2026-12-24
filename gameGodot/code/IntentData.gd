# Status: GDScript 4 reference draft only; not imported, parsed, run, or tested in Godot.
# Source: game/rules/intents.js (main, fetched 2026-12-24)
# Purpose: keep the current JavaScript Intent type IDs and payload shapes in one small data factory.
# Intents are plain data. They do not know whether they came from keyboard, autopilot, UI, or a future gamepad.

extends RefCounted
class_name GameIntent

const MOVE := "move"
const INTERACT := "interact"
const ADVANCE_DIALOGUE := "advance_dialogue"
const ATTACK := "attack"
const EQUIP := "equip"
const UPGRADE := "upgrade"
const USE_ITEM := "use_item"
const SKILL := "skill"
const CARRIED_SKILL := "carried_skill"
const SKILL_TREE := "skill_tree"
const TRADE := "trade"
const PERCEIVE := "perceive"
const ANSWER := "answer"
const LEAVE := "leave"
const CHOOSE := "choose"
const NEXT_CHAPTER := "next_chapter"


static func move(dx: float, dy: float) -> Dictionary:
	# The JavaScript constructor rejects non-finite components. Keep that boundary here.
	assert(is_finite(dx) and is_finite(dy), "Move intent needs finite numbers")
	return {"type": MOVE, "dx": dx, "dy": dy}


static func interact() -> Dictionary:
	return {"type": INTERACT}


static func advance_dialogue() -> Dictionary:
	return {"type": ADVANCE_DIALOGUE}


static func attack() -> Dictionary:
	return {"type": ATTACK}


static func equip(slot: String, item_id: Variant) -> Dictionary:
	# item_id is present even when null: null means remove the equipment / return to start weapon.
	return {"type": EQUIP, "slot": slot, "itemId": item_id}


static func upgrade(weapon_id: String) -> Dictionary:
	return {"type": UPGRADE, "weaponId": weapon_id}


static func use_item(item_id: Variant = null) -> Dictionary:
	# null asks the rule to select the first usable item.
	return {"type": USE_ITEM, "itemId": item_id}


static func skill() -> Dictionary:
	return {"type": SKILL}


static func carried_skill() -> Dictionary:
	return {"type": CARRIED_SKILL}


static func skill_tree(action: String, id: Variant = null) -> Dictionary:
	return {"type": SKILL_TREE, "action": action, "id": id}


static func trade(side: String, shop_id: String, item_id: String) -> Dictionary:
	return {"type": TRADE, "side": side, "shopId": shop_id, "itemId": item_id}


static func perceive() -> Dictionary:
	return {"type": PERCEIVE}


static func answer(accepted: bool) -> Dictionary:
	return {"type": ANSWER, "accepted": accepted}


static func leave() -> Dictionary:
	return {"type": LEAVE}


static func choose(target_id: String) -> Dictionary:
	return {"type": CHOOSE, "targetId": target_id}


static func next_chapter() -> Dictionary:
	return {"type": NEXT_CHAPTER}
