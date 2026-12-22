# 0042 建立独立的 Node 26 全量测试工作流

> **已归档（2026-12-22）。** 最终结果见[归档索引](README.md)；游戏规则以 `design/` 为准。文中的状态和“待实施”是当时的记录。

## 0. 任务元数据

- 任务编号：0042
- 状态：工作流已被 GitHub 识别为 active；首次实际运行待手动触发
- 路线：A 线（当前实际产品开发）
- 所属阶段/章节/功能：0039 / 第一章 CH01-A01～A06 / S1-02
- 专业领域/部门：程序、QA、集成
- 优先级：P0
- 创建日期 / 最近更新：2026-12-21
- 执行责任人（唯一）：参谋（工作流建立与运行结果追踪）
- 参与角色/协作者：程序执行者、QA
- 审查者：参谋初审；建议后续独立审查 workflow 权限和触发边界
- 集成责任人：参谋
- 制作人审批：已批准
- 依据工程规范版本：software-development-standard-v0.1

## 1. 背景与目标

0041 确认正式游戏全量测试入口为根目录 `npm test`，项目统一要求 Node 26。原 Deploy Game Site workflow 在测试成功后会继续部署 GitHub Pages，不适合作为日常纯测试入口。

本任务新增独立的手动触发 GitHub Actions workflow，只执行正式全量测试，不部署、不上传 Pages、不修改游戏代码。工作流提交到默认分支后，需手动触发并记录真实结果，作为 0039 S1-02 的当前测试证据。

## 2. 任务关系（协作网络）

- 父目标/拆分来源：0039 第一章垂直切片提升计划，S1-02。
- 前置依赖：0041 S1-01 只读基线采集；已完成。
- 输入来源：package.json、software-development-standard-v0.1.md、现有 tests/、.github/workflows/deploy-prototype.yml。
- 本任务交付给：0039 S1-02 全量自动化测试与后续 S1-03 自动驾驶主线验证。
- 后续任务：若全量测试通过，进入 S1-03；若失败，按失败证据建立修复任务。
- 关联任务：0038、0039、0041。
- 关系类型：DEPENDS_ON / INPUT_FROM / HANDOFF_TO / TESTS。
- 关系说明：0042 提供无部署副作用的正式全量测试入口；测试结果回填 0039/0041，不代替整章验收。

## 3. 执行者开始前必须阅读

- [0039 第一章垂直切片提升计划](0039-first-chapter-vertical-slice-upgrade-plan.md)。
- [0041 第一章 S1 模拟验证基线采集](0041-first-chapter-s1-simulation-baseline.md)。
- [工程规范与决策记录](../../06-engineering/README.md)及 software-development-standard-v0.1.md。
- package.json 和 tests/。
- 本任务创建的 .github/workflows/test-game-node26.yml。

## 4. 执行指令（可直接复制给 AI/开发者）

### 目标
建立并验证一个只运行游戏全量自动化测试的手动 GitHub Actions 工作流。

### 具体工作
1. 使用 GitHub Actions 的 `workflow_dispatch` 作为唯一触发方式，不配置 push、pull_request 或 schedule。
2. 在 GitHub-hosted Ubuntu runner 上 checkout 当前选择的分支/提交。
3. 从 package.json 的 `engines.node` 读取 Node 版本，统一使用 Node 26。
4. 打印 Node/npm 版本，执行根目录 `npm test`。
5. 不增加 npm 依赖，不运行 npm install/npm ci；项目没有 package-lock.json，且工程规范明确测试只调用 Node 自带测试运行器。
6. 不添加 Pages 权限、environment、configure-pages、upload-pages-artifact、deploy-pages 或任何发布步骤。
7. 首次手动触发后，核对 run 的 commit SHA、Node 版本、命令、退出状态、测试数/通过数/失败数；把真实结果写回任务记录。
8. 若失败，保存日志和失败测试名称；不要在本任务中顺手修改游戏代码，先报告并拆分修复任务。

### 修改/制作范围
- 允许：新增/维护 .github/workflows/test-game-node26.yml；更新本任务和总索引；读取 Actions 日志。
- 不允许：修改 game/、tests/、package.json、部署 workflow 或 Pages 配置；不改变游戏行为。
- 工作流权限限定为 `contents: read`。

