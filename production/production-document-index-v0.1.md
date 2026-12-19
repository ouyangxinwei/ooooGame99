# Production 权威文档关系索引 V0.1

> 本文件是 `production/` 制作管理资料的导航与职责索引，用于说明每份文档负责什么、哪些文档是规则来源、哪些文档只是计划/记录/执行证据。
>
> **本索引不取代任何专项文档，不自行批准新的制作决定，也不代表索引中提到的任务已经验收。** 具体规则、当前状态和执行证据仍以对应权威文件及其最新记录为准。

## 1. 使用规则

1. **先按主题查找权威文件。** 不要仅因为某个规则在其他文件中出现，就在那里再次维护完整定义。
2. **一个主题尽量只有一个完整规则维护点。** 其他文档可以说明应用方式、阶段安排或引用关系。
3. **路线图、任务拆解、任务记录不是同一种文件。** 路线图说明阶段与顺序；任务拆解说明交付工作；work-order 记录具体任务的执行和验收证据。
4. **计划不等于完成，代码提交不等于测试通过，测试通过也不自动等于制作人验收。** 以任务记录中的证据和明确验收状态为准。
5. **阶段审查与同步登记册保留决策过程。** 不要把历史记录改写成当前规则，也不要为了去重删除可追溯的过程证据。
6. **通用协作规范以上游 PersonalSkills 为准。** 本目录只维护《沉寂之境》的角色配置、项目适配、项目专用工作包和执行要求。
7. **发生冲突时先判断文件职责和时间。** 先看是否是“总则与专项细则”“计划与实际记录”或“旧版与新版”；不能只按文件名或版本号判断。

## 2. 项目协作与推进机制

