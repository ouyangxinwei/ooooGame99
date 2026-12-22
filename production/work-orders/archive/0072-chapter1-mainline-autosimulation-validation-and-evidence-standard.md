# 0072 第一章 A01–A06 自动模拟通关验证与证据标准

> **已归档（2026-12-22）。** 最终结果见[归档索引](README.md)；游戏规则以 `design/` 为准。文中的状态和“待实施”是当时的记录。

## 0. 任务元数据

- 任务编号：0072
- 类型：验证设计 / 自动模拟通关证据规范
- 状态：设计标准已提交；待后续按制作人指示执行验证
- 路线：A 线
- 范围：第一章 A01–A06 新游戏主线自动模拟、Node.js 26 自动化测试及证据记录
- 设计日期：2026-12-21
- 审查基线：`main`；设计时读取的 HEAD 为 0071 审查提交 `4a677c6409b082c4e8359237b02eb04e9238cc9d`
- 依据：`package.json`、`.github/workflows/test-game-node26.yml`、`.github/workflows/deploy-prototype.yml`、`tests/flows/mainline.test.js`、`tests/flows/autopilot-run.test.js`、`tests/flows/save-restore.test.js`、`tests/flows/encounter-failure.test.js`、0071。
- 本任务只定义标准，不触发 Actions、不运行测试、不修改游戏代码/测试/工作流/地图/存档或验收状态。

## 1. 目标与结论

0071 已确认 A01–A06 主线状态链基本一致，当前缺口是当前代码版本的可核验证据，而不是缺少一份重复的主线测试。

本任务建立统一的验证口径，使以后每次验证都能回答：

1. 验证的是哪个确切 commit？
2. 使用什么 Node.js 版本、哪个命令和哪个 workflow？
3. 验证的是单元/规则测试、完整自动模拟，还是浏览器实际运行？
4. 以哪些可观察结果判定成功？
5. 失败时如何定位、保留证据，且不把未执行项目误报为通过？

**当前推荐的标准入口：GitHub Actions 的 `Game Tests - Node 26` 手动工作流，执行仓库 `package.json` 的 `npm test`。** 该工作流是 test-only，不部署 Pages。它运行完整测试套件，其中 `tests/flows/mainline.test.js` 已包含从新游戏启动到 A06 章节完成的自动模拟主线测试。它不是一个单独的“只跑主线”工作流。

## 2. 当前仓库入口与触发副作用核对

### 2.1 Node 版本与统一命令

当前 `package.json` 明确声明：

- `engines.node = 26.x`
- `scripts.test = node --test "tests/**/*.test.js"`

因此标准命令为：

```bash
node --version
npm --version
npm test
```

执行环境必须确认 Node 主版本为 26。不要在验证记录中只写“Node 最新版”或只记录 npm 版本。

### 2.2 Test-only 工作流

文件：`.github/workflows/test-game-node26.yml`

已核对的行为：

- 唯一触发方式：`workflow_dispatch`（GitHub Actions 页面手动启动）。
- Runner：`ubuntu-latest`。
- Node 版本：通过 `node-version-file: package.json` 读取，不另设版本来源。
- 执行：`npm test`。
- 权限：`contents: read`。
- 不包含 Pages artifact 上传、Pages deploy action 或部署环境。
- 不会因普通 push 自动启动；需在 Actions 页面手动选择该工作流。

**后续要取得正式 Node 26 测试证据，优先手动运行此工作流，而不是为了触发测试而修改游戏文件。**

### 2.3 Pages 部署工作流的风险边界

文件：`.github/workflows/deploy-prototype.yml`

该工作流由以下 main 分支路径变更触发，也可手动启动：

- `game/**`
- `tests/**`
- `prototype/**`
- `package.json`
- `.github/workflows/deploy-prototype.yml`

它会先运行测试，随后选择站点目录、上传 Pages artifact 并部署。因此：

- 不要通过修改 `tests/**`、`game/**` 或 `package.json` 来“顺便触发测试”，除非确实批准了对应代码变更和部署流程。
- 单纯更新 `production/work-orders/**` 任务文档不匹配上述 push paths，不会因该文档提交触发此部署工作流。
- 手动启动 `Game Tests - Node 26` 与手动启动 `Deploy Game Site` 是不同操作；不要把两者混淆。
- 本任务没有启动任何 workflow，也没有产生部署。

### 2.4 C01 工作流不是本次主线入口

`.github/workflows/c01-reference-model-node26.yml` 只测试 C01 引擎无关参考模型，不能作为第一章游戏主线或全量游戏测试通过的证据。

## 3. 自动模拟主线的既有测试覆盖

### 3.1 主线唯一权威流程测试

文件：`tests/flows/mainline.test.js`

