# Production 制作管理与执行资料

本目录维护《沉寂之境》的项目制作规则、开发路线、专项计划、进度记录、迁移记录、素材工具和任务执行证据。

## 1. 从这里开始

- [Production 权威文档关系索引](production-document-index-v0.1.md)：查找每份文档的职责、权威来源和关联关系。
- [协作总规范](00-governance/collaboration-standard-v0.1.md)：设计、开发、审核怎样配合。
- [第一章当前唯一重点制作规则](00-governance/chapter-1-first-priority-policy-v0.1.md)：当前章节范围与启动条件。
- [许愿池](00-governance/wish-pool.md)及[收集、整理与转化流程](00-governance/wish-pool-workflow-v0.1.md)：想法的快速收集、定期整理和正式转化。
- [work-orders 任务中心](work-orders/README.md)：查看任务队列、编号、执行记录与验收状态。

## 2. 文档分类

| 目录 | 内容 | 适合查找 |
|---|---|---|
| [00-governance/](00-governance/) | 协作规则与项目制作机制 | 角色分工、设计协作、A/B 双轨、PREP 工作包、当前章节范围与许愿池机制 |
| [01-roadmap/](01-roadmap/) | 总体路线与阶段计划 | 开发阶段、章节工作包、成熟度与灰盒计划 |

| [02-production-plans/](02-production-plans/) | 专项制作与开发准备 | 组件验证、素材准备、角色/敌人/Boss 准备 |
| [03-progress-records/](03-progress-records/) | 审查与过程记录 | 设计基线审查、设计—开发同步记录 |
| [04-migration/](04-migration/) | 独立仓库迁移后续事项 | 路径提升记录与待复核事项 |
| [05-assets-and-tools/](05-assets-and-tools/) | 素材、工具与许可 | 资产登记、第三方隔离、工具链 |
| [06-engineering/](06-engineering/) | 工程规范与实践 | 工程规范、决策记录与学习路线 |

### 浏览器视觉目标与原型

- [浏览器高品质视觉目标与单画面最小原型 V0.1](01-roadmap/browser-visual-quality-target-and-minimal-scene-prototype-v0.1.md)：记录本机浏览器高品质 2D/2.5D 表现方向、预渲染/轻量运行时组合，以及中央小画面战斗原型构想；当前仅为方案，未开始代码或正式美术制作。
- [0096 单画面高品质网页视觉与基础战斗最小原型](work-orders/archive/0096-chapter1-single-screen-high-quality-web-visual-combat-slice.md)：已确认沿用精致高清像素风；实验已于 2026-12-22 关闭并归档。

### 工程与跨引擎研究

- [解谜机制研究与多引擎技术积累规划 V0.1](06-engineering/puzzle-mechanics-cross-engine-study-plan-v0.1.md)：通用解谜机制研究、三引擎实现对照、分阶段交付和验证门槛；不代表已确定正式引擎或启动开发。
- [解谜机制研究资料库](06-engineering/puzzle-study/README.md)：查看 P01–P10 机制目录、研究卡模板和首批候选机制清单；当前仅完成 S0 框架。
| [07-ai-development-system/](07-ai-development-system/README.md) | AI 开发体系（提案） | 无人值守、任务调度、AI 持续开发方案 |
| [90-archive/](90-archive/) | 历史计划与审计快照 | 已被替代的早期路线、迁移前审计 |
| [work-orders/](work-orders/) | 具体任务与验收证据 | 0001–0026 任务及后续任务 |

### 美术资产准备

- [美术资产准备路线 V0.1](02-production-plans/visual-asset-preparation-roadmap-v0.1.md)
- [美术资产总表与生产决策 V0.1](02-production-plans/visual-asset-master-register-and-production-decisions-v0.1.md)
- [四位主要角色美术制作任务书 V0.1](02-production-plans/four-protagonists-character-art-production-brief-v0.1.md)
- [第一章场景美术分解 V0.1](02-production-plans/chapter1-scene-art-breakdown-v0.1.md)
- [UI、特效与道具美术制作任务书 V0.1](02-production-plans/ui-vfx-props-art-production-brief-v0.1.md)
- [项目原创视觉资产专项设计 V0.1](02-production-plans/original-visual-assets-special-design-v0.1.md)
- [美术生产执行计划与验收标准 V0.1](02-production-plans/visual-asset-production-execution-and-acceptance-plan-v0.1.md)
- [美术候选资产小批量验证方案 V0.1](02-production-plans/visual-asset-candidate-validation-protocol-v0.1.md)

## 3. 权威来源原则

PersonalSkills 等仓库外的通用软件工程与 AI 协作方法仅作参考，不作为执行依据；本项目的强制条款以 `AGENTS.md` 和本仓库权威文档为准。本目录维护《沉寂之境》的项目规则、制作安排和执行证据。专项游戏设计规则以 `design/` 中对应权威文档为准。

路线图说明阶段顺序，任务拆解说明工作包，work-order 记录具体执行与验收。计划不等于完成，代码提交不等于测试通过，测试通过也不自动等于制作人验收。

## 4. 维护原则

1. 新文档先按职责放入对应分类目录，再登记到权威索引。
2. 文件移动或重命名时，必须同步检查 Markdown 链接和文档内路径引用。
3. 历史记录和任务编号永久保留；归档不代表删除。
4. 不在多个文件中重复维护同一套通用规则；优先引用唯一权威来源。
5. 本次目录整理不改变游戏设计基线、A/B 优先级、PREP 安排或任务状态。
