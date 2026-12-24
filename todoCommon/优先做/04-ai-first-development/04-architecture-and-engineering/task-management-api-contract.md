# AI-First 任务管理 API 契约 V0.1

- 成熟度：草稿
- 决策状态：平台无关逻辑接口；非已部署 API
- 关联：[领域数据模型](task-domain-data-model.md) · [状态机](../03-requirement-and-planning/task-state-machine.md) · [领取与并发控制](../08-multi-agent-collaboration/task-claim-and-concurrency-control.md) · [工具访问契约](../14-tool-adapters/shared-task-access-contract.md)

## 1. 目标

为人类、AI 工具适配器和自动化提供一致的任务操作语义。本文描述逻辑操作和请求/响应字段，不规定 REST、GraphQL、MCP 或 CLI 的最终传输形式。

## 2. 通用请求上下文

所有写操作应携带：
- request_id：单次调用关联 ID；
- idempotency_key：同一逻辑操作重试时保持不变；
- actor：调用主体；
- source_system：调用工具或系统；
- expected_version：适用时的乐观并发条件；
- correlation_id：将多个相关操作串联起来。

服务端必须从已认证身份推导实际权限；不能只相信请求体中的 actor 字段。

## 3. 逻辑操作清单

| 操作 | 输入重点 | 成功结果 | 主要拒绝原因 |
|---|---|---|---|
| create_task | title、objective、project、type、criteria、source | Task + ID + version | 重复候选、字段无效、无权限 |
| get_task | task_id、include 选项 | Task 快照及 version | 不存在、无读取权限 |
| list_tasks | filter、cursor、limit、sort | items、next_cursor、as_of | 参数无效、无权限 |
| update_task | task_id、patch、expected_version | 更新后 Task + 新 version | 版本冲突、字段不可改、无权限 |
| change_state | task_id、target_state、reason、expected_version | 新状态 + AuditEvent | 状态转换非法、缺少批准 |
| claim_task | task_id、actor/session、expected_version、idempotency_key | Lease + fencing_token | 已领取、依赖未满足、状态不允许 |
| heartbeat_lease | lease_id、fencing_token | expires_at 更新 | 租约失效、token 过期 |
| release_lease | lease_id、fencing_token、reason | lease released | 非持有者、token 不匹配 |
| submit_evidence | task_id、evidence metadata | Evidence reference | 无权限、证据元数据无效 |
| request_review | task_id、delivery summary、evidence refs | 状态进入 in_review | 条件未满足、无权限 |
| record_review | task_id、decision、findings | changes_requested / accepted | 无审查权限、证据不足 |
| close_task | task_id、closure summary、expected_version | closed + audit event | 未 accepted、关闭条件未满足 |
| list_history | task_id、cursor、filters | AuditEvent page | 无权限 |

所有操作的具体输入字段以领域模型和状态机为准。

## 4. 响应结构

成功响应的逻辑结构：
- data：Task、Lease、Evidence 或事件对象；
- request_id：本次请求 ID；
- idempotency_replayed：是否返回先前成功结果；
- server_time：服务端时间；
- warnings：非阻断提示，如投影延迟。

分页查询额外返回 next_cursor 和 as_of。列表结果应标注快照时间，避免被误认为实时强一致数据。

## 5. 错误结构

错误至少包含：
- code：稳定机器可读错误码；
- message：简短说明；
- retryable：是否适合重试；
- request_id；
- current_version/current_state（适用时）；
- retry_after（适用时）；
- details：不泄露敏感数据的字段级说明。

建议错误码：
- NOT_FOUND
- VALIDATION_FAILED
- UNAUTHORIZED
- FORBIDDEN
- STATE_TRANSITION_INVALID
- VERSION_CONFLICT
- CLAIM_CONFLICT
- LEASE_EXPIRED
- FENCING_TOKEN_STALE
- DEPENDENCY_NOT_READY
- IDEMPOTENCY_KEY_REUSED
- RATE_LIMITED
- AUTHORITY_UNAVAILABLE
- PROJECTION_STALE
- INTERNAL_ERROR

客户端不得将未知错误当成成功。

## 6. 幂等规则

- create_task、claim_task、change_state、submit_evidence、close_task 等可能因网络重试而重复的写操作必须支持幂等。
- 相同 actor + operation + idempotency_key + 相同请求内容，应返回同一逻辑结果。
- 相同 key 但不同请求内容，应返回 IDEMPOTENCY_KEY_REUSED。
- 幂等记录应有明确保留窗口；超过窗口后客户端必须先查询事实，不能盲目重试。
- 幂等成功响应不得重复执行外部副作用。

## 7. 并发更新

- update_task 和 change_state 必须携带 expected_version 或等价条件。
- 版本不匹配返回 VERSION_CONFLICT，并提供当前可见版本；客户端重新读取、合并并再次请求。
- 领取必须原子执行，不能用“先 list 再 claim”的客户端流程代替服务端协调。
- 对受保护资源的写入携带 fencing_token；目标资源不支持验证时采用单写者或人工协调。
- 租约失效后禁止旧会话继续更新；恢复流程见领取与并发控制文档。

## 8. 查询与分页

- 默认分页，限制最大 page size；稳定排序必须有唯一 tie-breaker。
- cursor 应绑定过滤条件/排序版本，避免翻页时重复或漏项。
- 查询结果返回 as_of；若来自投影，标明 freshness 或 projection lag。
- list_tasks 不得承诺跨所有外部系统的即时一致性，除非架构明确提供该保证。

## 9. 权限与高风险动作

权限至少拆分为 read、create、edit、claim、heartbeat、release、submit_evidence、review、accept、close、admin、external_effect。发布、删除、邮件发送、支付、数据库迁移等副作用必须有独立授权，不因任务领取自动获得。

## 10. 事务边界

在支持事务的实现中，任务快照变更与对应审计事件应在同一事务中提交。若外部事件通知不能同事务完成，使用 outbox/重试/去重等可靠投递模式；不得先报告通知成功再确认持久化。

跨平台同步不是一个隐式事务。同步失败应可观察、可重试、可对账。

## 11. 兼容性与版本

- 契约版本独立于任务记录 version。
- 增加可选字段优先向后兼容；删除/改名/语义变化需升级契约版本。
- 客户端必须容忍未知可选字段，但对未知状态或权限操作应安全失败。
- 枚举扩展需公布兼容策略。
- 工具适配器不得自行改变字段含义或状态转换。

## 12. 成熟度与边界

本文是平台无关 API 契约草稿，不是 OpenAPI 文件或已部署服务。未创建 endpoint、MCP 工具、鉴权系统、队列或数据库。具体传输协议需待载体选型后通过 ADR 批准。
