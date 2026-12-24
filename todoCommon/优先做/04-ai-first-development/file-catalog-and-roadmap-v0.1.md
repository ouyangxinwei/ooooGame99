# AI-First 游戏开发体系：文件清单与建设路线 V0.1

## 1. 文档目的与状态

本文是 `todoCommon/04-ai-first-development/` 的正式规划基线，记录已确认的目录结构、文件职责、建设优先级、首批文件、实践来源和实施阶段。

**当前状态：第一阶段基础文件已创建；第二阶段已完成首批真实来源核查和案例提炼；通用方法仍为草稿，尚未进行跨项目实践验证。** 本文件记录知识资产规划与建设状态，不构成任何游戏功能开发任务，也不代表已经完成游戏测试或验收。

## 2. 已确认决策

| 项目 | 决定 |
|---|---|
| 建设范围 | 完整 AI-First 游戏开发体系 |
| 目录结构 | 保留 00–14 全部主题目录 |
| 案例管理 | 只保存提炼结果和原项目资料链接，不复制项目专用内容 |
| 首批顺序 | 软件工程核心优先 |
| 工具策略 | 通用方法与工具适配分离 |
| 建设节奏 | 先治理和索引，再提炼实践，逐步扩展 |
| 本次范围 | 只提交本规划目录内的规划文档，不进行实际开发或测试 |

## 3. 最终目录结构

```text
04-ai-first-development/
├── README.md
├── 00-governance/
├── 01-idea-and-product/
├── 02-game-design/
├── 03-requirement-and-planning/
├── 04-architecture-and-engineering/
├── 05-ai-coding/
├── 06-testing-and-debugging/
├── 07-review-and-acceptance/
├── 08-multi-agent-collaboration/
├── 09-context-and-recovery/
├── 10-art-and-asset-generation/
├── 11-release-and-maintenance/
├── 12-workload-and-cost/
├── 13-knowledge-management/
├── 14-tool-adapters/
├── templates/
└── examples/
```

以上是目标结构，不要求一次性创建所有空目录或填满全部文件。目录在首次有实际内容时创建，避免产生大量空目录。

## 4. 各目录文件清单与职责

优先级定义：

- **P0：基础文件**——第一阶段建立治理、索引和可复用模板。
- **P1：工程核心**——工程核心阶段完成。
- **P2：扩展内容**——按实际需求逐步建设，不预先填充空洞内容。

### 00-governance/：总体治理

| 文件 | 优先级 | 内容职责 |
|---|---|---|
| README.md | P0 | 治理规范导航、适用范围和规则入口 |
| structure-and-maintenance.md | P0 | 目录、命名、分类、更新和归档规则 |
| maturity-standard.md | P0 | 草稿、试用、已验证、已废弃等成熟度标准 |
| prompt-quality-standard.md | P1 | 提示词质量标准和检查清单 |
| ai-development-principles.md | P1 | AI 开发原则、职责边界、证据要求 |
| change-and-version-management.md | P2 | 版本升级、变更记录、废弃与替代机制 |

### 01-idea-and-product/：创意与产品规划

| 文件 | 优先级 | 内容职责 |
|---|---|---|
| README.md | P2 | 创意与产品分析入口 |
| idea-evaluation.md | P2 | 创意可行性、创新性和风险评估 |
| game-product-planning.md | P2 | 目标用户、核心体验和产品定位 |
| market-and-competitor-analysis.md | P2 | 市场调研和竞品分析 |
| scope-and-mvp-definition.md | P2 | MVP、最小可玩版本和范围控制 |

### 02-game-design/：游戏设计

| 文件 | 优先级 | 内容职责 |
|---|---|---|
| README.md | P2 | 游戏设计 AI 方法入口 |
| gameplay-design.md | P2 | 核心玩法、循环、操作和反馈 |
| system-and-mechanics-design.md | P2 | 游戏系统、机制和规则 |
| level-and-mission-design.md | P2 | 关卡、任务、路线和探索设计 |
| narrative-and-character-design.md | P2 | 剧情、角色、对话和叙事 |
| economy-and-balance-design.md | P2 | 经济系统、数值和平衡 |
| design-review.md | P2 | 设计冲突、完整性和可实现性审查 |

### 03-requirement-and-planning/：需求与任务规划

| 文件 | 优先级 | 内容职责 |
|---|---|---|
| README.md | P0 | 需求与任务规划入口 |
| requirement-clarification.md | P1 | 模糊需求澄清和缺失信息识别 |
| requirement-analysis.md | P1 | 需求拆分、依赖和影响分析 |
| scope-and-priority.md | P1 | 目标、非目标、优先级和范围控制 |
| task-decomposition.md | P0 | 大型需求拆分为可执行任务 |
| task-contract.md | P0 | 目标、输入、约束、交付物和验收标准 |
| dependency-and-scheduling.md | P1 | 任务依赖、并行条件和执行顺序 |
| work-order-generation.md | P0 | AI 生成标准化工作订单 |
| progress-and-status-report.md | P1 | 任务状态、进度和风险报告 |

### 04-architecture-and-engineering/：架构与工程

