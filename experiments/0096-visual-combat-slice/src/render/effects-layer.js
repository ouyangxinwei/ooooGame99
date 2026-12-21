/**
 * @module render/effects-layer
 * Responsibility: presentation-only effects fed by rule events: the skill burst clip, hit sparks,
 *   floating damage numbers, and the scene's weather (falling leaves or drifting mist).
 * Owns state: transient particles of the current scene (render-only; never game state, never saved).
 * Public API: createEffectsLayer({ manifest, catalog }) -> { onEvents(events, quality), setWeather(kind, quality),
 *   update(dtSeconds), draw(ctx, quality), clear(), count() }
 * Depends on: animation/animation-player (frameAt)
 *
 * Effects never decide damage: they only react to events the rules already produced. Losing every
 * particle (low quality, missing art) changes nothing in combat.
 */
import { frameAt } from "../animation/animation-player.js";
import { clipFrameRects } from "../runtime/asset-catalog.js";

const WORLD_W = 480;
const WORLD_H = 270;

export function createEffectsLayer({ manifest, catalog }) {
  let clips = [];
  let sparks = [];
  let numbers = [];
  let weather = [];
  let weatherKind = null;

  function spawnWeather(kind, count) {
    weatherKind = kind;
    weather = [];
    for (let i = 0; i < count; i += 1) weather.push(newWeatherParticle(kind, true));
  }

  return {
    /**
     * @param {object[]} events Rule events of one logic step.
     * @param {object} quality Active quality preset.
     */
    onEvents(events, quality) {
      for (const event of events) {
        if (event.type === "skill-effect") {
          const effect = manifest.effects["effect.player.skill01"];
          clips.push({ clip: effect.clip, x: event.x, y: event.y - 8, t: 0 });
        } else if (event.type === "attack-hit") {
          const color = event.target === "monster" ? "#fff3a8" : "#ff7a6a";
          for (let i = 0; i < quality.hitParticles; i += 1) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 30 + Math.random() * 60;
            sparks.push({ x: event.x, y: event.y - 10, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 20, life: 0.35, color });
          }
          numbers.push({ x: event.x, y: event.y - 26, text: `-${event.damage}`, life: 0.8, color });
        }
      }
    },

    /** Start the scene's weather at the preset's particle count (0 disables it). */
    setWeather(kind, quality) {
      spawnWeather(kind, quality.weatherParticles);
    },

    update(dt) {
      for (const c of clips) c.t += dt;
      clips = clips.filter((c) => !frameAt(resolvedOf(c.clip), c.t).finished);
      for (const s of sparks) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 160 * dt;
        s.life -= dt;
      }
      sparks = sparks.filter((s) => s.life > 0);
      for (const n of numbers) {
        n.y -= 18 * dt;
        n.life -= dt;
      }
      numbers = numbers.filter((n) => n.life > 0);
      for (let i = 0; i < weather.length; i += 1) {
        const p = weather[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.phase += dt;
        if (p.y > WORLD_H + 8 || p.x > WORLD_W + 40 || p.x < -40) weather[i] = newWeatherParticle(weatherKind, false);
      }
    },

    draw(ctx) {
      for (const c of clips) {
        const resolved = resolvedOf(c.clip);
        const { frame } = frameAt(resolved, c.t);
        const asset = catalog.get(c.clip.assetId);
        if (asset.image) {
          ctx.drawImage(asset.image, frame.x, frame.y, frame.w, frame.h, Math.round(c.x - resolved.anchorX), Math.round(c.y - resolved.anchorY), frame.w, frame.h);
        }
      }
      for (const s of sparks) {
        ctx.globalAlpha = Math.min(1, s.life * 4);
        ctx.fillStyle = s.color;
        ctx.fillRect(Math.round(s.x), Math.round(s.y), 2, 2);
      }
      ctx.globalAlpha = 1;
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "center";
      for (const n of numbers) {
        ctx.globalAlpha = Math.min(1, n.life * 2);
        ctx.fillStyle = "#1b1b1b";
        ctx.fillText(n.text, Math.round(n.x) + 1, Math.round(n.y) + 1);
        ctx.fillStyle = n.color;
        ctx.fillText(n.text, Math.round(n.x), Math.round(n.y));
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = "start";
      for (const p of weather) {
        if (weatherKind === "leaves") {
          ctx.fillStyle = p.color;
          const sway = Math.sin(p.phase * 3) * 1.5;
          ctx.fillRect(Math.round(p.x + sway), Math.round(p.y), 2, 1);
          ctx.fillRect(Math.round(p.x + sway + 1), Math.round(p.y + 1), 1, 1);
        } else {
          ctx.fillStyle = `rgba(220,235,245,${p.alpha})`;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, p.size, p.size * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },

    clear() {
      clips = [];
      sparks = [];
      numbers = [];
    },

    /** @returns {{ clips: number, sparks: number, weather: number }} For the debug line. */
    count() {
      return { clips: clips.length, sparks: sparks.length, weather: weather.length };
    },
  };
}

const resolvedCache = new WeakMap();
function resolvedOf(clip) {
  let resolved = resolvedCache.get(clip);
  if (!resolved) {
    resolved = { frames: clipFrameRects(clip), fps: clip.fps, loop: clip.loop === true, anchorX: clip.anchorX, anchorY: clip.anchorY };
    resolvedCache.set(clip, resolved);
  }
  return resolved;
}

const LEAF_COLORS = ["#d9a441", "#c9702f", "#9fbf4a", "#e3c25c"];

function newWeatherParticle(kind, anywhere) {
  if (kind === "leaves") {
    return {
      x: Math.random() * (WORLD_W + 60) - 60,
      y: anywhere ? Math.random() * WORLD_H : -6,
      vx: 10 + Math.random() * 14,
      vy: 14 + Math.random() * 16,
      phase: Math.random() * 6,
      color: LEAF_COLORS[Math.floor(Math.random() * LEAF_COLORS.length)],
    };
  }
  return {
    x: anywhere ? Math.random() * WORLD_W : -30,
    y: 40 + Math.random() * (WORLD_H - 60),
    vx: 4 + Math.random() * 6,
    vy: 0,
    phase: 0,
    size: 18 + Math.random() * 26,
    alpha: 0.04 + Math.random() * 0.06,
  };
}
