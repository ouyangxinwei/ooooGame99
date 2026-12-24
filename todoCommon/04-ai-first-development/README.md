# AI-First 游戏开发体系

## 1. 目标

将 AI 作为游戏开发全生命周期的重要协作与执行力量，把真实项目中形成、使用并经过验证的方法沉淀为可检索、可复用、可持续维护的工程资产。

本主题面向当前游戏以及未来不同类型的游戏项目。建设目标不只是积累提示词，而是形成覆盖创意、设计、需求、架构、编码、测试、审查、美术资源、发布和长期协作的完整 AI-First 游戏开发方法体系。

## 2. 已确认的建设决策

- **建设范围：** 完整 AI-First 游戏开发体系，保留 00–14 全部主题目录。
- **案例管理：** 只保存提炼后的通用方法、实践结论和原项目资料链接；不复制项目专用提示词、设计规则或任务内容。
- **首批顺序：** 优先建设软件工程核心，包括需求与任务规划、架构与复用、AI 编码、测试调试、独立审查与证据化验收。
- **建设方式：** 渐进建设。先建立治理规范、索引和公共模板，再从真实项目提炼方法，后续扩展游戏创作和其他能力。
- **工具策略：** 通用方法与具体 AI 工具适配分离，不绑定单一模型或工具。

## 3. 目录与文件规划

完整目录、逐项文件清单、每份文件的职责、优先级、第一阶段 19 份文件、实践来源映射及分阶段建设路线，统一维护在：

[文件清单与建设路线 V0.1](file-catalog-and-roadmap-v0.1.md)

## 4. 方法资产分层

1. **跨项目通用方法：** 需求澄清、任务拆分、架构分析、编码、测试、审查、交接和发布等。
2. **游戏类型方法：** RPG、塔防、动作冒险、解谜、模拟经营等类型相关方法。
3. **项目实践案例：** 从真实项目中提炼的经验、适用边界和验证证据，以原始资料链接作为追溯入口。

项目专用规则仍由各项目自己的权威文档维护，不迁入本通用目录。

## 5. 维护原则

- 项目需求、设计基线、代码、测试结果和制作人决策是项目事实依据；提示词和通用方法不能取代它们。
- 先检查已有方法和系统，优先复用，避免重复建设。
- 每项方法明确输入、执行步骤、约束、输出和验收标准。
- 区分草稿、试用、已验证和已废弃；单次成功不等于稳定可复用。
- 案例保留来源项目、原始文件链接、提炼结果、验证范围和已知局限。
- 同一方法只维护一个权威版本；优先更新既有文件，避免近似内容不断分叉。
- 工具专属命令、参数和限制放在 `14-tool-adapters/`，通用工作流程不依赖特定工具。

## 6. 当前状态与边界

- 总体目录与文件规划：已确认。
- 本次提交内容：规划基线和文件清单。
- 第一阶段基础方法文件：已建立，成熟度仍为草稿。
- 首批真实工程来源核查：已完成，案例提炼见 [工程实践案例提炼 V0.1](examples/engineering-practice-cases-v0.1.md)。
- 自动模拟游玩案例 SIM-01：已完成来源核查与方法提炼，详见 [SIM-01 案例](examples/simulation-playthrough-case-v0.1.md)；方法仍为草稿。
- 中断恢复案例 REC-01：已核查当前生效协作规范、0036/0037 工作量登记与报告、相关任务记录；详见 [REC-01 案例](examples/context-recovery-case-v0.1.md) 和 [中断恢复方法](09-context-and-recovery/interruption-and-recovery.md)，方法仍为草稿。
- 多 AI 协作案例 MAC-01：已核查项目派发指南、PREP 工作包、双轨原则及当前协作约束；详见 [MAC-01 案例](examples/multi-agent-collaboration-case-v0.1.md) 和 [08 多 AI 协作方法](08-multi-agent-collaboration/README.md)，方法仍为草稿。
- 跨项目验证：尚未开始；不得把来源项目的单次实践直接标为通用已验证。
- 提示词批量整理与历史资料迁移：尚未开始。
- 实际游戏开发、运行测试、模拟游玩和验收：本阶段不执行。

本目录属于 `todoCommon` 通用待办与知识沉淀范围。后续若要把通用方法应用到某个具体游戏，仍需先遵循该项目自己的设计审批、任务建立和验收流程。

关联记录：[WP-0003｜AI-First 游戏开发与提示词体系](../../wishPoolGame/README.md)


## 7. 第一阶段建设进度

