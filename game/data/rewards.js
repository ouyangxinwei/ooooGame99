/**
 * @module data/rewards
 * Responsibility: what the player gains, and from what (0133, 0135). Pure data.
 * Owns state: none (static content).
 * Public API: REWARDS
 * Depends on: none
 *
 * { id, exp?, items? }: id is an event (data/ch01-story), rewarded when it completes, or an enemy type
 * (data/ch01-encounters), rewarded for each one defeated. items is { id: count } with ids of data/items,
 * data/weapons or data/equipment. An event completes once per game, so its reward is given once.
 * Every entry is provisional content awaiting the producer's review; story data does not know about it.
 */
export const REWARDS = [
  // The water trace on A02's main path, so everyone has one herb pouch for the first fight.
  { id: "CH01-E011", items: { "item.herb-pouch": 1 } },
  // The old facility record in A02 and the animal tracks in A03: optional finds reward looking around.
  { id: "CH01-E013", exp: 5, items: { "weapon.gauging-pole": 1 } },
  { id: "CH01-E014", exp: 5, items: { "equipment.tooth-charm": 1 } },
  // Reading the maintenance record ends the optional A04 side room.
  { id: "CH01-E017", exp: 5 },
  { id: "CH01-ENEMY-MELEE", exp: 10, items: { "item.raider-bark": 1, "item.coin": 5 } },
  { id: "CH01-BOSS-GUARDIAN", exp: 10, items: { "item.coin": 10 } },
  // Chapter 2 (0188): an old machine leaves only what was put into it.
  { id: "ENEMY-STONE-THROWER", exp: 5, items: { "item.coin": 5 } },
  // Chapter 3 (0194): the same for the machine with the shield.
  { id: "ENEMY-SHIELD-WARDEN", exp: 5, items: { "item.coin": 5 } },
  { id: "ENEMY-HORNED-CHARGER", exp: 5, items: { "item.coin": 5 } },
  // The herb pouch under the old log (0195).
  { id: "CH03-E032", items: { "item.herb-pouch": 1 } },
  { id: "CH03-E033", items: { "item.herb-pouch": 1 } },
  { id: "CH03-E034", items: { "item.raider-bark": 1 } },
  // The hidden room beside the keepers' records (0198).
  { id: "CH03-E036", items: { "equipment.notched-tablet": 1 } },
  // What had gathered round the second node (0199).
  { id: "CH03-E021", exp: 10, items: { "item.coin": 10 } },
  { id: "CH03-E031", exp: 5, items: { "item.coin": 5 } },
  // The commission at the well, and two things to look at (0190).
  { id: "CH02-E021", exp: 10, items: { "item.coin": 5 } },
  { id: "CH02-E022", exp: 5 },
  { id: "CH02-E023", exp: 5, items: { "item.herb-pouch": 1 } },
  // The gatekeeper (0192).
  { id: "CH02-E015", exp: 10, items: { "item.coin": 10 } },
  // The hidden room of the keepers (0191).
  { id: "CH02-E025", exp: 5, items: { "equipment.keeper-vest": 1 } },
  // Chapter 4 (0205): the name on the wall, the bench and the room behind the wall.
  { id: "CH04-E009", exp: 10, items: { "item.coin": 10 } },
  { id: "CH04-E021", exp: 5, items: { "item.coin": 5 } },
  { id: "CH04-E022", items: { "item.herb-pouch": 1 } },
  { id: "CH04-E024", items: { "equipment.water-warden-coat": 1 } },
];
