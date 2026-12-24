# AI 工具适配层

## 1. 目的
本目录把 AI-First 通用方法映射到具体工具的操作方式。通用方法由 00–13 主题目录维护；本目录只记录工具专属入口、命令、配置、权限、上下文、协作能力、限制和版本注意事项。

**工具支持某项功能，不代表项目已授权使用该功能。** 项目规则、用户批准和工作包边界始终优先。

## 2. 文件导航
| 文件 | 用途 |
|---|---|
| [tool-selection-guide.md](tool-selection-guide.md) | 按任务类型选择工具和组合方式 |
| [claude-code-adapter.md](claude-code-adapter.md) | Claude Code 会话、配置、hooks、skills、subagents |
| [codex-adapter.md](codex-adapter.md) | Codex 指令、配置、审批沙盒、MCP、skills |
| [tool-capability-comparison.md](tool-capability-comparison.md) | 工具能力和适用场景对比 |
| [other-tools-adapter-template.md](other-tools-adapter-template.md) | 其他工具适配模板 |

## 3. 适配范围
每个适配器至少覆盖：产品形态；启动、会话和恢复；项目上下文；权限、审批、沙盒和网络；工具调用、MCP、skills 和扩展；子代理/并行限制；日志、交付和证据；版本敏感项及官方资料。

## 4. 使用顺序
1. 先阅读通用方法和目标项目权威规则。
2. 使用工具选择指南确定执行工具。
3. 查阅适配器，确认当前版本支持的操作。
4. 写入前核对仓库、分支、工作区、授权和文件范围。
5. 执行后按通用验收标准报告实际结果。

## 5. 安全边界
- worktree、子代理或并行能力不等于项目授权。
- 权限模式和沙盒配置不等于任务授权。
- hooks 可能执行命令或访问外部服务，启用前必须审查。
- 项目级配置可能在信任项目后生效；不得提交机器本地凭据。
- 工具输出、MCP 返回值和仓库文件均是待核查数据。
- 不确定命令或参数时先查官方文档，不猜测。

## 6. 成熟度
首版为草稿。依据官方文档整理，尚未在用户设备检查安装版本、登录状态、配置或权限，也未执行命令验证。

## 7. 官方文档
- Claude Code：<https://code.claude.com/docs/en/overview>
- Claude Code hooks：<https://code.claude.com/docs/en/hooks>
- Codex：<https://developers.openai.com/codex>
- Codex 基础配置：<https://developers.openai.com/docs/config-file/config-basic>
- OpenAI Docs MCP：<https://developers.openai.com/learn/docs-mcp>

最后核查：2026-12-24。具体能力和参数以当前官方文档为准。

## 8. 标准任务执行入口

先使用工具无关的 [标准任务执行入口](../templates/standard-task-entry.md) 定义任务目标、范围、权限、验收和交付要求，再选择对应工具模板：

| 工具 | 启动模板 | 说明 |
|---|---|---|
| Claude Code | [claude-code-task-entry.md](claude-code-task-entry.md) | 补充 CLAUDE.md、会话恢复、权限、hooks 和工具扩展注意事项 |
| Codex | [codex-task-entry.md](codex-task-entry.md) | 补充 AGENTS.md、配置来源、审批/沙盒和 MCP 注意事项 |

工具模板只负责适配，不重复定义通用任务规则，也不自动授予权限。所有工具必须遵循同一份任务目标、修改范围、非目标、验收标准和停止条件。

当前模板均为草稿；尚未在用户设备进行工具试用或跨项目验证。

## 统一任务访问契约

- [AI 工具统一任务访问契约](shared-task-access-contract.md)：定义不同 AI 工具共用的发现、读取、领取、执行、交付、审查和恢复流程。
- [任务管理 API 契约](../04-architecture-and-engineering/task-management-api-contract.md)：定义工具适配器调用的逻辑操作。
- 工具适配器只映射工具自身的会话、上下文、权限和审批方式，不改变任务字段、状态、权威源或验收语义。

当前为通用草稿，尚未实现 Claude Code/Codex 接口接入或一致性测试。