| 文件 | 优先级 | 内容职责 |
|---|---|---|
| README.md | P0 | 架构与工程入口 |
| existing-system-audit.md | P1 | 现有系统、代码和数据能力审查 |
| architecture-analysis.md | P1 | 架构分析和技术边界 |
| reuse-first-principle.md | P0 | 优先复用现有能力，避免重复开发 |
| configuration-vs-code.md | P1 | 判断配置解决还是新增代码 |
| module-boundary-design.md | P2 | 模块职责、依赖和接口 |
| data-and-interface-contract.md | P2 | 数据模型、接口契约和兼容性 |
| technical-decision-record.md | P1 | AI 辅助技术决策和决策记录 |
| architecture-impact-analysis.md | P1 | 修改影响、依赖关系和风险分析 |

### 05-ai-coding/：AI 编码与重构

| 文件 | 优先级 | 内容职责 |
|---|---|---|
| README.md | P0 | AI 编码方法入口 |
| coding-task-execution.md | P1 | AI 接收任务后的执行流程 |
| coding-scope-control.md | P0 | 修改范围、禁止事项和文件边界 |
| code-understanding-and-tracing.md | P1 | 阅读代码、调用链和数据流 |
| implementation-strategy.md | P1 | 实现方案比较和最小改动 |
| safe-refactoring.md | P1 | 安全重构、兼容性和回归要求 |
| bug-fix-implementation.md | P1 | 从根因分析到修复 |
| code-and-documentation-sync.md | P1 | 代码和文档同步 |
| implementation-report.md | P1 | 修改内容、文件清单和执行报告 |

### 06-testing-and-debugging/：测试与问题排查

| 文件 | 优先级 | 内容职责 |
|---|---|---|
| README.md | P0 | 测试和排错入口 |
| test-strategy.md | P1 | 测试层级和测试策略 |
| test-case-generation.md | P1 | 根据需求和设计生成测试 |
| automated-testing.md | P1 | 自动化测试设计和执行 |
| simulation-playthrough.md | P0 | 自动模拟游玩和主流程验证 |
| bug-root-cause-analysis.md | P1 | Bug 根因分析 |
| regression-testing.md | P1 | 回归测试和影响范围 |
| test-evidence-management.md | P1 | 测试结果、日志、截图和证据 |
| manual-acceptance-testing.md | P2 | 真人键盘、手柄、触屏等体验测试 |

自动脚本模拟和真人操作体验是不同的验证方式，不能互相替代。具体项目可以根据阶段安排优先级。

### 07-review-and-acceptance/：审查与验收

| 文件 | 优先级 | 内容职责 |
|---|---|---|
| README.md | P0 | 审查与验收入口 |
| independent-code-review.md | P1 | 独立于实现者的代码审查 |
| design-implementation-review.md | P1 | 设计与实现一致性检查 |
| requirement-coverage-review.md | P1 | 需求覆盖率审查 |
| risk-and-regression-review.md | P1 | 风险和回归影响审查 |
| evidence-based-acceptance.md | P0 | 依据证据验收，不凭口头报告 |
| completion-and-handoff.md | P1 | 完成条件、遗留事项和交接 |

### 08-multi-agent-collaboration/：多 AI 协作

| 文件 | 优先级 | 内容职责 |
|---|---|---|
| README.md | P2 | 多 AI 协作入口 |
| role-and-responsibility-design.md | P2 | 规划、实现、测试、审核等角色 |
| task-dispatch.md | P2 | 工作包拆分和任务派发 |
| parallel-execution.md | P2 | 并行执行和依赖控制 |
| shared-resource-protection.md | P2 | 共享文件和分支冲突防护 |
| integration-and-conflict-resolution.md | P2 | 多代理成果整合 |
| collaboration-handoff.md | P2 | 多会话交接 |

### 09-context-and-recovery/：上下文与任务恢复

| 文件 | 优先级 | 内容职责 |
|---|---|---|
| README.md | P1 | 上下文与任务恢复入口 |
| context-preparation.md | P2 | 为 AI 准备必要项目上下文 |
| long-running-task-management.md | P2 | 长任务执行和阶段性记录 |
| interruption-and-recovery.md | P1 | 中断后的检查与恢复 |
| duplicate-work-prevention.md | P2 | 防止重复执行 |
| session-handoff.md | P2 | 会话切换和继续执行 |
| task-state-checkpoint.md | P2 | 阶段性检查点 |

### 10-art-and-asset-generation/：美术与资源生成

| 文件 | 优先级 | 内容职责 |
|---|---|---|
| README.md | P2 | AI 美术生产入口 |
| visual-requirement-analysis.md | P2 | 视觉需求分析 |
| image-prompt-engineering.md | P2 | 图片生成提示词 |
| reference-image-management.md | P2 | 参考图和风格管理 |
| iterative-image-generation.md | P2 | 图片多轮修改 |
| character-and-environment-generation.md | P2 | 角色、场景和环境生成 |
| animation-and-vfx-generation.md | P2 | 动画与特效 |
| audio-generation.md | P2 | 音乐、音效和语音 |
| asset-quality-review.md | P2 | 尺寸、透明度、风格和质量检查 |
| asset-license-and-source-tracking.md | P2 | 资源来源、授权和追踪 |

### 11-release-and-maintenance/：发布与维护

| 文件 | 优先级 | 内容职责 |
|---|---|---|
| README.md | P2 | 发布维护入口 |
| git-operation-safety.md | P2 | Git 状态检查、分支和提交 |
| commit-and-change-report.md | P2 | 提交范围和变更说明 |
| ci-and-build-validation.md | P2 | CI、构建和验证 |
| release-version-management.md | P2 | 版本声明和发布记录 |
| deployment-verification.md | P2 | 部署结果核实 |
| rollback-and-recovery.md | P2 | 发布失败和回滚 |
| maintenance-and-debt-management.md | P2 | 技术债和后续维护 |

