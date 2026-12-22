# 0037 工作量统计登记记录

- **状态**：已登记，统计进行中；会话关联待 0037 开发会话启动时执行
- **依据**：[claude-code-workload-tracking-design-v0.2.md](../06-engineering/claude-code-workload-tracking-design-v0.2.md)（当前生效）；做法沿用 [0036 试点登记](0036-workload-tracking-pilot-registration.md)
- **工具**：[tools/claude-workload-tracker/](../../tools/claude-workload-tracker/README.md) 0.1.0
- **批准**：制作人 2026-12-21 最终批准 0037，并决定开工前登记工作量统计（见 [0037 任务单](../work-orders/archive/0037-a04-a05-old-waterway-and-sourceflow-restoration.md)第 0 节）

## 1. 登记信息

| 项目 | 内容 |
|---|---|
| 任务 | 0037｜A04 旧水道遗迹与 A05 源流节点恢复 |
| task_id | `0037-20261221T005331Z` |
| 登记开始时间（UTC） | 2026-12-21T00:53:31.680Z |
| 起始 Git | `2a4b4c2`（main）；工作区仅有与本任务无关的未跟踪目录 `.claude/` |
| 登记时 Claude Code 版本 | 2.1.332（命令行报告值） |
| 登记时 0037 状态 | 任务单“已批准，执行中”；登记前未发现 0037 代码提交或开发会话 |
| 数据位置 | 本机用户目录下 `.claude-workload/tasks/0037-20261221T005331Z/`（仓库外） |
| 登记核对 | 登记后生成一次报告：关联会话 0、Token 0，与登记一致 |

## 2. 统计边界

1. 从登记时刻开始统计，不补算登记前的设计、审核、批准工作。
2. 只统计执行过 `link_session.py` 的会话，且只计其关联时刻之后的记录。
3. 本登记工作所在的会话不关联 0037，不计入 0037。
4. 本登记记录及各阶段报告的提交位于 0037 Git 区间内，但不属于 0037；结束时不得确认为 0037 提交。
5. 区间内提交与未提交修改默认“归属不确定”，结束时人工逐条确认。
6. 测试结果在结束时人工补录；未补录即“未采集”。

## 3. 0037 开发会话须执行

每个参与 0037 的 Claude Code 会话（主会话、恢复会话、新会话、由其他会话启动的子会话）开始工作前，在仓库根目录执行一次：

```powershell
python tools/claude-workload-tracker/link_session.py 0037-20261221T005331Z
```

每完成一个明显阶段（如开发完成、审查完成、最终验收），生成阶段报告并另存（累计值，阶段用量 = 本份 − 上一份）：

```powershell
python tools/claude-workload-tracker/finish_task.py 0037-20261221T005331Z --export production/03-progress-records/0037-workload-reports/<序号>-<阶段名>.md
```

0037 结束时：补录测试（`--add-test`）、由制作人确认属于 0037 的提交（`--confirm-commit`）后，再执行 `--close` 生成最终报告。

## 4. 已知限制

- 活跃时间为估算值，可能因包含等待确认时间而偏高。
- 若某个 0037 会话忘记关联，其数据不会计入；补关联只计补关联之后的部分。
- 其他限制见工具 README“已知限制”。
