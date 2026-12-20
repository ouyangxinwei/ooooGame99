# 《沉寂之境》GitHub 资源优先复用与视觉资产制作任务 V0.1

- 状态：持续迭代任务 / B 线；本文件是任务执行记录与外部候选资源入口，不代表候选已经正式采用。
- 建立日期：2026-12-20
- 适用范围：角色、主角、剧情角色、NPC、普通敌人、精英敌人、Boss、动作帧、特效、环境与道具等 2D 美术资源。
- 关联文件：[角色视觉与逐帧动画生产路线](./character-visual-and-animation-production-plan-v0.1.md)、[游戏素材来源与自主制作准备](./asset-sourcing-and-self-production-plan-v0.1.md)、[开发工具与素材制作流程](../05-assets-and-tools/toolchain-and-asset-production-workflow-v0.1.md)、[素材与许可证登记表](../05-assets-and-tools/asset-and-license-register.md)。

## 1. 任务目标与制作人明确要求

本任务不是优先用 AI 生成所有图片，而是建立一条可持续完善、可复用、可追溯的美术资产生产流程。

**最高优先级原则：先盘点和复用项目现有资源及 GitHub 上已有资源。只有在确认找不到合适资源、现有资源无法合理修改/组合，或质量无法达到要求时，才考虑 AI 生成或从零制作。**

具体要求：

1. 先检查 ooooGame99 当前仓库已经存在的图片、Sprite Sheet、动画、场景、特效和外部资源记录，避免重复寻找和重复制作。
2. 再从 GitHub 寻找可复用的开源游戏素材、独立素材仓库、示例游戏、动画项目、编辑工具、转换脚本和制作工作流。
3. 对可复用资源，先判断能否直接采用；其次判断能否通过改色、裁切、重组、补帧、换装、拆分图层等方式适配；也要记录仅适合学习方法、不适合直接进入游戏的资源。
4. 仅对明确缺失或无法合理改造的内容，评估本地 AI 生成、程序化制作或人工绘制。在线按张收费服务和外包放在最后评估。
5. 视觉成果必须逐步形成真实文件：PNG 候选、选定概念图、逐帧 PNG、Sprite Sheet、GIF/视频预览及可编辑源工程。不能只用文字描述或网址代替图片成果。
6. 每次资源调查、许可核验、工具试用、生成实验和制作反馈都可追加到本文件，任务允许分阶段更新，不要求一次完成。
7. 不改变游戏既定的 2D 俯视角方向。借鉴《恶魔城》只限于逐帧动画质量、动作节奏和表现方法，不复制其角色、动作帧或受保护的视觉表达。
8. B 线资源准备不阻塞 A 线灰盒和玩法开发。与 A 线开发者协作时，应基于最新仓库内容开展；开发者提交前应同步最新代码和相关资源变更。

## 2. 工作优先级与决策顺序

| 顺序 | 工作内容 | 处理方式 | 完成标志 |
|---|---|---|---|
| 0 | 盘点本仓库已有资产 | 检查现有图片、动画、资源目录、许可证台账和历史提交 | 形成已有资源清单，不重复造轮子 |
| 1 | GitHub 资源搜索 | 优先搜索可复用角色、敌人、Boss、动作帧、特效、图块、道具和开源游戏 | 形成候选仓库/资源包清单 |
| 2 | 许可和适配性核验 | 检查具体文件许可证、商业使用、修改、署名、分发；比较视角、画风、尺寸和帧数 | 分类为可采用、可改造、仅参考、不可用、待核验 |
| 3 | 现有素材改造验证 | 选少量代表素材尝试改色、拆层、重组、补帧和风格统一 | 得到可查看的 PNG/GIF 小样及操作记录 |
| 4 | 工具辅助生产 | 选取开源绘图、逐帧动画、骨骼动画、Sprite Sheet 工具 | 验证工具可处理项目素材并导出可用文件 |
| 5 | AI 缺口补齐 | 仅针对资源盘点后确认的缺口，测试本地模型、参考图一致性和动作生成 | 形成对比样片、硬件与许可证记录 |
| 6 | 原创人工制作/外部方案 | 前述方案仍不能满足明确质量需求时才评估 | 记录投入、成本、权利与源文件交付 |
| 7 | 游戏内验证 | 与 A 线开发者确认实际尺寸、锚点、动画状态和表现 | 通过游戏内样片验收 |

