/**
 * @module app/art-review-app
 * Responsibility: the P0 art review page: decode each delivered sample, show measured facts (size,
 *   alpha coverage, crop box, chroma fringe, grid regularity, feet baseline), 1:1 and magnified crops
 *   with fringe highlighting, and a side-by-side composite of background / lighting / characters at
 *   candidate draw sizes with smooth vs nearest-neighbour scaling.
 * Owns state: DOM and canvases of the review page only (no game state).
 * Public API: startArtReview({ document }) -> Promise<void>
 * Depends on: data/art-samples-p0, runtime/image-stats, runtime/manifest-overlay, data/manifest
 *
 * Original files are only read; nothing is written back.
 */
import { P0_OVERLAY, P0_SAMPLES, P0_SIZE_PRESETS } from "../data/art-samples-p0.js";
import { alphaStats, chromaFringe, feetBaseline, gridRegularity, isMagentaLike } from "../runtime/image-stats.js";

const ASSET_BASE = new URL("../../../../asset/", import.meta.url).href;
const WORLD = { width: 480, height: 270 };
const pct = (v) => `${(v * 100).toFixed(1)}%`;

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Image failed to load: ${url}`));
    image.src = url;
  });
}

function pixelsOf(image) {
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(image, 0, 0);
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}

function cropCanvas(image, sx, sy, size, zoom, highlightFringe) {
  const canvas = document.createElement("canvas");
  canvas.width = size * zoom;
  canvas.height = size * zoom;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, sx, sy, size, size, 0, 0, size * zoom, size * zoom);
  if (highlightFringe) {
    const src = pixelsOf(image);
    ctx.fillStyle = "#00ff66";
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const i = ((sy + y) * src.width + sx + x) * 4;
        if (src.data[i + 3] > 0 && isMagentaLike(src.data[i], src.data[i + 1], src.data[i + 2])) ctx.fillRect(x * zoom, y * zoom, zoom, zoom);
      }
    }
  }
  return canvas;
}

function describe(stats) {
  const { alpha, fringe, gridX, gridY, feet } = stats;
  const grid = (g) => g.best.map((b) => `${b.period}px:${b.score.toFixed(2)}`).join(" / ");
  return [
    ["尺寸", `${stats.width}×${stats.height}（宽高比 ${(stats.width / stats.height).toFixed(4)}；16:9 = 1.7778）`],
    ["透明通道", `全透明 ${pct(alpha.transparentRatio)} · 半透明 ${pct(alpha.partialRatio)} · 不透明 ${pct(alpha.opaqueRatio)}`],
    ["可见内容包围盒", alpha.bbox ? `x${alpha.bbox.x} y${alpha.bbox.y} ${alpha.bbox.w}×${alpha.bbox.h}` : "无"],
    ["洋红抠图残边", `边缘 ${fringe.edge} 像素 · 内部 ${fringe.interior} 像素`],
    ["像素网格规整度（≈1 表示无固定网格）", `X ${grid(gridX)} ｜ Y ${grid(gridY)}`],
    ["脚底基线（最低可见行 / 底部带中心）", feet ? `y=${feet.baselineY} · x中心=${feet.centerX}（范围 ${feet.minX}–${feet.maxX}）` : "—"],
  ];
}

function composite(images, { lighting, smooth, size }) {
  const scale = 3;
  const canvas = document.createElement("canvas");
  canvas.width = WORLD.width * scale;
  canvas.height = WORLD.height * scale;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.imageSmoothingEnabled = smooth;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(images.background, 0, 0, WORLD.width, WORLD.height);
  const place = [
    ["actor.player", images.player, 200, 170],
    ["actor.monster001", images.monster, 280, 170],
  ];
  for (const [key, image, x, y] of place) {
    const clip = P0_OVERLAY.actors[key].actions.idle.south;
    const frame = clip.frames[0];
    const k = P0_SIZE_PRESETS[size][key] / frame.h;
    ctx.fillStyle = "rgba(10,20,10,0.35)";
    ctx.beginPath();
    ctx.ellipse(x, y, P0_OVERLAY.actors[key].shadow.radiusX, P0_OVERLAY.actors[key].shadow.radiusY, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(image, frame.x, frame.y, frame.w, frame.h, x - clip.anchorX * k, y - clip.anchorY * k, frame.w * k, frame.h * k);
  }
  if (lighting) {
    ctx.globalAlpha = 0.85;
    ctx.drawImage(images.lighting, 0, 0, WORLD.width, WORLD.height);
    ctx.globalAlpha = 1;
  }
  return canvas;
}

/**
 * @param {{ document: Document }} env
 */
export async function startArtReview({ document }) {
  const root = document.querySelector("[data-review=root]");
  const images = {};
  for (const sample of P0_SAMPLES) {
    const image = await loadImage(ASSET_BASE + sample.file);
    const pixels = pixelsOf(image);
    const stats = {
      width: pixels.width,
      height: pixels.height,
      alpha: alphaStats(pixels),
      fringe: chromaFringe(pixels),
      gridX: gridRegularity(pixels, "x", { lineStep: 4 }),
      gridY: gridRegularity(pixels, "y", { lineStep: 4 }),
      feet: sample.file.includes("cutout") ? feetBaseline(pixels) : null,
    };
    if (sample.file.includes("adventurer")) images.player = image;
    else if (sample.file.includes("monster")) images.monster = image;
    else if (sample.file.includes("lighting")) images.lighting = image;
    else images.background = image;

    const section = document.createElement("section");
    section.className = "review-item";
    section.innerHTML = `<h2>${sample.file}</h2><p>候选资源 ID：<code>${sample.candidateAssetId}</code> · 提示词：${sample.promptRef} · 来源：${sample.source} · 许可：${sample.licence}</p>`;
    const table = document.createElement("table");
    for (const [k, v] of describe(stats)) {
      const row = table.insertRow();
      row.insertCell().textContent = k;
      row.insertCell().textContent = v;
    }
    section.append(table);
    const strip = document.createElement("div");
    strip.className = "review-strip";
    const box = stats.alpha.bbox ?? { x: 0, y: 0, w: pixels.width, h: pixels.height };
    const centre = { x: box.x + Math.floor(box.w / 2) - 64, y: box.y + Math.floor(box.h / 3) - 64 };
    const edge = { x: box.x + Math.floor(box.w / 2) - 24, y: Math.max(0, box.y - 8) };
    strip.append(
      labelled("中部 128×128 原尺寸 1:1（灰底）", cropCanvas(image, centre.x, centre.y, 128, 1, false)),
      labelled("同区域放大 ×3（最近邻）", cropCanvas(image, centre.x, centre.y, 128, 3, false)),
      labelled("上缘 48×48 放大 ×6，绿色=洋红残边像素", cropCanvas(image, edge.x, edge.y, 48, 6, true)),
    );
    section.append(strip);
    root.append(section);
  }

  const compare = document.createElement("section");
  compare.className = "review-item";
  compare.innerHTML = "<h2>合成对比（世界 480×270，内部 ×3 = 1440×810；角色脚底锚点在 (200,170) 和 (280,170)）</h2>";
  const grid = document.createElement("div");
  grid.className = "review-grid";
  for (const size of Object.keys(P0_SIZE_PRESETS)) {
    const h = P0_SIZE_PRESETS[size];
    grid.append(labelled(`尺寸 ${size}（玩家高 ${h["actor.player"]} / 怪物高 ${h["actor.monster001"]} 世界像素）· 平滑缩放 · 无光照层`, composite(images, { lighting: false, smooth: true, size })));
  }
  grid.append(
    labelled("尺寸 m · 最近邻缩放 · 无光照层", composite(images, { lighting: false, smooth: false, size: "m" })),
    labelled("尺寸 m · 平滑缩放 · 光照层 85%", composite(images, { lighting: true, smooth: true, size: "m" })),
  );
  compare.append(grid);
  root.append(compare);
  document.querySelector("[data-review=status]").textContent = "检查完成。";
}

function labelled(text, canvas) {
  const figure = document.createElement("figure");
  const caption = document.createElement("figcaption");
  caption.textContent = text;
  figure.append(caption, canvas);
  return figure;
}
