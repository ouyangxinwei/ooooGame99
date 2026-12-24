# AI-First 任务状态机 V0.1

- 成熟度：草稿
- 关联：[任务状态与进度](task-state-and-progress.md) · [生命周期总览](task-lifecycle-overview.md) · [领域数据模型](../04-architecture-and-engineering/task-domain-data-model.md) · [接口契约](../04-architecture-and-engineering/task-management-api-contract.md)

## 1. 设计原则

任务状态表达任务生命周期，不表达 AI 会话是否在线、是否持有租约，也不表达某个测试是否通过。状态变更必须有操作者、理由和事件记录。

## 2. 推荐状态

| 状态 | 含义 | 是否可领取 |
|---|---|---:|
| proposed | 新请求，尚未完成分流 | 否 |
| triaged | 已分类，待评估或补充信息 | 否 |
| ready | 目标、范围、依赖和验收条件明确，可执行 | 是 |
| in_progress | 已有执行工作开始 | 仅按租约规则 |
| blocked | 存在明确阻塞条件 | 否 |
| in_review | 交付物已提交，等待审查 | 否 |
| changes_requested | 审查要求修改 | 是，需重新领取 |
| accepted | 验收者确认满足标准，尚待关闭归档动作 | 否 |
| closed | 生命周期关闭 | 否 |
| cancelled | 经授权取消 | 否 |
| deferred | 经授权延期/暂缓 | 否 |

项目可裁剪状态，但不能改变核心语义而不记录映射。

## 3. 合法转换

| 当前状态 | 目标状态 | 条件 |
|---|---|---|
| proposed | triaged | 完成初步分类和重复检查 |
| triaged | ready | 目标、范围、依赖、责任和验收条件足够明确 |
| triaged | deferred / cancelled | 授权者给出理由 |
| ready | in_progress | 有效领取成功且开始执行 |
| in_progress | blocked | 记录阻塞原因和解除条件 |
| in_progress | in_review | 交付物和验收证据已提交 |
| in_progress | ready | 主动暂停/释放且尚未开始或无执行进展；需说明 |
| blocked | ready | 阻塞解除并重新确认依赖 |
| blocked | deferred / cancelled | 授权决策 |
| in_review | changes_requested | 审查指出未满足项 |
| in_review | accepted | 授权验收者确认满足标准 |
| changes_requested | ready | 修改范围和验收条件已明确 |
| accepted | closed | 完成关闭记录、证据和后续事项整理 |
| deferred | triaged / ready | 重新排期并重新确认上下文 |
| closed | triaged | 仅通过显式重开事件，记录原因；也可新建 follow-up |
| cancelled | triaged | 仅在撤销取消决定且获得授权时 |

未列出的转换默认拒绝。任务不能因租约到期、due_at 到期或 AI 自称完成而自动变为 accepted/closed。

## 4. 状态转换图

```mermaid
stateDiagram-v2
  [*] --> proposed
  proposed --> triaged
  triaged --> ready
  triaged --> deferred
  triaged --> cancelled
  ready --> in_progress
  in_progress --> blocked
  in_progress --> in_review
  in_progress --> ready
  blocked --> ready
  blocked --> deferred
  blocked --> cancelled
  in_review --> changes_requested
  in_review --> accepted
  changes_requested --> ready
  accepted --> closed
  deferred --> triaged
  deferred --> ready
  closed --> triaged: authorized reopen
  cancelled --> triaged: authorized reversal
```

## 5. 状态变更契约

每次状态变更至少提供：
- task_id；
- expected_version；
- target_state；
- reason；
- actor；
- request_id / idempotency_key；
- 相关 evidence_refs 或 authority_ref（按转换需要）。

服务端检查状态机、角色权限、依赖和当前版本；成功后原子更新任务快照与审计事件。若载体不能原子更新，应采用单写者流程或事务性替代设计，不得声称原子性。

## 6. 状态与租约的组合规则

- ready + 无有效租约：可请求领取。
- in_progress + 有效租约：当前执行者拥有租约期内授权。
- in_progress + 租约过期：状态保持 in_progress，标记占用失效并进入恢复核对；不可直接再派发。
- blocked：必须释放或撤销当前租约；如果执行者仍在处理解除阻塞事项，应显式定义子任务或专用协作授权。
- in_review / accepted / closed：不允许普通执行租约继续写入任务交付；审查/验收使用独立权限。
- changes_requested：重新确认范围后回到 ready，再领取。

## 7. 角色权限建议

| 操作 | 提议者 | 执行者 | 审查者 | 验收者/负责人 |
|---|---:|---:|---:|---:|
| 创建 proposed | 是 | 可 | 可 | 可 |
| 分流/设为 ready | 可建议 | 否 | 可建议 | 是 |
| 领取/执行 | 否 | 是 | 否 | 视授权 |
| 提交 in_review | 否 | 是 | 否 | 视授权 |
| changes_requested | 否 | 否 | 是 | 是 |
| accepted | 否 | 否 | 可建议 | 是 |
| closed | 否 | 否 | 可建议 | 是 |
| cancelled/deferred | 可申请 | 可申请 | 可建议 | 是 |

具体角色由项目授权策略决定；表格不是默认授予权限。

## 8. 例外与重开

- 需要跳过状态时，记录例外理由、授权者、影响和补偿检查。
- 重开 closed 任务必须保留原关闭记录，并追加 reopen 事件；不能删除旧审计历史。
- 已取消任务优先创建新任务并关联来源；只有确实是撤销取消决定才重开。
- 状态迁移失败时返回当前状态和版本，要求重新读取，不得强制覆盖。

## 9. 成熟度

本文件为建议状态机草稿。尚未映射到真实项目状态、未实现转换守卫、未做状态迁移测试。项目采用前需通过任务管理 ADR 确认。
