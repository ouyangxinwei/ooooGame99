# 《沉寂之境》主角动画候选横向评估 V0.1

- 建立日期：2026-12-20
- 状态：公开页面研究版；候选均未完成附件实物检查
- 所属范围：B 线美术资产准备 / 阶段 A2
- 关联需求：[四位主要角色动画需求矩阵 V0.1](./four-protagonists-animation-requirements-matrix-v0.1.md)
- 关联候选记录：[主角动画候选专项核验 V0.2](./protagonist-animation-candidate-audit-v0.2.md)
- 本轮边界：仅根据原作者页面和公开条目比较需求覆盖与研究价值；不下载素材、不导入项目、不修改游戏代码、不作最终采用决定。

## 1. 评估结论摘要

**当前推荐：将 Hormelz 8-Directional Iron Knight 作为第一顺位的“动画生产结构研究对象”，而不是岚的直接替换角色。**

理由：
- 作者页面列出 35 种动画，并明确说明四个主方向图集可用于标准四方向 top-down 角色；页面列出 JSON、GIF 预览、Aseprite 文件及低/高分辨率版本。
- 免费 Knight-Only 包包含全部动画的未装备 Blue Knight 版本，8.5 MB 包可作为未来实物检查的低成本起点。
- 但该资源本身定位于 HD2D / 2D3D 风格，标签同时含 Isometric 与 Top-Down；角色为骑士外观，和岚的轻便边境探索者概念存在明显差异。不能因为动画齐全就直接套用角色外观。

**第二顺位：Hormelz Free 8-Directional Melee Character。** 其 38 种动作提供丰富的近战动作结构参考，但作者将角色定位为拳击/格斗人物；页面评论还记录过 JSON 导出和切片偏移问题。更适合研究攻击、受击、闪避/翻滚、动作节奏，不应直接当作岚的动作规格。

**第三顺位：Fry Hero Character Sprite Sheet。** 视角和四方向 Idle/Walk 描述较直接，适合对照基础移动与待机；没有攻击或受击动作，且需要镜像部分精灵，覆盖范围有限。

**暂缓：daniloMattos Simple Animated Character。** 页面层面有 Idle、Run、Melee Attack、Ranged Attack 描述，但原始 OpenGameArt 条目和作者页面的视角信息存在冲突。未查看附件图像前，不把它列为有效 top-down 候选。

当前没有任何候选达到“可直接采用”或“已验证适配”的标准。

## 2. 评估方法

以 A1 需求矩阵为准，评估维度如下：

| 维度 | 关注点 |
|---|---|
| 需求覆盖 | 是否有待机、移动、攻击、受击、交互等必要动作 |
| 视角线索 | 作者是否明确说明可用于 top-down；是否存在等距/斜侧/横版疑点 |
| 动作语义 | 动作是否能表达项目需要的动作，而不只是名称相似 |
| 视觉与角色适配 | 是否符合自然系冒险世界和岚既有轮廓；是否需要大幅重绘 |
| 可编辑性 | 是否公开提供 Aseprite、JSON、独立帧或其他可编辑来源 |
| 来源与许可线索 | 是否有原作者页面和明确许可声明；附件内部内容仍需另行核验 |
| 实物验证状态 | 页面描述、预览观察、附件检查、游戏内验证分别记录 |

等级定义：
- **高**：公开描述与该维度高度相关，值得优先检查；不代表实物已验证。
- **中**：部分满足，存在明显缺口或条件。
- **低**：公开信息显示不满足，或与项目方向差异较大。
- **未知**：仅凭公开资料不能判断。

## 3. 候选横向比较

| 候选 | 需求覆盖 | 视角线索 | 可编辑性线索 | 主要优势 | 主要风险 | 当前定位 |
|---|---|---|---|---|---|---|
| Hormelz Iron Knight | 高：35 种动作含攻击、移动、受击、待机等类别；逐动作方向覆盖仍待核 | 中高：作者明确四个主方向可作四方向 top-down；标签也含 Isometric | 高：作者说明 JSON、GIF、Aseprite、低/高分辨率 | 动作范围广、源文件线索完整、免费未装备包可检查 | 骑士轮廓与岚不符；HD2D/2D3D 风格；实际投影和包内结构未检查 | 第一顺位：动画结构研究 |
| Hormelz Melee | 高：38 种格斗/移动/受击动作 | 中：作者称可用于 top-down，但强调 2.5D；实际身体投影待看 | 中：页面说明每动作 GIF；Aseprite/JSON 状况待核 | 攻击、受击、翻滚、连击动作种类丰富 | 拳击手语义和项目主角身份不符；JSON 导出历史问题；画布尺寸/切片信息冲突 | 第二顺位：战斗动作参考 |
| Fry Hero | 低至中：四方向 Idle/Walk，无攻击 | 高：原始描述为常规 top-down RPG | 低至未知：公开 PNG 图集，部分方向需镜像 | 基础移动和待机与主角需求直接对应，风格较传统 RPG | 缺攻击/受击/交互；镜像可能影响不对称轮廓；帧数与布局待检查 | 第三顺位：移动/待机对照 |
| daniloMattos Simple Character | 中：Idle、Run、Melee、Ranged 的页面描述 | 低/冲突：OpenGameArt 标注 top-down，作者页面出现 sidescroller 说法 | 未知：ZIP 页面线索，未见源工程确认 | 若实际为俯视，动作类别与岚的基础需求较接近 | 视角来源冲突；远程动作仅左右；附件未检查 | 暂缓：先解决视角冲突 |

