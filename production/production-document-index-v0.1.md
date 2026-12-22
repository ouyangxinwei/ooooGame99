# Production 权威文档关系索引

> 本文件是 `production/` 的导航和职责索引。它说明文档负责什么、哪些文件是规则来源、哪些文件只是计划/记录/执行证据；不取代专项文档，也不代表任务已经验收。

## 1. 使用规则

1. 一个主题尽量只有一个完整规则维护点，其他文档说明项目应用、阶段安排或引用关系。
2. 路线图、任务拆解、work-order 是不同层次：路线图说明阶段顺序，任务拆解说明交付工作，work-order 保存执行和验收证据。
3. 计划不等于完成；代码提交不等于测试通过；测试通过也不自动等于制作人验收。
4. 历史审查和同步登记册保留决策过程，不改写成当前规则。
5. 仓库外通用资料（如 PersonalSkills）仅作参考，不作为执行依据；项目强制条款以 `AGENTS.md` 及本仓库权威文档为准；游戏设计规则以 `design/` 对应权威文档为准。

## 2. 项目协作与制作机制

| 主题 | 权威文件 | 维护边界 |
|---|---|---|
| 项目角色与职责映射 | [AI 开发团队组织结构](00-governance/ai-development-team-organization-v0.1.md) | 仅维护本项目制作人、参谋、路线与专业角色配置。 |
| 设计协作默认流程 | [设计协作 V0.2](00-governance/designer-ai-collaboration-workflow-v0.2.md) | 当前唯一默认流程；V0.1 保留未被覆盖的基础规则。 |
| 设计协作基础规则 | [设计协作 V0.1](00-governance/designer-ai-collaboration-workflow-v0.1.md) | 角色边界、状态标记、范围控制等基础规则；与推进节奏冲突时以 V0.2 为准。 |
| A/B 双轨项目适配 | [双轨推进机制](00-governance/two-track-progress-and-advance-preparation-v0.1.md) | 只维护 A/B 关系与协调原则；不维护当前阶段或 PREP 状态。 |
| PREP 工作包内容与优先级 | [PREP 工作包](00-governance/parallel-preparation-work-packages-v0.1.md) | 唯一维护 PREP 定义、依赖、优先级、批次和状态的文件。 |
| 当前章节制作范围 | [第一章当前唯一重点制作规则](00-governance/chapter-1-first-priority-policy-v0.1.md) | 第一章是当前唯一实际内容制作重点；第二至第四章暂缓实际内容开发，规定重新启动条件。 |
| 许愿池收集与转化流程 | [许愿池流程](00-governance/wish-pool-workflow-v0.1.md) | 想法快速收集、集中整理、状态管理及转为正式设计/任务的唯一流程。 |
| 许愿池记录 | [许愿池](00-governance/wish-pool.md) | 单一持续追加记录文件；记录不等于批准或排期。 |
| 连续任务的拆分与衔接 | [持续开发任务体系](00-governance/持续开发任务体系与自动衔接规范.md)、[持续执行提示词](00-governance/开发人员持续执行提示词.md) | 说明怎样连续推进任务；不改变设计批准和任务单流程。 |
| AI 开发体系（提案） | [AI 开发体系](07-ai-development-system/README.md) | 无人值守与任务调度方案，尚未采用；不覆盖当前协作规则。 |
| B 线派发执行边界 | [B 线 PREP 派发指南](00-governance/parallel-preparation-ai-dispatch-guide-v0.1.md) | 只说明如何派发、执行和交付，不复制 PREP 状态表。 |

## 3. 总体路线与制作计划

| 主题 | 权威文件 | 维护边界 |
|---|---|---|
| 当前总体开发阶段与里程碑 | [Master Development Roadmap](01-roadmap/master-development-roadmap-v0.1.md) | 当前总体路线与阶段顺序。 |
| 四章工作包与依赖 | [四章制作任务拆解](01-roadmap/four-chapter-production-task-breakdown-v0.1.md) | 章节/阶段具体工作拆解，不替代总体路线。 |
| 开发方法与成熟度 | [开发推进方法与成熟度标准](01-roadmap/development-approach-and-maturity-standard-v0.1.md) | 说明阶段成熟度和垂直切片方法。 |
| 历史设计—开发同步计划 | [设计与开发同步计划](01-roadmap/next-phase-design-and-development-sync-plan-v0.1.md) | 保留模块01–14设计推进与早期交接背景；当前阶段以总路线图为准。 |
| 最小灰盒原型计划 | [最小灰盒原型计划](01-roadmap/minimum-greybox-prototype-plan-v0.1.md) | 原型范围和验证目标。 |
| 浏览器高品质视觉目标与单画面最小原型 | [浏览器视觉目标 V0.1](01-roadmap/browser-visual-quality-target-and-minimal-scene-prototype-v0.1.md) | 记录本机浏览器的高品质 2D/2.5D 表现目标与单画面战斗原型构想；不改变当前美术基线或 MPG 顺序。 |

## 4. 专项制作准备

