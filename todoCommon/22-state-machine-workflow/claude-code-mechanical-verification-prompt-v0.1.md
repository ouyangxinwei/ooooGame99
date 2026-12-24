# 状态管理全仓机械化检索与测试验证：Claude Code 执行提示词 V0.1

> 用途：将本提示词交给已打开 `ouyangxinwei/ooooGame99` 本地仓库的 Claude Code。
> 对应计划：[state-management-mechanical-verification-plan-v0.1.md](state-management-mechanical-verification-plan-v0.1.md)
> 本文只授权只读审计、测试执行和本地审计报告生成；不授权修改游戏实现或自动提交/推送。

---

## 一、任务目标

请严格按照仓库中的 `todoCommon/22-state-machine-workflow/state-management-mechanical-verification-plan-v0.1.md` 执行状态管理全仓机械化检索与测试验证。

本次只验证现状，不做重构，不修复代码，不改变游戏行为。重点回答：

1. Flag ID 是否存在未定义引用、悬空定义、多 writer、动态 ID 漏检或测试缺口？
2. `world` 实际有哪些子域？每个子域的创建、更新、读取、清理、恢复和持久化边界是什么？
3. Autopilot 各字段有哪些初始化、写入、递增、清零、checkpoint 重建及校验位置？
4. `AUTOPILOT_PHASE.ARRIVED` 是否存在真实生产写入？如果未找到，检索范围和检索方式是否足以支持这一结论？
5. 项目现有测试和静态检查在本次审计目标 SHA 上是否通过？

不得预设需要引入状态机框架、Flag Manager、World Manager 或其他新抽象。

## 二、第一步：保护现场并固定审计基线

执行任何检索或测试前：

1. 输出仓库路径、当前分支、HEAD SHA、`git status --short` 和工作区是否干净。
2. 若工作区存在未提交修改：
   - 不得 stash、checkout、reset、clean、rebase 或覆盖任何文件；
   - 记录状态并继续只读审计；
   - 如运行测试可能覆盖生成文件或改变工作区，先评估风险；无法确保安全时暂停相关测试并说明原因。
3. 固定审计目标 SHA，并在所有报告中引用该 SHA。
4. 记录 `node --version`、`npm --version`、lockfile 类型及 `package.json` scripts。
5. 阅读项目根目录及相关目录中的 `CLAUDE.md`、`AGENTS.md`、贡献规范和相关 CI workflow（若存在）。
6. 确认当前检出的代码与 GitHub `main` 是否一致；若不一致，不要擅自 pull，明确差异。

## 三、Flag ID 全量检索

请使用本地检索工具（优先 `rg`，必要时辅以 AST/脚本）覆盖整个仓库的生产代码、数据、校验代码和测试。

### 检索要求

- 找出 Flag ID 的静态定义、默认值、写入入口、读取/消费入口。
- 覆盖故事事件、事件完成、选项、requires/requiresFlags、dialogue variants、refusal hints、quest、marker、story progress 等使用位置。
- 单独分析 puzzle 派生 flags，追踪其从 puzzle 数据、位置或状态生成的表达式。
- 搜索 validator、内容检查脚本、测试中的 Flag ID。
- 检查多 writer、定义后无 reader、reader 无定义、拼写差异、测试只引用但生产数据不存在等情况。
- 识别动态 ID、模板字符串、拼接表达式、映射生成等；不得把动态表达式误判为单个静态 ID。
- 对无法静态解析的动态生成逻辑，列出表达式、调用链和无法自动判定的原因。

### 输出表格

至少包含：

| Flag ID / 动态表达式 | 定义/来源 | Writer | Reader | Validator | Tests | 类型 | 判断/待确认 |
|---|---|---|---|---|---|---|---|

报告必须给出实际执行的命令、搜索目录/排除项、结果统计和代表性命中位置。若采用 AST 脚本，附脚本内容或可复现方法。

## 四、World 生命周期全量检索

不要只搜索字面量 `world.`。同时检查：

- `world` 对象整体赋值、替换、初始化；
- `world` 的解构、别名、参数传递、对象 spread；
- 子域属性赋值、嵌套属性写入、递增/递减；
- delete、清空、重建、恢复；
- save encode/decode/validation；
- tests 中的构造和断言。

为每个实际发现的子域建立生命周期记录：

| 子域 | 创建/初始化 | Writer/Updater | Reader | Cleanup | Restore | Save 边界 | Tests |
|---|---|---|---|---|---|---|---|

明确区分：
- `world` 整体替换；
- 子域对象替换；
- 子域内部字段修改；
- 仅读取；
- 仅测试构造。

不得仅凭此前报告中出现过 `encounter`、`perception` 就假设只有这两个子域。以本次检索结果为准。

## 五、Autopilot 字段写入点全量检索

先读取当前版本 Autopilot 状态对象的实际字段定义，再逐一检索所有字段。至少核对：