第一阶段基础文件已建立，包含治理规范、需求与任务规划、架构复用、AI 编码范围、自动模拟游玩、证据化验收、公共提示词模板和案例登记规则。详细文件清单见[文件清单与建设路线](file-catalog-and-roadmap-v0.1.md)。

**当前状态：第一阶段基础文件已创建；方法成熟度均为草稿；尚未进行项目实践验证。** 本次仅建立通用文档，不代表对具体游戏执行了开发、测试或验收。


## 8. 第二阶段：真实工程案例提炼

已读取首批任务模板、任务链、协作规范、AI 派发指南、设计与代码对照记录、工作量统计工具说明及图片生成批次计划，并将提炼结果集中记录在 [工程实践案例提炼 V0.1](examples/engineering-practice-cases-v0.1.md)。

来源状态已明确区分：当前生效规范、项目专用指南、尚未采用的提案、工具验收记录和待执行计划。随后已核查自动模拟游玩相关 Work Order 0041–0044、0072、0093、0095，并新增 [SIM-01 案例](examples/simulation-playthrough-case-v0.1.md)，同步完善 [自动模拟游玩方法](06-testing-and-debugging/simulation-playthrough.md)。历史执行结果仅按来源文档记录，不代表本轮重新运行；跨项目验证尚未开始。已完成中断恢复相关规范和记录核查，但尚未找到可证明真实中断后成功恢复的完整事件；REC-01 仅为流程候选，不是已验证案例。


## 9. 中断恢复实践提炼

已核查当前生效的协作规范 §10、§12.6，0036/0037 工作量登记与 0036 阶段/最终报告，以及 Work Order 0207–0209。提炼出“先恢复事实，再恢复执行”的方法：恢复会话上下文后，重新核对 Git、实际文件、任务步骤和外部副作用，再从首个未完成步骤继续。

新增：
- [09-context-and-recovery/README.md](09-context-and-recovery/README.md)
- [中断与安全恢复方法](09-context-and-recovery/interruption-and-recovery.md)
- [REC-01 实践案例](examples/context-recovery-case-v0.1.md)

**证据边界：** 当前生效规范已明确交接与继续规则；工作量登记明确包含恢复会话关联。但本次没有找到某次 ESC、Token 耗尽、断网或进程异常中断后成功恢复的完整事件证据。因此方法和案例均保持草稿，不声称已验证。未执行任何实际中断演练。


## 10. 多 AI / 多会话协作方法建设

已核查项目专用 B 线派发指南、可并行提前准备工作包、A/B 双轨机制、当前生效协作规范、任务模板和开发任务链。基于这些来源建立多 AI 协作方法入口，覆盖角色职责、工作包派发、并行执行、共享资源保护、成果整合和会话交接。

新增：
- [08-multi-agent-collaboration/README.md](08-multi-agent-collaboration/README.md)
- [角色与职责设计](08-multi-agent-collaboration/role-and-responsibility-design.md)
- [工作包拆分与派发](08-multi-agent-collaboration/task-dispatch.md)
- [并行执行与依赖控制](08-multi-agent-collaboration/parallel-execution.md)
- [共享资源与写入冲突防护](08-multi-agent-collaboration/shared-resource-protection.md)
- [成果整合与冲突解决](08-multi-agent-collaboration/integration-and-conflict-resolution.md)
- [多会话交接协议](08-multi-agent-collaboration/collaboration-handoff.md)
- [MAC-01 实践案例](examples/multi-agent-collaboration-case-v0.1.md)

**证据与成熟度限制：** 已核查的项目指南证明工作包派发、依赖登记、资源边界和集成者顺序更新规则存在；但没有找到多个 AI 并行执行并最终完成集成的完整实证，也没有并行效率、冲突率或返工数据。MAC-01 不是并行开发成功案例，全部方法保持草稿。ooooGame99 当前生效规则仍限制同一时间由一个会话写入，本次建设不改变该规则。

本阶段没有启动并行代理、创建 worktree/分支、修改游戏代码或运行测试、构建、部署和发布。新增的验证方案仅用于未来在目标项目明确授权后开展低风险试点，不构成对 ooooGame99 当前单一会话写入规则的修改。


## 11. 多 AI 协作验证方案

已新增 [多 AI 协作验证方案与度量 V0.1](08-multi-agent-collaboration/validation-and-metrics.md)，为未来获准的低风险试点定义准入条件、P0/P1/P2 分级、单执行者对照、协调/集成/返工指标、停止条件和成熟度门槛。该方案只是验证设计，不代表已执行试点或取得效率数据，也不改变 ooooGame99 当前同一时间由一个会话负责写入的规则。