### 12-workload-and-cost/：工作量与成本

| 文件 | 优先级 | 内容职责 |
|---|---|---|
| README.md | P2 | AI 工作量管理入口 |
| token-usage-analysis.md | P2 | Token 使用量分析 |
| active-time-estimation.md | P2 | AI 活跃时间估算 |
| task-cost-attribution.md | P2 | 工作量与任务关联 |
| model-and-tool-comparison.md | P2 | 模型和工具效率对比 |
| productivity-metrics.md | P2 | 生产效率指标 |
| workload-reporting.md | P2 | 阶段和最终报告 |

### 13-knowledge-management/：知识管理

| 文件 | 优先级 | 内容职责 |
|---|---|---|
| README.md | P2 | 知识管理入口 |
| knowledge-source-of-truth.md | P2 | 文档权威来源管理 |
| experience-extraction.md | P2 | 从真实项目提炼通用经验 |
| prompt-library-management.md | P2 | 提示词索引和去重 |
| documentation-maintenance.md | P2 | 文档更新与过期检查 |
| cross-project-reuse.md | P2 | 跨项目复用 |
| failed-experience-management.md | P2 | 失败经验和反例管理 |

### 14-tool-adapters/：AI 工具适配

| 文件 | 优先级 | 内容职责 |
|---|---|---|
| README.md | P2 | 工具适配入口 |
| tool-selection-guide.md | P2 | 不同 AI 工具选择原则 |
| claude-code-adapter.md | P2 | Claude Code 特有能力和约束 |
| codex-adapter.md | P2 | Codex 特有能力和约束 |
| other-tools-adapter-template.md | P2 | 其他 AI 工具适配模板 |
| tool-capability-comparison.md | P2 | 工具能力和适用场景对比 |

## 5. 公共模板 templates/

| 文件 | 用途 |
|---|---|
| README.md | 模板目录说明和使用规则 |
| prompt-template.md | 提示词标准模板 |
| workflow-template.md | 工作流程模板 |
| work-order-template.md | AI 工作订单模板 |
| review-template.md | 审查报告模板 |
| test-plan-template.md | 测试计划模板 |
| handoff-template.md | 任务交接模板 |
| decision-record-template.md | 决策记录模板 |
| experience-case-template.md | 实践案例模板 |

模板只定义必要字段，不要求所有任务都使用复杂表格或冗长文档。

## 6. 实践案例 examples/

案例只保存提炼结果和原项目资料链接，不复制项目专用原文。

| 文件 | 用途 |
|---|---|
| README.md | 案例目录索引和收录规则 |
| experience-register.md | 实践来源登记表 |
| engineering-examples.md | 任务拆分、编码、测试和审核案例索引 |
| creative-examples.md | 玩法、关卡、美术生成案例索引 |
| collaboration-examples.md | 多 AI 协作和任务恢复案例索引 |
| workload-examples.md | 工作量分析案例索引 |

每个案例至少登记：案例编号、名称、来源项目、原始文件链接、对应通用主题、原实践目的、提炼后的通用方法、已验证范围、未验证范围和后续改进。

## 7. 第一阶段：基础文件清单（19 份）

第一阶段建立治理、索引、模板和工程核心入口。以下 19 份为第一阶段交付清单；本轮已完成创建。

| 序号 | 文件路径 | 本阶段内容 |
|---:|---|---|
| 1 | README.md | 总入口、目录导航、建设状态 |
| 2 | 00-governance/README.md | 治理规范导航 |
| 3 | 00-governance/structure-and-maintenance.md | 目录和维护规则 |
| 4 | 00-governance/maturity-standard.md | 成熟度标准 |
| 5 | 03-requirement-and-planning/README.md | 需求规划入口 |
| 6 | 03-requirement-and-planning/task-decomposition.md | 任务拆分方法 |
| 7 | 03-requirement-and-planning/task-contract.md | 任务契约 |
| 8 | 03-requirement-and-planning/work-order-generation.md | 工作订单生成 |
| 9 | 04-architecture-and-engineering/README.md | 架构工程入口 |
| 10 | 04-architecture-and-engineering/reuse-first-principle.md | 复用优先原则 |
| 11 | 05-ai-coding/README.md | 编码入口 |
| 12 | 05-ai-coding/coding-scope-control.md | 编码范围控制 |
| 13 | 06-testing-and-debugging/README.md | 测试入口 |
| 14 | 06-testing-and-debugging/simulation-playthrough.md | 自动模拟游玩 |
| 15 | 07-review-and-acceptance/README.md | 审查入口 |
| 16 | 07-review-and-acceptance/evidence-based-acceptance.md | 证据化验收 |
| 17 | templates/README.md | 模板导航 |
| 18 | templates/prompt-template.md | 提示词模板 |
| 19 | examples/README.md | 案例管理说明 |

## 8. 第一阶段交付状态