- `phase`
- `planId`
- `stepIndex`
- `routeId`
- `waypointIndex`
- `bestDistance`
- `stallSteps`
- `stuckReason`
- `actionSent`
- `waitSteps`
- `seenLineIndex`

如果发现其他字段，也必须纳入。

每个字段记录：

| 字段 | 初始值 | 所有写入点 | 递增/递减 | 清零/删除 | checkpoint 重建 | Validator | Tests |
|---|---|---|---|---|---|---|---|

重点专项：

### ARRIVED
- 检索常量定义、所有引用、所有对象构造、属性赋值、状态转换和测试。
- 区分“读取 ARRIVED”“比较 ARRIVED”“真正写入 phase=ARRIVED”。
- 搜索直接赋值、对象字面量、展开合并、变量别名、辅助函数间接写入。
- 若未发现生产写入，只能表述为“在本次明确列出的检索范围和方法内未发现”，不能绝对声称全仓不存在。
- 评估其读取分支是否可能由外部输入、恢复数据或其他模块产生。

### stallSteps
- 完整列出 walk、combat/encounter 及其他用途的写入点。
- 追踪递增、清零、阶段切换和 checkpoint 重建。
- 判断跨模式复用是否可能造成计数语义污染；只提出证据支持的风险，不擅自修复。

### Terminal phase 与存档
- 检查各终态是否允许保存、恢复、继续执行或被重新初始化。
- 将生产代码行为与 validator 约束、测试断言分别列明。

## 六、测试与静态检查

先以当前 `package.json` 为准确认脚本，不得猜命令。

根据仓库当前脚本，评估并执行适当检查，通常包括：

- `npm test`
- `npm run check`
- `npm run links`

如有必要，先执行与本主题直接相关的测试，再执行完整套件。记录：

- 命令原文；
- 目标 HEAD SHA；
- Node/npm 版本；
- 退出码；
- 通过/失败/跳过数量；
- 失败用例名称和关键错误；
- 是否产生或修改工作区文件。

不得为了让测试通过而修改源代码、测试、依赖、lockfile 或配置。不得触发部署，不得手动重跑失败 CI。GitHub Actions 只能使用与本次目标 SHA 精确对应的 run 作为该 SHA 的 CI 证据；其他 SHA 的结果必须明确标为历史参考。

若测试因环境、依赖安装或工作区状态不能安全执行，记录原因，不要伪报通过。

## 七、交付报告

在本地生成以下三个 Markdown 文件（建议放在仓库外的临时报告目录，或先输出到 Claude Code 会话，不要直接覆盖仓库文件）：

1. `state-management-mechanical-search-results-v0.1.md`
   - 审计目标 SHA、环境和检索命令；
   - Flag ID 清单及动态 ID 分析；
   - World 子域生命周期表；
   - Autopilot 字段写入点表；
   - ARRIVED 专项结论；
   - 检索覆盖范围、排除项和证据限制。

2. `state-management-test-verification-v0.1.md`
   - 测试/检查命令；
   - 目标 SHA、环境、退出码；
   - 失败/跳过详情或无法执行原因；
   - 对应 CI run（若有）及其 SHA。

3. `state-management-follow-up-decisions-v0.1.md`
   - 将发现分为“已确认事实 / 风险推断 / 待验证”；
   - 对每个问题给出证据位置；
   - 区分无需改动、只需补测试、需要最小修正、需要进一步设计；
   - 不把建议写成已批准任务；
   - 明确本次没有实施任何逻辑修复。

报告中的行号必须对应本次审计目标 SHA。不要用旧报告中的行号替代本次核对。

## 八、严格禁止事项

本次没有授权以下操作：

- 修改任何游戏生产代码、数据、测试代码；
- 修改 package.json、lockfile、依赖或构建配置；
- 修改 GitHub Actions workflow；
- 修改设计文档或 Work Order 来伪装成已批准事项；
- 自动修复 lint/test；
- stash、reset、clean、checkout 覆盖用户工作；
- 创建分支、提交 commit、push 或创建 PR；
- 触发部署或手动触发 CI workflow。

如果发现疑似缺陷，记录证据和建议，停止在审计层面。

## 九、结束时必须给出的摘要

最终回复请按以下格式汇报：

1. **审计基线**：分支、目标 SHA、工作区状态。
2. **检索覆盖**：Flag、World、Autopilot 的命令和覆盖范围。
3. **关键发现**：尤其 ARRIVED 和 stallSteps。
4. **测试结果**：每条命令、退出码、失败摘要。
5. **交付文件**：三个报告的准确路径。
6. **未完成项**：无法执行或无法静态判定的内容。
7. **权限确认**：明确说明没有修改源代码、测试、依赖、CI，也没有提交或推送。

完成后请把三个报告内容或文件交还给用户，由用户决定是否进入下一步审查和提交。
