# 图片素材目录 V0.1

- 状态：当前生效（0128，2026-12-22）
- 目的：现在的图片都是临时素材。以后有更好的模型或画师时，按这里的规格和提示词重新制作，替换后不用改游戏规则和绘制代码。
- 程序读取的清单是 [game/data/assets.js](../../game/data/assets.js)；本文件按同一个 ID 说明每张图该画什么。自动测试会检查：清单里的图片文件存在且尺寸一致、`game/asset/` 里没有未登记的图片、每张图在这里都有一节。

四位主要人物的统一概念图生成提示词见[四位主要角色图片生成提示词 V0.1](./character-image-generation-prompts-v0.1.md)。该文件用于概念候选；各项正式游戏素材的专属 Sprite Sheet / 场景提示词仍按本目录 ID 管理，并放在对应素材说明旁边。新的素材放在哪里、怎样预览，见 [game/asset/README.md](../../game/asset/README.md)。

## 1. 怎样换一张图

1. 找到对应 ID 的一节，用“通用要求”加该节的提示词生成新图。
2. **布局与旧图相同**：直接覆盖文件即可。
3. **尺寸、格子或帧数变了**：再改 `game/data/assets.js` 里这一条的 `width`、`height`、`cell`、`clips`。
4. 新图自己画出了完整动作（例如真正的扑击帧），就把该动作从 `procedural` 中去掉，程序不再额外拉伸或移动它。
5. 换背景时，再对照新图调整该区域数据里的碰撞（`obstacles`）和遮挡（`occluders`、`backdropDecor`）。路线、标记和检查点不要动。
6. 运行 `npm test`，再从存档样例进入该区域看一遍。
7. 更新本文件的来源、许可和现状；制作人认可后把 `quality` 改为 `final`。

### 动作名称

| 用途 | 可用动作 | 没有画时 |
|---|---|---|
| 主角、村民 | `idle` `walk` `attackWindup` `attackRecovery` `hit` | 用 `idle`，攻击和受击由程序移动 |
| 敌人、Boss | `idle` `approach` `windup` `strike` `recovery` `hit` `fall` | 用 `idle`，由程序后仰、扑击、倒下 |
| 可打开的障碍 | `closed` `opening` `open` | `opening` 由程序淡入淡出加扬尘 |

- 分方向时写成 `动作.方向`，例如 `walk.east`；方向为 `south`（正面）、`north`（背面）、`east`（向右）、`west`（向左）。
- 有 `frameMs` 的动作循环播放；没有的在动作时长内播放一遍。攻击时机由规则决定，图片只跟随。

## 2. 通用要求

放在每条提示词前面：

```text
Refined high-resolution pixel art for an original 2D top-down fantasy adventure RPG.
A cohesive natural fantasy world, carefully clustered pixels, crisp readable silhouettes,
rich but controlled natural colors, consistent pixel density, soft daylight from the upper left.
Top-down game view with slightly visible front faces, matching the attached reference image.
Original design. No text, no letters, no logo, no UI, no frame, no watermark.
```

- 生成时附上现有的村庄图或同区域图作参考，保持风格一致。
- **场景**：16:9，建议 1920×1080 或更大；不画角色、怪物、文字和箭头；会变化的东西（水、闸门、机关）不画进去，单独出图。
- **角色、敌人、道具**：真正的透明背景 PNG 或 WebP；规则网格，每格大小相同；所有帧脚底在同一高度，水平居中，四周留边；动作之间头身比例、服装和光照不变。
- 文件名小写，用连字符，放在 `game/asset/` 下。

## 3. 素材

下面的提示词是为**重新制作**准备的，不是现有图片当时使用的提示词。坐标用占整图的百分比表示（从左到右、从上到下）。

### `scene.village`

- **用途：** A01 边境村庄、A06 重返村庄的背景
- **文件：** `asset/a_detailed_top_down_isometric_ish_pixel_art_rpg.png`（1672×941）
- **现状：** 临时。整图质量较好，A02、A03 由它裁切拼合；原图 3.7 MB，偏大。
- **来源：** 待确认（仓库 `asset/` 中已有，作者与生成工具未登记）
- **许可：** 待确认
- **提示词：**