## 12. AI 工具适配层建设

已建立 [14-tool-adapters 工具适配层](14-tool-adapters/README.md)，首批覆盖工具选择、Claude Code、Codex、能力对比和其他工具适配模板。通用方法继续由 00–13 主题维护，14 目录只记录工具专属操作与限制。

**证据与成熟度边界：** 内容依据截至 2026-12-24 可访问的官方文档整理；未在用户设备核实工具版本、账号功能、配置或权限，也未执行任何 CLI 命令或启用 hooks/MCP。全部适配文档保持草稿。工具能力不代表目标项目授权；项目规则与用户批准优先。

## 13. AI-First 标准任务执行入口

已新增统一任务执行入口，将任务契约、范围控制、工具适配、中断恢复、验证和交付要求整合为一套工具无关流程：

- [标准任务执行入口](templates/standard-task-entry.md)：统一任务卡、执行阶段、阶段门、停止条件、恢复规则和交付报告。
- [Claude Code 启动模板](14-tool-adapters/claude-code-task-entry.md)：映射 CLAUDE.md、会话恢复、权限、hooks、Skills 和 subagents。
- [Codex 启动模板](14-tool-adapters/codex-task-entry.md)：映射 AGENTS.md、配置来源、审批/沙盒、MCP 和 Skills。

推荐流程是“一份任务定义，多种工具入口”：先定义任务事实和授权，再选择工具；工具差异不得改变任务范围或验收标准。

**成熟度与边界：** 三份文件均为草稿，完成了文档整合和官方资料核查，尚未在真实 Claude Code/Codex 环境执行，也未进行跨项目试用。本阶段只新增和更新本目录内的文档，不涉及游戏开发、测试、构建、部署或发布。

## 14. AI-First 任务生命周期管理

已建立从请求提出到任务关闭和复盘的通用生命周期方法，补齐标准任务启动入口之前的登记、分流、排序和准备，以及执行之后的审查、验收、归档和反馈。

核心文档：
- [任务生命周期总览](03-requirement-and-planning/task-lifecycle-overview.md)
- [任务提出、接收与登记](03-requirement-and-planning/task-intake-and-registration.md)
- [任务优先级与依赖管理](03-requirement-and-planning/priority-and-dependency-management.md)
- [任务状态与进度管理](03-requirement-and-planning/task-state-and-progress.md)
- [任务验收、关闭与复盘](07-review-and-acceptance/task-closure-and-retrospective.md)
- [任务生命周期记录模板](templates/task-lifecycle-record.md)

整体流程：提出 → 登记 → 澄清/分流 → 评估/排序 → 准备就绪 → 承诺执行 → 执行中 → 审查/验收 → 关闭/归档 → 复盘/反馈。

AI 可协助整理信息、分析优先级、发现依赖、汇总状态和起草报告；优先级承诺、资源分配、范围变更、风险接受和最终验收由授权决策者确认。

**成熟度与边界：** 本阶段完成通用方法文档与模板建设，全部保持草稿；未在任何项目中创建或更新实际任务、重排任务优先级、改变任务状态或执行项目工作。未运行测试、构建、部署或发布。

## 15. AI-First 任务管理系统载体与架构设计

已建立任务管理系统的载体比较和逻辑架构设计，重点解决任务事实的权威归属、统一身份、多个 AI 会话领取任务、历史审计和跨系统同步问题。

核心文档：
- [任务管理载体方案比较](03-requirement-and-planning/task-management-storage-options.md)：比较 Markdown/Git、GitHub Issues/Projects、数据库和混合架构。
- [任务管理参考架构](04-architecture-and-engineering/task-management-reference-architecture.md)：定义逻辑组件、数据边界、数据流、一致性和权限原则。
- [统一任务 ID 与关系模型](03-requirement-and-planning/task-identity-and-linkage.md)：稳定 ID、任务关系和外部 ID 映射。
- [任务领取与并发控制](08-multi-agent-collaboration/task-claim-and-concurrency-control.md)：租约、心跳、fencing token、过期恢复和幂等。
- [任务历史与审计轨迹](13-knowledge-management/task-history-and-audit-trail.md)：当前快照、追加式事件、决策和证据追溯。
- [任务管理架构决策记录模板](templates/task-management-architecture-decision-record.md)：为最终选型和实施批准保留正式记录。