其中第一项测试从新游戏启动并运行自动驾驶，直到 `AUTOPILOT_PHASE.COMPLETED`。已有断言覆盖：

- 第一章关键旗标的完整状态；
- E001、E002、E011、E004、E012、E005、E003、E006、E007、E008、E009、E010 的完成状态；
- Q001–Q005 的完成状态；
- 最终区域 A06、章节 CH01、检查点 CP09；
- 最终 stage 为 `chapter_complete`；
- 最终目标 ID 为 `CH01-OBJ-CHAPTER-DONE`；
- 自动驾驶计划为 `CH01-A06-PLAN`；
- 玩家位于 A06 最终出口触发区域；
- 故事日志按预期顺序推进；
- 不出现 `interaction.rejected` 或 `exit.blocked`。

该测试同时检查完整故事链，而不是只检查自动驾驶 phase 变成 completed。

### 3.2 失败与恢复相关的既有覆盖

复用现有测试，不另建重复套件：

- `tests/flows/autopilot-run.test.js`：路线移动连续性、目标交互与障碍阻挡时进入 STUCK。
- `tests/flows/save-restore.test.js`：存档恢复相关流程。
- `tests/flows/encounter-failure.test.js`：遭遇失败与恢复相关流程。
- `tests/flows/mainline.test.js`：主线从新游戏完成、CP02–CP09 检查点恢复后终态一致、历史存档导入后继续通关、可选 E003 跳过等场景。

主线测试当前使用 `MAX_STEPS = 60 * 240` 的 frame 上限；循环以 frame 计数，且会在达到上限或进入 STUCK 时失败。不要把该值误写成 240 个游戏步骤。

### 3.3 可选事件的判定

当前新游戏自动驾驶计划会执行 E011（水痕观察）和 E003（首次感知），所以主线基准样例的事件完成集合包含它们。

但二者不是主线强制门槛。既有测试已覆盖跳过 E003 的 CP07 存档仍可完成章节；0071 也确认 A02 的 E011 不构成 A02 出口条件。

因此验证报告应区分：
- **基准路线观察结果**：该次正常自动驾驶是否执行了 E011/E003；
- **主线门槛**：即使跳过可选事件，主线仍可继续的既有回归覆盖。

不得把可选事件的缺失一概判为主线失败。

## 4. 统一验证步骤

每次正式验证按以下顺序记录：

1. **锁定版本**：确认目标为 `main` 的具体 commit SHA；记录 workflow run 页面显示的 head SHA。若两者不一致，停止并说明实际验证版本。
2. **确认工作流**：选择 `Game Tests - Node 26`，不得误选 `Deploy Game Site` 或 C01 workflow。
3. **启动方式**：在 GitHub Actions 页面手动触发 `workflow_dispatch`；记录 run ID、run URL、触发时间和触发者（按平台可见信息）。
4. **确认环境**：记录 runner、Node 完整版本输出、npm 版本输出。
5. **执行测试**：确认实际运行步骤为 `npm test`，记录 job 结论、测试总数/通过/失败/跳过数量（以日志实际输出为准）。
6. **检查主线断言**：确认 `mainline.test.js` 中新游戏主线用例实际执行并通过，而不只看 workflow 总体绿色状态。
7. **保存证据**：保留 run URL、head SHA、job 日志链接或关键日志片段、测试统计和任何失败信息。
8. **形成结论**：分别写清“Node 26 全量测试”“主线自动模拟用例”“浏览器运行”“真人输入验收”的状态；没有证据的项目标为未执行/待验证。

本任务本身没有执行上述步骤，因此当前不存在可填写的成功 run ID 或测试统计。

## 5. 主线自动模拟的通过标准

### 5.1 必须满足的主线终态

以当前 `mainline.test.js` 断言为准，至少包括：

| 维度 | 通过条件 |
|---|---|
| 自动驾驶 | 正常结束于 `AUTOPILOT_PHASE.COMPLETED`，中途不进入 STUCK |
| 章节/区域 | `chapterId = CH01`，`areaId = CH01-A06` |
| 进度 | `stage = chapter_complete`，目标为 `CH01-OBJ-CHAPTER-DONE` |
| 检查点 | 最终检查点为 `CH01-CP09` |
| 任务 | Q001–Q005 均按当前规则完成 |
| 关键事件 | 当前基准路线中 E001–E012 的已登记主线/可选事件按测试预期完成 |
| 旗标 | 当前测试定义的第一章旗标与预期完全一致 |
| 位置 | 玩家位于 A06 最终出口 trigger 内 |
| 故事日志 | 区域切换、事件、对话、任务、遭遇与出口顺序符合测试预期 |
| 拒绝/阻塞 | 主线日志中没有 `interaction.rejected` 或 `exit.blocked` |

