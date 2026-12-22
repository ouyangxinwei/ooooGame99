# 0074 第一章当前 main 的 Node 26 全量测试执行与证据采集

> **已归档（2026-12-22）。** 最终结果见[归档索引](README.md)；游戏规则以 `design/` 为准。文中的状态和“待实施”是当时的记录。

## 0. 任务元数据

- 任务编号：0074
- 类型：QA / 自动化测试执行 / 版本证据采集
- 状态：暂缓执行；制作人 2026-12-21 决定跳过测试、先继续设计；任务保留待后续恢复
- 路线：A 线
- 所属阶段/章节/功能：第一章 A01–A06 主线自动模拟验证
- 专业领域/部门：QA、工程验证、集成
- 优先级：P0
- 创建日期 / 最近更新：2026-12-21
- 执行责任人：待指定
- 参与角色/协作者：QA 执行者；参谋负责证据口径复核
- 审查者：待指定
- 制作人审批：已接受本项验证方向；不包含代码修复或扩大范围授权
- 依据工程规范版本：本任务为测试执行与证据记录，不修改工程实现

## 1. 背景与目标

0071 已完成 A01–A06 主线连续性只读审查，0072 已定义当前 main 的 Node 26 自动化验证标准，0073 已盘点设计、代码、测试源码与体验证据差异。当前最重要的证据缺口，是尚无针对当前 main HEAD 的 Node 26 全量测试运行结果。

本任务目标是使用仓库已有的 test-only GitHub Actions 工作流 `Game Tests - Node 26`，对启动时所选定的 main SHA 执行完整 `npm test`，保存可追溯的运行、环境、结果和失败信息。

本任务只验证既有测试，不代表第一章正式内容完成、浏览器体验通过或制作人验收通过。

## 2. 任务关系（协作网络）

- 父目标/拆分来源：第一章 A01–A06 主线自动模拟验证。
- 前置依赖：
  - 0072：`production/work-orders/0072-chapter1-mainline-autosimulation-validation-and-evidence-standard.md`，提供验证入口、证据等级和报告标准。
  - 0073：`production/work-orders/0073-chapter1-design-implementation-evidence-gap-inventory.md`，提供当前待验证差距。
- 输入来源：当前 main 的 `package.json`、`.github/workflows/test-game-node26.yml`、既有 `tests/` 测试套件。
- 本任务交付给：制作人、参谋、后续必要的缺陷调查/修复任务。
- 后续任务：若失败，针对首个真实失败原因创建独立调查/修复任务；若通过，由制作人决定是否进入 E2 浏览器自动模拟验证。
- 关联任务：0071、0072、0073。
- 关系类型：DEPENDS_ON / TESTS / HANDOFF_TO。
- 关系说明：本任务依赖 0072 的验证口径；对当前 main 的全量 Node 测试执行并交付证据。

## 3. 执行者开始前必须阅读

- `production/work-orders/0072-chapter1-mainline-autosimulation-validation-and-evidence-standard.md`
- `production/work-orders/0073-chapter1-design-implementation-evidence-gap-inventory.md`
- `package.json`
- `.github/workflows/test-game-node26.yml`
- GitHub Actions 中 `Game Tests - Node 26` 工作流的运行记录。

## 4. 执行指令（可直接复制给 QA/执行者）

### 目标

在当前 main 的明确 SHA 上运行 Node 26 全量游戏测试，并形成可复核证据。

### 具体工作

1. 开始前重新读取 main HEAD，记录完整 commit SHA、短 SHA、读取时间；不得沿用本工作单创建时的 SHA 作为执行时版本。
2. 检查 `package.json` 的 Node engine 与 test script，以及 `.github/workflows/test-game-node26.yml` 是否仍与 0072 描述一致。
3. 打开 GitHub Actions 的 `Game Tests - Node 26` 工作流，使用 `Run workflow`，选择 `main` 分支并手动启动。
4. 等待该次 run 完成；确认 run 的 event 为 `workflow_dispatch`，并核对 run head SHA 与步骤 1 记录的 main SHA 一致。若不一致，不能将结果记作目标 SHA 的验证证据。
5. 记录 Node/npm 版本、完整测试命令、run URL、run ID、head SHA、开始/完成时间、结论、测试统计。
6. 若失败，保留首个失败用例、错误输出、失败步骤与日志链接；只做证据整理和根因初步分类，不在本任务内直接修改代码或测试。
7. 若通过，记录实际通过统计，并明确这仅为 E1 Node 自动化证据；不得推断 E2 浏览器、E3 真人键盘/触屏、E4 手柄或制作人体验验收通过。

### 修改/制作范围

