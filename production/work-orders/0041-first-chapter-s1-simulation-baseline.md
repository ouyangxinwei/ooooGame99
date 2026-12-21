# 0041 第一章 S1 模拟验证基线采集

## 0. 任务元数据

- 任务编号：0041
- 状态：只读基线采集已完成；全量实际测试待执行
- 路线：A 线（当前实际产品开发）
- 所属阶段/章节/功能：0039 / 第一章 CH01-A01～A06 / S1-01
- 专业领域/部门：程序、QA、集成
- 优先级：P0
- 创建日期 / 最近更新：2026-12-21
- 执行责任人（唯一）：参谋（本轮基线调查与记录）；后续代码修复须另行明确责任人
- 参与角色/协作者：程序执行者、QA
- 审查者：参谋初审；必要时独立审查
- 集成责任人：待后续问题拆分时确定
- 制作人审批：已批准执行 S1 模拟流程验证；本任务不包含玩法范围变更
- 依据工程规范版本：software-development-standard-v0.1

## 1. 背景与目标

0039 已确定第一章当前优先推进 P0/S1 模拟流程验证。开始修复或扩大测试前，必须先确认当前 main 的真实代码、测试入口、自动驾驶入口、主线/失败恢复/存档测试覆盖及 CI 能力，避免依据旧提交、旧测试结果或不完整印象重复工作。

本任务只完成 S1-01 的只读基线采集和执行准备，不预设代码存在缺陷，也不把历史测试结果当作本次验证。

## 2. 任务关系（协作网络）

- 父目标/拆分来源：0039 第一章垂直切片提升计划，S1 模拟流程验证。
- 前置依赖：0039 S0 技术基线盘点；已完成。
- 输入来源：当前 main、package.json、tests/、game/、.github/workflows/、0035～0040 任务记录及第一章设计/验收文档。
- 本任务交付给：0039 后续 S1-02～S1-06 执行。
- 后续任务：依据本次基线结果决定是否单独创建测试执行、自动驾驶诊断或缺陷修复任务。
- 关联任务：0035、0036、0037、0038、0039、0040。
- 关系类型：DEPENDS_ON / INPUT_FROM / HANDOFF_TO / RELATED_TO。
- 关系说明：0041 提供当前可验证的执行基线；不代替 0039 的整章 S1 验收。

## 3. 执行者开始前必须阅读

- [0039 第一章垂直切片提升计划](0039-first-chapter-vertical-slice-upgrade-plan.md)。
- [0040 第一章真人输入方案与最小可玩操作闭环](0040-first-chapter-keyboard-input-and-playable-loop.md)；仅了解当前真人输入不属于 S1 门槛。
- [工程规范与决策记录](../06-engineering/README.md)及当前生效的 software-development-standard-v0.1.md。
- [Work Order 总索引](README.md)及 [TASK-TEMPLATE](TASK-TEMPLATE.md)。
- 重点代码/测试入口：package.json、game/input/autopilot.js、game/app/controller.js、tests/flows/、tests/save/、tests/rules/。
- CI：.github/workflows/ 下当前有效工作流。

## 4. 执行指令（可直接复制给 AI/开发者）

### 目标
只读检查当前 main 的 S1 执行基线，明确下一步测试应该如何运行、覆盖什么、现有 CI 能否执行，以及有哪些证据缺口。

### 具体工作
1. 记录当前 main 的最新提交 SHA、检查日期和仓库状态来源。
2. 核对 package.json 的 Node 版本要求、测试命令及测试文件数量/分类。
3. 读取自动驾驶入口和关键流程测试，确认自动驾驶从何处启动、如何推进、如何判断第一章完成，以及测试是否覆盖 A01～A06。
4. 重点核对以下测试：tests/flows/autopilot-run.test.js、mainline.test.js、encounter-failure.test.js、save-restore.test.js，以及与主线状态相关的 rules/data/save 测试。
5. 核对 CI 工作流的触发条件、Node 版本、实际执行命令、是否存在可手动触发且覆盖游戏全量测试的 workflow_dispatch。
6. 将“当前代码/测试文件存在”“测试历史曾通过”“本次实际执行通过”分开记录。
7. 输出下一步最小执行顺序：全量 npm test、主线自动驾驶、失败恢复、存档恢复；如已有测试覆盖可复用，不重复造轮子。
8. 发现潜在问题先登记证据和影响，不在本任务内修改游戏代码；若确需修复，另建任务或先报告制作人。

