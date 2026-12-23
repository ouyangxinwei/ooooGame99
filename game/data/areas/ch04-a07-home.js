/**
 * @module data/areas/ch04-a07-home
 * Responsibility: what the village of chapter 1 holds in the spring after chapter 4 (CH04-A07).
 * Owns state: none (static content).
 * Public API: AREA_CH04_A07
 * Depends on: none
 *
 * Design: design/03-level-design/chapter-04/chapter-04-master-v1.0.md section 7. The app puts it over the return
 * village of chapter 1 (app/game-data), whose picture, obstacles and water it keeps. No checkpoint and no way out: a save
 * from before the choice leads back to it.
 */
export const AREA_CH04_A07 = {
  id: "CH04-A07",
  order: "A07",
  name: "边境村庄",
  markers: [{ id: "CH04-A07-EVE", kind: "npc", sprite: "npc.eve", x: 540, y: 338, label: "伊芙" }],
  exits: [],
};