判断规则：“找到资源”不等于“可以使用”；“许可证允许”不等于“画风和视角适合”；“能导出 Sprite Sheet”也不等于“动作质量达到验收标准”。

## 3. 首轮重点资源类别

### 3.1 角色和生物
- 主角、主要剧情角色、NPC、普通敌人、精英敌人、Boss。
- 优先找与项目 2D 俯视角/斜俯视角接近的角色及完整动作序列。
- 角色静态图可作为视觉参考或拆件基础，但必须确认后续动作是否可制作、角色是否能保持一致。

### 3.2 动画和动作帧
- 待机、移动、转向、攻击、连招、受击、闪避、施法、死亡。
- 敌人预警、蓄力、攻击、恢复；Boss 阶段转换、特殊招式。
- 优先找可编辑的逐帧源文件、PNG 序列、Sprite Sheet 和明确帧序的资源。
- 骨骼动画、程序化动画、3D 渲染成 2D Sprite 等可作为补充路线，必须先验证最终视觉是否符合俯视角像素风。

### 3.3 环境、道具与特效
- 地面、墙体、树木、建筑、遗迹、室内物件、武器、拾取物、UI、粒子和战斗特效。
- 优先复用不影响角色原创辨识度、且易于统一色板/像素密度的资产。
- 环境素材要注意透视方向和地块拼接规则，避免把横版平台素材直接当成俯视角素材。

## 4. GitHub 与素材资源候选清单

以下是首轮研究入口。状态是“候选/待逐项验证”，不代表已导入《沉寂之境》。每次实际采用必须回到原始仓库/作者页面核验具体文件和许可证。

### 4.1 现成素材库与资源索引

| 名称 | 链接 | 已知信息/可能用途 | 初步判断 |
|---|---|---|---|
| Tiddybub 2d-assets | https://github.com/Tiddybub/2d-assets | 仓库自述整理大量 CC0 2D 资源包，包含角色、敌人、特效、奇幻/RPG、图块等分类；每个资源包提供来源信息 | P0 优先盘点；逐包检查来源文件和实际素材，不只依赖总 README |
| Kenney 官方资源库 | https://kenney.nl/assets | 大量免费游戏素材；作者页面通常为 CC0，适合环境、道具、UI、原型资源研究 | P0 优先盘点；按具体资源包保存许可证记录 |
| Kenney 2D 资源 GitHub 镜像 | https://github.com/shorepine/kenney | 按目录整理 Kenney 2D、UI、图标等 PNG；仓库说明资源为 CC0 | 可用于检索和批量浏览；优先追溯 Kenney 原始资源页面 |
| OpenGameArt | https://opengameart.org/ | 角色、怪物、背景、音效、特效和 Sprite Sheet 资源较多，许可证按资源而异 | P1 资源池；每个资源必须单独核验 CC0、CC-BY、CC-BY-SA、GPL 等条款 |
| GitHub CC0 2D 资源集合 | https://github.com/zuujis-cc0/opengameart-kenney-2d-art | 收集部分 OpenGameArt 上的 Kenney CC0 2D 素材 | 作为额外检索入口；需核对原始来源和文件清单 |

视角提醒：素材库里可能包含横版、等距 3/4 视角、正交俯视、斜俯视等不同素材。不能因为标记为 RPG 或 pixel art 就默认适用本项目。优先级应是视角/透视兼容、动作完整度、画风适配，其次才是素材数量。