### 修改/制作范围
- 允许：只读仓库文件、目录、提交记录和 Actions 运行记录；新增/更新本任务文档及总索引。
- 不允许：修改 game/、tests/、package.json、工作流或线上部署配置；不得为验证方便改变游戏逻辑。

### 禁止事项
- 不把 0038 的 245/245 或其他历史结果写成本次结果。
- 不把 C01 Reference Model 专项工作流成功等同于游戏全量测试通过。
- 不把自动驾驶成功称为真人可玩或外部试玩通过。
- 不因本任务存在测试缺口就直接大规模重构或新增重复测试。

### 遇到新问题时如何处理
记录文件路径、代码入口、复现/验证方式、影响范围和证据；区分已确认缺陷与待验证假设。阻断 S1 的问题提交制作人确认后再建立修复任务。

## 5. 交付物与 Definition of Done

- 必须交付：当前 main 基线、测试目录/命令清单、自动驾驶调用链概览、CI 可执行性判断、测试覆盖矩阵、证据缺口和下一步建议。
- 文件/代码/资源路径：本任务执行记录；必要时引用现有代码和测试文件，不复制代码。
- 验收标准：
  - [x] 当前 main SHA 和核对时间可定位。
  - [x] 测试命令与 Node 版本来自当前文件，不依赖记忆。
  - [x] 自动驾驶和主线测试入口可定位。
  - [x] 失败恢复、存档恢复测试入口已核对。
  - [x] CI 是否能手动触发全量游戏测试有明确结论。
  - [x] 历史证据、本次静态检查和本次实际测试严格区分。
  - [x] 未修改游戏代码或测试配置。
- 测试证据：本任务不要求执行代码测试；若执行 npm test，必须记录实际环境、命令、退出结果和摘要。
- 是否需要独立审查：建议对基线矩阵抽查。
- 是否需要制作人实际体验：否。

## 6. 执行记录

- 执行者/角色：参谋（只读仓库基线核对）
- 开始与结束日期：待填写
- 结果：只读基线采集完成；全量实际测试待执行
- 实际完成内容：已核对当前 main SHA、Node 26 测试命令、29 个测试文件、自动驾驶调用链、A01～A06 主线测试、失败恢复/存档恢复测试及 CI 触发边界；详见第 6.1 节。
- 未完成内容与原因：当前 main 的 npm test 尚未重新执行；全量游戏测试的手动 workflow 会继续部署 Pages，本轮未触发。
- 修改文件：仅本 Work Order 与总索引（任务建立时）。
- 实际执行的检查及结果：读取当前 main SHA、package.json、测试目录、自动驾驶/控制器/关键测试、工作流定义、Actions 运行记录及历史全量测试日志；属于仓库静态检查和历史 CI 证据核对。
- 未执行的测试：npm test、单项主线/自动驾驶/失败恢复/存档恢复测试均尚未执行。
- 已知问题、风险和假设：当前没有独立的“只运行正式游戏全量测试、不部署 Pages”手动工作流；自动驾驶固定路线无通用寻路/重规划，受阻会进入 STUCK，S1 需验证现有路线稳定性。
- Commit SHA / PR / GitHub 链接：初始任务提交 `ff55b6d6a06e501d4d3709bb87c82455c9d8091c`；基线执行记录提交 `25799dfae9b8ebc60529eb8a69bf1d8781abfb4b`；总索引更新提交 `1121e0a08fe9ff3c600da40cbbd5bef3f53023af`；S1-02 交接更新提交 `11436451706561e31edb4a7fda50131f75c1fafc`。
- 执行者自检结论：只读基线采集完成；可进入 S1-02 全量测试执行准备和 S1-03 自动驾驶主线验证。

### 6.1 S1-01 只读基线采集结果（2026-12-21）