**当前结论：** 暂不选定 Markdown/Git、GitHub Issues/Projects、数据库或混合架构中的任何一种为最终平台。先明确任务规模、并发数量、权限、查询、离线/导出和运维约束，再通过 ADR 决定是否进行低风险载体验证。

**关键原则：** 每项任务只有一个权威写入源；其他系统是只读投影、缓存或证据存储。任务生命周期状态与执行领取租约分离。任务 ID 永久稳定，不随标题、状态、负责人或平台变化。

**成熟度与边界：** 本阶段完成方案比较和逻辑架构草稿；未创建 GitHub Issues/Projects、数据库、API、MCP 或同步服务，未接入 AI 工具，也未进行并发测试或真实任务试点。所有新增方法保持草稿。

## 16. AI-First 任务管理核心数据模型与接口契约

在载体比较和逻辑参考架构之后，进一步定义跨工具共用的数据语义、状态转换、接口操作和一致性要求。

核心文档：
- [任务领域数据模型](04-architecture-and-engineering/task-domain-data-model.md)：定义 Task、TaskRelation、Actor、ClaimLease、Decision、AuditEvent、Evidence、ExternalReference 和 TaskRevision。
- [任务状态机](03-requirement-and-planning/task-state-machine.md)：定义状态集合、合法转换、转换条件和角色权限边界。
- [任务管理 API 契约](04-architecture-and-engineering/task-management-api-contract.md)：定义创建、查询、更新、领取、续租、释放、证据、审查和关闭等逻辑操作，以及幂等、版本和错误语义。
- [AI 工具统一任务访问契约](14-tool-adapters/shared-task-access-contract.md)：定义 Claude Code、Codex 等工具共用的任务访问、执行、交付和恢复行为。
- [任务管理契约一致性检查清单](04-architecture-and-engineering/task-management-contract-conformance.md)：未来对具体实现做设计/测试审查时使用。

**本阶段设计约束：** 数据模型只定义逻辑字段，不绑定物理数据库；API 契约不绑定 REST/GraphQL/MCP；工具适配器不改变任务语义；状态与租约分离；所有写入遵循身份授权、版本条件和幂等规则。

**成熟度与边界：** 新增文件均为草稿。没有创建 OpenAPI、数据库 Schema、API 服务、MCP server 或工具插件；没有运行契约测试、并发测试或工具试点。物理实现和传输协议须在载体选型 ADR 批准后决定。


## 24. AI-First 任务管理系统技术选型与 MVP 设计

**状态：技术选型分析、MVP 范围、试点计划和部署模式草稿已建立；最终技术决策与试点均未批准或执行。**

新增：
- [技术选型比较](04-architecture-and-engineering/task-management-technology-selection.md)：比较 Markdown + Git、GitHub Issues + Projects、数据库 + API 和混合架构，给出阶段式选型门槛。
- [MVP 最小范围](04-architecture-and-engineering/task-management-mvp-scope.md)：定义最小任务闭环、必需能力、非目标、安全底线和成功标准。
- [低风险试点计划](04-architecture-and-engineering/task-management-pilot-plan.md)：定义试点准入、场景、指标、停止条件、回退和结果记录；未执行。
- [部署与运行模式比较](04-architecture-and-engineering/task-management-deployment-options.md)：比较纯 Git、GitHub 原生、本地/自托管、托管云服务和混合运行模式。
- 更新 [任务管理架构 ADR 模板](templates/task-management-architecture-decision-record.md)：增加部署责任、运行参数、MVP/试点批准门。

**当前建议（待批准）：**
1. 暂不建设数据库/API，避免在并发和查询需求尚未证实前增加运维负担。
2. 将 Markdown + Git 与 GitHub Issues + Projects 保留为轻量候选，后续 ADR 只能选定一个任务权威写入源。
3. 若选择的载体不支持原子领取，先采用单写者/协调者串行派发，不把 Issue 指派或 Git 标签视为排他锁。
4. 只有明确批准 ADR、试点环境、参与者、权限和回退方案后，才进入最小试点。

**成熟度与证据边界：** 新增文档均为草稿。GitHub 官方资料核查了 Projects API 的访问权限和字段/项目项管理方式，但未在本账户验证实际权限、配置或 API 操作。没有创建 Issue/Project、数据库、API、MCP、同步服务或自动化；没有执行试点、并发测试、性能测试、成本测算、构建、部署或发布。本阶段只修改 `todoCommon/04-ai-first-development/` 内文件。