- 仅更新本任务的执行记录。
- 不修改游戏源代码、测试源码、工作流、依赖、地图、事件、存档或验收清单。
- 如发现需要修复的问题，另建任务并关联本任务的 run 和日志。

### 禁止事项

- 不运行或触发 Pages 部署工作流。
- 不通过改动 `game/**`、`tests/**`、`prototype/**` 或 `package.json` 来制造测试触发。
- 不修改 Node 版本、npm 脚本或 workflow 以追求通过。
- 不删减、跳过或弱化失败测试。
- 不把旧 commit 的历史 run 结果记为当前 SHA 的测试结果。
- 不因 E1 通过而勾选真人/制作人验收项目。
- 不把支线 0058–0061 或 0069 纳入本次主线门槛。

### 遇到新问题时如何处理

- 若 workflow 不可运行、权限不足或 run 无法对应目标 SHA：记录阻塞证据，不改用未经批准的替代流程。
- 若测试失败：保存完整失败信息，先判断是测试断言、环境/依赖、测试间状态污染还是产品逻辑问题；未经制作人确认不扩大为架构重构。
- 若执行前发现 main 已前进：以实际启动时选定的 main SHA 为准，并记录 SHA；如启动后 main 又前进，不影响已固定 SHA 的 run 证据。

## 5. 交付物与 Definition of Done

必须交付：

- 当前 main 的完整执行 SHA。
- GitHub Actions workflow run URL、run ID、触发方式、结论。
- Node/npm 版本与 `npm test` 执行摘要。
- 总测试数、通过数、失败数、跳过数（以实际报告为准）。
- 失败时的首个失败项、错误摘要、日志链接与建议调查方向；通过时注明 E1 通过及其边界。
- 本任务执行记录更新和 README 索引状态更新。

验收标准：

- run 的 head SHA 与报告中的目标 SHA 一致。
- 使用指定的 `Game Tests - Node 26` test-only workflow。
- 结果可由 run URL 和日志复核。
- 未发生 Pages 部署、代码修改或测试范围变更。
- 明确列出未执行的 E2/E3/E4 验收。

## 6. 执行记录（待填写）

- 执行者/角色：待填写
- 开始与结束日期：待填写
- 执行基线 main SHA：待填写（执行时重新读取）
- Workflow：Game Tests - Node 26
- Run ID / URL：待填写
- 触发事件：待填写
- Node / npm 版本：待填写
- 命令：`npm test`
- 结果：待执行
- 测试统计：待执行
- 实际完成内容：工作单已建立；测试执行待进行。
- 未完成内容与原因：尚未取得本次 Actions run 结果。
- 修改文件：本工作单及总索引（文档）。
- 实际执行的检查及结果：创建前只读核对了 package.json、test-only workflow、0072 和 0073；未运行测试。
- 未执行的测试：Node 26 全量测试、浏览器自动模拟、真人键盘/触屏、手柄。
- 已知问题、风险和假设：GitHub Actions 手动启动需具备相应仓库权限；测试结论仅对精确 head SHA 有效。
- Commit SHA / PR / GitHub 链接：待补充执行记录提交。
- 执行者自检结论：待填写。

## 7. 审查、测试与验收记录

- 参谋初审：工作单范围与 0072 一致；待执行后复核证据。
- 独立审查：待执行。
- QA 测试：待测试。
- 制作人实际验收：待验收；本任务的 E1 结果不替代制作人体验验收。
- 最终状态：Ready / 待实际测试。
- 验收日期：待填写。

## 8. 交接记录

- 当前接手状态：未执行测试；没有待恢复的运行进程。
- 下一步第一项行动：重新读取 main HEAD，再手动启动 `Game Tests - Node 26` 并确认 run head SHA。
- 接收方：待指定 QA/执行者。

## 9. 问题与后续

- 新建缺陷/调查/修复任务：仅在真实失败出现后创建。
- 需要制作人决定的事项：E1 结果出来后，决定是否安排 E2 浏览器自动模拟验证。
- 后续任务建议：
  - E1 失败：建立针对首个真实失败原因的调查/修复任务。
  - E1 通过：评估是否进行 E2 浏览器自动模拟；占位文本和历史文档清理另行排序。
- 可复用经验：以 workflow run 的 head SHA 为证据锚点；测试源码覆盖不等于实际运行通过。

## 10. 本任务边界声明

本任务只授权按既有配置执行 Node 26 全量测试和记录证据，不授权修复代码、改动测试/工作流、执行部署、开发支线或进行范围外重构。制作人于 2026-12-21 决定当前先跳过测试、继续设计；本任务暂缓执行但不取消，后续恢复时须重新读取 main HEAD。真人键盘/触屏和未来手柄体验仍保留为后续工作，不阻塞本次 E1 验证。
