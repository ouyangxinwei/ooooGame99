# Claude Code 与 Codex 能力对比 V0.1

- 成熟度：草稿
- 官方资料核查日期：2026-12-24
- 说明：比较工作机制，不比较模型智力或用户未确认的账号权益。

## 1. 能力对比
| 维度 | Claude Code | Codex | 选择时注意 |
|---|---|---|---|
| 工作面 | CLI 与相关远程/桌面环境 | CLI、IDE 等工作面 | 确认文件在实际执行环境可见 |
| 项目指令 | CLAUDE.md 及相关指令机制 | AGENTS.md | 格式和加载规则不同 |
| 配置 | 用户级与项目级 .claude 设置 | 用户 config.toml、受信任项目 .codex/config.toml | 私人配置和共享配置分离 |
| 会话 | 继续/恢复命令和会话管理 | CLI/IDE 会话能力依版本变化 | 恢复后核对工作区事实 |
| 权限 | 工具权限、审批与设置 | approval policy 与 sandbox | 关注实际文件/命令/网络边界 |
| 自动化 | hooks 事件和 handler | hooks/自动化能力按版本核查 | 钩子可能产生副作用 |
| 工作流 | Skills | Skills | 指令资产不等于执行权限 |
| 外部工具 | MCP 等集成 | MCP 等集成 | 审查认证、工具权限和数据流 |
| 多代理 | Subagents 等 | agents 配置/多代理能力 | 功能不等于项目授权 |
| 交付证据 | 会话输出、Git、命令结果、CI | 会话输出、Git、命令结果、CI | 证据标准保持工具无关 |

## 2. 选型建议
- 已有 Claude Code 工作流且项目约定围绕它建立：优先沿用，避免无必要迁移。
- 需要明确审批/沙盒配置且目标环境使用 Codex：评估 Codex 对应配置，先在低风险任务确认行为。
- 两个工具互相审查：第二个工具只读，明确基线和审查范围。
- 需要可复用流程：通用步骤留在 00–13，各工具适配层做薄映射。
- 需要自动化：先用简单手动流程，确有重复需求再引入 hooks 或 MCP。

## 3. 不可直接比较的内容
模型质量、速度和成本；用户账号可用功能；多代理数量和并行度；云端/本地文件系统是否共享；某命令在当前版本是否有效。必须在明确账号、版本、环境和任务条件后核验。

## 4. 共同最低安全基线
1. 确认仓库、分支、HEAD 和工作区。
2. 明确允许/禁止修改路径。
3. 阅读项目权威指令。
4. 使用最小权限和必要审批。
5. 不把凭据写入共享文件。
6. 外部副作用先请求批准。
7. 提交前检查 diff 和文件范围。
8. 报告真实验证结果与未执行项目。
9. 会话恢复后重新核对状态。
10. 工具成功提示不替代独立验收。

## 5. 参考资料
- <https://code.claude.com/docs/en/hooks>
- <https://code.claude.com/docs/en/hooks-guide>
- <https://developers.openai.com/docs/config-file/config-basic>
- <https://developers.openai.com/docs/config-file/reference>
- <https://developers.openai.com/learn/docs-mcp>
