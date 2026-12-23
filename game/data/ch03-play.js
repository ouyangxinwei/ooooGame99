/**
 * @module data/ch03-play
 * Responsibility: chapter 3's encounters, and its puzzles with their moving parts and hints (forms: data/ch01-encounters,
 *   rules/puzzles, data/puzzle-hints).
 * Owns state: none (static content).
 * Public API: CH03_PLAY
 * Depends on: none
 *
 * Design: design/03-level-design/chapter-03/chapter-03-master-v1.0.md sections 4 and 5. Hints: chapter-03-texts
 * sections 4 and 5.
 */
export const CH03_PLAY = {
  encounters: [
    {
      // The old machine that watches the branch. The room is wide: there is always a way round its shield.
      id: "CH03-ENC-GALLERY",
      areaId: "CH03-A01",
      eventId: "CH03-E003",
      trigger: { x: 540, y: 60, w: 370, h: 420 },
      enemies: [{ typeId: "ENEMY-SHIELD-WARDEN", x: 740, y: 280, facing: "west" }],
      startHint: "它举着盾，正面打不进去。绕到旁边去。",
    },
  ],
  puzzles: [],
  puzzleHints: [],
  interactables: [],
};