注：本表比较的是公开页面所述能力，不是已下载资源的实际表现。作者列出的“动画总数”不等于每个动作都具有全部方向，也不等于满足游戏中的动作状态和帧序要求。

## 4. 按岚的需求矩阵逐项匹配

| 岚的需求 | Iron Knight | Melee Character | Fry Hero | daniloMattos |
|---|---|---|---|---|
| 待机 | 页面列出 Idle / Idle 2；方向完整度待核 | Standing Idle / Ready Idle；方向待核 | 有四方向 Idle 描述 | 每方向 Idle 6 帧（页面描述）；视角冲突 |
| 移动 | Run、Walk Back、Walk Forward、Strafe 等；方向待核 | 多种 Walk/Run/Strafe；方向待核 | 四方向 Walk；部分需镜像 | Run 每方向 4 帧（页面描述）；视角冲突 |
| 普通攻击 | Slash、Back Slash、Kick、Spin Attack 等 | 多种拳脚、Combo | 无 | Melee Attack 5 帧（页面描述） |
| 受击/恢复 | Damaged、Damaged 2 | Hit body/head/light | 无 | 页面未列明 |
| 普通交互 | 无明确通用调查/拾取动作 | Pull / Push 可提供动作参考，但不等于项目交互覆盖 | 无 | 无明确交互动作 |
| Perceive | 无直接对应 | 无直接对应 | 无 | 无直接对应 |
| Guide | 无直接对应 | 无直接对应 | 无 | 无直接对应 |
| Connect | 无直接对应 | 无直接对应 | 无 | 无直接对应 |
| 闪避/翻滚 | 页面动作列表未明确列出 Roll | Forward / Standing Roll | 无 | 无明确描述 |
| 死亡 | Die / Die 2 | Die 1 / Die 2 | 无 | 无明确描述 |

### 对岚的实际意义

1. Iron Knight 最有价值的是动作生产结构、攻击/受击覆盖、方向组织和可编辑文件工作流。
2. Melee 可补充观察格斗动作的起势、打击、收势、受击反应和翻滚节奏；不应照搬其拳击风格。
3. Fry 可作为更传统 top-down 移动/待机的对照，帮助识别斜俯视角色和常规俯视角色在步态上的差别。
4. daniloMattos 只有在实际图像确认视角后才有重新评估价值。
5. 三种 Sourceflow 能力（Perceive / Guide / Connect）均未被现有候选明确覆盖，应作为项目专属动作/特效设计缺口保留，不能把 Cast / Fireball 直接等同于这些能力。

## 5. 对伊芙、维恩、瑟恩的适配判断

| 角色 | 现有候选可提供的帮助 | 不能据此推定的需求 | 建议 |
|---|---|---|---|
| 伊芙 | Iron Knight / Melee 可用于研究通用待机节奏、转身和简单交互动作结构；Fry 可作基础移动参考 | 水道维护、照料、日常工作和剧情反应都没有被候选明确覆盖；战斗动作不属于当前基线 | 不为伊芙寻找战斗角色包；后续按维护/工作/对话制作专属动作 |
| 维恩 | 通用待机、转身和 Pull / Push 可作为协作动作的节奏参考 | 阅读、记录、观察遗迹、指认线索、合作调查未被候选明确覆盖 | 以少量剧情关键姿态或专属动作补足；不开发完整战斗动作集 |
| 瑟恩 | 通用站姿、手势、Push/Pull 或设施操作姿态可作为动作结构参考 | 领导沟通、中央设施操作、冲突和最终对峙并未被这些角色包直接覆盖 | 以剧情演出和设施交互为主；战斗动作等待玩法确认 |

结论：现有候选主要解决“可操作角色基础动作”或“格斗动作研究”，无法代替三位剧情人物的专属动作设计。三位剧情人物无需为了资产包的动作数量而增加战斗需求。

## 6. 许可、来源和可采用性