| 主题 | 权威文件 | 相关文件 | 维护边界 |
|---|---|---|---|
| 跨项目人机协作、通用任务流程、审查与交接 | [PersonalSkills：AI 项目协作规范 V1.0](https://github.com/ouyangxinwei/PersonalSkills/blob/main/projectCollaboration/ai-project-collaboration-standard-v1.0.md) | [通用工作任务模板](https://github.com/ouyangxinwei/PersonalSkills/blob/main/projectCollaboration/templates/WORK-ORDER-TEMPLATE.md) | 上游通用规范；本项目不复制维护。 |
| 本项目角色配置与职责映射 | [ai-development-team-organization-v0.1.md](ai-development-team-organization-v0.1.md) | 双轨推进机制、B 线派发指南 | 只维护《沉寂之境》的制作人、参谋、A/B 路线和专业角色配置。 |
| 本项目 A/B 双轨推进机制及非阻塞应用 | [two-track-progress-and-advance-preparation-v0.1.md](two-track-progress-and-advance-preparation-v0.1.md) | 总体路线图、PREP 工作包、派发指南 | 维护本项目如何应用双轨机制；通用原则仍以上游 PersonalSkills 为准。 |
| 制作人—AI 批量设计、集中审批与跨主题延续 | [designer-ai-collaboration-workflow-v0.2.md](designer-ai-collaboration-workflow-v0.2.md) | [V0.1 基础规则](designer-ai-collaboration-workflow-v0.1.md)、设计—开发同步登记册 | V0.2 是当前唯一默认设计协作流程；V0.1 保留角色边界、状态标记、范围控制等未被覆盖的基础规则，不再单独作为默认推进流程。 |
| PREP 工作包内容、优先级、依赖与交付 | [parallel-preparation-work-packages-v0.1.md](parallel-preparation-work-packages-v0.1.md) | 双轨推进机制、B 线派发指南 | 只维护 PREP 工作包本身及其项目状态，不重复定义通用派发方法。 |
| B 线 AI 开发者派发边界与必读资料 | [parallel-preparation-ai-dispatch-guide-v0.1.md](parallel-preparation-ai-dispatch-guide-v0.1.md) | PREP 工作包、角色组织结构、work-orders | 负责如何派发和执行具体 B 线工作；工作包内容和优先级以 PREP 文件为准。 |
| 设计与开发的阶段同步过程 | [next-phase-design-and-development-sync-plan-v0.1.md](next-phase-design-and-development-sync-plan-v0.1.md) | [design-development-sync-register-v0.1.md](design-development-sync-register-v0.1.md)、总体路线图 | 同步计划负责当前阶段的同步安排；登记册保留持续发生的同步记录和决策轨迹。 |

## 3. 总体开发路线与阶段计划

| 主题 | 权威文件 | 相关文件 | 维护边界 |
|---|---|---|---|
| 当前总体开发阶段、里程碑、A/B 路线与阶段顺序 | [master-development-roadmap-v0.1.md](master-development-roadmap-v0.1.md) | 四章制作任务拆解、开发成熟度标准、work-orders | 当前总体路线图；不重复列出所有任务的详细验收步骤。 |
| 四章制作工作包、章节任务、依赖与交付验收 | [four-chapter-production-task-breakdown-v0.1.md](four-chapter-production-task-breakdown-v0.1.md) | 总体路线图、灰盒原型计划、work-orders | 负责章节和阶段的具体工作拆解；总体阶段优先顺序以上位路线图为准。 |
| 游戏开发方法、阶段成熟度与垂直切片推进原则 | [development-approach-and-maturity-standard-v0.1.md](development-approach-and-maturity-standard-v0.1.md) | 总体路线图、灰盒原型计划、软件工程学习路线 | 负责开发方法和成熟度判断，不替代当前计划或任务验收记录。 |
| 最小灰盒原型的范围、技术边界与验证目标 | [minimum-greybox-prototype-plan-v0.1.md](minimum-greybox-prototype-plan-v0.1.md) | Developer A 首个组件验证任务、四章任务拆解 | 负责原型计划和验证范围；具体组件任务以对应 work-order 为准。 |
| 首个组件的具体验证任务与交付 | [developer-a-first-component-validation-task-v0.1.md](developer-a-first-component-validation-task-v0.1.md) | 灰盒原型计划、work-orders 任务模板 | 是具体开发任务说明，不是全局原型规范；完成状态应以实际执行证据为准。 |
| 当前阶段优先级的历史决策参考 | [next-phase-priorities-v0.1.md](next-phase-priorities-v0.1.md) | 当前总体路线图、设计—开发同步计划 | 历史优先级参考；当前执行顺序以 master 路线图和最新任务状态为准。 |
| 早期总体制作路线构想 | [production-roadmap-v0.1.md](production-roadmap-v0.1.md) | 当前总体路线图 | 已明确标记为历史草案；仅用于追溯早期流程构想，不作为当前阶段、A/B 优先级或工时安排依据。 |

## 4. 设计基线与阶段记录

| 主题 | 权威文件 | 相关文件 | 维护边界 |
|---|---|---|---|
| 一次性整体设计基线审查结论 | [overall-design-baseline-review-v0.1.md](overall-design-baseline-review-v0.1.md) | design/ 下各专项权威文档、同步登记册 | 审查结论和待处理事项的历史快照；具体设计规则仍以 design/ 对应权威文档为准。 |
| 设计—开发同步历史、讨论结论与决策轨迹 | [design-development-sync-register-v0.1.md](design-development-sync-register-v0.1.md) | 同步计划、work-orders、design/ 专项文档 | 持续累计的记录，不作为所有专项设计规则的重复定义来源。 |

## 5. 素材、资产、工具与许可

| 主题 | 权威文件 | 相关文件 | 维护边界 |
|---|---|---|---|
| 素材来源评估、采购/获取与自制策略 | [asset-sourcing-and-self-production-plan-v0.1.md](asset-sourcing-and-self-production-plan-v0.1.md) | 资产与许可登记表、工具链流程、第三方参考隔离规范 | 负责素材策略和来源选择，不代替具体资产的许可证记录。 |
| 已选用或评估资产的来源、许可和使用记录 | [asset-and-license-register.md](asset-and-license-register.md) | 素材来源计划、第三方参考隔离规范 | 负责具体资产登记和可追溯信息；不要在策略文件中复制完整登记表。 |
| 第三方素材、参考资料与原创内容的隔离边界 | [third-party-reference-isolation-policy-v0.1.md](third-party-reference-isolation-policy-v0.1.md) | 素材来源计划、资产与许可登记表 | 负责使用边界和隔离原则；具体授权信息由资产登记表记录。 |
| 工具链选择、资产制作流程与工具间协作 | [toolchain-and-asset-production-workflow-v0.1.md](toolchain-and-asset-production-workflow-v0.1.md) | 素材来源计划、资产登记表、角色敌人 Boss 准备 | 负责生产工具与制作流程，不重复定义素材许可政策。 |
| 角色、敌人、Boss 进入制作前的准备范围 | [character-enemy-boss-design-preparation-v0.1.md](character-enemy-boss-design-preparation-v0.1.md) | design/ 角色/敌人/Boss 设计、工具链与资产流程 | 负责制作准备和资产需求，不取代 design/ 中的角色设定或战斗规则。 |

## 6. 工程学习与独立迁移资料

| 主题 | 文档 | 维护边界 |
|---|---|---|
| 本项目的软件工程实践与学习路线 | [software-engineering-learning-track-v0.1.md](software-engineering-learning-track-v0.1.md) | 项目内的工程学习路线；跨项目通用方法引用 PersonalSkills，不复制其规范。 |
| 独立迁移前的准备度审计 | [standalone-migration-readiness-audit-v0.1.md](standalone-migration-readiness-audit-v0.1.md) | 迁移阶段审计记录，主要用于追溯迁移前检查，不作为当前仓库结构说明。 |
| 独立路径提升与迁移操作清单 | [standalone-path-uplift-checklist-v0.1.md](standalone-path-uplift-checklist-v0.1.md) | 迁移记录与后续复核清单；保留迁移前路径样例，当前状态以第 9 节为准。 |

## 7. work-orders：任务索引、执行记录与模板

### 7.1 权威关系

| 主题 | 权威文件 | 维护边界 |
|---|---|---|
| 当前任务队列、全局编号、任务关系与状态摘要 | [work-orders/README.md](work-orders/README.md) | 任务系统的唯一总索引；新增任务前先检查编号和依赖。 |
| 项目专用任务模板 | [work-orders/TASK-TEMPLATE.md](work-orders/TASK-TEMPLATE.md) | 在 PersonalSkills 通用模板基础上增加本项目需要的字段；不反向定义跨项目强制字段。 |
| 单个任务的目标、范围、执行过程、交付和验收证据 | 对应编号的 work-order 文件 | 每个任务保留自己的执行证据；README 负责汇总导航，不复制完整任务记录。 |

### 7.2 现有任务记录

任务编号全局唯一、永久保留；任务文件是执行历史和交付证据，不因任务完成、路线变化或负责人变化而删除或重新编号。早期任务中保留的 `original-game/` 路径及旧仓库提交链接已在对应任务中标注为历史上下文；当前操作和新任务引用使用 `ooooGame99` 仓库根目录相对路径，不机械改写旧证据。

- **第一段基础交互与垂直切片：**
  - [0001 场景内交互提示组件](work-orders/0001-scene-interaction-prompt.md)
  - [0002 基础敌人与玩家普通攻击](work-orders/0002-basic-enemy-and-player-attack.md)
  - [0003 森林道路机关与通路状态](work-orders/0003-forest-road-gate-mechanism.md)
  - [0004 第一段三地区域连通流程](work-orders/0004-first-playable-three-area-route.md)
  - [0005 局部感知线索与节点恢复条件](work-orders/0005-local-perception-and-node-restoration.md)
  - [0006 第一段垂直切片路线扩展与收尾](work-orders/0006-first-slice-route-expansion-and-wrap-up.md)
- **四章 L1 主线骨架与灰盒贯通：**
  - [0007 四章 L1 主线骨架](work-orders/0007-four-chapter-l1-mainline-skeleton.md)
  - [0008 四章灰盒主线贯通](work-orders/0008-four-chapter-greybox-mainline.md)
- **第二至第四章内容实现：**
  - [0009 第二章首轮灰盒实现](work-orders/0009-chapter-2-first-greybox-implementation.md)
  - [0010 第二章居民、瑟恩与导流谜题](work-orders/0010-chapter-2-residents-thern-and-conduit-puzzle.md)
  - [0011 第三章地下网络与双节点](work-orders/0011-chapter-3-underground-network-and-dual-nodes.md)
  - [0012 第三章收束与第四章过渡](work-orders/0012-chapter-3-closing-and-chapter-4-transition.md)
  - [0013 第四章核心外围设施](work-orders/0013-chapter-4-core-perimeter-facilities.md)
  - [0014 第四章核心守护者挑战](work-orders/0014-chapter-4-core-guardian-challenge.md)
  - [0015 瑟恩最终对峙与核心重启冲突](work-orders/0015-thern-final-confrontation-and-core-restart-conflict.md)
  - [0016 玩家世界选择与双结局](work-orders/0016-player-world-choice-and-endings.md)
- **四章审查与流程修正：**
  - [0017 四章静态审查与试玩问题清单](work-orders/0017-four-chapter-static-audit-and-playtest-issue-list.md)
  - [0018 四章流程提示与交互修复](work-orders/0018-four-chapter-flow-prompt-and-interaction-fixes.md)
  - [0019 四章交互提示与操作范围审查](work-orders/0019-four-chapter-interaction-prompt-and-range-audit.md)
  - [0020 战斗重试与章节推进审查](work-orders/0020-combat-retry-and-chapter-progression-audit.md)
  - [0021 结局选择与全流程收尾审查](work-orders/0021-ending-choice-and-full-flow-wrap-up-audit.md)
- **第一章核心玩法深化与灰盒验收准备：**
  - [0022 制作阶段校准与核心玩法计划](work-orders/0022-production-phase-alignment-and-core-gameplay-plan.md)
  - [0023 第一章垂直切片核心闭环](work-orders/0023-first-chapter-vertical-slice-core-loop.md)
  - [0024 第一章节点恢复反馈](work-orders/0024-first-chapter-node-restoration-feedback.md)
  - [0025 第一章快速收尾](work-orders/0025-first-chapter-rapid-wrap-up.md)
  - [0026 第一章审核处理与灰盒验收准备](work-orders/0026-first-chapter-audit-disposition-and-greybox-acceptance-preparation.md)

## 8. 冲突判断顺序

遇到内容不一致时，按以下顺序判断，而不是简单选择文件日期最新者：

1. **通用协作方法**：以 PersonalSkills 的通用权威文档为准；production 只规定项目适配。
2. **当前制作路线与阶段顺序**：以 master-development-roadmap 为准；具体工作拆解以 four-chapter-production-task-breakdown 为准。
3. **专项设计规则**：以 `design/` 中对应主题的权威文档为准；production 的审查和同步文件不能自行覆盖已批准设计。
4. **PREP 工作包**：以 parallel-preparation-work-packages 为准；双轨机制和派发指南负责各自机制与执行边界。
5. **具体任务状态与验收**：以对应 work-order 的最新执行证据为准；README 是索引摘要，不代替任务原文。
6. **历史计划与审查记录**：用于追溯决策，不自动覆盖当前路线或当前设计。

如果发现两个文件都声称自己是同一主题的现行权威来源，应先记录冲突并校准状态声明，不要在未审查前自行选择或删除其中一个。

## 9. 后续维护提醒

以下事项仍留待后续校准；本轮已完成的状态校准不再列为待办：

- 早期 work-order 中的旧仓库路径和旧仓库提交链接属于历史执行上下文，不应伪装成当前路径；后续新增的当前操作引用应使用 `ooooGame99` 仓库根目录路径。
- 双轨机制维护本项目 A/B 关系与阶段适配；PREP 文件维护 PREP 工作包内容/优先级/状态；派发指南维护 B 线授权和项目执行边界。跨项目通用执行与交接规则统一引用 PersonalSkills。
- V0.2 设计协作流程、迁移文档当前状态和早期路线图状态已完成本轮校准；迁移后的真实浏览器验收与旧仓库历史风险仍未据此视为完成。

本索引的建立不代表上述事项已经修复，也不改变当前任务顺序、A/B 优先级或任何已批准的游戏设计。