### 禁止事项
- 不把 workflow 文件成功提交等同于测试成功。
- 不把历史 245/245 结果当作本次运行结果。
- 不把 C01 Reference Model 专项测试当作全量游戏测试。
- 不运行会部署 Pages 的 Deploy Game Site workflow 来代替本任务。
- 不新增依赖或 lockfile。

### 遇到新问题时如何处理
记录 workflow run URL、commit SHA、job 日志、失败用例和环境；区分 YAML/工作流配置错误与游戏测试失败。必要时另建修复任务。

## 5. 交付物与 Definition of Done

- 必须交付：独立 test-only workflow；首次真实运行记录；测试结果与后续建议。
- 文件/代码/资源路径：`.github/workflows/test-game-node26.yml`、本任务记录。
- 验收标准：
  - [x] 只有 workflow_dispatch 触发。
  - [x] 从 package.json 读取 Node 26。
  - [x] 执行 npm test。
  - [x] 没有 Pages/部署/发布步骤。
  - [x] 仅 contents: read 权限。
  - [x] GitHub Actions API 已确认工作流 ID 462051475、名称 Game Tests - Node 26、状态 active。
  - [ ] 首次实际运行完成，记录 run URL、commit、版本及测试统计。
  - [ ] 结果已交接给 0039 S1-02。
- 测试证据：首次运行待执行。
- 是否需要独立审查：建议。
- 是否需要制作人实际体验：否。

## 6. 执行记录

- 执行者/角色：参谋
- 开始与结束日期：2026-12-21 / 待首次运行完成
- 结果：工作流文件与任务记录已提交；首次实际运行待触发
- 实际完成内容：新增手动触发、Node 26、npm test 的 test-only workflow；工作流不含 Pages 权限或部署步骤。
- 未完成内容与原因：当前 GitHub connector 可读取 Actions 工作流和运行记录，但未提供 workflow_dispatch 写入/触发操作；因此本轮不能代替仓库写权限用户点击 Run workflow 或使用 GitHub CLI/API 完成触发。工作流提交到默认分支后，可在 Actions 页面手动运行。
- 修改文件：.github/workflows/test-game-node26.yml；production/work-orders/0042-test-only-github-actions-node26.md；production/work-orders/README.md。
- 关键实现/设计决定：未使用 npm ci，因为仓库没有 package-lock.json；项目工程规范要求 npm test 只调用 Node 自带测试运行器，且禁止未批准新增 npm 依赖。
- 实际执行的检查及结果：静态核对 package.json、工程规范、现有部署 workflow 与 C01 workflow；本任务 workflow 的实际 GitHub Actions run 尚未发生。
- 未执行的测试：当前 main 的 npm test；主线/自动驾驶/失败恢复/存档恢复单项测试。
- 已知问题、风险和假设：GitHub Actions 的手动 Run workflow 需要对仓库有写权限；workflow_dispatch 文件必须已存在于默认分支才会显示手动运行入口。
- Commit SHA / PR / GitHub 链接：工作流提交 `bd129b03b1cd6cf820bc05a4ae924df1ad2ea15a`；任务初始提交 `15546e8fb7fbb31204418fccc06d3cc9c0565167`；任务记录补充提交 `1047fd5f0508340217d8076505105979de2ac359`；总索引提交 `182f48900b5fa8c7316fe17e6fa89953630e1303`。工作流文件：[test-game-node26.yml](../../../.github/workflows/test-game-node26.yml)。GitHub 已识别工作流 ID `462051475` 为 active；尚无本任务首次 run 证据。
- 执行者自检结论：工作流定义符合只测试、不部署边界；待首次实际运行确认。

## 7. 审查、测试与验收记录

- 参谋初审：静态审查通过；已确认无部署步骤、无写权限、无依赖安装步骤。
- 独立审查：待执行。
- QA测试：待首次 Actions run。
- 制作人实际验收：不适用。
- 最终状态：待首次运行。
- 验收日期：待填写。

## 8. 交接记录

- 接收任务：0039 S1-02。
- 交付内容：独立 Node 26 全量测试入口；首次 run 完成后补交 run URL 和测试统计。
- 接收状态：待测试结果产生后交接。

## 9. 问题与后续

- 新建的缺陷/调查/修复任务编号：视首次测试结果决定。
- 需要制作人决定的事项：无。
- 后续任务建议：在 GitHub Actions 页面手动触发本工作流；成功后继续 0039 S1-03 自动驾驶主线验证。
- 是否更新总索引：是。