### 4.2 动画、绘图与素材编辑工具

| 名称 | 链接 | 用途 | 初步判断 |
|---|---|---|---|
| Pixelorama | https://github.com/Orama-Interactive/Pixelorama | 像素绘图、图层、逐帧动画、Sprite Sheet 导出 | 已列入项目工具候选；用于编辑和修帧，不是 AI 图片生成器 |
| LibreSprite | https://github.com/LibreSprite/LibreSprite | 开源像素画、逐帧动画、PNG/GIF/Sprite Sheet、洋葱皮 | 可作为 Pixelorama 的补充/对照；GPL-2.0，核验分发要求 |
| Tiled | https://github.com/mapeditor/tiled | 2D 瓦片地图和图层编辑 | 用于环境和地图资源组织，不负责角色动画 |
| Rigby2D | 暂不列入可点击仓库链接 | 2D 骨骼/网格动画工具方向，待确认官方源代码仓库与当前维护状态 | 先作为研究关键词，不视为已验证链接 |

### 4.3 AI 辅助生成与动画工作流候选

| 名称 | 链接 | 已知能力 | 硬件/许可/限制 | 初步判断 |
|---|---|---|---|---|
| SpriteKiln（brunocpf） | https://github.com/brunocpf/spritekiln | ComfyUI 本地工作流，覆盖像素/高清角色、旋转、动作、Sprite Sheet、逐帧/GIF/APNG、图块和拆件；README 列出斩击、三连击、闪避、受击等动作 | 仓库许可证为 GPL-3.0；模型各自有许可证。README 报告在 Apple M5 Pro 48GB 上测试，核心+动画模型下载量约 73GB；不能据此认定 Mac mini M2 可流畅运行 | P1 重点技术候选；先研究工作流、模型体积和 M2 适配，不急于完整下载 |
| Sprute | https://github.com/sprited-ai/sprute | 从文字或参考图生成 8 方向角色，并生成 idle/walk/run 等动画；本地 GPU 工作流 | README 要求 Python 3.12+ 和 NVIDIA CUDA，测试设备为 RTX 5090 32GB；与 Apple M2 环境不直接匹配。工具 MIT，但模型许可需分别检查 | P2 研究候选；可学习身份一致性和角色管线，不作为 M2 首选 |
| 2dimg2motion | https://github.com/WU-HAOTIAN34/2dimg2motion | 将单张角色图转为保持风格一致的透明动作序列，使用身份锁定、关键姿势重绘和中间帧流程 | 仓库 MIT；其说明默认通过 Agent/图像生成模型生成关键姿势与补帧，不能默认视为完全离线/零成本方案 | P1 方法研究；先看流程与样例，核实实际图像生成依赖 |
| sprite-gen | https://github.com/aldegad/sprite-gen | Codex/Claude 技能式 Sprite 生成与动画图集工作流，含组件行、透明清理、帧提取等 | 搜索结果显示 Apache-2.0；具体模型、外部服务和运行依赖仍需核验 | P1 研究候选；适合评估自动化资产整理和生成流程 |
| ComfyUI | https://github.com/comfyanonymous/ComfyUI | 节点式本地生成工作流，可连接图像模型、控制、处理和批量节点 | ComfyUI 软件许可与每个模型/节点包许可分开检查；硬件和模型下载可能成为主要成本 | 作为 SpriteKiln 等工作流的基础平台研究，不单独等同于角色动画工具 |

### 4.4 学习与许可证入口

| 名称 | 链接 | 用途 |
|---|---|---|
| Creative Commons 许可说明 | https://creativecommons.org/share-your-work/cclicenses/ | 理解 CC0、CC-BY、CC-BY-SA 等许可差异 |
| CC0 1.0 | https://creativecommons.org/publicdomain/zero/1.0/ | 核对 CC0 公共领域贡献条款 |
| CC BY 4.0 | https://creativecommons.org/licenses/by/4.0/ | 核对署名、来源链接和修改说明要求 |
| GitHub License 说明 | https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository | 理解 GitHub 仓库许可证的作用；注意素材包内部可能有单独许可 |