| 序号 | 文件路径 | 状态 |
|---:|---|---|
| 1 | README.md | 已更新建设状态与导航 |
| 2 | 00-governance/README.md | 已创建（草稿） |
| 3 | 00-governance/structure-and-maintenance.md | 已创建（草稿） |
| 4 | 00-governance/maturity-standard.md | 已创建（草稿） |
| 5 | 03-requirement-and-planning/README.md | 已创建（草稿） |
| 6 | 03-requirement-and-planning/task-decomposition.md | 已创建（草稿） |
| 7 | 03-requirement-and-planning/task-contract.md | 已创建（草稿） |
| 8 | 03-requirement-and-planning/work-order-generation.md | 已创建（草稿） |
| 9 | 04-architecture-and-engineering/README.md | 已创建（草稿） |
| 10 | 04-architecture-and-engineering/reuse-first-principle.md | 已创建（草稿） |
| 11 | 05-ai-coding/README.md | 已创建（草稿） |
| 12 | 05-ai-coding/coding-scope-control.md | 已创建（草稿） |
| 13 | 06-testing-and-debugging/README.md | 已创建（草稿） |
| 14 | 06-testing-and-debugging/simulation-playthrough.md | 已创建（草稿） |
| 15 | 07-review-and-acceptance/README.md | 已创建（草稿） |
| 16 | 07-review-and-acceptance/evidence-based-acceptance.md | 已创建（草稿） |
| 17 | templates/README.md | 已创建（草稿） |
| 18 | templates/prompt-template.md | 已创建（草稿） |
| 19 | examples/README.md | 已创建（草稿） |

本阶段交付仅代表文档已建立。尚未从项目原始资料完成逐项事实核验，也未开展真实任务试用、游戏开发或测试。

## 9. 当前游戏实践来源映射

提炼前必须检查来源文件的真实状态；生效规范、已批准设计、待批准提案和已验证工具不能混为一谈。

| 当前游戏来源 | 可提炼内容 | 目标主题 |
|---|---|---|
| `production/work-orders/TASK-TEMPLATE.md` | 任务契约和任务卡结构 | 03、templates |
| `production/work-orders/development-task-chain.md` | 任务拆分与依赖 | 03 |
| `production/00-governance/collaboration-standard-v0.1.md` | 角色职责、协作边界和验收原则 | 00、07 |
| `production/07-ai-development-system/02-AI持续开发工作体系.md` | AI 持续执行工作流；须保留“提案”状态 | 05、08、09 |
| `production/00-governance/parallel-preparation-ai-dispatch-guide-v0.1.md` | 多 AI 工作包派发和交付记录 | 08 |
| 自动模拟游玩及相关 Work Orders | 主流程模拟和自动化验证 | 06 |
| `production/03-progress-records/design-code-coverage-v0.1.md` | 设计与实现一致性检查 | 07 |
| `tools/claude-workload-tracker/README.md` | AI 工作量登记和报告的真实工具案例 | 12、14 |
| `production/05-assets-and-tools/image-generation-batch-plan-v0.1.md` | 图片生成批次和素材流程 | 10 |
| `design/04-visual-art/` | 视觉规范、角色和环境资源设计经验 | 02、10 |

通用目录只保存提炼后的方法和来源链接。游戏专用的设计内容、剧情、数值、代码约束、任务卡和执行状态继续留在原项目目录。

## 10. 分阶段建设路线

1. **阶段 A：治理和基础结构。** 建立第一阶段 19 份文件，明确目录职责、成熟度和案例规则。
2. **阶段 B：完善工程核心。** 补充需求澄清、任务拆分、架构分析、编码范围控制、安全重构、自动测试、Bug 分析和独立审查。
3. **阶段 C：整理真实实践案例。** 对照原项目资料提炼方法，标注来源、证据和适用边界。
4. **阶段 D：建设游戏创作方法。** 整理玩法、剧情、关卡、角色、美术和图片生成。
5. **阶段 E：建设长期 AI 协作。** 整理多代理、上下文管理、中断恢复、Token 和效率统计。
6. **阶段 F：跨项目验证。** 在其他游戏项目中验证通用方法是否可以脱离当前项目复用。

## 11. 统一提示词标准

每份提示词规划采用以下字段：

- 编号、名称、版本
- 用途和使用场景
- 适用范围：跨项目通用、游戏类型或项目专用
- 工具依赖：通用或具体工具适配
- 所需输入和上下文
- 执行步骤
- 执行约束和禁止事项
- 预期输出
- 验收标准
- 成熟度、验证记录和已知局限
- 变更记录

## 12. 长期维护规则

1. 一个主题一个权威文件；避免同一方法多处维护。
2. 先有真实实践，再提炼通用方法；不为填充目录编造经验。
3. 案例只登记提炼结果和原项目资料链接。
4. 通用方法与工具适配分离。
5. 提示词必须具备输入、输出、约束和验收标准。
6. 未验证内容明确标记；一次成功不等于稳定可复用。
7. 发现已有方法时优先更新，不重复新建近似文件。
8. 具体项目的权威设计、代码、制作人决定和有效规范优先于通用提示词。

## 13. 本版本边界

本版本是规划文件，不是实际开发交付：

- 第一阶段 19 份基础文件已创建，后续应基于真实项目资料继续核验与迭代。
- 不批量迁移历史提示词或原始项目资料。
- 不修改 `todoCommon/` 的父级 README。
- 不修改 `production/`、`design/`、游戏代码或测试文件。
- 不执行游戏功能开发、自动化测试、手工测试或发布验证。

后续启动第一阶段文件建设时，必须继续限定在 `todoCommon/04-ai-first-development/` 内，并根据实际内容更新本规划的状态。


## 14. 第二阶段：首批真实来源核查与案例提炼

**状态：首批来源核查与文档提炼已完成；跨项目验证未开始。**