- 当前 main HEAD：e4a38a64699d0a9ec228fb15ffbe7828657ecb01。
- package.json：Node 26.x；npm test -> node --test "tests/**/*.test.js"。
- 测试文件：29 个；app 4、core 3、data 2、flows 5、input 2、rules 10、save 2、tests 根目录 1。
- 自动驾驶数据位于 game/data/autopilot-routes.js，同一文件导出 AUTOPILOT_ROUTES 和 AUTOPILOT_PLANS；不存在独立 autopilot-plans.js。
- game/app/controller.js 的 stepOnce() 每个逻辑步调用 planAutopilot(state, data)，再将返回意图交给 stepGame()；自动驾驶产生意图，规则层推进状态。
- tests/flows/mainline.test.js 已覆盖新游戏从 A01 经 A02/A03/A04/A05 到 A06，断言 chapter_complete、CP09、关键 flags/events/quests 与最终出口位置。
- tests/flows/encounter-failure.test.js 覆盖失败后最近存档恢复、重复失败不软锁、暂停后恢复、失败后继续通关等；tests/flows/save-restore.test.js 覆盖存档恢复/导入/导出/损坏存档等。
- tests/flows/autopilot-run.test.js 单独覆盖开场路径、确定性和受阻后 STUCK；完整 A01～A06 自动驾驶流程主要由 mainline.test.js 覆盖。
- Deploy Game Site 工作流有 workflow_dispatch，会运行 Node 26 和 npm test，但测试通过后继续部署 Pages；本轮未触发，避免无必要部署。
- C01 Reference Model 工作流有 workflow_dispatch，但仅运行 C01 专项测试，不是游戏全量测试入口。
- 历史全量 CI：[Deploy Game Site #16](https://github.com/ouyangxinwei/ooooGame99/actions/runs/50713177923)，提交 e479d0cccf5999d4444b80db0c0d1a39f79ac73c；Job 日志确认 npm test 为 245 tests / 245 pass / 0 fail，随后 Pages 部署成功。它不是本次重新运行。
- 历史 C01 CI：[C01 Reference Model - Node 26 #1](https://github.com/ouyangxinwei/ooooGame99/actions/runs/50726368971)，提交 0ac1d19cea1e22f0ab94683a3bac41f0d528318b；仅证明 C01 专项测试成功。
- 从 e479d0c 到当前 main 的后续提交为工程/任务文档变更；本次读取的游戏控制器、自动驾驶、主线及存档测试文件仍处于该代码基线。但当前 main 并未因此获得一次新的 npm test 结果。
- 本轮未执行 npm test、未修改 game/、tests/、package.json 或工作流，也未启动部署。

### 6.2 下一步执行顺序

1. S1-02：已由 0042 建立不产生部署副作用的 test-only workflow（`.github/workflows/test-game-node26.yml`）；首次 Actions run 尚待手动触发，完成后将 run URL 和真实测试统计回填 0042/0039。
2. S1-03：复核完整自动驾驶主线从 A01 到 A06 的状态、日志和终态，复用 mainline.test.js，不重复编写同类测试。
3. S1-04～S1-05：针对关键状态、失败恢复、存档恢复及重复触发边界检查现有测试是否充分；只对真实缺口补测。
4. S1-06：汇总阻断问题与回归结果；任何游戏代码修复另建/更新对应任务并遵守工程规范。

## 7. 审查、测试与验收记录

- 参谋初审：待执行；审查范围为基线矩阵及证据边界。
- 独立审查：待执行/视发现决定。
- QA测试：待测试；本任务的只读调查不等于游戏测试。
- 制作人实际验收：不适用。
- 最终状态：待执行。
- 验收日期：待填写。

## 8. 交接记录

- 本任务完成后，将基线矩阵、可运行命令和测试入口交给 0039 的 S1 后续执行；若发现缺陷，附证据与影响范围。
- 交接时必须说明实际运行与未运行的测试，不得只交结论。

## 9. 问题与后续

- 新建的缺陷/调查/修复任务编号：待基线核对后决定。
- 需要制作人决定的事项：若后续核对确认主要守护者范围影响 S1/S2，仍按 0039 既有决策流程单独提交；本任务不代为决定。
- 后续任务建议：完成本任务后继续 0039 S1-02 全量自动化测试及 S1-03 自动驾驶主线验证。
- 是否更新总索引：是。
