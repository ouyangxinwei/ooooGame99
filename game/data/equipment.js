/**
 * @module data/equipment
 * Responsibility: equipment slots and pieces (0130). Pure data.
 * Owns state: none (static content).
 * Public API: EQUIPMENT_SLOTS, EQUIPMENT
 * Depends on: none
 *
 * A new piece is a new entry: { id, name, slot, modifiers }. modifiers adds to the player's stats of
 * rules/player-stats, e.g. { maxHp: 1 } or { attackRecoverySteps: -2 }; negative numbers lower them.
 * What the player wears: player.build.equipment, slot -> piece id.
 */
export const EQUIPMENT_SLOTS = ["body", "charm"];

export const EQUIPMENT = [
  // Provisional content (0133), awaiting the producer's review.
  { id: "equipment.tooth-charm", name: "兽牙挂坠", slot: "charm", modifiers: { maxHp: 1 } },
  // Chapter 2 (0191): the first piece for the body.
  { id: "equipment.keeper-vest", name: "旧维护背心", slot: "body", modifiers: { maxHp: 1 } },
  // Chapter 3 (0198).
  { id: "equipment.notched-tablet", name: "刻痕石牌", slot: "charm", modifiers: { maxHp: 2 } },
  // Chapter 4 (0205).
  { id: "equipment.water-warden-coat", name: "巡水人的外套", slot: "body", modifiers: { maxHp: 2 } },
];
