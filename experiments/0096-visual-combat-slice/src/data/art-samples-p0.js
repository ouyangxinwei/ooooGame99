/**
 * @module data/art-samples-p0
 * Responsibility: the first delivered P0 art samples (repository asset/ folder) as review data: which
 *   asset ID each file is a candidate for, its measured crop/anchor, source/licence status, and a manifest
 *   overlay that lets the slice draw the samples in place of the placeholders (`?art=p0`). Pure data only.
 * Owns state: none.
 * Public API: P0_SAMPLES, P0_OVERLAY, P0_SIZE_PRESETS, P0_DEFAULT_SIZE
 * Depends on: none
 *
 * The original files are referenced in place (../../asset/...) and never copied or modified. Crop
 * rectangles and anchors were measured from the decoded pixels (runtime/image-stats, 2026-12-21).
 * The third-round producer decision fixes the monster sample display height at 44 world px; the player display-height presets remain review candidates.
 * Source/licence fields record only what the files and repository show (embedded metadata read
 * 2026-12-21); everything else is "待确认".
 */

export const P0_SAMPLES = [
  {
    file: "create-a-high-quality-pixel-art-game-background-fo.webp",
    candidateAssetId: "scene.clearing.background",
    promptRef: "asset/README.md P0-01",
    source: "文件内嵌 XMP/C2PA：IPTC DigitalSourceType=trainedAlgorithmicMedia（AI 生成），publisher=Meta，C2PA 签名方 Meta Media Processing Services，softwareAgent=Model API（签名未校验）；具体产品、日期、操作者、提示词原文待确认",
    licence: "待确认",
    committedBy: "仓库提交 30595ac（2026-12-21，提交信息“asset”）",
  },
  {
    file: "forest_lighting_overlay.png",
    candidateAssetId: "scene.clearing.lighting",
    promptRef: "asset/README.md P0-02",
    source: "待确认（PNG 无任何元数据块，仅 sRGB；生成工具、日期、操作者未登记）",
    licence: "待确认",
    committedBy: "仓库提交 30595ac",
  },
  {
    file: "adventurer_sprite_cutout.png",
    candidateAssetId: "actor.player（静态样张，供 player.idle 南向参考）",
    promptRef: "asset/README.md P0-03",
    source: "待确认（PNG 无任何元数据块，仅 sRGB；生成工具与抠图方式未登记）",
    licence: "待确认",
    committedBy: "仓库提交 30595ac",
  },
  {
    file: "forest_monster_cutout.png",
    candidateAssetId: "actor.monster001（静态样张，供 monster001.idle 参考）",
    promptRef: "asset/README.md P0-04",
    source: "待确认（PNG 无任何元数据块，仅 sRGB；生成工具与抠图方式未登记）",
    licence: "待确认",
    committedBy: "仓库提交 30595ac",
  },
];

/** World-pixel height of the cropped sample frame per review size; width follows the image aspect. */
export const P0_SIZE_PRESETS = {
  s: { "actor.player": 32, "actor.monster001": 44 },
  m: { "actor.player": 40, "actor.monster001": 44 },
  l: { "actor.player": 48, "actor.monster001": 44 },
};

export const P0_DEFAULT_SIZE = "m";

/**
 * Overlay merged over SLICE_MANIFEST by runtime/manifest-overlay. Assets with the same ID are replaced;
 * listed actors are replaced whole, so every action falls back to the single static idle frame
 * (review mode only: no action frames exist yet).
 */
export const P0_OVERLAY = {
  assets: {
    "scene.clearing.background": {
      type: "image",
      src: "../../asset/create-a-high-quality-pixel-art-game-background-fo.webp",
      width: 2048,
      height: 1152,
      smoothing: true,
    },
    "scene.clearing.lighting": {
      type: "image",
      src: "../../asset/forest_lighting_overlay.png",
      width: 2048,
      height: 1152,
      optional: true,
      smoothing: true,
    },
    "player.sample.p0": {
      type: "image",
      src: "../../asset/adventurer_sprite_cutout.png",
      width: 1344,
      height: 1792,
      smoothing: true,
    },
    "monster001.sample.p0": {
      type: "image",
      src: "../../asset/forest_monster_cutout.png",
      width: 1600,
      height: 1600,
      smoothing: true,
    },
  },
  actors: {
    "actor.player": {
      defaultFacing: "south",
      shadow: { radiusX: 8, radiusY: 3 },
      actions: {
        idle: {
          south: {
            assetId: "player.sample.p0",
            frames: [{ x: 432, y: 338, w: 570, h: 1132 }],
            frameWidth: 570,
            frameHeight: 1132,
            fps: 1,
            loop: true,
            anchorX: 223,
            anchorY: 1128,
            drawHeight: 40,
          },
        },
      },
    },
    "actor.monster001": {
      defaultFacing: "south",
      shadow: { radiusX: 14, radiusY: 4 },
      actions: {
        idle: {
          south: {
            assetId: "monster001.sample.p0",
            frames: [{ x: 270, y: 256, w: 1048, h: 1077 }],
            frameWidth: 1048,
            frameHeight: 1077,
            fps: 1,
            loop: true,
            anchorX: 530,
            anchorY: 1074,
            drawHeight: 40,
          },
        },
      },
    },
  },
};