| 主题 | 文件 | 维护边界 |
|---|---|---|
| 首个组件验证 | [Developer A 组件验证任务](02-production-plans/developer-a-first-component-validation-task-v0.1.md) | 具体组件任务说明。 |
| 素材来源与自主制作准备 | [素材来源与自制计划](02-production-plans/asset-sourcing-and-self-production-plan-v0.1.md) | 素材策略，不代替资产许可登记。 |
| 角色、敌人、Boss 制作准备 | [角色敌人 Boss 准备](02-production-plans/character-enemy-boss-design-preparation-v0.1.md) | 制作准备，不取代 design/ 中的设定与战斗规则。 |
| 美术资产准备路线与候选生产决策 | [美术资产准备路线](02-production-plans/visual-asset-preparation-roadmap-v0.1.md)、[美术资产总表](02-production-plans/visual-asset-master-register-and-production-decisions-v0.1.md) | 维护资产准备阶段、候选来源、许可线索、验证门槛和生产方式；候选未实物核验前不得标记为已采用。 |
| 四位主要角色美术制作任务 | [四位主角美术制作任务书](02-production-plans/four-protagonists-character-art-production-brief-v0.1.md) | 将已批准人物基线转化为角色动作任务、复用边界和验收要求；不替代角色叙事/概念权威文档。 |
| 第一章场景美术分解 | [第一章场景美术分解](02-production-plans/chapter1-scene-art-breakdown-v0.1.md) | 将已批准地图与环境需求拆分为区域资产组、优先级、状态映射和场景验收要求；不锁定技术规格。 |
| UI、特效与道具美术制作任务 | [UI、特效与道具美术制作任务书](02-production-plans/ui-vfx-props-art-production-brief-v0.1.md) | 将既有 UI、VFX、世界道具和物品图标需求转化为制作任务、语义边界、依赖和验收要求；不新增系统或锁定技术规格。 |
| 项目原创视觉资产专项设计 | [项目原创视觉资产专项设计](02-production-plans/original-visual-assets-special-design-v0.1.md) | 明确 Sourceflow 三能力、节点主体/状态、旧水道设施与局部恢复反馈的项目专属视觉语义和验收边界；不新增玩法/剧情，不锁定技术规格。 |
| 美术生产执行计划与验收标准 | [美术生产执行计划与验收标准](02-production-plans/visual-asset-production-execution-and-acceptance-plan-v0.1.md) | 汇总 C1–C4 的生产顺序、批次依赖、交付物、G1–G7 验收门槛、许可/版本证据和任务状态管理；不授权实际素材操作，不锁定技术规格。 |
| 美术候选资产小批量验证方案 | [美术候选资产小批量验证方案](02-production-plans/visual-asset-candidate-validation-protocol-v0.1.md) | 制定阶段 B 的小批次候选顺序、来源与许可核验、结构/视觉检查清单和采用决策门槛；实际素材操作尚未启动，须在用户明确授权范围内执行。 |

## 5. 进度与决策记录

| 文件 | 维护边界 |
|---|---|
| [整体设计基线审查](03-progress-records/overall-design-baseline-review-v0.1.md) | 一次性审查结论与待处理事项的历史记录；设计规则以 design/ 为准。 |
| [原 newDesign 设计决策记录](03-progress-records/new-design-decision-log.md) | 目录合并前的决策历史，不再追加。 |
| [设计—开发同步登记册](03-progress-records/design-development-sync-register-v0.1.md) | 维护具体设计/技术影响、验证需求和交接证据；不维护 A/B 或 PREP 状态表。 |

## 6. 迁移记录

| 文件 | 维护边界 |
|---|---|
| [独立仓库路径提升清单](04-migration/standalone-path-uplift-checklist-v0.1.md) | 已完成迁移及尚待验证事项。 |
| [迁移前就绪度审计（历史快照）](90-archive/04-migration/standalone-migration-readiness-audit-v0.1.md) | 仅用于追溯迁移前状态，不作为当前结构说明。 |

## 7. 素材、工具与工程学习