## 5. 许可证与来源核验规则

每个候选资产至少核验：
- 原始作者、原始下载页、仓库地址和具体资源包/文件路径；
- 许可证名称、版本、LICENSE/NOTICE/credits 文件；
- 是否允许商业用途、修改、裁剪、改色、组合和随游戏发行；
- 是否要求署名、附带许可证文本或标注修改；
- 是否有 ShareAlike、GPL 或其他再分发义务；
- 仓库整体许可证是否覆盖素材目录，还是素材有单独许可；
- AI 模型、LoRA、ControlNet、VAE、节点、插件分别使用什么许可证；
- 生成输出是否有额外服务条款或参考图权利限制。

许可状态分类：
- Verified-Usable：具体素材许可已核验，满足项目预期用途；
- Verified-With-Conditions：可用，但需署名/附带文本/遵守其他条件；
- Research-Only：仅学习制作方法或参考，不直接进入游戏；
- Pending-License：许可不清楚，暂不使用；
- Rejected：不符合许可、来源或项目要求。

不允许仅凭 GitHub 仓库公开、项目免费、软件开源或素材包被其他人镜像，就推断所有图片可商业使用。以原作者和具体资产的许可为准。

## 6. 资源适配评估标准

每项资源按以下维度记录简评（高/中/低/未知）：
1. 摄像机方向：正交俯视、斜俯视、等距、横版或其他；
2. 美术风格：像素密度、色板、轮廓、光影和细节密度；
3. 尺寸规格：单帧尺寸、角色占屏比例、透明边距；
4. 动画完整度：动作种类、方向数量、帧数、循环与帧序；
5. 可编辑性：源工程、图层、独立 PNG、Sprite Sheet、元数据；
6. 改造成本：改色、裁切、拆件、补帧和风格统一难度；
7. 许可适配：商业用途、修改、分发和署名条件；
8. 游戏适配：实际场景背景下的可读性、动作辨识和性能。

最终结论只允许是：直接采用候选、改造后采用候选、仅学习参考、暂缓、淘汰。

## 7. 动画生产方法选择原则

不要求所有角色都采用同一种动画技术。按动作需求选择：
- 现成逐帧素材：优先复用完整、视角兼容、许可清晰的动作帧。
- 逐帧手工修整：用于主角攻击、连招、受击和 Boss 关键招式，确保动作表现和角色一致性。
- 骨骼/网格动画：适合可拆分身体部件、需要复用动作的角色；像素风角色需检查变形和插值是否破坏像素边缘。
- 程序化/3D 渲染为 2D：可用于多方向和复杂动作探索，但必须检查渲染结果是否符合既定俯视角与美术风格。
- AI 关键帧/补帧：只在素材缺口明确后试用；需要身份一致性约束、逐帧检查和人工修正，不直接把生成序列当作正式资产。

首轮优先完成一个主角基础攻击动作样片和一个敌人攻击动作样片，比较上述方法的实际时间、质量、可编辑性和成本，再决定扩展路线。

## 8. 首轮执行清单（逐项更新）