| 候选 | 页面级许可线索 | 当前许可证据状态 | 可否直接采用 |
|---|---|---|---|
| Iron Knight | 作者 itch.io 页面标注 CC0 1.0 Universal | 页面已核；附件内部许可文件/第三方内容未核 | 否 |
| Melee Character | 作者 itch.io 页面标注 CC0 1.0 Universal | 页面已核；附件内部许可文件/第三方内容未核 | 否 |
| Fry Hero | OpenGameArt 原始条目及公开索引标注 CC0 | 原始页面线索已记录；具体附件内容未核 | 否 |
| daniloMattos | OpenGameArt 条目及作者页面/索引标注 CC0 | 页面声明存在；视角来源冲突且附件未核 | 否 |

许可与适配是两个独立门槛。即使最终确认 CC0，也不代表素材符合《沉寂之境》的视觉方向或能够直接进入游戏。正式采用前仍须检查压缩包/文件内容、来源说明及任何第三方组成。

## 7. 当前优先顺序与未来实物检查建议

### 第一顺位：Hormelz Iron Knight — 8.5 MB 免费未装备包
实物检查时重点：
- 实际四方向投影与斜向图像是否一致；
- 35 种动作是否每种都提供所需方向；
- Idle、Walk/Run、Slash、Damaged、Die 等关键动作的帧序和循环；
- JSON、GIF、Aseprite 是否真实齐全且可打开；
- 未装备 Blue Knight 的轮廓是否仅适合技术研究，还是动作结构可迁移；
- 8.5 MB 版本是否足够清晰；只有必要时再看 13 MB 高分辨率版本。

### 第二顺位：Hormelz Melee Character
重点检查：
- 实际投影、格斗动作的身体朝向和脚底接触；
- 38 个动作中哪些方向齐全；
- JSON 导出问题是否仍存在；
- 256×256 画布与索引显示 126×132 的差异如何体现于实际文件；
- 动作结构是否适合拆分为起势、命中、收势等研究样本。

### 第三顺位：Fry Hero
重点检查：
- 四方向 Idle / Walk 的实际排布和镜像方向；
- 镜像后是否出现不对称细节问题；
- 40×64 角色尺寸的视觉密度是否与项目风格相容；
- 是否适合作为传统 top-down 移动动作参考。

### 暂缓：daniloMattos
只有实际图片确认其为俯视角，且与原始条目附件一致后，才恢复优先级。若实际是横版/侧视，则不再投入主角候选核验时间。

## 8. 当前生产决策

| 需求类别 | 当前决策 | 理由 |
|---|---|---|
| 岚基础移动/待机 | 优先研究 Iron Knight 与 Fry 的动作结构；不确定是否直接复用 | 一个覆盖较广但风格偏 2DHD，一个视角描述直接但动作少 |
| 岚普通攻击/受击 | 优先研究 Iron Knight；Melee 作为战斗动作对照 | 两者公开动作范围较丰富，需核实方向与视觉语义 |
| 岚 Sourceflow 三种能力 | 保留项目专属设计缺口 | 现有候选没有明确对应动作，不应套用普通施法动画 |
| 岚交互 | 后续按游戏交互类型设计/复用 | 候选没有明确覆盖调查、拾取、设施操作全套需求 |
| 伊芙日常维护 | 专属动作需求，暂不指定现成角色包 | 候选缺少维护语义 |
| 维恩调查记录 | 专属动作需求，暂不指定现成角色包 | 候选缺少阅读/记录/观察语义 |
| 瑟恩设施操作与对峙 | 专属剧情动作需求，暂不指定现成角色包 | 候选缺少领导沟通和剧情冲突语义 |

**当前结论：没有证据支持直接采用任何候选角色。第一顺位只代表最值得先检查其动画生产结构，不代表视觉最匹配。**

## 9. 公开来源

以下链接均为本轮公开页面研究来源；页面文字不等于附件实物检查。

1. Hormelz — [8-Directional Iron Knight](https://hormelz.itch.io/8-directional-iron-knight)
2. Hormelz — [New Free 8-Directional Iron Knight Character](https://hormelz.itch.io/8-directional-iron-knight/devlog/1619806/new-free-8-directional-iron-knight-character)
3. Hormelz — [Free 8-Directional Melee Character](https://hormelz.itch.io/8-directional-melee-character)
4. Hormelz — [New Free 8-Directional Melee Character](https://hormelz.itch.io/8-directional-melee-character/devlog/1036086/new-free-8-directional-melee-character)
5. Fry — [Hero Character Sprite Sheet (OpenGameArt)](https://opengameart.org/content/hero-character-sprite-sheet)
6. daniloMattos — [Simple Animated Character (OpenGameArt)](https://opengameart.org/content/simple-animated-character)
7. daniloMattos — [作者 itch.io 页面](https://dam-artful-minds.itch.io/animated-character-top-down-pixel-art)

## 10. 版本记录

- 2026-12-20：建立 V0.1。依据 A1 四位角色动画需求矩阵和候选原始/公开页面，完成候选覆盖、角色适配、许可状态、实物核验优先顺序与生产决策分析。没有下载或导入素材，没有修改游戏代码。
