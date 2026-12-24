# AI-First 任务领域数据模型 V0.1

- 成熟度：草稿
- 决策状态：逻辑字段与语义建议；未批准物理 Schema
- 关联：[参考架构](task-management-reference-architecture.md) · [统一任务 ID](../03-requirement-and-planning/task-identity-and-linkage.md) · [任务状态模型](../03-requirement-and-planning/task-state-machine.md) · [接口契约](task-management-api-contract.md)

## 1. 设计约束

1. 本模型定义跨载体的逻辑语义，不要求数据库表、JSON 属性或 Markdown 字段必须同名。
2. 稳定内部 ID 与外部平台 ID 分离。
3. 任务当前快照、执行租约、决策、审计事件和证据引用分离。
4. 可选字段缺失与空值含义必须区分；不得用空字符串表达未知。
5. 时间统一采用带时区的 ISO 8601 时间戳，持久化时优先 UTC。
6. 所有可变对象有版本或条件更新机制；所有事件有唯一 ID。
7. 任何示例值均为格式示例，不代表已创建真实任务。

## 2. 核心对象关系

```mermaid
erDiagram
  PROJECT ||--o{ TASK : contains
  TASK ||--o{ TASK_RELATION : links
  TASK ||--o{ CLAIM_LEASE : has
  TASK ||--o{ DECISION : records
  TASK ||--o{ AUDIT_EVENT : changes
  TASK ||--o{ EVIDENCE : references
  TASK ||--o{ EXTERNAL_REFERENCE : maps
  TASK ||--o{ TASK_REVISION : versions
```

以上是逻辑关系图。某些对象可以在轻量载体中内嵌为任务记录的一部分，但逻辑责任仍应区分。

## 3. Task：任务

| 字段 | 类型/基数 | 必需 | 语义 |
|---|---|---:|---|
| task_id | stable identifier | 是 | 永久内部主 ID |
| title | string | 是 | 简短可识别标题 |
| summary | string | 否 | 一句话概述 |
| objective | text | 是 | 预期结果 |
| task_type | enum | 是 | feature / bug / research / documentation / maintenance / operation / other |
| lifecycle_state | enum | 是 | 采用状态机定义 |
| priority | enum | 是 | critical / high / normal / low / unset |
| project_id | identifier | 是 | 所属项目 |
| parent_task_id | identifier/null | 否 | 父任务；多层级通过关系表达 |
| created_at / updated_at | timestamp | 是 | 创建/最近更新时间 |
| created_by | ActorRef | 是 | 创建者 |
| owner | ActorRef/null | 否 | 责任人或主执行者，不等于租约持有人 |
| due_at | timestamp/null | 否 | 目标日期，不代表自动超时关闭 |
| version | integer/opaque token | 是 | 乐观并发版本 |
| source_refs | Reference[] | 否 | 请求来源 |
| acceptance_criteria | Criterion[] | 是 | 可检查验收条件 |
| scope_in / scope_out | text/list | 否 | 范围内/外 |
| tags | string[] | 否 | 非权威分类标签 |
| archived_at | timestamp/null | 否 | 归档时间 |

**责任人 owner 与执行租约 actor 不同：** owner 表示任务责任归属；租约表示当前一段时间内被允许执行的会话。

## 4. TaskRelation：任务关系

| 字段 | 类型 | 语义 |
|---|---|---|
| relation_id | stable identifier | 关系 ID |
| from_task_id | identifier | 起点任务 |
| relation_type | enum | parent_of / depends_on / duplicates / supersedes / relates_to / follows_up |
| to_task_id | identifier | 终点任务 |
| dependency_kind | hard / soft / null | 仅依赖关系适用 |
| created_at / created_by | timestamp / ActorRef | 创建来源 |
| reason | text | 关系理由 |

规范关系避免重复存储反向边。父子关系和硬依赖必须防止循环。

## 5. ActorRef：执行主体

| 字段 | 类型 | 语义 |
|---|---|---|
| actor_id | stable identifier | 人、AI 代理或系统主体 |
| actor_type | human / ai_agent / system | 主体类型 |
| display_name | string | 展示名称 |
| tool_name | string/null | Claude Code、Codex 等；不作为身份主键 |
| session_id | string/null | 当前会话/运行标识 |

不能仅凭 display_name 或 tool_name 授予权限。

## 6. ClaimLease：领取租约

| 字段 | 类型 | 语义 |
|---|---|---|
| lease_id | stable identifier | 租约 ID |
| task_id | identifier | 任务 ID |
| actor | ActorRef | 获得租约的执行主体 |
| status | active / released / expired / revoked | 租约状态 |
| acquired_at | timestamp | 获得时间 |
| expires_at | timestamp | 到期时间 |
| heartbeat_at | timestamp | 最近心跳 |
| fencing_token | monotonic integer/token | 递增栅栏令牌 |
| request_id | identifier | 领取请求关联 ID |

租约到期只表示占用凭据失效，不推断任务执行结果。

## 7. Decision：决策记录

| 字段 | 类型 | 语义 |
|---|---|---|
| decision_id | stable identifier | 决策 ID |
| task_id | identifier | 关联任务 |
| question | text | 决策问题 |
| alternatives | object/list | 候选方案 |
| proposal | text | AI/执行者建议，需标注来源 |
| outcome | text/enum | 最终结论 |
| decided_by | ActorRef | 决策者 |
| decided_at | timestamp | 决策时间 |
| approval_status | proposed / approved / rejected / superseded | 批准状态 |
| authority_ref | Reference/null | 批准证据 |
| review_at | timestamp/null | 复查日期 |

AI 建议不得自动变成 approved。

## 8. AuditEvent：审计事件

必需字段：event_id、task_id、event_type、occurred_at、recorded_at、actor、request_id、source_system、schema_version。按事件类型可包含 old_value/new_value、reason、lease_id、decision_id、evidence_refs。

审计事件原则上追加，不通过覆盖历史事件来修正。敏感信息不应进入普通事件载荷。

## 9. Evidence：证据引用

建议字段：evidence_id、task_id、evidence_type、uri、description、created_at、created_by、target_revision、commit_sha、run_id、result、scope、limitations。

证据记录必须区分“执行过什么”与“证据支持什么结论”。引用链接失效时应保留来源标识和可用摘要，但不得伪造原始证据。

## 10. ExternalReference：外部映射

建议字段：reference_id、task_id、system、object_type、external_id、canonical_url、relation、sync_role、observed_at、mapping_status。

sync_role 取 authority / projection / reference。每个任务的可变事实只能有一个权威写入源。

## 11. TaskRevision：任务版本

每次受控修改递增 version，保存 revision_id、task_id、version、changed_at、changed_by、change_summary、request_id。完整差异可由审计事件或版本控制载体提供，不要求重复存储大段文件。

## 12. 字段校验规则

- ID 必须唯一且不可变。
- title、objective、project_id、task_type、lifecycle_state、priority 不得缺失。
- acceptance_criteria 至少包含一项可检查条件；探索类任务可明确标注阶段性产出标准。
- due_at 不得被解释为自动关闭时间。
- version 更新必须单调递增或使用等价的不可重放版本令牌。
- timestamp 必须包含时区。
- URI 应标注引用对象类型和权限限制；链接可访问不代表用户有访问授权。
- 未知枚举值应安全拒绝或显式兼容，不能静默映射成“完成”。

## 13. 成熟度与边界

本文件为逻辑数据模型草稿。未生成数据库 Schema、迁移文件、API DTO、真实 ID 或任务记录。物理实现须由载体选型 ADR 批准后再确定。