| ID | 工作项 | 优先级 | 状态 | 交付/备注 |
|---|---|---:|---|---|
| ART-REUSE-01 | 盘点仓库现有角色、敌人、场景、动画和特效资产 | P0 | 首轮完成 | 208 个文件/目录条目；未发现图片/动画二进制资产；已有设计文档，详见第 11 节 |
| ART-REUSE-02 | 盘点现有外部资源链接及许可证登记 | P0 | 首轮完成 | 资产与许可证台账确认尚无正式纳入发行构建的第三方资产登记项；无现成外部素材清单 |
| ART-REUSE-03 | 调查 Tiddybub 2d-assets 与 Kenney 资源 | P0 | 首轮调查完成，待素材实看 | 已找到俯视角、角色组件、怪物组件、环境和 1-bit/3-4 视角候选；详见第 11 节 |
| ART-REUSE-04 | 调查 OpenGameArt 相关角色/动作资源 | P1 | 首轮调查完成，待素材实看 | 找到 3 个俯视角角色/动作候选及 1 个许可冲突案例；详见第 11 节 |
| ART-REUSE-05 | 对比 Pixelorama 与 LibreSprite 的逐帧编辑能力 | P1 | 候选已知，待实测 | 用同一份测试帧完成编辑与导出 |
| ART-REUSE-06 | 研究 SpriteKiln 在 Apple Silicon/M2 上的适配性 | P1 | 待调查 | 先核实模型大小、MPS 支持、内存和依赖 |
| ART-REUSE-07 | 研究 Sprute 的工作流与 CUDA 硬件门槛 | P2 | 已知有 CUDA 门槛 | 记录为非 M2 直接方案，研究其一致性方法 |
| ART-REUSE-08 | 研究 2dimg2motion 的关键姿势与身份锁定方法 | P1 | 待调查 | 核实图像生成依赖、成本和离线可能性 |
| ART-REUSE-09 | 研究 sprite-gen 的生成与图集自动整理流程 | P1 | 待调查 | 核验模型/依赖/许可证 |
| ART-REUSE-10 | 选择一个现有素材完成改造小样 | P0 | 待执行 | 输出源图、修改后 PNG、过程说明 |
| ART-REUSE-11 | 选择主角完成多候选视觉方向 | P1 | 待执行 | 仅在现有素材不足时启动原创生成 |
| ART-REUSE-12 | 完成主角攻击/连招和敌人动作方法对比 | P1 | 待执行 | 逐帧 PNG、Sprite Sheet、GIF/视频、源工程 |
| ART-REUSE-13 | 汇总首轮工具、素材和许可结论 | P1 | 待执行 | 更新本文件及资产许可台账 |

状态只在实际执行后更新；网页搜索到项目不等于已安装、运行或验证。

## 9. 首轮验收标准

第一轮完成的目标不是制作完整角色库，而是证明资源优先路线可执行：
- 已检查项目仓库现有资产和历史资源记录；
- 已形成一批 GitHub 资源候选，并按视角、类别和许可初步分类；
- 至少有一项现有资源完成实际复用或改造小样；
- 至少比较一种逐帧工具和一种自动化/骨骼/AI 辅助方法；
- 对 Apple Silicon/Mac mini M2 的工具兼容性如实记录，不凭其他设备的测试结果推断；
- 明确哪些内容确实缺少、哪些可从现有素材改造、哪些仍待核验；
- 有可审阅的 PNG 和 GIF/视频小样、工具/许可记录；
- 不影响 A 线开发，不擅自改变游戏视角和玩法。

## 10. 持续更新记录

### 2026-12-20 — V0.1 建立
- 制作人确认：优先利用现有 GitHub 资源完善游戏美术资产；只有找不到或无法合理改造的内容，才考虑 AI 生成。
- 明确该任务为持续迭代任务，不要求一次性完成。
- 建立资源库、绘图/动画工具、AI 辅助工作流和许可入口候选清单。
- 首轮重点是盘点本仓库已有资源和外部资源记录，再开展 GitHub 资源调查；AI 模型部署不作为第一步。
- 当前未声称任何候选资源已导入游戏或已在本地实测。


## 11. 首轮资源调查结果（2026-12-20）

本节记录首轮只读调查结果。此轮未下载、导入或修改任何美术资产；未声称候选已通过游戏内适配。资源预览、实际画风、帧序和原始许可证仍需进入下一轮逐项核验。

### 11.1 项目仓库现状

检查对象：`ouyangxinwei/ooooGame99` 的 `main` 分支完整 Git tree。

