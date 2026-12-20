# Claude Code 工作量统计工具（第一版 0.1.0）

- 依据：[claude-code-workload-tracking-design-v0.2.md](../../production/06-engineering/claude-code-workload-tracking-design-v0.2.md)（当前生效）
- 运行环境：Python 3.11 及以上，仅标准库；不安装依赖、不使用 Hooks、不修改 Claude Code 配置。
- 状态：**工具开发验收通过**（制作人 2026-12-20）。0036 试点已于同日获批启动，登记记录见 [0036 工作量统计试点登记](../../production/03-progress-records/0036-workload-tracking-pilot-registration.md)。

## 1. 工作方式

登记任务 → 在每个参与会话中关联 → 需要时事后读取本机 Transcript 生成报告。工具不参与 Claude Code 运行过程，报告可随时重复生成，结果只取决于登记数据和 Transcript。

## 2. 使用步骤

以下命令在仓库根目录执行。

1. 登记任务（输出 task_id）：

   ```powershell
   python tools/claude-workload-tracker/start_task.py --number 0036 --name "A03 森林遭遇与最小战斗闭环"
   ```

2. 在每个参与该任务的 Claude Code 会话中，让 Claude 执行一次（恢复会话、新会话、由其他会话启动的子会话都要各自执行）：

   ```powershell
   python tools/claude-workload-tracker/link_session.py <task_id>
   ```

   只统计关联时刻之后的数据；重复执行不改变最早的关联时刻；一个会话只能关联一个任务。

3. 生成阶段报告（可反复执行）：

   ```powershell
   python tools/claude-workload-tracker/finish_task.py <task_id>
   ```

4. 任务结束前补录测试、确认属于本任务的提交：

   ```powershell
   python tools/claude-workload-tracker/finish_task.py <task_id> --add-test --command "node --test" --exit-code 0 --result "通过 N/N"
   ```

   ```powershell
   python tools/claude-workload-tracker/finish_task.py <task_id> --confirm-commit <SHA>
   ```

5. 结束任务并生成最终报告（可加 `--export <路径>` 把 Markdown 报告另存，例如存入任务证据目录）：

   ```powershell
   python tools/claude-workload-tracker/finish_task.py <task_id> --close
   ```

## 3. 数据位置

| 内容 | 位置 |
|---|---|
| 任务登记、会话关联、人工补录、报告 | `%USERPROFILE%\.claude-workload\tasks\<task_id>\`（仓库外；可用环境变量 `CLAUDE_WORKLOAD_HOME` 改位置） |
| 读取的 Transcript | `%USERPROFILE%\.claude\projects\<项目>\<会话ID>.jsonl` 及其 `subagents\` 目录（只读；`CLAUDE_CONFIG_DIR` 或 `CLAUDE_WORKLOAD_PROJECTS_DIR` 可改） |

报告只含时间、Token 数值、会话 ID、Git SHA 与提交标题、人工补录的测试；写出前检查本机路径、用户名、账号标识和邮箱，发现即拒绝写出。

## 4. 统计口径

- **Token**：只读 assistant 记录 `message.usage` 的四个字段；按 `message.id` 在任务范围内全局去重；排除 `<synthetic>` 与 API 错误记录；同一 id 的 usage 不一致时不计入；缺失不当作 0。按“主会话 / 子会话 / 子代理 × 模型”分列。
- **时间**：
  - 任务墙钟历时 = 结束登记 − 开始登记；
  - 活跃时间 estimate = 主会话回合与子代理区间的并集（估算值）；
  - 代理累计时长 = 各区间直接相加。
  - 回合以人类或其他会话的输入（`turnOrigin`）开始；只使用 user / assistant / system 记录的时间，先排序再计算。
- **子代理**：`<会话ID>/subagents/agent-*.jsonl`；首条 user/assistant/system 记录早于关联时刻的子代理整体不计入。
- **Git**：起止 SHA、分支、工作区状态、区间提交；默认“归属不确定”，仅 `--confirm-commit` 的提交标“已确认”；起点不是终点祖先时不计算区间。
- **测试**：只来自人工补录；未补录即“未采集”。

## 5. 验证记录（2026-12-20）

| 项目 | 结果 |
|---|---|
| 单元测试 `python -m unittest discover -s tools/claude-workload-tracker/tests` | 16/16 通过（Python 3.11.9 与 3.14） |
| 真实样本 Token 核对 | 对一个含 8 个子代理的已有会话，工具结果与按 requestId 独立去重的计算四项完全一致，冲突 0 |
| 本机演练（非 0036，数据放临时目录） | 登记 → 在开发会话中关联 → 启动 1 个子代理 → 补录测试 → 结束 → 重算，均成功；子代理 Token 与独立计算一致；关联前启动的子代理被正确排除 |
| 演练发现并修复 | ①子代理开头带入时间早于启动的附件记录，导致被误判为关联前 → 时间改为只用 user/assistant/system 记录；②未提交文件路径首字符被截断 → 修复；均已补回归测试 |

## 6. 已知限制

- 活跃时间为估算值，包含回合内等待用户批准或回答的时间，可能偏高。
- 每个会话最后一个回合以最后一条记录为止；会话仍在进行或异常退出时可能不完整。
- 未验证：Hooks（第一版不用）、单会话内模型切换、复制类会话是否带入父会话历史、上下文压缩后的记录形态、长时间多主会话的真实任务。全局去重可防止重复历史被重复计数，但未经真实样本证实。
- 演练时长很短（不足 1 分钟），只证明流程与口径正确，不代表长任务下的表现。
- Claude Code 升级后应重新运行单元测试，并抽查一次真实会话的 Token 核对。
