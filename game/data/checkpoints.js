/**
 * @module data/checkpoints
 * Responsibility: static checkpoint definitions (where a run can start or later be restored from).
 * Owns state: none (static content).
 * Public API: CHECKPOINTS
 * Depends on: none
 *
 * The current checkpoint of a run lives in GameState.progress, not here (standard 6.2).
 */
export const CHECKPOINTS = [
  {
    id: "CH01-CP01",
    name: "村庄开场",
    chapterId: "CH01",
    areaId: "CH01-A01",
    position: { x: 30, y: 315 },
    facing: "east",
    autopilotRouteId: "CH01-A01-R01",
    saveable: true,
  },
];
