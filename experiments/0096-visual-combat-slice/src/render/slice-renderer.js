/**
 * @module render/slice-renderer
 * Responsibility: draw one frame of the slice into the canvas from a read-only snapshot: background,
 *   monster telegraph, depth-sorted actors with shadows and mirrored frames, effects and weather, the
 *   pre-baked lighting layer, and the scene fade.
 * Owns state: canvas size / render scale (presentation only).
 * Public API: createSliceRenderer({ canvas, manifest, catalog, effects, config }) ->
 *   { setRenderScale(scale), draw(snapshot, { quality, fade }) }; options: { forcePixelated, showCollision, hideLighting }
 * Depends on: animation/animation-player, render/view-model
 *
 * Reads state only; never writes rule state. Draws in world pixels (480x270) scaled by the quality
 * preset's integer render scale with smoothing off, so pixel art stays crisp and logic coordinates are
 * independent of CSS or device pixels.
 */
import { frameAt, resolveClip } from "../animation/animation-player.js";
import { actorVisuals } from "./view-model.js";

export function createSliceRenderer({ canvas, manifest, catalog, effects, config, options = {} }) {
  const ctx = canvas.getContext("2d");
  const { width, height } = config.world;
  // Review switches (art check only): force nearest-neighbour everywhere; draw collision/anchor overlay.
  const forcePixelated = options.forcePixelated === true;
  const showCollision = options.showCollision === true;
  const hideLighting = options.hideLighting === true;
  let scale = 1;

  /** Smoothing is an asset property: true for high-resolution art drawn smaller than its source. */
  function useSmoothingFor(assetId) {
    const smooth = !forcePixelated && manifest.assets[assetId]?.smoothing === true;
    ctx.imageSmoothingEnabled = smooth;
    if (smooth) ctx.imageSmoothingQuality = "high";
  }

  function setRenderScale(nextScale) {
    scale = nextScale;
    canvas.width = width * scale;
    canvas.height = height * scale;
  }

  function drawImageLayer(assetId, alpha) {
    const asset = catalog.get(assetId);
    if (!asset.image) return false;
    useSmoothingFor(assetId);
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
    const k = resolved.drawScale;
    // Native-size pixel art snaps to whole world pixels; scaled art keeps sub-pixel placement.
    const snap = k === 1 ? Math.round : (v) => v;
    const left = snap(visual.x - resolved.anchorX * k);
    const top = snap(visual.y - resolved.anchorY * k);
    const w = frame.w * k;
    const h = frame.h * k;
    useSmoothingFor(resolved.assetId);
    if (resolved.mirrored) {
      ctx.save();
      ctx.translate(snap(visual.x) * 2, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(asset.image, frame.x, frame.y, frame.w, frame.h, left, top, w, h);
      ctx.restore();
    } else {
      ctx.drawImage(asset.image, frame.x, frame.y, frame.w, frame.h, left, top, w, h);
    }
  }

  function drawCollisionOverlay(snapshot) {
    const scene = config.scenes[snapshot.sceneId];
    ctx.lineWidth = 1 / scale;
    ctx.strokeStyle = "rgba(255, 40, 40, 0.9)";
    ctx.fillStyle = "rgba(255, 40, 40, 0.18)";
    for (const o of scene.obstacles) {
      ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.strokeRect(o.x, o.y, o.w, o.h);
    }
    ctx.strokeStyle = "rgba(60, 160, 255, 0.95)";
    for (const exit of scene.exits) ctx.strokeRect(exit.rect.x, exit.rect.y, exit.rect.w, exit.rect.h);
    const bodies = [
      [snapshot.player, config.player.halfSize],
      [snapshot.monster, config.monsterTypes[snapshot.monster.typeId].halfSize],
    ];
    ctx.strokeStyle = "rgba(255, 255, 0, 0.95)";
    for (const [body, half] of bodies) {
      ctx.strokeRect(body.x - half, body.y - half, half * 2, half * 2);
      ctx.fillStyle = "#ffff00";
      ctx.fillRect(body.x - 1, body.y - 1, 2, 2);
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
      ctx.fillStyle = scene.tint;
      ctx.fillRect(0, 0, width, height);
      drawImageLayer(scene.background, 1);
      drawTelegraph(snapshot.monster, config.monsterTypes[snapshot.monster.typeId]);
      for (const visual of actorVisuals(snapshot, config)) drawActor(visual, quality);
      ctx.imageSmoothingEnabled = false;
      effects.draw(ctx);
      if (quality.lighting && !hideLighting && scene.lighting) drawImageLayer(scene.lighting, scene.lightingAlpha);
      if (showCollision) drawCollisionOverlay(snapshot);
      if (fade > 0) {
        ctx.fillStyle = `rgba(8, 10, 12, ${fade})`;
        ctx.fillRect(0, 0, width, height);
      }
    },
  };
}
