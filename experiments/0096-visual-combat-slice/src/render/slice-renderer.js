/**
 * @module render/slice-renderer
 * Responsibility: draw one frame of the slice into the canvas from a read-only snapshot: background,
 *   monster telegraph, depth-sorted actors with shadows and mirrored frames, effects and weather, the
 *   pre-baked lighting layer, and the scene fade.
 * Owns state: canvas size / render scale (presentation only).
 * Public API: createSliceRenderer({ canvas, manifest, catalog, effects, config }) ->
 *   { setRenderScale(scale), draw(snapshot, { quality, fade }) }
 * Depends on: animation/animation-player, render/view-model
 *
 * Reads state only; never writes rule state. Draws in world pixels (480x270) scaled by the quality
 * preset's integer render scale with smoothing off, so pixel art stays crisp and logic coordinates are
 * independent of CSS or device pixels.
 */
import { frameAt, resolveClip } from "../animation/animation-player.js";
import { actorVisuals } from "./view-model.js";

export function createSliceRenderer({ canvas, manifest, catalog, effects, config }) {
  const ctx = canvas.getContext("2d");
  const { width, height } = config.world;
  let scale = 1;

  function setRenderScale(nextScale) {
    scale = nextScale;
    canvas.width = width * scale;
    canvas.height = height * scale;
  }

  function drawImageLayer(assetId, alpha) {
    const asset = catalog.get(assetId);
    if (!asset.image) return false;
    ctx.globalAlpha = alpha;
    ctx.drawImage(asset.image, 0, 0, width, height);
    ctx.globalAlpha = 1;
    return true;
  }

  function drawActor(visual, quality) {
    const actor = manifest.actors[visual.actorKey];
    const resolved = resolveClip(manifest, visual.actorKey, visual.action, visual.facing);
    ctx.fillStyle = "rgba(10, 20, 10, 0.35)";
    ctx.beginPath();
    ctx.ellipse(visual.x, visual.y, actor.shadow.radiusX, actor.shadow.radiusY, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!resolved || visual.blinkHidden) return;
    const asset = catalog.get(resolved.assetId);
    if (!asset.image) return;
    const { frame } = frameAt(resolved, visual.elapsedSeconds, quality.animationFpsScale);
    const left = Math.round(visual.x - resolved.anchorX);
    const top = Math.round(visual.y - resolved.anchorY);
    if (resolved.mirrored) {
      ctx.save();
      ctx.translate(Math.round(visual.x) * 2, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(asset.image, frame.x, frame.y, frame.w, frame.h, left, top, frame.w, frame.h);
      ctx.restore();
    } else {
      ctx.drawImage(asset.image, frame.x, frame.y, frame.w, frame.h, left, top, frame.w, frame.h);
    }
  }

  function drawTelegraph(monster, type) {
    if (!monster.telegraph) return;
    const t = monster.telegraph;
    const progress = monster.ai === "windup" ? Math.min(1, monster.aiSteps / type.windupSteps) : 1;
    ctx.fillStyle = `rgba(220, 60, 40, ${0.12 + progress * 0.2})`;
    ctx.strokeStyle = "rgba(255, 120, 90, 0.8)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(t.x, t.y, t.radius, t.radius * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(t.x, t.y, t.radius * progress, t.radius * 0.6 * progress, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  return {
    setRenderScale,

    /**
     * @param {object} snapshot Deep-frozen slice state.
     * @param {{ quality: object, fade: number }} options fade 0..1 darkens the frame during scene changes.
     */
    draw(snapshot, { quality, fade }) {
      const scene = manifest.scenes[snapshot.sceneId];
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = scene.tint;
      ctx.fillRect(0, 0, width, height);
      drawImageLayer(scene.background, 1);
      drawTelegraph(snapshot.monster, config.monsterTypes[snapshot.monster.typeId]);
      for (const visual of actorVisuals(snapshot, config)) drawActor(visual, quality);
      effects.draw(ctx);
      if (quality.lighting && scene.lighting) drawImageLayer(scene.lighting, scene.lightingAlpha);
      if (fade > 0) {
        ctx.fillStyle = `rgba(8, 10, 12, ${fade})`;
        ctx.fillRect(0, 0, width, height);
      }
    },
  };
}