- [资产与许可登记表](05-assets-and-tools/asset-and-license-register.md)：具体资产来源、许可和使用状态。
- [第三方参考隔离规范](05-assets-and-tools/third-party-reference-isolation-policy-v0.1.md)：第三方资料与原创项目的边界。
- [工具与素材制作流程](05-assets-and-tools/toolchain-and-asset-production-workflow-v0.1.md)：工具候选和制作流程。
- [工程目录说明与决策记录](06-engineering/README.md)：当前生效的工程规范版本、规范版本管理规则和技术决策记录（D-001 起）。
- [工程规范](06-engineering/software-development-standard-v0.1.md)：`game/`、`tests/` 与部署流程的强制工程条款。
- [软件工程学习路线](06-engineering/software-engineering-learning-track-v0.1.md)：本项目工程学习与原则背景（非强制）；已写进工程规范的条款以工程规范为准；PersonalSkills 仅作参考。
- [引擎环境暂缓的预研与分阶段开发路线](06-engineering/engine-independent-development-roadmap-v0.1.md)：记录当前不安装完整游戏引擎、先积累引擎无关规则与伪代码、未来再完成正式引擎集成的预留路线；不代表已确定引擎或启动实施。
- [解谜机制研究与多引擎技术积累规划](06-engineering/puzzle-mechanics-cross-engine-study-plan-v0.1.md)：维护通用解谜机制分类、研究卡模板、Godot/Unity/Unreal 对照方法、阶段性交付与成熟度标准；仅为研究规划，不决定正式引擎、不启动实际开发。
- [解谜机制研究资料库](06-engineering/puzzle-study/README.md)：S0 机制目录、统一研究卡模板和候选清单入口；C01 V0.2 规格已确认，引擎无关参考模型 18 项测试已在 Node.js v22.16.0 下通过。
- [C01 压力板触发石门机制研究卡 V0.2](06-engineering/puzzle-study/mechanisms/C01-pressure-plate-stone-gate-study-card-v0.2.md)：S1 首个原创抽象机制规格，含状态转换表、伪代码、18 项待执行测试及通过标准；不属于正式游戏玩法或引擎实现。
- [C01 可执行参考模型与 S2 验证准备](06-engineering/puzzle-study/C01-executable-reference-harness-v0.1.md)：记录引擎无关参考模型、18 项 Node 测试结果和引擎适配前的边界；不代表已选择正式引擎。
- [模块规格：角色构筑与物品](06-engineering/module-specs/规格-角色构筑与物品.md)、[道具、技能、商店与声音](06-engineering/module-specs/规格-道具技能商店与声音.md)：已实现模块的接口和替换方法。
- [工程提案目录](06-engineering/foundation-proposals/README.md)：底座、扩展和工具设想，非强制。
- [共用系统能力索引](06-engineering/system-capability-index.md)：已实现共用系统的能力、成熟度、代码/测试入口、验证范围、数据扩展点和第一章能力缺口；地图开发前复用检查的首要入口。
- [共用系统复用登记册与影响范围分析规范](06-engineering/reusable-system-registry-and-impact-analysis-v0.1.md)：工程协作中共用系统能力登记、地图差异边界、AI 按需读取、变更影响分析和分级回归测试的权威规则；不要求每次开发遍历全部历史地图。

## 8. 历史参考

以下文件已不再作为当前执行依据，仅保留追溯价值：

- [早期阶段优先级](90-archive/next-phase-priorities-v0.1.md)：当前执行顺序以 master 路线图和最新任务状态为准。
- [原 newDesign 归档](90-archive/new-design/README.md)：旧说明、旧现状分析和待移出仓库的机制研究。
- [早期制作路线图](90-archive/production-roadmap-v0.1.md)：历史路线构想，不覆盖当前总体路线。

## 9. work-orders 任务体系

- [任务中心 README](work-orders/README.md)：唯一任务队列、全局编号和状态摘要。
- [任务卡归档](work-orders/archive/README.md)：已结束的任务和最终结果。
- [任务协作规则](work-orders/collaboration-rules.md)：编号、交接、并行和验收。
- [开发任务链](work-orders/development-task-chain.md)：系统扩展任务的顺序和任务卡；状态以任务中心为准。
- [任务模板](work-orders/TASK-TEMPLATE.md)：本项目专用任务模板。
- 全局任务编号与下一个可用编号以 [任务中心 README](work-orders/README.md) 为准；[0096 单画面高品质网页视觉与基础战斗最小原型](work-orders/archive/0096-chapter1-single-screen-high-quality-web-visual-combat-slice.md) 已确认沿用精致高清像素风，现有能力复用审查完成，该实验已于 2026-12-22 关闭。
- 早期任务中的旧仓库路径和旧提交链接属于历史上下文；当前操作使用 `ooooGame99` 仓库根目录相对路径。

## 10. 冲突判断顺序

整体优先级以 `AGENTS.md` §2 为准（制作人最新决定 → 本仓库当前生效的权威文档 → AGENTS → 其他记录）。在本仓库权威文档之间按主题判断：

1. 本项目协作配置：`00-governance/` 对应文件。
2. 工程开发规则：`06-engineering/README.md` 列出的当前工程规范。
3. 当前章节内容制作范围：第一章当前唯一重点规则；总体阶段与长期路线：master 路线图；具体工作拆解以四章任务拆解为准，并服从当前范围规则。
4. 专项游戏设计：`design/` 对应权威文档。
5. PREP 内容、优先级与状态：PREP 工作包文件。
6. 具体任务执行和验收：对应 work-order 最新证据。
7. 许愿池：只作为未批准想法的收集入口，按许愿池流程整理；不自动改变设计、路线图或任务状态。
8. 历史计划和审查：用于追溯，不自动覆盖当前状态。

PersonalSkills 等仓库外资料仅作参考，不参与冲突判断。

## 11. 维护要求

新增或移动文档时同步更新本索引和 README，并检查仓库内 Markdown 相对链接。归档文件不删除；任务编号、A/B 优先级、PREP 安排和已批准游戏设计不因目录整理而改变。
