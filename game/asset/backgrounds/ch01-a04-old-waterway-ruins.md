# 第一章 A04「旧水道遗迹」背景生成提示词 V0.1

- 目标文件：`game/asset/backgrounds/ch01-a04-old-waterway-ruins.png`
- 用途：第一章旧水道遗迹入口维护室及其导流通道的静态场景背景。
- 状态：**可用于首轮样板候选图生成；尚未生成、审阅或验收正式图片。**
- 参考图：必须附上 `production/05-assets-and-tools/preview/ch01-a04-layout.png`；建议同时附上 `game/asset/a_detailed_top_down_isometric_ish_pixel_art_rpg.png` 作为全项目像素风格参考。
- 对应存档：`production/05-assets-and-tools/preview/ch01-a04-save.json`（用于生成后在游戏中检查实际位置与可读性，不作为绘图内容参考）。
- 依据：第一章场景与地图整体设计、第一章环境美术需求、图片素材目录及图片生成任务批次计划。

## 1. 使用方法

将「通用前置提示词」与「A04 专属提示词」合并使用，并附上上述两张参考图。**布局参考图优先级最高**：严格保持其房间轮廓、通道方向、入口出口、墙体边界、地面分区和可行走空间，不得为了构图美观重新设计地图。

村庄图只用于统一像素密度、材质细节、光照和整体完成度，不得照搬村庄建筑、树木或生活装饰。

## 2. 通用前置提示词

```text
Create one complete 16:9 static background image for an original high-quality pixel-art
top-down fantasy adventure RPG. Target canvas: 1920x1080 pixels or larger at the same 16:9 ratio.

Use refined, carefully clustered pixels, crisp readable architectural silhouettes,
consistent pixel density, coherent stone materials, controlled natural colors,
subtle upper-left daylight and restrained ambient occlusion.
Use a top-down game camera with slightly visible front-facing wall surfaces,
matching the supplied project's visual reference.

The image must read clearly at normal gameplay scale. Keep walkable floor areas visually
quiet and unobstructed. Preserve clear separation between floor, walls, raised structures
and channel edges. The result must look like a coherent playable game map, not concept art,
an illustration collage, a perspective painting or a room cutaway.

No text, letters, labels, symbols that resemble writing, logo, UI, border, watermark,
characters, creatures, weapons, items, particles or foreground effects.
```

## 3. A04 专属提示词

```text
Depict the exact old-waterway-ruins map shown in the attached A04 layout reference.

This is a compact ancient waterway maintenance area built by a long-lost civilization.
It should feel like practical infrastructure that once guided and regulated a natural
water system, not a temple, treasure chamber, palace or magical dungeon.

Follow the reference image exactly for the overall map footprint, room proportions,
wall placement, passages, entrances, exits, channel alignment and open floor areas.
Do not move, add, remove, widen or narrow any route or structural boundary.
Keep the main traversable route unmistakable and leave the gameplay floor open.

Build the environment from aged pale-grey and muted warm-grey stone:
large fitted floor slabs, weathered masonry walls, stone retaining edges,
old drainage-channel architecture, restrained erosion, a little moss in suitable
damp corners and subtle signs of long disuse.
Use consistent stone construction and believable structural thickness.
The architecture should communicate that this place was built to inspect, maintain
and guide water through a fixed route.

The water channels must be visibly readable as dry stone channels.
Keep every channel completely empty and dry: no water, reflections, wet flow,
blue glow or liquid effects.
Any channel, gate, movable mechanism, control part, node, light, water-flow state,
puzzle indicator or interactive object that is represented separately by the game
must be absent from the background. Leave its exact location visually clear and usable.

Use only restrained environmental detail near walls and outside the main walking route.
Do not clutter the central floor, block doorways, cover channel boundaries or create
new obstacles. Preserve the layout's readable negative space.

The final image must match the reference layout closely enough that the existing
collision, route, occlusion and checkpoint data can remain unchanged.
```

## 4. 必须避免

- 不画水、水面、水流、水花、湿润反光或蓝色能量效果。
- 不画闸门、阀门、拉杆、转轮、活动挡板、可操作机关或节点主体；这些由游戏单独绘制。
- 不画角色、敌人、Boss、宝箱、道具、可拾取物、交互图标、文字或 UI。
- 不新增房间、岔路、门洞、台阶、桥梁、楼梯或装饰性障碍。
- 不把遗迹做成大型神殿、地下城、祭坛、魔法实验室或现代工业设施。
- 不把渠道画成装饰性地砖；必须保持其作为水道基础设施的结构可读性。
- 不改变参考图中可行走区域的形状和宽度。

## 5. 生成后验收

1. 画布为 16:9，优先 1920×1080；格式 PNG。
2. 与 A04 布局参考逐项对照：房间边界、墙体、通道、入口出口、渠道走向和可行走区域必须一致。
3. 确认没有画入水、机关、节点、角色、敌人、文字或 UI。
4. 确认地面、墙体和干燥水道边缘在游戏缩放下清楚可辨。
5. 将候选图放到目标路径，仅用于 `?art=1` 预览，不覆盖或宣告正式素材采用。
6. 使用 A04 存档进入场景，检查路线、碰撞、遮挡、入口出口和玩家可读性；不得为了迁就图片修改路线、检查点或玩法规则。
7. 记录生成工具/模型、日期、完整提示词、参考图、原始文件、处理步骤及许可信息。许可未核实前保持候选状态。

**通过样板审阅后**，再将确认的画风与生成参数复用于 A05；A02、A03 的替换图仍按 B1 顺序处理，不提前批量生成。
