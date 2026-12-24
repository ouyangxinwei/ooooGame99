# AI 工具统一任务访问契约 V0.1

- 成熟度：草稿
- 适用对象：Claude Code、Codex、其他 AI 编码/研究代理及人工工作台
- 关联：[工具适配总则](README.md) · [标准任务入口](../templates/standard-task-entry.md) · [API 契约](../04-architecture-and-engineering/task-management-api-contract.md) · [任务领取协议](../08-multi-agent-collaboration/task-claim-and-concurrency-control.md)

## 1. 目标

不同 AI 工具可以使用各自的启动指令、会话机制、文件上下文和审批界面，但必须遵守同一套任务语义。工具适配器负责“如何接入”，不能决定“任务规则是什么”。

## 2. 统一工作流程

1. **发现：** 按 Task ID 或授权查询条件读取任务。
2. **理解：** 读取目标、非目标、验收条件、依赖、权威资料和路径边界。
3. **资格检查：** 确认任务状态可执行、依赖已满足、无冲突租约、权限充分。
4. **领取：** 通过权威协调接口原子领取；未取得有效租约不得进行获准写入。
5. **执行：** 遵守范围和权限；定期记录检查点、证据和阻塞。
6. **交付：** 提交变更引用、测试证据、已知限制和未完成事项。
7. **移交审查：** 请求审查并释放执行租约；不能自行伪造验收。
8. **恢复：** 会话恢复时重新读取权威任务、版本、租约、工作区和外部副作用状态。

## 3. 工具适配器必须实现的逻辑能力

| 能力 | 说明 | 必需性 |
|---|---|---:|
| read_task | 按 ID 读取任务和版本 | 必需 |
| read_authoritative_refs | 获取任务依赖的权威文件/链接 | 必需 |
| check_permissions | 确认当前主体可做的操作 | 必需 |
| claim_task | 原子领取任务 | 并发执行必需 |
| update_progress | 提交检查点和进度 | 必需 |
| update_task | 条件更新可编辑字段 | 写入必需 |
| submit_evidence | 登记交付和验证证据 | 必需 |
| request_review | 请求独立审查 | 必需 |
| release_lease | 完成/暂停/退出时释放租约 | 使用租约时必需 |
| recover_session | 恢复时重新核对任务和副作用 | 长任务必需 |

若底层载体不支持某能力，适配器必须明确报告“不可用”并采用批准的保守流程；不能假装已获得并发保护。

## 4. 统一上下文包

每次启动任务，工具应收到：
- task_id、task_version、title、objective；
- lifecycle_state、priority、project_id；
- scope_in、scope_out、acceptance_criteria；
- dependencies、source_refs、authoritative_refs；
- allowed_paths、forbidden_paths；
- permission_grants、required_approvals；
- claim/lease 状态及 fencing_token（若适用）；
- checkpoint、known_risks、stop_conditions；
- output_requirements 和 evidence_requirements。

缺少安全执行所需的关键字段时，应暂停并请求补充，而不是自行扩大范围。

## 5. 工具可变行为与不可变规则

可由适配器映射：
- 如何将上下文放入 CLAUDE.md、AGENTS.md、会话提示词或 MCP 工具；
- 如何显示任务进度；
- 如何管理本地会话恢复；
- 如何展示审批请求和工具权限。

不得由适配器擅自改变：
- Task ID 和状态语义；
- 权威数据源；
- 允许/禁止修改路径；
- 验收条件和批准者；
- 租约、版本和幂等规则；
- 证据等级及完成声明。

## 6. 工具返回的标准交付包

- task_id、task_version_before/after；
- execution_actor、session_id；
- outcome：completed / partial / blocked / failed / stopped；
- summary；
- changed_files / commits / external_effects；
- checks_run：命令、范围、结果、时间；
- evidence_refs；
- known_limitations；
- remaining_work；
- lease_status；
- review_requested；
- next_action。

没有实际执行的检查必须明确写“未执行”，不能留空后暗示通过。

## 7. 恢复与重复领取

- 工具启动时先读取当前状态，不能假定上次会话仍持有租约。
- 租约失效后停止写入，核对工作区和外部副作用，再申请新租约。
- 发现相同 task_id 已由其他会话有效领取时，不允许继续并行写入。
- 只读研究可并行，但需标明只读角色和证据归属。
- 交接时交付检查点和证据链接，不把聊天摘要当唯一事实。

## 8. 最小一致性要求

所有工具适配器必须遵循：
1. 同一个 task_id 指向同一个逻辑任务。
2. 同一状态值在所有工具中含义相同。
3. 写入带版本条件和身份认证。
4. 重试遵循幂等键。
5. 工具能力不扩大任务授权。
6. 不支持原子领取时采用单一协调者串行派发。
7. 所有完成声明必须引用交付物和证据。

## 9. 成熟度

本文为通用适配契约草稿。未实现 Claude Code/Codex 的真实 API 调用、MCP server、插件、会话注入或 conformance test。各工具适配文件需在未来按此契约逐项映射和验证。