本阶段新增：
- `examples/engineering-practice-cases-v0.1.md`：记录 ENG-01 至 ENG-08 八类工程实践来源及其通用提炼、项目专用边界和证据限制。
- 更新 `examples/README.md`：区分已读取来源与尚待核查来源。

已读取来源：
- `production/work-orders/TASK-TEMPLATE.md`
- `production/work-orders/development-task-chain.md`
- `production/00-governance/collaboration-standard-v0.1.md`
- `production/07-ai-development-system/02-AI持续开发工作体系.md`
- `production/00-governance/parallel-preparation-ai-dispatch-guide-v0.1.md`
- `production/03-progress-records/design-code-coverage-v0.1.md`
- `tools/claude-workload-tracker/README.md`
- `production/05-assets-and-tools/image-generation-batch-plan-v0.1.md`

状态处理原则：
1. 当前生效规范、项目专用指南、未采用提案、工具验收记录和待执行计划分别标注，不混为一类。
2. AI 持续开发体系来源明确为提案，不能作为已批准规范。
3. 图片批次计划是执行规划，不能作为图片已生成或验收的证据。
4. Claude 工作量工具的测试结果仅引用来源文档中的历史记录，本轮没有重新运行。
5. 自动模拟游玩具体 Work Order 尚未核查，因此不声称已完成该项案例提炼。

**本阶段没有执行游戏开发、代码测试、自动模拟游玩、人工试玩、图片生成、构建或发布。** 后续需补查具体模拟游玩任务和中断恢复记录，并在独立项目中试用方法后再考虑提升成熟度。


## 15. 自动模拟游玩案例核查与方法修订

**状态：首批来源核查与案例提炼已完成；跨项目验证未开始。**

本阶段核查了以下归档 Work Order：
- `0041`：S1 模拟验证基线采集；
- `0042`：独立 Node 26 全量测试工作流；
- `0043`：自动驾驶路线覆盖与重规划差异核对；
- `0044`：关键状态、恢复与软锁覆盖审核；
- `0072`：自动模拟通关验证与证据标准；
- `0093`：支线自动演示路线；
- `0095`：地图独立测试入口与相邻区域衔接验证。

本阶段仅在本规划目录内新增或更新：
- `examples/simulation-playthrough-case-v0.1.md`：新增 SIM-01，提炼主线自动模拟、全内容路线、关键状态/恢复/软锁、测试分层和证据等级。
- `examples/README.md`：登记 SIM-01，更新待核查项目。
- `06-testing-and-debugging/simulation-playthrough.md`：以真实案例补充测试层级、证据边界、存档安全和按影响范围回归的流程。
- `README.md`：更新第二阶段进度和入口。

**证据与成熟度限制：**
1. 0093 的来源 Work Order 记录 Node 26.13.0 下 281/281 测试通过及本地浏览器全内容路线运行；本次没有重新执行或独立复核原始 run/录屏。
2. 0041、0043、0044 的主要交付是静态基线或覆盖审查，不能表述为本轮测试通过。
3. 0042 的来源记录中首次 test-only workflow run 仍待补充。
4. 0072 是验证标准设计，不代表执行过测试。
5. 0095 的浏览器检查点存档导入和原存档安全恢复仍待实测。
6. 0043 记录的固定路线 STUCK 与重规划规范差异仍是未决事项，不可描述为已解决。
7. SIM-01 和通用自动模拟游玩方法均保持草稿，尚未完成跨项目验证。

本阶段没有运行 npm test、GitHub Actions、浏览器、自动模拟游玩、真人试玩、构建、部署或发布，也没有修改本目录以外的任何文件。


## 16. 中断恢复实践核查与方法建设

**状态：已完成规范/记录核查和 V0.1 方法提炼；真实中断恢复演练及跨项目验证未开始。**

本阶段只读核查：
- `production/00-governance/collaboration-standard-v0.1.md` §10：换人或换会话接手的交接字段；
- 同一规范 §12.6：以仓库最新状态和进度表为准，中断后先核对再继续；
- `production/03-progress-records/0036-workload-tracking-pilot-registration.md` 与 `0037-workload-tracking-registration.md`：恢复会话的统计关联要求；
- 0036 阶段报告和最终报告：会话、Git 起止点、未提交文件、提交归属、测试补录的实际记录；
- Work Order 0207–0209：任务链、阶段交付、审核和未验证事项的记录方式；
- `production/07-ai-development-system/02-AI持续开发工作体系.md`：作为提案参考，不视为已批准规范。

本阶段仅在本规划目录内新增或更新：
- `09-context-and-recovery/README.md`：建立主题入口；
- `09-context-and-recovery/interruption-and-recovery.md`：定义安全暂停、意外中断恢复、Git/任务状态核对、副作用检查和恢复提示词；
- `examples/context-recovery-case-v0.1.md`：新增 REC-01，记录来源、提炼结果和证据缺口；
- `examples/README.md`、`README.md`：更新案例索引和建设状态。

**证据与成熟度限制：**
1. 当前生效协作规范明确要求换会话交接记录完成/未完成/未测试内容、提交与未提交改动、问题和下一步；中断后以仓库状态为准。
2. 0036/0037 登记规则明确包含恢复会话关联，但没有证明登记任务实际发生过恢复。
3. 0036 报告展示了实际的阶段报告、会话关联、Git 状态和测试补录记录；不证明统计工具能恢复工作。
4. 0207–0209 是完成的任务执行记录，不是中断恢复事件。
5. AI 持续开发工作体系仍是提案，不能升级为当前生效规范。
6. 尚未找到真实 ESC、Token 耗尽、断网或进程异常中断后成功恢复的完整事件记录。
7. REC-01 和中断恢复方法保持草稿，需经低风险中断演练和跨项目复用后再评估成熟度。

