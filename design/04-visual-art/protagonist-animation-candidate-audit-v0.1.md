# 《沉寂之境》主角动画候选专项核验任务 V0.1

- 状态：待逐项实物核验 / B 线美术资产准备
- 建立日期：2026-12-20
- 工作范围：主角动画资源候选的来源、许可、图集结构、动作覆盖、视觉适配与改造成本评估。
- 本轮边界：只做候选研究和记录；不下载或导入正式游戏资产，不修改游戏代码，不锁定帧尺寸、帧率、方向布局、图集格式或动画运行接口。
- 关联资料：
  - [GitHub 资源优先复用与视觉资产制作任务 V0.1](../../production/02-production-plans/github-first-asset-reuse-and-visual-production-task-v0.1.md)
  - [统一视觉规范 V0.1（工作分支）](https://github.com/ouyangxinwei/ooooGame99/blob/docs/game-visual-style-standard-v0.1/design/04-visual-art/game-visual-style-standard-v0.1.md)
  - [第一章灰盒实际画面核对清单 V0.1（工作分支）](https://github.com/ouyangxinwei/ooooGame99/blob/docs/chapter1-graybox-visual-review/design/04-visual-art/chapter1-graybox-visual-review-checklist-v0.1.md)

## 1. 本轮目标

先回答一个有限而关键的问题：现有公开素材能否为岚提供可用的动画结构参考，或通过合理改造降低后续逐帧制作成本？

本轮不以“找到一个现成角色并替换岚”为目标。岚的既有叙事定位和视觉概念方向保持不变。候选素材可以用于：
- 研究俯视角角色的方向组织、步态、动作节奏、帧间变化和 Sprite Sheet 结构；
- 作为逐帧制作、补帧、拆件和动画验收的参考；
- 在完成角色外观适配、许可核验和游戏内验证后，才考虑是否有局部素材可进入项目。

候选角色的外观与岚不一致，不构成重新设计岚的理由；不能为了迁就素材改变人物身份、装备设定或叙事表达。

## 2. 已知主角动画候选

### 2.1 Simple animated character — daniloMattos

- 原始条目：https://opengameart.org/content/simple-animated-character
- 公开索引详情：https://getassetpack.com/asset/oga-simple-animated-character
- 创作者：daniloMattos
- 公开索引所示许可：CC0
- 公开索引描述：俯视角像素角色；Idle 每方向 6 帧、Run 每方向 4 帧、Melee Attack 5 帧、Ranged Attack 5 帧（远程攻击仅左右）。
- 目前结论：**P0 来源冲突核验候选 / 暂不作为俯视角主角候选**。OpenGameArt 原始条目标注 top down，并列出 Idle 6 帧、Run 4 帧、Melee Attack 5 帧、Ranged Attack 5 帧（仅左右）；但其下载入口指向的作者 itch.io 页面标题和说明写的是 Sidescroller Perspective，且页面评论也质疑其并非俯视角。视角存在直接冲突，必须以实际图片为准。
- 许可证据：OpenGameArt 原始条目和作者 itch.io 页面均标注 CC0 / Creative Commons Zero v1.0 Universal。当前可以确认作者页面声明 CC0，但尚未检查附件内部是否混有第三方内容，也未核验具体附件包。
- 作者 itch.io 页面列出 13 个 PNG 文件名，包括 Idle、Walking、attack、ranged 等文件；这只能确认页面列出的文件名，不能据此推断完整方向覆盖或帧序。
- 尚未核实：实际图像投影、每个动作的方向排列、帧尺寸、帧间距、透明边界、帧序、是否有重复/缺失帧，以及这些 PNG 是否与 OpenGameArt 附件完全一致。
- 重要限制：OpenGameArt 的标签和作者页面文字互相矛盾；当前环境无法访问附件 ZIP/PNG 进行实物检查。没有切图、播放或游戏内运行验证。

### 2.2 Hero character sprite sheet — Fry

- 原始条目：https://opengameart.org/content/hero-character-sprite-sheet
- 公开索引详情：https://getassetpack.com/asset/oga-hero-character-sprite-sheet
- 创作者：Fry
- 公开索引所示许可：CC0
- OpenGameArt 原始页面说明：40×64 像素角色，top down view；只有所有方向的 walk cycle 和 idle，没有攻击动作；player.png 足以制作动画，但需要镜像部分精灵，player_full_animation.png 用作参考。
- 许可证据：OpenGameArt 原始页面明确标注 CC0，并说明署名非强制。
- 目前结论：**P0 对照核验候选，来源描述较一致**。适合研究四方向移动与待机的帧组织，可作为动作结构对照；但没有攻击动作，不能单独覆盖主角战斗动画需求。
- 尚未核实：图集实际布局、镜像方向、帧序、透明边距、动画帧数、下载包内容和附件是否完整。
- 重要限制：当前环境无法访问原始 PNG 附件进行图像检查。镜像复用是否会造成武器手、服装或轮廓左右不一致，仍需实物检查。

### 2.3 Free 8-Directional Melee Character — Hormelz

- 作者原始页面：https://hormelz.itch.io/8-directional-melee-character
- 索引详情：https://getassetpack.com/asset/8-directional-melee-character
- 作者：Hormelz；页面发布日期：2025-09-10。
- 作者页面明确标注 Creative Commons Zero v1.0 Universal（CC0），并说明没有使用生成式 AI。
- 作者页面列出 38 种动画，包含 Combo、Battlecry、Ready Idle、Standing Idle、Fireball、Roll、多个拳脚攻击、Hit、Die、Jump、Strafe Walk/Run、Walk Forward 等。
- 作者说明图集有 8 个方向：Down-Left、Left、Up-Left、Up、Up-Right、Right、Down-Right、Down；并明确指出 Up、Down、Left、Right 图集可作为标准四方向俯视角色使用。
- 作者页面下载文件为 MeleeCharacter.zip（13 MB）。
- 目前结论：**P0 优先实物核验候选**。其公开动作覆盖远高于前两项，且作者明确说明四个主方向可用于四方向俯视角色；值得优先检查攻击、受击、翻滚和待机动作质量。
- 关键风险：资源面向 HD2D / 2D3D 像素风格，实际画风是否符合《沉寂之境》的精致高清像素风仍未知；页面标签同时包含 Isometric 与 Top-Down，必须检查实际投影。目录预览图中的角色姿态呈明显侧向/斜侧身体表现，不能仅凭作者说明认定其与项目俯视视角兼容。
- 尺寸信息存在不一致：资源索引显示 Canvas size 126×132；作者页面评论中，作者曾说明每帧画布尺寸为 256×256，另有用户反馈 JSON 导出为空、按 128×128 网格切片出现偏移。作者回复承认 JSON 导出器可能存在问题，并建议使用 256×256 帧画布。下载包必须实测，不得预设图集尺寸或 JSON 可用。
- 尚未核实：ZIP 内实际文件列表、PNG/GIF 预览、每动作帧数、每帧裁切边界、实际画布尺寸、锚点一致性、JSON 是否已修复，以及附件内容是否全部由作者创作。
- 重要限制：当前仅核验作者页面文字和评论，未下载或播放素材；不能据此宣称资源已适配或可直接进入游戏。

### 2.4 候选比较（当前仅基于公开描述）

| 维度 | daniloMattos | Fry | Hormelz |
|---|---|---|---|
| 视角线索 | OpenGameArt 标注 Top-down；作者 itch.io 页面标注 Sidescroller，冲突待实物确认 | OpenGameArt 原始说明 Top-down | 作者说明 8 方向中四个主方向可用于 Top-down；标签同时含 Isometric，待实物确认 |
| 像素风 | 是 | 是 | 是，偏 HD2D / 2D3D 像素风 |
| 待机 | 公开描述为四方向、每方向 6 帧 | 四方向，具体帧数待核 | Ready Idle、Standing Idle，方向/帧数待核 |
| 移动 | Run 四方向、每方向 4 帧 | Walk 四方向，具体帧数待核 | Strafe Walk/Run、Walk Forward 等，方向/帧数待核 |
| 近战攻击 | 5 帧，方向布局待核 | 无 | 多种拳脚、Combo 等，具体方向/帧数待核 |
| 远程/能力动作 | Ranged Attack 5 帧，仅左右 | 无 | Fireball、Battlecry 等，具体方向/帧数待核 |
| 公开许可线索 | OpenGameArt 与作者 itch.io 均标注 CC0 | OpenGameArt 原始页面标注 CC0 | 作者 itch.io 页面标注 CC0 1.0 Universal |
| 适合作为 | 动作覆盖和攻击节奏参考 | 四方向移动/待机对照 | 多方向动作结构与战斗动作覆盖研究 |
| 当前可否直接采用 | 否；视角冲突，暂缓作为俯视角候选 | 否；待实物图集检查和许可附件复核 | 否；待实物检查画风、投影、尺寸和图集问题 |

## 3. 许可核验规则

公开索引显示 CC0 只能作为检索线索。当前已直接检查两项 OpenGameArt 原始页面：两者页面均显示 CC0；daniloMattos 作者 itch.io 页面也显示 CC0。正式采用前仍必须检查具体下载包，至少检查：
1. 原始作者、原始条目、附件文件名及下载包内容；
2. 条目页面的许可选择/声明是否明确覆盖附件；
3. 下载包内是否有 LICENSE、README、credits 或其他来源说明；
4. 图片是否混入第三方素材、字体、商标或其他不属于作者声明范围的内容；
5. 如需改色、裁切、重组、补帧或随游戏发行，许可是否允许相应使用；
6. 保存核验日期、原始链接、许可证据和最终决定到项目资产许可台账。

许可结论采用项目统一分类：Verified-Usable、Verified-With-Conditions、Research-Only、Pending-License、Rejected。当前页面级许可线索为 CC0，但附件内部成分尚未核验；两个候选均不得进入正式游戏资产目录。daniloMattos 另因视角来源冲突暂缓；Fry 保留为待实物核验候选。

## 4. 实物核验清单

每个候选下载后，仅在隔离的研究目录检查，不导入正式游戏目录。

### 4.1 文件与图集结构
- [ ] 记录 ZIP/下载文件名、大小、文件列表和来源 URL。
- [ ] 检查是否包含 PNG 序列、Sprite Sheet、GIF、XML/JSON 元数据或可编辑源文件。
- [ ] 记录每张图的像素宽高、色彩模式、透明通道和文件大小。
- [ ] 判断图集是规则网格还是不规则排布；记录边距、间距、每帧边界。
- [ ] 确认帧序、方向顺序、循环起止和是否需要镜像。
- [ ] 对关键动作生成仅用于评估的预览，不将预览误记为游戏内验证。

### 4.2 动作覆盖
- [ ] 四方向待机是否齐全，角色是否有呼吸/重心变化而非简单静止。
- [ ] 四方向行走/奔跑是否连续，脚步接触与抬脚节奏是否自然。
- [ ] 近战攻击是否包含起势、命中、收势/恢复等可辨阶段。
- [ ] 远程攻击是否覆盖项目未来需要的方向；缺失方向是否能合理补制。
- [ ] 是否有受击、闪避、死亡等额外动作；没有则记录为缺口，不自行假设存在。
- [ ] 同一角色在不同动作中的头身比例、装备、手持物和轮廓是否稳定。

### 4.3 视觉适配与改造成本
- [ ] 是否为真正的俯视/斜俯视，而非等距或横版侧视。
- [ ] 像素密度、轮廓、阴影、色彩层次与项目视觉基线是否兼容。
- [ ] 角色在目标游戏画面中的可读性、占屏比例和与环境的对比是否可接受。
- [ ] 是否能在不改变岚既有身份设计的前提下借鉴动作结构。
- [ ] 估算改色、轮廓重绘、拆件、补方向、补动作、补帧和统一像素密度的工作量。
- [ ] 记录不能通过简单缩放/调色解决的问题，避免把高成本重绘误判为低成本复用。

## 5. 评估方法与结论等级

每个候选分别评估：

| 维度 | 记录内容 |
|---|---|
| 来源可信度 | 原作者页面、下载附件、来源链是否完整 |
| 许可清晰度 | 许可是否覆盖具体图像与预期用途 |
| 视角适配 | 俯视/斜俯视/等距/其他 |
| 动画完整度 | 动作种类、方向、帧数、循环和缺口 |
| 视觉适配 | 像素密度、轮廓、色彩、光影、细节 |
| 可编辑性 | 独立帧、图层、元数据、源工程 |
| 改造成本 | 低/中/高，并说明具体工作 |
| 项目价值 | 可直接采用候选 / 改造后采用候选 / 仅学习参考 / 暂缓 / 淘汰 |

评分不是简单求平均。许可不清楚、视角根本不兼容或动作结构无法恢复，均可直接阻止采用。

## 6. 当前工作顺序

1. 优先核验 Hormelz 的 MeleeCharacter.zip：重点检查四方向俯视投影、动作质量、帧尺寸、图集锚点和 JSON 导出问题。
2. 对照核验 Fry 附件：重点检查四方向待机/行走布局、镜像规则和动作连续性。
3. 暂停将 daniloMattos 作为俯视角主角候选；只有取得图片并确认实际投影后，才恢复评估。
4. 将实际检查结果更新到本文件和项目资产许可台账。
5. 只有候选结构确实有价值时，才制作独立评估预览或小样；任何小样都不得冒充正式角色资产。
6. 主角素材评估完成后，再转向敌人/NPC 与三个区域的环境资源核验。

## 7. 验收与停止条件

本轮完成的最低标准：
- 两个候选的原始来源和许可证据已核对；
- 至少记录一套实际图集的文件结构、帧尺寸、方向和动作缺口；
- 有清楚的适配/不适配理由和改造成本判断；
- 明确区分“公开描述”“已检查文件”“预览验证”“游戏内验证”；
- 给出是否值得继续制作小样的结论。

若原始附件不可访问、许可声明无法确认或素材不符合项目视角，应如实标记 Pending/Rejected 并停止，不用二手索引替代许可证据。

## 8. 当前状态记录

### 2026-12-20 — V0.1 建立
- 根据资源优先复用原则，确定主角动画候选专项核验为下一步。
- 初步将 daniloMattos 的 Simple animated character 列为 P0 候选，将 Fry 列为 P0 对照候选。
- 当前动作帧数、方向和许可信息均来自公开页面描述，尚未逐帧检查原始下载包。
- 本文件建立于独立工作分支；没有下载、导入素材或修改游戏代码。

### 2026-12-20 — 原始来源与许可页面核验
- 检查 [daniloMattos OpenGameArt 原始条目](https://opengameart.org/content/simple-animated-character)：作者为 daniloMattos，页面标注 Pixel Art、top down、CC0；明确列出 Idle 6 帧、Run 4 帧、Melee Attack 5 帧、Ranged Attack 5 帧（仅左右）；附件为 sora.zip。
- 沿 OpenGameArt 下载入口检查 [作者 itch.io 页面](https://dam-artful-minds.itch.io/animated-character-top-down-pixel-art)：页面标题与说明却标注 Sidescroller Perspective，并列出 13 个 PNG 文件；页面也标注 CC0 / Creative Commons Zero v1.0 Universal。该页面与 OpenGameArt 的 top-down 标签存在视角冲突，评论区亦出现“并非 top-down”的质疑。故该资源降级为来源冲突候选，暂不作为俯视角角色候选。
- 检查 [Fry OpenGameArt 原始条目](https://opengameart.org/content/hero-character-sprite-sheet)：页面标注 CC0；作者描述为 40×64 像素、top-down、四方向 Idle/Walk，无攻击动作；player.png 与 player_full_animation.png 均列为附件，并说明部分精灵需要镜像。
- 当前环境可以读取原始条目的文字和许可字段，但附件 ZIP/PNG 链接不可访问，未能完成图像实物检查、尺寸/透明通道/帧序核验或动画播放。
- 因此，Fry 暂保留为待实物核验对象；daniloMattos 暂缓作为俯视角候选。两个资源均未导入项目，页面级 CC0 声明不等同于已完成附件内容核验。

### 2026-12-20 — 新增 Hormelz 候选
- 检查 [Hormelz 作者原始 itch.io 页面](https://hormelz.itch.io/8-directional-melee-character)：页面标注 CC0 1.0 Universal，列出 38 种动画、8 个方向和 13 MB 下载包；作者明确说明 Up/Down/Left/Right 四个主方向可作为标准四方向俯视角色使用。
- 作者页面同时说明其目标风格为 HD2D / 2D3D pixel art；标签包含 Isometric 与 Top-Down，需检查实际图像投影和风格是否符合本项目。
- 页面评论记录了 JSON 导出为空和切片偏移问题；作者回复承认 JSON 导出器可能存在问题，并提到每帧画布尺寸为 256×256。资源索引另显示 126×132，尺寸信息冲突，列为下载后优先核验项。
- 该候选升级为 P0 优先实物核验对象，但当前仍未下载、检查或播放；目录预览图仅可用于初步观察角色姿态，不能代替完整八方向图集检查。当前将其定位为“动作结构与动画质量参考候选”，而非直接可用的岚角色候选。