- 检查时 HEAD：`55ed6bddac656626aa8f5bc93e51b67832c87952`。
- Git tree 返回 208 个路径条目（文件与目录合计），未发现 PNG/JPG/JPEG/WebP/GIF/Aseprite/PSD/SVG 等美术媒体文件。
- 目前已有视觉设计资料：
  - `design/04-visual-art/character-art-and-animation-requirements-v0.1.md`：岚、伊芙、维恩、瑟恩的游戏内表现需求；角色重点制作、NPC适度制作；核心动作优先。
  - `design/04-visual-art/character-enemy-boss-concept-brief-v0.1.md`：四位主要角色概念方向、五类敌人行为框架、四章 Boss 主题。
  - `design/04-visual-art/chapter1-environment-art-and-asset-requirements-v0.1.md`：村庄、枯溪森林、旧水道遗迹；精致高清像素风；模块化环境资源。
  - `design/04-visual-art/chapter1-scene-and-map-overall-design-v0.1.md`：第一章场景与地图基线。
  - `production/05-assets-and-tools/asset-and-license-register.md`：确认当前尚无正式纳入发行构建的第三方资产登记项。
- `prototype/index.html` 是单文件 Canvas 灰盒原型，未引用外部图片文件；它不能作为现有正式美术资源库。
- 结论：当前仓库已有较充分的美术需求和方向文件，但尚未形成可直接复用的图片/动画资产集合。

### 11.2 Tiddybub 2d-assets 首轮筛选