本阶段没有执行 Claude Code 任务恢复、ESC/断网演练、游戏开发、测试、构建、部署或发布，也没有修改本目录以外的任何文件。


## 17. 多 AI / 多会话协作方法建设

**状态：已完成项目规范核查和 V0.1 方法文档建设；并行执行演练与跨项目验证未开始。**

本阶段只读核查：
- `production/00-governance/parallel-preparation-ai-dispatch-guide-v0.1.md`：项目专用 PREP 派发、交付和单一集成者要求；
- `production/00-governance/parallel-preparation-work-packages-v0.1.md`：工作包依赖、可并行属性和暂停状态；
- `production/00-governance/two-track-progress-and-advance-preparation-v0.1.md`：B 线准备不得阻塞 A 线；
- `production/00-governance/collaboration-standard-v0.1.md`：角色分工、同一文件单一写入者、集中开发单一会话写入及分块交集控制；
- `production/work-orders/TASK-TEMPLATE.md` 和 `development-task-chain.md`：任务契约、依赖和阶段顺序。

本阶段仅在本规划目录内新增或更新：
- `08-multi-agent-collaboration/README.md`：多 AI 协作入口；
- `role-and-responsibility-design.md`：角色和责任分配；
- `task-dispatch.md`：工作包契约与派发；
- `parallel-execution.md`：并行条件、批次和依赖；
- `shared-resource-protection.md`：文件所有权、隔离和共享资源保护；
- `integration-and-conflict-resolution.md`：成果整合、冲突分类和集成验收；
- `collaboration-handoff.md`：交接信息与接手流程；
- `examples/multi-agent-collaboration-case-v0.1.md`：新增 MAC-01 案例；
- `examples/README.md`、`README.md`：更新案例索引与建设状态。

**证据与成熟度限制：**
1. 项目 PREP 指南和工作包文件说明了如何派发候选独立任务，但规划中的“可并行”不代表任务已经并行执行。
2. PREP 派发指南要求不同执行者有清晰文件/资源边界，同一文件由集成者顺序更新。
3. 项目当前生效协作规范仍要求同一时间由一个会话负责写入；本轮没有改变该规则。
4. 没有找到多个 AI 并行执行并最终集成的完整实证，也没有并行效率、冲突率和返工数据。
5. MAC-01 和 08 目录方法均保持草稿，需在明确允许并行的独立项目中演练后再评估成熟度。

本阶段没有启动并行代理、创建 worktree/分支、修改游戏代码或执行测试、构建、部署、发布，也没有修改本目录以外的任何文件。\n\n\n## 18. 多 AI 协作验证方案建设\n\n**状态：已建立验证设计与度量口径；试点尚未获准或执行。**\n\n在 MAC-01 和 08 目录方法仍缺少并行执行、集成和效率实证的前提下，新增 [validation-and-metrics.md](08-multi-agent-collaboration/validation-and-metrics.md)，明确：\n- P0 只读协作、P1 独立文档、P2 独立模块的分级试点；P3 高风险外部副作用不纳入常规试点；\n- 试点准入条件、目标项目授权和单一集成者要求；\n- 单执行者基线与多执行者试点的对照设计；\n- 墙钟时间、活跃时间、协调成本、集成成本、冲突、返工、交付质量和证据完整度指标；\n- 停止条件、试点报告模板和成熟度升级门槛。\n\n本文件只定义未来验证方法，不授权在 ooooGame99 中并行写入、创建 worktree/分支或更改现行协作规则。当前没有执行试点，也没有并行效率数据；MAC-01 和 08 目录方法继续保持草稿。


## 19. AI 工具适配层建设

**状态：已建立首版官方文档适配指南；设备实测与工作流试用未开始。**

本阶段仅在本规划目录内新增：
- `14-tool-adapters/README.md`：适配层定位、导航、使用顺序和安全边界；
- `tool-selection-guide.md`：按任务类型选择工具与组合方式；
- `claude-code-adapter.md`：Claude Code 指令、会话、权限、hooks、skills 和 subagents 适配；
- `codex-adapter.md`：Codex 的 AGENTS.md、config.toml、审批/沙盒、MCP 和 skills 适配；
- `tool-capability-comparison.md`：Claude Code 与 Codex 的机制对比及共同安全基线；
- `other-tools-adapter-template.md`：其他工具适配模板。

**来源与证据边界：** Claude Code hooks/settings/skills/subagents 资料和 OpenAI Codex 配置、MCP、prompting 资料均以官方文档链接为依据，核查日期为 2026-12-24。文档不保证所有参数在后续版本不变；CLI 命令和配置字段需执行前再次核对。未在用户设备检查安装版本、账号权益、登录状态或实际配置；没有执行命令、创建配置、启用 hooks/MCP、启动代理或进行工具实测。全部文件保持草稿。

本阶段没有修改本目录以外的任何文件，也没有进行游戏开发、测试、构建、部署或发布。

## 20. AI-First 标准任务执行入口建设

**状态：已建立工具无关任务入口及 Claude Code / Codex 启动模板；工具实测与跨项目验证未开始。**