```text
A complete top-down map of a small border farming village at the edge of a forest, short of water.
Keep this layout: timber cottages in the upper left; an open village square in the middle
(44-74% across, 36-67% down) with one large ancient tree in a round stone bed at its upper side;
a stone well with empty wooden buckets left of the square (30% across, 37% down).
A completely DRY stone-lined canal runs across the map at 69-84% down, from the left edge to 68% across,
crossed by a short wooden bridge at 39-47% across.
A fenced field of withered, thirsty crops in the lower right (70-96% across, 66-88% down).
A dirt road enters from the left edge at 65% down; another leaves through the trees at the top, 86% across.
Forest closes the top edge and the lower corners. Walkable ground must stay clear and readable.
```

### `scene.dry-creek`

- **用途：** A02 枯溪入口与林间小径的背景
- **文件：** `asset/backgrounds/ch01-a02-dry-creek-trail.webp`（1920×1080）
- **现状：** 临时。由 `scripts/a02-background.js` 用两张现有图拼合，细看有重复的树和石头。
- **来源：** 项目内拼合；所用两张原图来源待确认
- **许可：** 待确认（取决于原图）
- **提示词：**

```text
A complete top-down map of a woodland trail beside a dried-up creek.
A dirt trail enters at the left edge at 24% down, dips around a fallen log at 45% across,
and leaves at the right edge at 24% down.
A completely DRY creek bed of cracked mud and pebbles crosses the whole map at 44-58% down.
Low remains of an old stone waterway line its upper bank at 3-19% and 71-87% across.
A narrow side path climbs from the trail to a small ruined stone lookout at the top edge, 68% across.
Dense forest along the top edge; grass, boulders, a tree stump, bushes and ferns below the creek.
Leave a clear patch of damp ground at 32% across, 41% down.
```

### `scene.forest-deep`

- **用途：** A03 枯溪森林深处的背景
- **文件：** `asset/backgrounds/ch01-a03-dry-creek-forest.webp`（1920×1080）
- **现状：** 临时。由 `scripts/a03-background.js` 拼合。
- **来源：** 项目内拼合；所用两张原图来源待确认
- **许可：** 待确认（取决于原图）
- **提示词：**

```text
A complete top-down map of a deeper, darker part of the forest with a small clearing used for one fight.
A dirt trail enters at the left edge at 56% down, runs to 54% across, turns up to 26% down,
then runs right to the right edge at 26% down.
The clearing at 27-50% across, 41-70% down is open trampled ground without any object.
An old mossy stone wall stands at 72-92% across, 0-22% down, and a lower one at 72-100% across,
30-37% down; the trail passes between them. Leave that gap OPEN and EMPTY: the blocking pile is a separate picture.
A small stone base for a lever at 67% across, 42% down, joined to the gap by an old copper pipe on the ground.
A DRY creek bed crosses the map at 75-82% down; a faint side path leads from the trail to animal tracks
at 40% across, 78% down. Dense old trees and roots in the upper left, ferns and undergrowth on the right.
```

### `scene.regulating-station`

- **用途：** 第二章 A05 调节分站的背景
- **文件：** `asset/backgrounds/ch02-a05-regulating-station.png`（1920×1080）
- **现状：** 还没有图，由程序画。放进文件后，只在 `?art=1` 的预览里显示。
- **来源：** 待制作
- **许可：** 待确认
- **提示词：** 在[素材旁边的说明](../../game/asset/backgrounds/ch02-a05-regulating-station.md)里，这里不重复。

### `player.hero`

- **用途：** 主角岚，所有有背景图的区域
- **文件：** `asset/characters/player/player-sprite-sheet.png`（1024×1024，4×4 格，每格 256×256）
- **现状：** 临时。外观与设计不符：设计为绿色短外套加短肩披，现图是棕色外套、没有肩披，正式图按下面的提示词重做。只有走路；部分侧面格方向画反，清单中已避开，所以左右行走各只有两帧；身体与手臂之间有少量绿色残留。
- **来源：** 待确认（仓库 `asset/characters/player/` 中已有）
- **许可：** 待确认
- **约束：** 服装局部细节尚未定稿，不借换图锁定；武器不作为主要视觉元素，所以攻击不画刀剑。
- **提示词：**

