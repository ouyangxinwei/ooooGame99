# 状态管理全仓机械化检索与测试验证 V0.1

## 1. 目标

对 `main` 当前版本执行可复查的全仓机械化检索与测试验证，补足上一轮静态审计的证据缺口。

本阶段聚焦：
- Flag ID：定义、写入、读取、动态生成、测试引用。
- World：所有 `world.*` 子域的创建、赋值、更新、删除、读取、存档边界。
- Autopilot：所有字段的写入/清零位置，尤其 ARRIVED 的生产入口及 stallSteps 的完整生命周期。
- 测试：执行现有测试和静态检查，保存真实退出码与 CI 结果。

## 2. 执行前基线

1. 确认当前分支、HEAD SHA、工作区状态。
2. 固定本次审计目标 commit SHA；若审计期间 main 前进，明确报告仍针对哪个 SHA。
3. 记录 Node.js / npm 版本、lockfile 和 package scripts。
4. 先读取项目贡献规范、`CLAUDE.md` / `AGENTS.md`（若存在）及 CI workflow。
5. 不覆盖用户已有修改，不清理或重置工作区。

## 3. 机械化检索范围

### A. Flag ID

至少检索：
- 所有 flags 的定义和默认值；
- `setFlags`、`flags`、事件完成/选项等写入入口；
- requires、requiresFlags、dialogue variants、refusal hints、quest、marker、story progress 等读取条件；
- puzzle 派生 flags、模板/动态 ID；
- validator、data-check、tests 中的 ID 和断言。

交付一张可机器复查的清单，字段包括：ID/生成表达式、定义位置、writer、reader、validator、test、是否动态、审计判断。将动态 ID 单独列出，不能把模板表达式误当作单个静态 ID。

### B. World 生命周期

搜索所有 `world` 访问，分类：
- 初始化；
- 属性/子域创建；
- 赋值和更新；
- 删除/清空；
- 读取/条件判断；
- save encode/decode/validation；
- 测试。

逐个子域形成 create → update → cleanup/restore → persistence 生命周期链。区分对象整体替换与嵌套属性写入，避免只搜索 `world.` 漏掉解构或别名访问。

### C. Autopilot

对以下字段及源码实际存在的其他字段执行写入点清单：
- `phase`、`planId`、`stepIndex`、`routeId`、`waypointIndex`
- `bestDistance`、`stallSteps`、`stuckReason`
- `actionSent`、`waitSteps`、`seenLineIndex`

逐个记录初始化、写入、递增、清零、checkpoint 重建、validator、测试。专门核对：
- ARRIVED 是否有真实生产写入；
- 若没有，所有读取点是否属于不可达/遗留分支；
- stallSteps 在 walk/combat 间的重置和切换边界；
- terminal phase 是否允许存档、恢复或继续执行。

## 4. 测试验证

1. 根据 package scripts 选择项目定义的测试命令，不猜测脚本名。
2. 先执行与本主题直接相关的测试，再执行完整测试套件和静态检查（若仓库定义）。
3. 记录命令、执行环境、目标 SHA、开始/结束状态、退出码、失败测试和日志位置。
4. 若可通过 GitHub Actions 验证，优先检查目标 SHA 对应的 workflow run；不得把其他 SHA 的成功 run 作为本次证据。
5. 不触发部署、不修改 workflow、不重试失败 job，除非另获明确授权。
6. 测试失败时先分类环境问题、既有失败、与本次审计相关失败；不擅自修复。

## 5. 执行环境边界

- 有本地仓库 checkout 和 shell 时，执行 `rg`、AST 脚本及测试。
- 若只有 GitHub 文件读取能力，则只能进行逐文件静态核对；必须报告无法执行本地命令，不能宣称已完成机械化全仓扫描。
- GitHub Actions 只有在已有目标 SHA 的 run 时才作为执行证据；本计划不自动授权手动触发 workflow。
- 不将 GitHub 搜索未命中解释为不存在，不将测试文件存在解释为测试通过。

## 6. 交付物

- `state-management-mechanical-search-results-v0.1.md`：检索命令、覆盖范围、Flag/World/Autopilot 写入点清单、ARRIVED 判断。
- `state-management-test-verification-v0.1.md`：测试命令、目标 SHA、退出码、失败摘要或无法执行原因。
- `state-management-follow-up-decisions-v0.1.md`：根据检索和测试证据更新的最小后续决策。
- 更新本目录 README，登记交付物及未完成项。

## 7. 验收标准

- 审计目标 commit SHA 明确。
- 每项机械化检索命令及结果可复现。
- 动态 Flag ID 与静态 ID 分开处理。
- World 子域和 Autopilot 字段有 writer/reader/cleanup/validator/test 对照。
- ARRIVED 有明确的“找到生产入口”或“在明确检索范围内未找到”结论。
- 测试执行结果有命令和退出码；未执行则明确标注。
- 所有缺陷只形成建议，不在本阶段修改游戏逻辑、数据或测试代码。

## 8. 权限边界

本阶段授权：读取仓库、机械化检索、运行不修改源文件的检查/测试、编写和提交审计文档。

本阶段不授权：修改游戏逻辑、数据、测试、依赖、CI workflow；触发部署；重跑失败 CI；执行破坏性 Git 操作。