本阶段仅在 `todoCommon/04-ai-first-development/` 内新增或更新：
- `templates/standard-task-entry.md`：统一任务卡、执行阶段、阶段门、停止条件、中断恢复、验证和交付要求。
- `14-tool-adapters/claude-code-task-entry.md`：Claude Code 启动提示词，以及 CLAUDE.md、会话、权限、hooks、Skills 和 subagents 的适配注意事项。
- `14-tool-adapters/codex-task-entry.md`：Codex 启动提示词，以及 AGENTS.md、配置来源、审批/沙盒、MCP 和 Skills 的适配注意事项。
- 更新 `templates/README.md`、`14-tool-adapters/README.md`、本目录 `README.md`：建立模板导航和推荐使用顺序。

统一方式为“一份任务定义，多种工具入口”：通用模板负责目标、非目标、授权范围、验收和证据；工具模板只补充各工具的指令加载、会话和权限机制，不改变任务契约。

**证据与成熟度限制：**
1. 通用模板整合既有任务契约、编码范围控制、中断恢复和证据化验收方法。
2. Claude Code 会话与 hooks 注意事项参考官方文档；Codex 指令与配置注意事项参考官方文档，核查日期为 2026-12-24。
3. 尚未在用户设备检查工具版本、实际指令加载、审批/沙盒配置或权限状态。
4. 未启动 Claude Code 或 Codex，未修改工具配置，未启用 hooks、MCP、Skills 或代理。
5. 未执行真实任务、测试、构建、部署或发布；三份模板均保持草稿，需经过工具试用和跨项目验证后再评估成熟度。

本阶段没有修改 `todoCommon/04-ai-first-development/` 以外的任何文件。

## 21. AI-First 任务生命周期管理建设

**状态：通用生命周期文档和记录模板已建立；真实项目试用尚未开始。**

新增：
- `03-requirement-and-planning/task-lifecycle-overview.md`：全生命周期阶段、阶段门、角色责任、记录关联和 AI 决策边界。
- `03-requirement-and-planning/task-intake-and-registration.md`：请求捕获、最小登记字段、重复检查和分流。
- `03-requirement-and-planning/priority-and-dependency-management.md`：优先级维度、决策理由、依赖字段、排序和重排触发条件。
- `03-requirement-and-planning/task-state-and-progress.md`：通用状态、转换条件、进度报告、检查点和在制品限制。
- `07-review-and-acceptance/task-closure-and-retrospective.md`：审查/验收/关闭/复盘的区分、关闭检查、归档和反馈。
- `templates/task-lifecycle-record.md`：贯穿登记、评估、执行、审查和关闭的单项任务记录模板。

更新：
- `03-requirement-and-planning/README.md`
- `07-review-and-acceptance/README.md`
- `templates/README.md`
- 本目录 `README.md`

**流程原则：** 提出 → 登记 → 澄清/分流 → 评估/排序 → 准备就绪 → 承诺执行 → 执行中 → 审查/验收 → 关闭/归档 → 复盘/反馈。登记不等于批准，优先级不等于执行状态，AI 建议不等于授权，提交或测试通过不自动等于验收关闭。

**证据与成熟度边界：**
1. 新文件整合现有任务拆分、任务契约、工作订单、标准执行入口和证据化验收方法。
2. 方法参考了公开的项目/AI 工作流资料，重点保留结构化 intake、人工确认优先级、显式依赖、状态可追踪和证据化关闭等通用原则。
3. 全部新增方法与模板保持草稿；没有在任何具体项目创建任务、修改任务状态、重排优先级或分配执行者。
4. 未进行工具集成、自动化、真实任务试点、测试、构建、部署或发布。
5. 本阶段只在 `todoCommon/04-ai-first-development/` 内新增和更新文档。

## 22. AI-First 任务管理系统载体与架构设计

**状态：载体方案比较与逻辑架构草稿已建立；最终选型、平台试点和工具开发尚未开始。**

新增：
- `03-requirement-and-planning/task-management-storage-options.md`：Markdown/Git、GitHub Issues/Projects、数据库和混合架构比较，列出选型维度和待确认约束。
- `04-architecture-and-engineering/task-management-reference-architecture.md`：定义人类入口、任务 API/适配器、权威存储、租约协调、审计、证据存储、通知和查询投影等逻辑组件。
- `03-requirement-and-planning/task-identity-and-linkage.md`：稳定任务 ID、关系类型、外部 ID 映射、拆分/合并/迁移和重复创建控制。
- `08-multi-agent-collaboration/task-claim-and-concurrency-control.md`：领取协议、租约、心跳、fencing token、并发粒度、过期恢复和幂等副作用控制。
- `13-knowledge-management/task-history-and-audit-trail.md`：任务快照、追加式审计事件、决策记录、执行证据和保留原则。
- `templates/task-management-architecture-decision-record.md`：载体与架构选型 ADR 模板。

更新导航：
- `03-requirement-and-planning/README.md`
- `04-architecture-and-engineering/README.md`
- `08-multi-agent-collaboration/README.md`
- `13-knowledge-management/README.md`（新增）
- `templates/README.md`
- 本目录 `README.md`

