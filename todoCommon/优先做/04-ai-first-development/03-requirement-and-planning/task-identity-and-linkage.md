# 统一任务 ID 与关系模型 V0.1

- 成熟度：草稿
- 关联：[任务生命周期总览](task-lifecycle-overview.md) · [任务管理参考架构](../04-architecture-and-engineering/task-management-reference-architecture.md) · [任务生命周期记录模板](../templates/task-lifecycle-record.md)

## 1. 目标

让任务在标题变化、状态变化、负责人变化、仓库迁移或工具更换后仍可被稳定引用；同时保留请求、父子任务、依赖、交付物和历史决策之间的关系。

## 2. ID 设计原则

1. ID 一经分配永久不变，不复用、不因任务关闭而回收。
2. ID 不编码可变业务属性，例如状态、优先级、负责人、项目阶段。
3. ID 应可在聊天、文件名、Issue、commit 和报告中复制引用。
4. 外部平台原生 ID 与内部 Task ID 分开保存。
5. 创建入口应防止并发分配重复 ID。
6. 任务合并、拆分、替代时保留旧 ID 和关系，不静默重命名或删除历史。

## 3. 推荐逻辑格式

推荐以内部稳定标识作为主键，例如：

`TASK-<ULID>`

示例（仅格式示意）：`TASK-01J8Z6M2Q7K4V9N3P5R0A1B2C3`

若任务只由单一中心登记，也可使用可读顺序号，如 `TASK-000123`；但必须由唯一分配器生成，不能让多个离线会话各自猜测下一个编号。

选择 ULID/UUIDv7 类标识时，优点是分布式生成不依赖中心计数器；代价是较长、不便人工口述。选择顺序号时，优点是短且易读；代价是需要集中分配和冲突处理。此处建议的是逻辑格式，不代表已选定某个库或实现。

## 4. 不要把 ID 与状态混在一起

不推荐：
- `TODO-2026-HIGH-CLAUDE`：优先级和工具会变化。
- `BUG-OPEN-0001`：类型和状态可能改变。
- `PROJECT-A-SPRINT-3-001`：项目归属或迭代可能迁移。

推荐：
- 永久主 ID：`TASK-...`
- 类型、项目、状态、优先级、负责人作为独立字段。
- 旧编号或外部平台编号作为别名/引用。

## 5. 任务关系类型

| 关系 | 方向 | 语义 | 约束 |
|---|---|---|---|
| parent_of / child_of | 有向 | 史诗/父任务与子任务 | 一个任务可有多个层级；避免循环 |
| depends_on | 有向 | 当前任务依赖另一任务 | 需区分硬依赖与软依赖；依赖图不得有环 |
| blocks | 有向 | 一个任务阻塞另一个任务 | 与 depends_on 互为表达视角，避免重复事实 |
| duplicates | 对等/有向 | 重复请求或重复任务 | 保留原始来源和合并去向 |
| supersedes | 有向 | 新任务替代旧任务 | 旧任务保留关闭理由和新任务链接 |
| derived_from | 有向 | 由需求、缺陷、决策或请求派生 | 来源对象可以不是任务 |
| relates_to | 对等 | 一般关联 | 不表示执行依赖 |
| delivers | 有向 | 任务产生交付物 | 交付物有自己的版本/URL |
| validates | 有向 | 任务或证据验证另一对象 | 记录验证范围和证据 |
| follows_up | 有向 | 复盘或验收产生后续任务 | 不重新打开已关闭任务 |

避免同时维护相互矛盾的 `blocks` 与 `depends_on` 双份记录；建议存储一种规范关系，再由界面反向展示。

## 6. 外部 ID 映射

任务可关联 GitHub Issue、PR、项目卡片、文件、数据库记录或第三方工单。映射记录至少包括：

| 字段 | 说明 |
|---|---|
| task_id | 内部稳定 ID |
| system | 外部系统标识 |
| object_type | issue / pull_request / document / run 等 |
| external_id | 外部系统原生 ID |
| canonical_url | 可访问的对象链接 |
| relation | tracks / implements / documents / validates 等 |
| sync_role | authority / projection / reference |
| last_observed_at | 最近核对时间 |
| mapping_status | active / stale / missing / replaced |

同一 Task ID 可有多个外部引用，但每类可变任务事实仍只能有一个权威写入源。外部对象 ID 不替代内部 Task ID，除非未来 ADR 明确决定将某平台原生 ID 作为内部主 ID。

## 7. 任务拆分、合并和迁移

- **拆分：** 原任务可转为父任务/已拆分状态，创建新子任务；记录拆分时间、理由和映射。
- **合并：** 选定一个保留任务，其余标记为重复/合并并链接到保留项；来源和讨论不得丢失。
- **替代：** 新任务通过 supersedes 关联旧任务；旧任务关闭并保留替代原因。
- **迁移：** 保留内部 Task ID，更新外部映射；记录迁移批次和核对结果。
- **删除：** 原则上使用归档/撤销状态而非物理删除；依法或按保留策略必须删除时，保留允许的最小删除审计记录。

## 8. 防止重复创建

登记时按标题关键词、来源 URL、项目、类型和内容摘要检索候选项。匹配结果只是候选，不应仅凭相似度自动合并。AI 可以建议重复关系，授权负责人确认。创建接口应支持幂等请求 ID，避免网络重试生成多个任务。

## 9. 推荐最小字段

`task_id`、`title`、`project_id`、`task_type`、`lifecycle_state`、`priority`、`created_at`、`created_by`、`updated_at`、`version`、`source_refs[]`、`relations[]`、`owner`、`acceptance_criteria`。

具体载体可采用不同字段名，但语义必须有映射表。

## 10. 成熟度

本文件为草稿。尚未生成真实任务 ID、迁移项目任务、创建 GitHub Issues 或建立数据库约束。ID 方案应在载体选型和并发模型明确后，通过 ADR 批准。