资源入口：[Tiddybub/2d-assets](https://github.com/Tiddybub/2d-assets)。

该仓库 README 自述整理 1101 个 CC0 资源包，并按角色、特效、奇幻、自然、地形、UI 等类别组织；每个素材包附有 `SOURCE.md`，列出原始来源和许可。它适合作为大规模索引，不代表所有内容都适合本项目。具体素材仍需检查原始作者页面和文件内许可。

| 候选 | 直接查看 | 目前已知内容 | 对本项目的初步判断 |
|---|---|---|---|
| Kenney Sokoban | [素材目录](https://github.com/Tiddybub/2d-assets/tree/main/characters/sokoban) · [来源与许可](https://github.com/Tiddybub/2d-assets/blob/main/characters/sokoban/SOURCE.md) | CC0-1.0；目录含 Player、Ground、Environment、Crates、Sprite Sheet/XML；来源文件称 216 个文件 | P1 环境/道具与小角色参考。它偏解谜素材，不能把玩家图误当成完整战斗角色动画 |
| Kenney Monster Builder Pack | [素材目录](https://github.com/Tiddybub/2d-assets/tree/main/characters/monster-builder-pack) · [来源与许可](https://github.com/Tiddybub/2d-assets/blob/main/characters/monster-builder-pack/SOURCE.md) | CC0；提供 PNG 零件和 Sprite Sheet/XML；来源文件称 365 个文件 | P1 怪物轮廓/模块化组合研究。尚未证明其视角、风格和动画适合正式敌人 |
| OpenGameArt 16x16 Tiles | [素材目录](https://github.com/Tiddybub/2d-assets/tree/main/fantasy/oga-16x16-tiles) · [来源与许可](https://github.com/Tiddybub/2d-assets/blob/main/fantasy/oga-16x16-tiles/SOURCE.md) | SOURCE 标注 CC0，标签含 top-down、16x16、RPG、tileset | P1 地面/墙体/地形小样候选；需检查像素密度和具体投影 |
| OpenGameArt 2D Overhead Crate Textures | [素材目录](https://github.com/Tiddybub/2d-assets/tree/main/fantasy/oga-2d-overhead-crate-textures) · [来源与许可](https://github.com/Tiddybub/2d-assets/blob/main/fantasy/oga-2d-overhead-crate-textures/SOURCE.md) | SOURCE 标注 CC0，标签含 Top-down；含 4 个箱子图像 | P2 道具参考；需检查它是否属于像素风以及与游戏光照/轮廓是否一致 |
| OpenGameArt 2D RPG Character Walk Spritesheet | [素材目录](https://github.com/Tiddybub/2d-assets/tree/main/fantasy/oga-2d-rpg-character-walk-spritesheet) · [来源与许可](https://github.com/Tiddybub/2d-assets/blob/main/fantasy/oga-2d-rpg-character-walk-spritesheet/SOURCE.md) | SOURCE 标注 CC0，但标签含 Isometric；有 PNG 与 GIF | 暂不作为主角候选。等距视角标签与当前俯视角基线可能冲突，只能先看动作/帧组织方法 |

补充排除判断：
- `characters/oga-game-character` 虽有角色图和动画相关文件，但 SOURCE 标签偏 vector/action/kids，尚无证据证明它符合精致高清像素风俯视角，暂列 Research-Only。
- 不应把 Tiddybub 的 1101 个包整体导入项目；按具体类别和来源逐包筛选。

### 11.3 Kenney 官方素材首轮筛选

入口：[Kenney Assets](https://kenney.nl/assets)。以下具体资源页来自 Kenney 官方站；视角/数量等补充说明参考公开资源目录，正式采用前仍应以下载包内 LICENSE/README 和官方页面为准。

| 资源包 | 官方链接 | 视角/内容线索 | 初步判断 |
|---|---|---|---|
| Micro Roguelike | https://kenney.nl/assets/micro-roguelike | 8x8、1-bit、正交俯视；地牢/地表/生物/物品/UI | P1 适合测试正交俯视资源组织；8x8 单色与项目精致高清像素风差异较大，不建议直接作为正式主视觉 |
| 1-Bit Pack | https://kenney.nl/assets/1-bit-pack | 1000+ 单色素材，包含地块、角色、物件和 UI | P2 适合参考分类、占位或少量构图；整体单色风格不匹配正式主视觉 |
| Roguelike/RPG Pack | https://kenney.nl/assets/roguelike-rpg-pack | 16x16、约 1700 个素材；公开目录标记为 3/4 视角，覆盖地形、城镇、室内、家具、物品和 UI | P1 环境模块/道具参考；若项目实际镜头是严格正交俯视，不应直接混用 |
| Roguelike Characters | https://kenney.nl/assets/roguelike-characters | 约 450 个角色相关图块/组件；公开目录指出以正面角色组件为主，没有完整行走循环和多方向动作 | P2 适合 NPC 外观组件、装备和组合方式研究，不适合作为主角动画整套方案 |
| Tiny Town | https://kenney.nl/assets/tiny-town | 16x16 城镇建筑、屋顶、围栏、树木、道路等；公开目录标记 3/4 视角 | P1 村庄环境构图参考；先确认项目镜头投影，避免不同视角混搭 |

### 11.4 OpenGameArt 俯视角角色与动作候选

OpenGameArt 原站部分页面在当前检索环境中无法直接读取，因此下列候选的动作描述和 CC0 信息先由公开索引页面交叉检索；原站页面、下载包内许可证和作者说明仍需在正式采用前复核。

| 候选 | 原始页面/索引 | 动作内容 | 初步判断 |
|---|---|---|---|
| Simple animated character — daniloMattos | [OpenGameArt 原始条目](https://opengameart.org/content/simple-animated-character) · [公开索引详情](https://getassetpack.com/asset/oga-simple-animated-character) | CC0；俯视角像素角色；每方向 Idle 6 帧、Run 4 帧、Melee Attack 5 帧、Ranged Attack 5 帧（远程攻击仅左右） | **P0 动作样片参考候选**：目前最值得优先下载检查的一套，因其包含待机、移动和攻击；不代表最终主角可直接采用 |
| Hero character sprite sheet — Fry | [OpenGameArt 原始条目](https://opengameart.org/content/hero-character-sprite-sheet) · [公开索引详情](https://getassetpack.com/asset/oga-hero-character-sprite-sheet) | CC0；40x64 俯视角角色；四方向 Idle 与 Walk；无攻击动作 | **P0 移动动画参考候选**：可用来研究方向、步态、帧间节奏；攻击动作需另找或制作 |
| Top down player sprite sheet (Julia) — ArlanTR | [OpenGameArt 原始条目](https://opengameart.org/content/top-down-player-sprite-sheet-julia) · [公开索引详情](https://getassetpack.com/asset/oga-top-down-player-sprite-sheet-julia) | 公开索引标记 CC0、4 方向像素角色；具体动作和帧数尚待下载核实 | P1 对照候选；先核验原始条目许可证和资源包内容 |
| Top Down Adventure Assets — ansimuz | [作者 itch.io 原始页面](https://ansimuz.itch.io/top-down-adventure-assets) | 四方向玩家、10 个 NPC、2 套 Tileset 和音乐；作者页面明确允许个人/商业项目使用和修改，但明确禁止重新分发文件 | **Pending-License / 暂不采用**：公开聚合索引出现 CC0 标记，与作者原始页面的“禁止再分发”条款冲突。未解决前不得作为游戏发行素材使用 |

OpenGameArt 首轮结论：优先研究 daniloMattos 与 Fry 两套动作素材，重点是动作结构和方向/帧组织；不要因 CC0 标签就跳过下载包核验。ansimuz 资源虽然内容丰富，但许可冲突必须先解决。

### 11.5 首轮优先级结论

1. **优先检查 daniloMattos 的 Simple animated character**：最接近“同一个角色拥有待机、跑步和攻击动作”的样片需求。
2. **同时检查 Fry 的 Hero character sprite sheet**：作为四方向待机/行走动画的对照基准。
3. **环境方面先检查 Kenney Sokoban、16x16 Tiles 和 overhead crate**：它们能帮助测试俯视角环境素材的拆分、图层和道具组织；不代表最终美术风格已经确定。
4. **怪物方面检查 Kenney Monster Builder Pack**：用于评估零件组合能否降低普通敌人候选制作成本；不要预设它可直接做 Boss。
5. **Kenney 的 3/4 视角 Roguelike/RPG、Tiny Town 与正交俯视 Micro Roguelike 必须分开评估**，不把不同投影混在同一张地图。
6. **暂不下载/采用 ansimuz Top Down Adventure Assets**，直到许可冲突澄清。
7. **不启动 AI 模型部署**。先把现成资源的视觉和动作质量看清楚，再决定哪些缺口值得补。

### 11.6 下一轮具体动作

- 下载并查看 daniloMattos、Fry 两套候选，记录实际尺寸、方向、帧数、帧序、透明通道和许可文件。
- 查看 Kenney Sokoban 与 Monster Builder Pack 的 Preview/Sprite Sheet，评估风格、投影、组件可编辑性。
- 从 Kenney 官方页下载 Micro Roguelike、Roguelike/RPG Pack、Roguelike Characters 的预览或资源包，只做对比，不立即导入。
- 为第一章村庄、枯溪森林、旧水道遗迹分别建立“可复用/可改造/缺失”资源表。
- 与现有游戏画面/镜头对照后，才确定第一份素材改造小样。

### 2026-12-20 — 首轮仓库与资源调查
- 完成项目仓库文件树和现有资产台账检查：未发现正式图片/动画资产。
- 完成 Tiddybub 2d-assets、Kenney 和 OpenGameArt 的第一轮检索与分类。
- 已形成俯视角角色动作、环境道具、怪物组件候选清单。
- 发现 ansimuz Top Down Adventure Assets 的许可信息冲突，已标记暂缓。
- 本轮为只读研究，没有下载、导入或修改美术资产；下一步是实际查看候选 PNG/Sprite Sheet 和包内许可证。
