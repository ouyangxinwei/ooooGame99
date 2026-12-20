/**
 * @module core/rng
 * Responsibility: seeded, pure pseudo-random numbers whose state is plain data stored in game state.
 * Owns state: none (the generator state lives in GameState.rng and in saves).
 * Public API: createRngState(seed) -> RngState, nextRandom(rngState) -> { value, rng }
 * Depends on: none
 *
 * Why: rules must be reproducible from the same initial state and seed (standard 5.5, D-012),
 * so Math.random() is forbidden outside this module's callers' control.
 */

/**
 * @typedef {{ seed: number, state: number }} RngState
 */

/**
 * @param {number} seed Integer seed chosen by app/.
 * @returns {RngState}
 * @throws {TypeError} When the seed is not an integer.
 */
export function createRngState(seed) {
  if (!Number.isInteger(seed)) {
    throw new TypeError(`RNG seed must be an integer, got ${seed}`);
  }
  const normalized = seed >>> 0;
  return { seed: normalized, state: normalized };
}

/**
 * Mulberry32 step. Returns a value in [0, 1) and the next generator state; never mutates input.
 * @param {RngState} rng
 * @returns {{ value: number, rng: RngState }}
 */
export function nextRandom(rng) {
  const nextState = (rng.state + 0x6d2b79f5) >>> 0;
  let t = Math.imul(nextState ^ (nextState >>> 15), nextState | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, rng: { seed: rng.seed, state: nextState } };
}
