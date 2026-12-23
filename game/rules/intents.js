/**
 * @module rules/intents
 * Responsibility: the complete list of input intent types and their constructors (standard 5.2).
 * Owns state: none.
 * Public API: INTENT_TYPE, createMoveIntent(dx, dy), createInteractIntent(), createAdvanceDialogueIntent(),
 *   createAttackIntent(), createEquipIntent(slot, itemId), createSkillIntent(), createUseItemIntent(itemId?),
 *   createTradeIntent(side, shopId, itemId), createAnswerIntent(accepted), createLeaveIntent(), createChooseIntent(targetId), createNextChapterIntent()
 * Depends on: none
 *
 * Every input source (autopilot, keyboard, touch later) must produce only these objects.
 * Rules never look at which source produced an intent.
 */
export const INTENT_TYPE = Object.freeze({
  MOVE: "move",
  // Interact with the nearest NPC within its interaction radius.
  INTERACT: "interact",
  // Show the next line of the dialogue in progress; on the last line, finish it.
  ADVANCE_DIALOGUE: "advance_dialogue",
  // 0036: start a normal attack in the facing direction. Ignored outside a running encounter and while
  // an attack is already in progress; during the attack's windup and recovery move intents are ignored.
  ATTACK: "attack",
  // 0134: hold a weapon or wear a piece the player owns. Refused during an encounter.
  EQUIP: "equip",
  // 0152: make an owned weapon one level better. Refused during an encounter.
  UPGRADE: "upgrade",
  // 0137: use an owned item in a running encounter; itemId null takes the first usable one.
  USE_ITEM: "use_item",
  // 0140: like attack, with the skill of the held weapon.
  SKILL: "skill",
  // 0152: the learned skill taken into the fight; and learning, choosing and giving back (rules/skill-tree).
  CARRIED_SKILL: "carried_skill",
  SKILL_TREE: "skill_tree",
  // 0138: buy or sell one piece at the merchant in reach.
  TRADE: "trade",
  // 0168: make the water nearby visible for a moment, once this has been learned.
  PERCEIVE: "perceive",
  // 0184: yes or no to what someone asks for on the last line; and leaving the chapter with it unfinished.
  ANSWER: "answer",
  LEAVE: "leave",
  // 0208: yes to what a choice.asked event asked.
  CHOOSE: "choose",
  // 0186: go on to the next chapter from the end of this one.
  NEXT_CHAPTER: "next_chapter",
});

/** @returns {{ type: "answer", accepted: boolean }} */
export function createAnswerIntent(accepted) {
  return { type: INTENT_TYPE.ANSWER, accepted };
}

/** @returns {{ type: "leave" }} */
export function createLeaveIntent() {
  return { type: INTENT_TYPE.LEAVE };
}

/** @param {string} targetId The thing that asked. @returns {{ type: "choose", targetId: string }} */
export function createChooseIntent(targetId) {
  return { type: INTENT_TYPE.CHOOSE, targetId };
}

/** @returns {{ type: "next_chapter" }} */
export function createNextChapterIntent() {
  return { type: INTENT_TYPE.NEXT_CHAPTER };
}

/**
 * @param {string} slot "weapon" or a slot of data/equipment.
 * @param {string|null} itemId Null takes the piece off, or goes back to the starting weapon.
 * @returns {{ type: "equip", slot: string, itemId: string|null }}
 */
export function createEquipIntent(slot, itemId) {
  return { type: INTENT_TYPE.EQUIP, slot, itemId };
}

/** @returns {{ type: "upgrade", weaponId: string }} */
export function createUpgradeIntent(weaponId) {
  return { type: INTENT_TYPE.UPGRADE, weaponId };
}

/** @returns {{ type: "carried_skill" }} */
export function createCarriedSkillIntent() {
  return { type: INTENT_TYPE.CARRIED_SKILL };
}

/** @returns {{ type: "skill_tree", action: string, id: string|null }} */
export function createSkillTreeIntent(action, id = null) {
  return { type: INTENT_TYPE.SKILL_TREE, action, id };
}

/** @returns {{ type: "skill" }} */
export function createSkillIntent() {
  return { type: INTENT_TYPE.SKILL };
}

/** @returns {{ type: "use_item", itemId: string|null }} */
export function createUseItemIntent(itemId = null) {
  return { type: INTENT_TYPE.USE_ITEM, itemId };
}

/** @returns {{ type: "trade", side: "buy"|"sell", shopId: string, itemId: string }} */
export function createTradeIntent(side, shopId, itemId) {
  return { type: INTENT_TYPE.TRADE, side, shopId, itemId };
}

/** @returns {{ type: "attack" }} */
export function createAttackIntent() {
  return { type: INTENT_TYPE.ATTACK };
}

/** @returns {{ type: "perceive" }} */
export function createPerceiveIntent() {
  return { type: INTENT_TYPE.PERCEIVE };
}

/** @returns {{ type: "interact" }} */
export function createInteractIntent() {
  return { type: INTENT_TYPE.INTERACT };
}

/** @returns {{ type: "advance_dialogue" }} */
export function createAdvanceDialogueIntent() {
  return { type: INTENT_TYPE.ADVANCE_DIALOGUE };
}

/**
 * @param {number} dx Desired direction on x; the vector is normalized by rules if longer than 1.
 * @param {number} dy Desired direction on y.
 * @returns {{ type: "move", dx: number, dy: number }}
 * @throws {TypeError} When a component is not a finite number.
 */
export function createMoveIntent(dx, dy) {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) {
    throw new TypeError(`Move intent needs finite numbers, got (${dx}, ${dy})`);
  }
  return { type: INTENT_TYPE.MOVE, dx, dy };
}
