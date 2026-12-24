# Claude Code 工具适配 V0.1

- 适用对象：Claude Code CLI 及其支持的本地/远程工作环境
- 成熟度：草稿（官方文档核查，未在目标设备实测）
- 最后核查：2026-12-24

## 1. 能力定位
Claude Code 以项目目录和会话为核心。适配重点包括项目指令、会话继续/恢复、工具权限、hooks、skills、subagents 和隔离协作能力。

## 2. 指令与配置层
| 类型 | 常见位置 | 用途与注意 |
|---|---|---|
| 项目说明 | CLAUDE.md | 项目级上下文和工作约定；确认实际引用关系 |
| 用户设置 | ~/.claude/settings.json | 个人配置，不提交项目 |
| 项目设置 | .claude/settings.json | 共享设置；提交前审查命令和权限 |
| 本地项目设置 | .claude/settings.local.json | 本机设置，不应提交 |
| Skills | 项目或用户 skills 目录 | 可复用工作流 |
| Subagents | 项目或用户 agents 目录 | 特定角色的代理指令和工具能力 |

具体文件名、搜索顺序和字段以官方当前文档为准。不得提交密钥、个人路径或机器配置。

## 3. 会话与恢复
1. 启动前确认仓库根目录、分支、HEAD 和工作区状态。
2. 明确目标、非目标、允许修改路径、验收标准和停止条件。
3. 长任务定期输出阶段进度和交接摘要。
4. 恢复会话后重新检查 Git、实际文件、命令结果和外部副作用。
5. 从首个未完成步骤继续，不重复已产生副作用的操作。

常见 CLI 使用入口为启动 claude；部分版本支持 --continue 或 --resume。具体参数、会话选择和跨目录限制必须查当前 CLI help 和官方文档，不凭记忆执行。

## 4. 权限与安全
- 使用最小必要权限；分别审查文件写入、命令执行、网络和外部服务。
- 不把自动接受权限作为默认模式。
- 项目级设置和 hooks 可能执行真实命令；信任项目或启用前先审阅。
- PreToolUse、PostToolUse、Stop、SessionStart 等事件触发时机不同；PostToolUse 不是阻止操作的安全边界。
- 官方 hooks 文档列出 command、HTTP、MCP tool、prompt、agent 等 handler；agent hooks 标注为实验能力。
- Hook 的 allow 结果不能替代权限系统和用户审批。
- 不把 API key、OAuth token、MCP 凭据写入共享文件或报告。

## 5. Hooks 适配
建议先从只读或低风险 hooks 开始：
- SessionStart：输出恢复检查提醒，不自动改文件。
- PreToolUse：按明确规则阻止危险或越界调用。
- PostToolUse：记录或提示结果；不能撤销已执行动作。
- PreCompact/PostCompact：辅助维护上下文摘要。
- Stop：提醒检查交付清单；模型自评不是测试证据。

启用前记录事件、matcher、handler、脚本路径、超时、输入输出、权限、网络、失败行为和关闭方式。本阶段不创建或启用 hooks。

## 6. Skills 与 Subagents
- Skill 适合封装触发条件、步骤和输出标准明确的工作流。
- Subagent 适合边界清晰的研究或执行角色；限制工具、输入范围和交付格式。
- 代理结论附来源和证据，协调者独立核查关键结论。
- 共享文件必须指定唯一写入责任人。
- 是否允许并行、worktree 或多个写入会话，由目标项目规范和用户批准决定。

## 7. 任务提示词骨架
~~~text
任务 ID：
目标仓库与工作目录：
当前分支 / HEAD：
目标：
非目标：
允许修改路径：
禁止修改路径：
必须遵守的项目指令：
执行步骤：
权限与外部副作用限制：
验证命令与验收标准：
停止条件：
交付要求（文件、commit、证据、未完成项）：

开始前检查仓库状态和项目规则。
超出允许范围或需要扩大权限时，先停止并请求批准。
~~~

## 8. 交付要求
报告 Claude Code 版本和环境；会话是新建/继续/恢复；仓库、分支、起止 HEAD；修改文件和 diff；执行命令及真实输出；测试结果与未执行项目；风险、外部副作用和未完成项；commit 链接（仅实际提交后提供）。

## 9. 官方文档
- Overview：<https://code.claude.com/docs/en/overview>
- Settings：<https://code.claude.com/docs/en/settings>
- Hooks：<https://code.claude.com/docs/en/hooks>
- Hooks guide：<https://code.claude.com/docs/en/hooks-guide>
- Skills：<https://code.claude.com/docs/en/skills>
- Subagents：<https://code.claude.com/docs/en/sub-agents>

CLI 参数随版本变化；执行前用当前安装版本的帮助信息确认。