```text
One sprite sheet of a single young border explorer: short natural hair, short open forest-green jacket over a light
lining, short rounded shoulder cape, brown and beige details, small travel backpack, tool pouch at the waist. Practical and modest, natural colors. No visible weapon.
A strict grid of equal square cells, transparent background, feet on the same line in every cell.
Rows, each row one action in one direction, the whole row facing the SAME way:
idle front, idle back, idle left, idle right (4 frames each);
walk front, walk back, walk left, walk right (6 frames each, even loop);
attack front, back, left, right (2 frames drawing back, then 3 frames of a forward lunge with the arm and return);
hit front, back, left, right (2 frames).
Identical proportions, clothing and lighting in every cell.
```

### `npc.eve`

- **用途：** 村民伊芙，A01 与 A06
- **文件：** `asset/characters/npc/eve-sprite-sheet.png`（1024×1024，4×4 格，每格 256×256）
- **现状：** 临时。游戏里用四格站立（列、行从 0 数）：正面 3,0；朝左 0,1；朝右 1,1；背面 0,3；有少量绿色残留，侧面格方向混乱。
- **来源：** 待确认（仓库 `asset/characters/npc/` 中已有）
- **许可：** 待确认
- **约束：** 伊芙没有战斗动作；形象应体现她负责日常维护和组织，温和但有行动力。
- **提示词：**

```text
One sprite sheet of a single village woman who looks after the village's water: long light-brown hair with a green ribbon,
cream blouse with rolled sleeves, green work skirt, belt with a small pouch, brown shoes. Gentle but capable.
A strict grid of equal square cells, transparent background, feet on the same line in every cell.
Rows, the whole row facing the SAME way: idle front (4 frames, calm breathing), idle back, idle left, idle right;
talking front (4 frames, small hand gestures); working front (4 frames, checking a bucket).
Identical proportions, clothing and lighting in every cell.
```

说明：游戏目前只会播放 `idle`；说话和劳动动作等剧情演出需要时再接入。

### `enemy.forest-raider`

- **用途：** 林间袭击者，A03 的敌人
- **文件：** `asset/characters/enemies/forest-raider.webp`（320×160，两格：站立、受击闪白）
- **现状：** 临时。造型已由制作人于 2026-12-22 确认；只有一张正面图，动作全部由程序变形。
- **来源：** 由 `asset/forest_monster_cutout.png` 缩小并清理描边；原图来源待确认
- **许可：** 待确认
- **约束：** 保持已确认的树木怪物造型。
- **提示词：**

```text
One sprite sheet of the SAME creature as the attached reference: a squat forest creature of bark and roots,
a crown of green leaves with branch antlers, glowing yellow eyes, heavy root arms. Mildly threatening.
A strict grid of equal square cells, transparent background, feet on the same line in every cell,
with enough empty margin for the arms. Rows, for front, left and right views:
idle (4 frames, breathing); approach (6 frames, heavy waddling walk);
windup (4 frames, rears back and raises both arms, very easy to read as a warning);
strike (3 frames, slams forward); recovery (4 frames, slumped and off balance);
hit (2 frames, recoils, brightened); fall (6 frames, collapses into leaves and twigs, last frame nearly empty).
Identical proportions and lighting in every cell.
```

### `prop.forest-barrier`

- **用途：** A03 堵住维护入口的木石，操作装置后打开
- **文件：** `asset/props/ch01-a03-barrier.webp`（320×160，两格：堵住、打开）
- **现状：** 临时。由 `scripts/a03-background.js` 用现有图里的石头和树干拼成。
- **来源：** 项目内拼合；所用原图来源待确认
- **许可：** 待确认（取决于原图）
- **提示词：**

```text
One sprite sheet of a pile of fallen logs and rocks that blocks a gap about one person wide in an old stone wall.
A strict grid of equal square cells, transparent background, the pile centered in the same place in every cell.
Cell 1: closed, clearly impassable. Cells 2-7: the pile shakes, gives way and slides apart with a little dust.
Cell 8: open, a clear path through the middle, a few logs and stones left at the upper and lower sides.
Match the attached forest map in scale, colors and light.
```

## 4. 还没有图片的内容

A04、A05 的背景、闸门、源流核心、节点和水流由程序绘制（`game/render/ruins-layer.js`），制作时在清单和本文件各加一条。第二至四章也一样，清单见 [game/asset/README.md](../../game/asset/README.md)。声音见同一文件第 6 节。
