# 0096 美术资源与 AI 生图提示词

> **已归档（2026-12-22），不再执行。** 有效内容已并入设计，说明见[归档索引](README.md)。

> 状态：V0.1 提示词基线  
> 适用范围：0096「第一章单画面高品质网页视觉战斗切片」  
> 当前美术方向：精致高清像素风、自然系冒险世界、2D 俯视角。  
> 注意：本文件维护的是生成提示词和验收约定，不代表其中列出的资源已经生成、验收或接入游戏。

## 1. 使用原则

1. **先做样张，再锁规格。** 在实际中央游戏视口中确认像素密度、角色比例、场景可读性和脚底锚点后，再确定最终画布尺寸、帧数、FPS、图集布局。
2. **同一套美术基线。** 玩家、怪物、场景、特效必须使用一致的像素颗粒、色彩层次、光照方向和俯视角。
3. **一次生成一个独立素材。** 背景、角色、怪物和光照层分别生成，不要把多个资源合成一张图。
4. **透明背景要实际检查。** 生图工具声称透明不代表文件真的有 Alpha 通道；导出后需要检查透明通道和边缘。
5. **先静态后动画。** 先确认静态样张，再按真实运行接口制作 idle、walk、attack、hit、death 等动作资源。
6. **不擅自改动游戏设定。** 角色与怪物造型必须服从项目已经批准的设计；本文件中的描述只用于当前第一轮视觉样张。

## 2. 全局风格前缀

建议将以下内容放在每条提示词开头，或作为支持工具中的统一 Style Prompt：

```text
Refined high-resolution pixel art for an original 2D top-down fantasy adventure RPG.
A cohesive natural fantasy world, carefully clustered pixels, crisp readable silhouettes,
rich but controlled color palette, detailed hand-crafted pixel textures,
consistent pixel density, consistent lighting direction, professional indie game art quality.
Strict top-down game perspective, not isometric, not side-scrolling, not 3D.
```

## 3. P0 样张提示词

### P0-01 林间空地背景（Forest Clearing Background）

```text
Create one complete environment background for an original 2D top-down fantasy adventure RPG.

STYLE:
Refined high-resolution pixel art, carefully clustered pixels, crisp readable details,
natural fantasy adventure atmosphere, consistent pixel density, professional indie RPG quality.
Strict top-down view. Do not use isometric perspective.

SCENE:
A quiet forest clearing surrounded by ancient trees.
The ground contains layered grass, small flowers, mossy stones, exposed roots and subtle natural details.
Keep a broad, relatively open central combat area where one player character and one small monster
can move and fight without the ground becoming visually confusing.
Place denser trees and decorative vegetation mainly around the perimeter.
Use a coherent, believable forest floor with readable walkable space.

LIGHTING:
Soft natural sunlight filtering through the canopy, restrained highlights and subtle environmental shadows.
The lighting must preserve clear visibility of characters placed above the background.

COMPOSITION:
A game-ready top-down environment background.
No characters, no monsters, no buildings, no text, no UI, no borders, no HUD.
Do not include a fake game screenshot or perspective camera angle.

OUTPUT:
One complete static background image. Keep the visual detail consistent across the whole image.
```

### P0-02 烘焙光照叠加层（Baked Lighting Overlay）

```text
Create a lighting-only overlay designed to be composited over a separate 2D top-down pixel art forest clearing background.

STYLE:
Refined pixel-art-compatible lighting, matching a natural fantasy adventure RPG.
The light direction and pixel density should be compatible with a high-quality top-down pixel art environment.

CONTENT:
Only soft light and shadow information:
- gentle sunlight patches filtering through a forest canopy;
- subtle ambient occlusion-like darkening around selected areas;
- restrained warm highlights and cool forest shade;
- no recognizable objects or scenery.

TECHNICAL:
Transparent background with a real alpha channel.
No trees, grass, rocks, flowers, characters, monsters, particles, text or UI.
Do not draw a second background.
Keep the lighting subtle so the underlying background remains fully readable.

OUTPUT:
One transparent PNG lighting overlay. If true transparency cannot be produced, output a clearly separated lighting layer on a plain uniform background and state that transparency is not available; do not simulate transparency with a checkerboard.
```

### P0-03 玩家角色静态样张（Player Character）

