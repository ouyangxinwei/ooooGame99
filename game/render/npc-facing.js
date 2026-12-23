/**
 * @module render/npc-facing
 * Responsibility: people standing in an area turn towards a player who comes close (0175). Only their
 *   picture turns; rules, saves and the autopilot know nothing of it.
 * Owns state: which way each person looks (presentation only).
 * Public API: createNpcFacing() -> { get(marker, player) }
 * Depends on: none
 */
// Two distances, so that nobody turns to and fro while the player stands at the edge.
const TURN_DISTANCE = 60;
const TURN_BACK_DISTANCE = 70;
// Near a diagonal the way they look already is kept, until the other direction is clearly longer.
const CLEARLY = 1.25;
const AWAY = "south";

/**
 * @returns {{ get: Function }} Remembers which way each person looks, so that they do not turn to and fro.
 */
export function createNpcFacing() {
  const facings = new Map();

  return Object.freeze({
    /**
     * @param {{ id: string, x: number, y: number }} marker
     * @param {{ x: number, y: number }} player
     * @returns {"north"|"south"|"west"|"east"}
     */
    get(marker, player) {
      const dx = player.x - marker.x;
      const dy = player.y - marker.y;
      const known = facings.get(marker.id);
      if (Math.hypot(dx, dy) > (known ? TURN_BACK_DISTANCE : TURN_DISTANCE)) {
        facings.delete(marker.id);
        return AWAY;
      }
      const facing = choose(dx, dy, known);
      facings.set(marker.id, facing);
      return facing;
    },
  });
}

function choose(dx, dy, known) {
  const beside = dx < 0 ? "west" : "east";
  const along = dy < 0 ? "north" : "south";
  const [wide, high] = [Math.abs(dx), Math.abs(dy)];
  if (known === beside && high <= wide * CLEARLY) return known;
  if (known === along && wide <= high * CLEARLY) return known;
  return wide > high ? beside : along;
}
