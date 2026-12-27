# 实践案例索引

本目录只登记从真实项目中提炼出的通用经验、适用边界和原始资料链接，不复制项目专用提示词、设计规则、任务卡或实现细节。

## 收录原则

- 案例必须有可定位的真实来源。
- 区分已批准规则、提案、实际实施、规划基线和已验证结果。
- 记录提炼方法及其适用条件，不把单项目做法直接宣称为通用标准。
- 明确已验证范围、未验证范围和已知局限。
- 来源变化时更新链接和状态；不再适用时标记废弃。
- 案例文档完成整理，不等于其中的方法已完成跨项目验证。

## 已完成来源核查的案例

| 文件 | 内容 | 当前成熟度 |
|---|---|---|
| [工程实践案例提炼 V0.1](engineering-practice-cases-v0.1.md) | 任务契约、任务链、协作职责、设计实现追踪、AI 持续执行提案、多 AI 派发、工作量统计、图片批次管理 | 来源已核查；通用方法仍为草稿 |
| [SIM-01｜自动模拟游玩实践案例 V0.1](simulation-playthrough-case-v0.1.md) | 主线自动模拟、全内容路线、软锁/恢复、测试分层和证据等级 | 历史 Work Order 已核查；案例方法仍为草稿 |
| [REC-01｜中断恢复与任务连续性实践提炼 V0.1](context-recovery-case-v0.1.md) | 会话恢复、Git/任务状态核对、外部副作用检查、避免重复执行 | 已核查生效规范与任务记录；未找到真实中断恢复事件；方法仍为草稿 |
| [MAC-01｜多 AI 协作实践案例提炼 V0.1](multi-agent-collaboration-case-v0.1.md) | 工作包派发、依赖分析、资源边界、单一集成者和集成级验证 | 已核查项目规则；未找到完整并行集成实证；方法仍为草稿 |

## 首批来源核查结果

| 来源 | 可提炼主题 | 来源状态 |
|---|---|---|
| [TASK-TEMPLATE.md](../../../../production/work-orders/TASK-TEMPLATE.md) | 任务契约 | 已读取；项目任务模板 |
| [development-task-chain.md](../../../../production/work-orders/development-task-chain.md) | 任务拆分与依赖 | 已读取；当前生效的项目任务链 |
| [collaboration-standard-v0.1.md](../../../../production/00-governance/collaboration-standard-v0.1.md) | 协作边界与验收 | 已读取；制作人批准、当前生效 |
| [02-AI持续开发工作体系.md](../../../../production/07-ai-development-system/02-AI持续开发工作体系.md) | 持续执行流程 | 已读取；提案，尚未采用 |
| [parallel-preparation-ai-dispatch-guide-v0.1.md](../../../../production/00-governance/parallel-preparation-ai-dispatch-guide-v0.1.md) | 多 AI 工作包派发 | 已读取；项目专用派发说明 |
| [design-code-coverage-v0.1.md](../../../../production/03-progress-records/design-code-coverage-v0.1.md) | 设计与实现覆盖审查 | 已读取；当前有效的项目对照记录 |
| [Claude Code 工作量统计工具](../../../../tools/claude-workload-tracker/README.md) | 工作量与 Token 统计 | 已读取；工具开发验收通过，试点状态见来源文档 |
| [设计—开发—审核协作总规范](../../../../production/00-governance/collaboration-standard-v0.1.md) §10、§12.6 | 会话交接与中断后继续 | 已读取；制作人批准、当前生效 |
| [0036 工作量统计试点登记](../../../../production/03-progress-records/0036-workload-tracking-pilot-registration.md)、[0037 登记](../../../../production/03-progress-records/0037-workload-tracking-registration.md) | 恢复会话关联和任务统计边界 | 已读取；真实登记记录，不证明实际发生恢复 |
| [图片生成批次计划](../../../../production/05-assets-and-tools/image-generation-batch-plan-v0.1.md) | 美术资产生成批次 | 已读取；执行规划基线，批次仍待执行 |

## 尚待核查

- 真实中断后成功恢复的完整事件证据（当前仅有生效规范、任务登记和统计报告）。
- 多 AI 并行执行与集成的完整事件证据、并行效率数据和冲突/返工记录。
- 自动模拟游玩方法在第二个独立游戏项目中的复用验证。
- 其他项目中的独立复用结果。

## 案例记录最低字段

案例编号、名称、来源项目、原始资料链接、对应通用主题、原实践目的、提炼后的通用方法、成熟度、已验证范围、未验证范围、已知局限和后续改进。

**当前边界：** SIM-01 已完成来源读取和历史执行记录提炼，但本轮没有重新执行源项目工具、测试、模拟游玩、图片生成或验收。案例方法尚未跨项目验证。


## REC-01 补充说明

REC-01 的来源包括当前生效的协作规范 §10、§12.6，0036/0037 工作量登记、0036 阶段与最终报告，以及归档任务 0207–0209。它们支持交接字段、以仓库为准、恢复会话纳入统计、提交归属人工确认和验证状态独立记录等结论。

本次未发现真实中断事件的完整恢复记录。REC-01 是依据规范与记录提炼的流程候选，不是成功恢复的实证；没有执行中断演练或测试。


## MAC-01 补充说明

MAC-01 来源于项目专用 PREP 派发指南、PREP 工作包、A/B 双轨机制、当前生效协作规范、任务模板和开发任务链。它支持工作包先做依赖分析、明确责任和文件边界、共享文件由单一集成者顺序更新，以及交付保留来源/版本/验证证据等结论。

本次未观察到多个 AI 同时执行并最终集成的完整事件。项目当前生效规则仍要求同一时间由一个会话负责写入，因此 MAC-01 只能作为通用方法候选，不能解释为 ooooGame99 已启用并行代码写入或 worktree。没有执行并行演练。\n\n后续验证方案见 [多 AI 协作验证方案与度量 V0.1](../08-multi-agent-collaboration/validation-and-metrics.md)。该文件只定义试点准入、对照设计、指标和停止条件；不代表已经批准或执行试点。