```text
Design one original player character sprite for a refined high-resolution pixel art,
2D top-down fantasy adventure RPG.

STYLE:
Match the visual quality of a polished indie pixel-art RPG.
Crisp pixel clusters, clean silhouette, controlled colors, readable details.
Strict top-down game perspective, consistent with a forest adventure environment.
Not isometric, not side view, not 3D.

CHARACTER:
A young forest adventurer wearing practical travel clothing, a small backpack,
and a short cape or scarf. Carries a simple sword.
Friendly but determined appearance. Natural colors suitable for a woodland fantasy setting.
Do not add excessive accessories that make the sprite unreadable at game scale.

POSE AND VIEW:
Full body visible, standing idle, facing downward toward the camera (south-facing).
Show the head, body, arms, weapon and both feet clearly.
Use a stable neutral pose suitable as the reference for future idle, walk, attack and hit animations.
Keep the feet on one clear baseline; the ground-contact point must be easy to identify.

TECHNICAL:
One character only, centered, complete silhouette, transparent background.
No shadow detached from the character, no background, no labels, no text, no UI, no frame.
Do not crop any part of the character.

OUTPUT:
One isolated static character sprite, preferably PNG with a genuine alpha channel.
```

### P0-04 森林怪物静态样张（Forest Monster）

```text
Design one original early-game forest monster sprite for a refined high-resolution pixel art,
2D top-down fantasy adventure RPG.

STYLE:
Match the player's pixel density, color rendering, outline treatment, lighting direction and detail level.
Polished indie RPG pixel art, crisp pixel clusters and a clearly readable silhouette.
Strict top-down game perspective. Not isometric, not side view, not 3D.

CREATURE:
A small woodland creature with organic fantasy features inspired by moss, leaves, bark or roots.
It should feel mildly threatening but visually appealing and suitable for an early-game enemy.
Keep the design compact and recognizable at normal gameplay scale.
Do not make it look like a real-world animal or an existing copyrighted character.

POSE AND VIEW:
Full body visible, neutral idle pose, facing downward toward the camera (south-facing).
Keep the feet or ground-contact area clearly defined and stable.
The silhouette should remain readable against a forest floor.

TECHNICAL:
One monster only, centered, complete silhouette, transparent background.
No environment, no extra creatures, no text, no labels, no UI, no decorative frame.
Do not crop any part of the monster.

OUTPUT:
One isolated static monster sprite, preferably PNG with a genuine alpha channel.
```

## 4. 通用负面限制词

支持 Negative Prompt 的工具可附加：

```text
low resolution, blurry, anti-aliased vector look, painterly illustration,
3D render, photorealistic, isometric view, side view, wrong perspective,
inconsistent pixel density, inconsistent lighting, muddy colors,
excessive noise, messy silhouette, cropped subject, duplicate characters,
extra limbs, malformed anatomy, text, watermark, logo, UI, border,
checkerboard transparency simulation
```

## 5. 生成顺序与验收

| 顺序 | 资源 | 首轮验收重点 |
|---|---|---|
| P0-01 | 林间空地背景 | 中央战斗区域是否足够开阔；地面是否清楚；是否适合角色移动 |
| P0-02 | 烘焙光照层 | 是否真正透明；叠加后是否遮挡地面和角色；亮暗是否过强 |
| P0-03 | 玩家静态样张 | 俯视角是否正确；脚底锚点是否明确；缩小后轮廓是否清楚 |
| P0-04 | 怪物静态样张 | 是否与玩家风格统一；体型是否适合早期敌人；轮廓是否清楚 |

### 首轮检查清单

- [ ] 四张样张来自同一套美术风格，视角统一为 2D 俯视角。
- [ ] 背景中央有足够的可战斗空间，地面细节没有喧宾夺主。
- [ ] 玩家与怪物在相同显示尺寸下有清晰的体型层级和轮廓。
- [ ] 玩家与怪物脚底/地面接触锚点清楚。
- [ ] 角色图片没有被裁切，透明边缘干净。
- [ ] 光照层是真正独立的透明图层，而不是带棋盘格的假透明图。
- [ ] 图片尺寸、帧数、FPS 和图集规格尚未锁定，等待真实运行接口与视口验证。

## 6. 后续动作资源提示词维护规则

静态样张确认后，再新增动作专用提示词。动作资源必须遵守：

- 同一角色所有帧保持头身比例、装备、配色、视角和光照一致。
- 所有帧使用同一脚底锚点和一致的角色占位范围，避免播放时跳位。
- 分别制作 idle、walk、attack、hit、death 等动作；不要把不同动作混在同一张不规则拼图里。
- 最终帧数、每帧尺寸、方向数量、FPS、循环规则和 atlas 排列，以 0096 程序侧实际交付的 manifest schema 为准。
- 不要在接口未确认前要求模型固定输出 64×64、固定帧数或固定图集布局。

## 7. 资源登记信息

每项正式资源接入前至少登记：

- Asset ID
- 资源名称与用途
- 文件路径与格式
- 实际宽高、帧数、方向、FPS、循环规则
- 锚点/脚底基线
- 来源、作者、许可证、署名要求
- 状态：planned / generated / reviewed / approved / integrated

**当前状态：** 本文件提供 P0 提示词基线。具体图片是否已生成、是否符合风格、是否通过透明通道检查、是否接入游戏，均需以实际文件检查和验收记录为准。
