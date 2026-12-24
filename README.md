# 《沉寂之境》项目入口

这是《沉寂之境》（Sad Saga）的原创游戏项目仓库，集中维护本作的设计、制作管理、原型与研究资料。

- **项目性质**：独立原创动作冒险游戏，不是任何既有游戏系列的续作、复刻或换皮作品。
- **当前阶段**：第一章主线 A01–A06 已在 `game/` 实现，可以从头玩到章节结束（[在线试玩](https://ouyangxinwei.github.io/ooooGame99/)）。五轮集中开发已于 2026-12-22 完成；新功能开发平时暂停，等制作人恢复。
- **重要区分**：旧原型包含四章事件占位和部分真实交互，但不代表四章玩法均已实现，也不代表它具备可扩展的正式场景架构。当前完成目标以真实可运行、可操作的主线内容为准。
- **技术方向**：当前原型使用轻量 Web 技术进行概念验证，正式游戏引擎尚未确定。

## 从这里开始

| 想了解什么 | 入口 |
|---|---|
| 每一步怎么做、用什么提示词 | [使用流程手册](使用流程手册.md) |
| 当前制作重点与许愿池 | [第一章当前唯一重点制作规则](production/00-governance/chapter-1-first-priority-policy-v0.1.md) · [许愿池](wishPoolGame/README.md) |
| 设计基线、故事、玩法与关卡 | [Design 文档入口](design/README.md) |
| 未批准的设计提案 | [设计提案区](proposals/README.md) |
| 设计主题的权威文件及相互关系 | [权威设计文档关系索引](design/00-overview/authoritative-design-document-index-v0.1.md) |
| 设计、开发、审核怎样协作 | [协作总规范](production/00-governance/collaboration-standard-v0.1.md) |
| 开发路线、制作计划、工程与资源管理 | [Production 文档入口](production/README.md) |
| Production 文档职责和权威来源 | [Production 权威文档关系索引](production/production-document-index-v0.1.md) |
| 通用技术、架构与工程主题 | [通用事项库](todoCommon/README.md) |
| 任务队列、执行记录和验收状态 | [Work Orders 任务中心](production/work-orders/README.md) |
| 设计有、游戏还没有的内容 | [第一章差异清单](production/03-progress-records/design-development-sync-register-v0.1.md) |
| 早期灰盒原型（只读参考） | [打开原型](prototype/index.html) · [原型运行与试玩说明](prototype/README.md) |
| 画面风格与视觉要求 | [统一视觉风格规范](design/04-visual-art/game-visual-style-standard-v0.1.md) |
| 图片规格与 AI 生图提示词 | [图片素材目录](production/05-assets-and-tools/art-asset-catalog-v0.1.md) |
| 研究与工具调查 | [PREP-04 工具链初步调查](research/prep-04-toolchain-initial-research-2026-12-19.md) |
| 假设迁移到其他游戏引擎 | [Godot 迁移研究](gameGodot/README.md) · [Unity 迁移研究](gameUnity/README.md) · [Unreal Engine 迁移研究](gameUnrealEngine/README.md) |
| 项目级 AI 开发边界 | [AGENTS.md](AGENTS.md) |
| 共用系统复用与按需检索 | [共用系统复用登记册与影响范围分析规范](production/06-engineering/reusable-system-registry-and-impact-analysis-v0.1.md) |
| 解谜机制与多引擎研究 | [解谜机制研究与多引擎技术积累规划](production/06-engineering/puzzle-mechanics-cross-engine-study-plan-v0.1.md) |

## 想法、提案和事项放在哪里

这张表和下面的流程是唯一的一份，其他文件只链接到这里。

**`design/` 是最新的设计书，游戏按它制作。`wishPoolGame/` 和 `todoCommon/` 是拓展，不算设计书；做不做由制作人决定。**

| 内容 | 放在哪里 | 性质 | 能不能作为开发依据 |
|---|---|---|---|
| 尚未实现的本游戏玩法、系统与体验事项 | [许愿池](wishPoolGame/README.md) `wishPoolGame/` | 拓展 | 不能 |
| 准备近期讨论、还没批准的玩法设计 | [设计提案区](proposals/README.md) `proposals/` | 未批准的草案 | 不能 |
| 尚未实施、可能跨项目复用的技术、架构、工程方法与工具事项 | [通用待办库](todoCommon/README.md) `todoCommon/` | 拓展 | 不能 |
| 已经批准的正式设计 | [正式设计](design/README.md) `design/` | **设计书** | 能 |
| 已经同意要做的任务 | [任务中心](production/work-orders/README.md) `production/work-orders/` | 任务记录 | 能 |

### 拓展的内容怎样变成游戏

1. **制作人决定做哪一项。** 没有决定的留在原处，不写进设计，也不开发。
2. **先融合进设计书。** 写草案给制作人看，同意后写进 `design/` 对应的文件，和现有设计对齐。只涉及工具或代码、不改变游戏的事项，写进 `production/06-engineering/` 的工程规范。
3. **按设计书开发。** 在任务中心建任务卡，然后开发、测试和审核。
4. **标注完成。** 把拓展里的状态改成“已实现”；只做了一部分就写“部分实现”，列出做完的和没做的。写上任务编号、设计位置和游戏版本。原来的文件夹保留。

第 4 步和开发一起提交，没有标注就不算做完。以后规则有变化，只改设计书，不再改拓展里的旧草案。

## 当前进展

- 四章 L1 主线骨架和主要设计基线已建立；各主题的当前有效设计以 Design 权威索引指向的专项文档为准。
- 正式游戏在 `game/`：第一章 A01–A06 主线、可选探索、战斗、装备、升级、道具、技能、存档、地图、菜单、章节 Boss、键盘、触屏和手柄操作都有第一版。A04、A05 是程序画的临时画面，Boss 用程序画的图形代替。
- 早期原型在 `prototype/`，只读，不再追加功能。
- **当前内容制作范围：** 已经做完、正在做和等待启动的内容，只看[任务中心](production/work-orders/README.md)。详细规则见 [第一章当前唯一重点制作规则](production/00-governance/chapter-1-first-priority-policy-v0.1.md)。
- 地图/区域开发遵循“先复用、后扩展”：先检查已实现系统，优先通过配置和数据复用；只有存在真实能力缺口时才新增代码。详细规则见 [开发推进方法与成熟度规范 §6.1](production/01-roadmap/development-approach-and-maturity-standard-v0.1.md)。
- AI 开发按需读取系统索引和相关地图，不默认遍历全部历史地图；系统变更按影响范围检查和回归。详见 [共用系统复用登记册与影响范围分析规范](production/06-engineering/reusable-system-registry-and-impact-analysis-v0.1.md)。
- 旧版四项灰盒门禁记录保留为历史验证参考，不再定义 A 线的唯一完成目标。
- 本游戏尚未实现的玩法、系统和体验事项先按 [许愿池流程](wishPoolGame/workflow-v0.1.md) 快速收集，集中整理后再决定是否转为设计或任务。
- 已记录浏览器本机高品质 2D/2.5D 表现目标及中央小画面战斗原型构想；0096 已确认沿用精致高清像素风，该实验已于 2026-12-22 关闭，正式画面见 `game/`。

## Git 提交规则

**本仓库默认且持续采用单主线工作方式：所有日常修改、开发任务和文档更新，均直接在 main 分支上完成并提交。**

- 默认只保留并使用 main；不得因单个功能、修复、文档任务或 AI 协作而自行创建功能分支、临时分支或并行开发分支。
- 不默认采用 Pull Request / 分支合并工作流；修改前先检查 main 的最新状态，完成必要验证后直接提交到 main。
- 只有制作人明确提出需要多版本并行开发时，才允许改变这一规则。
- 启用多版本或多分支模式前，必须先由制作人明确确认，并由制作人要求更新本文件中的本节，写清新的分支策略、适用范围及恢复默认规则。在本文件完成更新前，单主线规则仍然有效。
- AI 助手、自动化工具和协作者不得自行推断“任务较大”“需要隔离”或“行业惯例”足以构成创建分支的授权。
- 临时分支中的内容确认已进入 main 且不再需要后，应及时删除；不得把临时分支当作长期事实来源。

本节是仓库 Git 工作方式的最高优先级入口规则。AGENTS.md 和其他项目文档中的 Git 操作要求必须与本节保持一致。

## 维护约定

1. **Design** 决定做什么，维护游戏设计基线，未批准的内容不放在这里；**Production** 管理怎么做和做到哪里，维护制作规则、路线、计划、工程规范、进度和任务证据；除下面的 `wishPoolGame/`、`proposals/`、`todoCommon/` 外，不另建平行的设计或规划目录；**Prototype** 保存用于概念验证的可运行原型；**Research** 保存研究资料；`wishPoolGame/`、`proposals/` 和 `todoCommon/` 分别存放本游戏未实现事项、未批准的设计提案，以及跨项目通用未实现事项，分工见上面的《想法、提案和事项放在哪里》。
2. 涉及具体规则时，优先查阅对应目录的权威文档索引，不以根目录 README 的摘要替代专项设计。
3. 任务执行和验收状态以对应 Work Order 的最新记录为准。计划、代码提交、测试通过和制作人验收是不同状态。
4. 历史资料用于追溯，不自动覆盖当前有效基线；第三方作品研究与原创项目内容保持隔离。
5. 当前目录结构和维护边界以各子目录 README 及权威索引为准。新增或移动文件时同步更新相关索引与链接。
6. 任务按[协作总规范](production/00-governance/collaboration-standard-v0.1.md)执行；改变游戏规则前先经制作人同意并更新 `design/`；集中开发期间按该规范第 12 节执行。

---

本 README 只承担项目总入口和当前状态摘要，不再重复罗列全部设计与制作文件。