其中 E001–E012 并非编号连续的所有事件；当前测试实际检查集合为 E001、E002、E003、E004、E005、E006、E007、E008、E009、E010、E011、E012。

### 5.2 必须判失败的情况

出现以下任一情况，主线自动模拟用例不得判为通过：

- 自动驾驶进入 `STUCK`；
- 达到 frame 上限仍未完成；
- 关键区域未按 A01→A06 预期推进；
- 关键事件、任务、旗标或章节终态断言失败；
- 出现不应发生的 `interaction.rejected` 或 `exit.blocked`；
- 最终玩家位置不在 A06 最终出口触发区；
- 故事日志顺序不符合既有基准；
- 存档恢复测试中，从检查点恢复后的最终状态与不中断运行不一致；
- 测试进程异常退出、超时或 workflow 未完成。

若失败发生在其他测试文件，记录准确测试名称和首个失败原因；不得只写“测试红了”。

### 5.3 失败报告最小格式

- 验证 commit SHA：
- Workflow / Run URL：
- Node / npm 版本：
- 失败测试名称：
- 首个失败断言或错误：
- 失败时区域 / checkpoint / autopilot step / target / stuck reason（如日志提供）：
- 是否影响 A01–A06 主线：
- 是否影响存档恢复：
- 是否触发/涉及 Pages 部署：
- 建议下一步与对应任务编号：

没有拿到日志的字段写“未取得”，不推测。

## 6. 证据等级与验收边界

| 等级 | 证据类型 | 可以证明 | 不能证明 |
|---|---|---|---|
| E0 | 设计文档、静态源码审查 | 设计/断言/入口存在，静态关系可解释 | 代码实际运行通过 |
| E1 | 当前 SHA 的 Node 26 全量测试 workflow 通过 | 该 SHA 的自动化测试套件通过；其中主线用例通过 | 浏览器渲染、真实输入体验或部署成功 |
| E2 | 浏览器中运行当前构建并由自动驾驶实际完成 A01–A06，保留录屏/日志/版本 | 浏览器构建中的真实游戏主线自动运行结果 | 真人键盘/触屏/手柄体验满意 |
| E3 | 真人键盘/触屏操作验收 | 对应设备和输入方式下的人工体验 | 尚未测试的其他设备/手柄 |
| E4 | 手柄实机输入验收 | 指定手柄、浏览器/系统组合的操作体验 | 其他手柄或平台组合 |

等级是证据类型，不是自动累积的质量分数。高等级证据不能替代需要独立确认的低层技术断言；每次报告按实际执行项列出，不可因 E1 通过就把 E2–E4 标为通过。

当前阶段仍以模拟跑通主线为主；E3 真人键盘/触屏和 E4 手柄能力保留为后续体验工作，不作为本轮 Node 自动化主线验证的阻塞条件，也不从长期范围中删除。

## 7. 不在本任务范围内

- 不新增第二份重复的 A01–A06 端到端测试。
- 不新建自动驾驶运行器、通用测试框架、报告平台或可视化仪表盘。
- 不修改现有主线路线、故事事件、地图、旗标、任务或检查点。
- 不修改 Node 版本、npm 脚本或 Actions workflow。
- 不触发 GitHub Actions，不执行本地测试，不打开 Pages 部署。
- 不把静态源码断言、历史 run、旧 commit 的通过结果转移成当前 SHA 的证据。
- 不要求当前阶段先完成真人键盘、触屏或手柄验收。
- 不将支线 0058–0061 或 0069 自动纳入主线验收门槛。

## 8. 后续建议

1. 由制作人决定何时进行一次正式验证。
2. 执行时手动启动 `Game Tests - Node 26`，以 run 中的 head SHA 为唯一测试版本依据。
3. 若全量测试通过，记录 E1；若失败，先按失败报告格式定位，不立即扩大为架构重构。
4. E1 通过后，再按实际需要安排 E2 浏览器自动驾驶证据。
5. 真人键盘/触屏和未来手柄作为独立后续体验验收，不阻塞当前模拟优先路线。

**0072 只完成验证标准设计，不代表本轮测试已通过，也不代表恢复游戏开发或批准任何支线实施。**

## 9. 状态记录

- 0072：验证设计标准已提交。
- 已核对 `package.json` 的 Node 26 与 `npm test` 入口。
- 已核对 test-only workflow 为手动触发且不含 Pages 部署步骤。
- 已核对 Pages workflow 的 push paths 与部署副作用。
- 已核对主线、自动驾驶、存档恢复与遭遇失败的既有测试入口。
- 未运行 Node/npm 测试，未触发 Actions，未执行浏览器/自动驾驶/真人测试。
- 未修改游戏代码、测试、工作流、地图、事件、存档或验收清单。
- 下一项可用任务编号：0073。