**当前设计结论：**
1. 不预先选定 Markdown/Git、GitHub Issues/Projects、数据库或混合架构；须根据真实规模、并发、权限、查询、导出和运维能力做 ADR。
2. 每项任务只能有一个权威写入源，其他系统只能作为投影、缓存或证据存储，避免双主同步。
3. Task ID 永久稳定；外部平台 ID 作为映射，不随标题、状态或平台迁移变化。
4. 任务生命周期状态与执行领取租约分离；租约过期不能推断任务失败或外部副作用未发生。
5. 多会话领取必须由原子协调机制保护；仅有指派/标签不能视为排他锁。具备 fencing token 的资源才能拒绝过期执行者写入；不具备时采用单一写入者等保守方案。
6. 当前快照用于快速查询，追加式审计事件用于追溯；不强制采用完整事件溯源架构。

**证据与成熟度边界：**
- GitHub Issues REST API 文档说明可通过 API 管理 Issue、指派、标签、评论和状态等，但具体权限和字段依平台配置。
- Git 适合版本化保存文档，但不会自动提供任务租约和业务并发锁。
- 本阶段为概念方案和官方能力资料核查，不是性能测试、成本测算或真实工作流验证。
- 未创建 Issue/Project、数据库、API、MCP、自动化或同步服务；未启动多 AI 会话、并发测试或任务试点。
- 所有新增方法与 ADR 模板保持草稿；最终选型需由用户明确批准。
- 本阶段只在 `todoCommon/04-ai-first-development/` 内新增和更新文件，未修改其他目录。

## 23. AI-First 任务管理核心数据模型与接口契约

**状态：平台无关逻辑规范草稿已建立；物理 Schema、传输协议、实现和一致性验证尚未开始。**

新增：
- `04-architecture-and-engineering/task-domain-data-model.md`：定义 Task、TaskRelation、ActorRef、ClaimLease、Decision、AuditEvent、Evidence、ExternalReference 和 TaskRevision 等对象。
- `03-requirement-and-planning/task-state-machine.md`：定义生命周期状态、合法转换、角色权限和租约组合规则。
- `04-architecture-and-engineering/task-management-api-contract.md`：定义任务创建/读取/列表/更新、状态变更、领取/续租/释放、证据、审查和关闭等逻辑操作，以及幂等、版本冲突和错误模型。
- `14-tool-adapters/shared-task-access-contract.md`：定义 Claude Code、Codex 和其他工具共用的发现、读取、领取、执行、交付、审查和恢复契约。
- `04-architecture-and-engineering/task-management-contract-conformance.md`：提供未来实现评审和测试的契约一致性检查清单。

更新导航：
- `03-requirement-and-planning/README.md`
- `04-architecture-and-engineering/README.md`
- `14-tool-adapters/README.md`
- 本目录 `README.md`

**统一规则：**
1. 逻辑数据模型与物理存储结构分离；不提前决定数据库产品或字段映射。
2. 生命周期状态与领取租约分离，非法状态转换默认拒绝。
3. 写操作要求认证身份、权限检查、版本条件和幂等键。
4. 领取必须原子化；若载体不支持，采用单一协调者串行派发，不把客户端先查询再写入视为锁。
5. 过期租约和 fencing token 保护范围必须明确；无法验证 token 的外部资源采用单写者或人工协调。
6. 不同 AI 工具共享任务语义，工具适配层不得改变任务状态、验收标准或授权范围。
7. 任务完成声明必须附交付物与证据；未执行的检查必须明确标记未执行。

**成熟度与边界：**
- 所有新增方法和清单均为草稿；一致性检查清单尚未执行。
- 未创建 OpenAPI、数据库 Schema、API/MCP 服务或工具插件。
- 未运行契约测试、并发测试、安全测试或真实任务试点。
- 本阶段只修改 `todoCommon/04-ai-first-development/` 内文件。


## 24. 任务管理系统技术选型与 MVP 方案设计

**状态：方案文档已建立；最终技术选型、ADR 批准和低风险试点尚未开始。**

新增：
- `04-architecture-and-engineering/task-management-technology-selection.md`：技术路线决策条件，比较 Markdown + Git、GitHub Issues + Projects、数据库 + API 和混合架构。
- `04-architecture-and-engineering/task-management-mvp-scope.md`：最小任务闭环、必须具备能力、暂不实现范围、安全底线和成功标准。
- `04-architecture-and-engineering/task-management-pilot-plan.md`：试点准入、P-01 至 P-10 场景、成功指标、停止条件、回退策略和结论模板。
- `04-architecture-and-engineering/task-management-deployment-options.md`：纯 Git、GitHub 原生、本地/自托管、托管云和混合部署责任比较。
- 更新 `templates/task-management-architecture-decision-record.md`：增加部署/运行参数与 MVP/试点批准门。

**本阶段的暂定建议：**
1. 不因未来可能需要多 AI 并发而立即自建数据库/API。
2. 先在 Markdown + Git 和 GitHub 原生工作台之间依据实际工作流做选择；一个任务只允许一个权威写入源。
3. GitHub Issues/Projects 的指派、字段和状态不等于排他领取租约；无原子协调能力时使用单写者/协调者。
4. 只有在 ADR 明确批准后才开展低风险试点；双会话并发、权限测试和任何外部写入都必须单独授权。
5. 若试点证明轻量方案无法满足真实并发、权限或查询需求，再评估数据库/API 服务化。

**证据与成熟度限制：** 官方文档核查支持 Projects API 可通过 GraphQL/REST 管理项目与项目项，并要求相应权限；没有在目标账号验证权限或进行 API 操作。所有方案和计划保持草稿，未执行试点、并发/性能/安全测试、成本测算或部署。
