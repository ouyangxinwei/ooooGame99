/**
 * @module animation/animation-player
 * Responsibility: turn (actor, action, facing, elapsed time) into the clip frame to draw: facing
 *   fallback and mirroring, action fallback, and frame index with an optional reduced frame rate.
 * Owns state: none (pure; elapsed time comes from the rule state's step counters).
 * Public API: resolveClip(manifest, actorKey, action, facing), frameAt(resolved, elapsedSeconds, fpsScale)
 * Depends on: runtime/asset-catalog (clipFrameRects)
 *
 * Why elapsed time comes from rules: an action's step counter already says how long the actor has been
 * in it, so the animation can never drift from, or feed back into, the hit timing (interface §2.4).
 */
import { clipFrameRects } from "../runtime/asset-catalog.js";

const MAX_FALLBACK_DEPTH = 4;

/**
 * @typedef {{ actorKey: string, action: string, facing: string, mirrored: boolean, fallbackUsed: boolean,
 *   assetId: string, frames: Array<{x:number,y:number,w:number,h:number}>, fps: number, loop: boolean,
 *   anchorX: number, anchorY: number, drawScale: number }} ResolvedClip
 */

/**
 * @param {object} manifest
 * @param {string} actorKey e.g. "actor.player"
 * @param {string} action e.g. "walk"
 * @param {string} facing "north" | "south" | "east" | "west"
 * @returns {ResolvedClip|null} Null only when neither the action, its fallbacks nor idle has any clip.
 * @throws {Error} For an actor that is not in the manifest.
 */
export function resolveClip(manifest, actorKey, action, facing) {
  const actor = manifest.actors[actorKey];
  if (!actor) {
    throw new Error(`Unknown actor in manifest: ${actorKey}`);
  }
  let currentAction = action;
  for (let depth = 0; depth <= MAX_FALLBACK_DEPTH; depth += 1) {
    const entry = actor.actions[currentAction];
    const picked = entry ? pickFacing(entry, facing, actor.defaultFacing) : null;
    if (picked) {
      const clip = picked.clip;
      return {
        actorKey,
        action: currentAction,
        facing: picked.facing,
        mirrored: picked.mirrored,
        fallbackUsed: currentAction !== action || picked.facing !== facing,
        assetId: clip.assetId,
        frames: clipFrameRects(clip),
        fps: clip.fps,
        loop: clip.loop === true,
        anchorX: clip.anchorX ?? Math.floor(clip.frameWidth / 2),
        anchorY: clip.anchorY ?? clip.frameHeight,
        // Optional drawHeight (world px) scales source pixels uniformly; absent = 1 source px per world px.
        drawScale: Number.isFinite(clip.drawHeight) ? clip.drawHeight / clip.frameHeight : 1,
      };
    }
    const next = entry?.fallbackAction ?? (currentAction === "idle" ? null : "idle");
    if (!next) return null;
    currentAction = next;
  }
  return null;
}

/**
 * @param {{ frames: object[], fps: number, loop: boolean }} resolved
 * @param {number} elapsedSeconds Time spent in the action so far.
 * @param {number} [fpsScale=1] < 1 shows fewer distinct frames (low quality) without slowing the motion.
 * @returns {{ index: number, frame: {x:number,y:number,w:number,h:number}, finished: boolean }}
 */
export function frameAt(resolved, elapsedSeconds, fpsScale = 1) {
  const count = resolved.frames.length;
  const shownFps = Math.max(1, resolved.fps * fpsScale);
  const quantized = Math.floor(Math.max(0, elapsedSeconds) * shownFps) / shownFps;
  const raw = Math.floor(quantized * resolved.fps + 1e-9);
  const finished = !resolved.loop && raw >= count;
  const index = resolved.loop ? raw % count : Math.min(raw, count - 1);
  return { index, frame: resolved.frames[index], finished };
}

function pickFacing(entry, facing, defaultFacing) {
  const direct = clipFor(entry, facing);
  if (direct) return { facing, ...direct };
  const fallback = clipFor(entry, defaultFacing);
  if (fallback) return { facing: defaultFacing, ...fallback };
  for (const key of Object.keys(entry)) {
    if (key === "fallbackAction") continue;
    const any = clipFor(entry, key);
    if (any) return { facing: key, ...any };
  }
  return null;
}

function clipFor(entry, facing) {
  const value = entry[facing];
  if (!value) return null;
  if (typeof value.mirrorOf === "string") {
    const source = entry[value.mirrorOf];
    return source && typeof source.assetId === "string" ? { clip: source, mirrored: true } : null;
  }
  return typeof value.assetId === "string" ? { clip: value, mirrored: false } : null;
}
