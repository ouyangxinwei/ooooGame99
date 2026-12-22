/**
 * @module data/puzzle-hints
 * Responsibility: the three hints of each puzzle of chapter 1 (0185, design puzzle-design section 2.1).
 * Owns state: none (static content; frozen by app/ at startup).
 * Public API: PUZZLE_HINTS
 * Depends on: none
 *
 * { id, areaId, eventId, markerIds, afterFlag?, lines }: offered near one of the markers, once afterFlag is set, until
 * the event is completed. lines are
 * where to look, the rule, and what to do first; never the whole solution. Texts: chapter-01-texts section 3.1.
 */
export const PUZZLE_HINTS = [
  {
    id: "hints.ch01-diversion",
    areaId: "CH01-A04",
    eventId: "CH01-E006",
    afterFlag: "ch01_a04_guardian_stopped",
    markerIds: ["CH01-A04-VALVE", "CH01-A04-BRANCH-BOARD"],
    lines: ["看看旧水痕在哪里断了。", "水只会流进没有挡住的水道。", "先让通往节点的水道不再被挡住。"],
  },
];
