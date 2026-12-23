/**
 * @module data/ch04-play
 * Responsibility: chapter 4's encounters, and its puzzles with their moving parts and hints (forms: data/ch01-encounters,
 *   rules/puzzles, data/puzzle-hints).
 * Owns state: none (static content).
 * Public API: CH04_PLAY
 * Depends on: none
 *
 * Design: design/03-level-design/chapter-04/chapter-04-master-v1.0.md sections 4 and 5. Hints: chapter-04-texts
 * sections 4 and 5.
 */
export const CH04_PLAY = {
  encounters: [
    {
      // One runs, one leaps: who steps aside from the one must not end up before the other.
      id: "CH04-ENC-OUTSKIRTS",
      areaId: "CH04-A01",
      eventId: "CH04-E002",
      trigger: { x: 370, y: 130, w: 500, h: 350 },
      enemies: [{ typeId: "ENEMY-HORNED-CHARGER", x: 660, y: 300, facing: "west" }, { typeId: "CH01-ENEMY-MELEE", x: 700, y: 220, facing: "west" }],
      startHint: "一个要冲，一个要扑。先看清楚往哪边躲。",
    },
  ],
  enemyTypes: [],
  puzzles: [],
  puzzleHints: [],
  interactables: [],
};
