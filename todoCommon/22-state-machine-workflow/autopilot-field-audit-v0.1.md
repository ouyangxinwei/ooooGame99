# Autopilot 字段级专项审计 V0.1

- 关键源码：`game/rules/state.js`、`game/input/autopilot.js`、`game/rules/step.js`、`game/save/save-validation.js`。
- 测试：`tests/input/autopilot-plan.test.js`、`autopilot-combat.test.js`、`tests/flows/autopilot-run.test.js`、`tests/rules/puzzles.test.js`。
- 结论性质：静态源码审计；未执行测试。

## 1. 字段清单

| 字段 | 初始/重置值 | 主要转换路径 | 校验/含义 |
|---|---|---|---|
| `planId` | checkpoint.planId | `nextStep` 切换到下一计划；checkpoint 重建 | 必须与当前 checkpoint plan 一致 |
| `stepIndex` | checkpoint.planStepIndex | `nextStep` 前进或切换下一 plan | 必须与 checkpoint 的 planStepIndex 一致 |
| `phase` | IDLE | RUNNING；STUCK；COMPLETED；ARRIVED（结束态不再规划） | validator 限定允许 phase |
| `routeId` | 当前 plan step routeId 或 null | nextStep 更新 route；新 checkpoint 重建 | 必须与 plan step route 一致 |
| `waypointIndex` | 当前路线已越过 waypoint 数；checkpoint 时归零 | walk planner 推进、出口等待、nextStep 重置 | validator 检查范围 |
| `bestDistance` | null | 路线进展时记录更近距离；无进展时保留；切换 waypoint/plan 时清空 | validator 检查数值/null 形态 |
| `stallSteps` | 0 | 路线无进展或 encounter step 累计；取得进展/换计划时归零 | validator 检查非负范围；不同 step kind 共用字段 |
| `stuckReason` | null | `stuck()` 设置原因；nextStep 清空 | phase=STUCK 时必须为非空字符串，否则为 null |
| `actionSent` | false | interact/operate action 发出后 true；nextStep 重置 false | 存档 validator 要求 checkpoint 存档状态为 false |
| `waitSteps` | 0 | dialogue/operate/interact 等待递增；nextStep 重置 0 | 存档 validator 要求 checkpoint 存档状态为 0 |
| `seenLineIndex` | null | 对话等待时记录当前 lineIndex；nextStep 重置 null | 存档 validator 要求 checkpoint 存档状态为 null |

## 2. 转换分支

- **终态短路**：phase 为 COMPLETED、STUCK 或 ARRIVED 时不再生成新的 intents。
- **interact**：首次发送交互，设置 actionSent；后续按 dialogueReadSteps 等待；交互被拒绝则进入 STUCK；事件完成后 nextStep。
- **operate puzzle**：waitSteps 累计，按 operatePauseSteps 发交互；谜题目标位置达成则 nextStep；超出等待预算则 STUCK(PUZZLE_NOT_MOVING)。
- **encounter**：stallSteps 递增；超限进入 STUCK(ENCOUNTER_NOT_FINISHED)；否则按敌人威胁、设备阶段、距离和攻击窗口决定移动/闪避/攻击/等待。
- **walk**：按 waypoint 距离、进展 epsilon 更新 bestDistance/stallSteps；超限 STUCK(NO_PROGRESS)；出口条件未满足时等待，超限后以 EXIT_BLOCKED 原因进入 STUCK。
- **dialogue**：按 seenLineIndex 追踪当前对话行，waitSteps 递增；超过 dialogueStuckSteps 进入 STUCK(DIALOGUE_NOT_ADVANCING)，达到 dialogueReadSteps 发 goOn。
- **nextStep**：完成当前 plan step 后前进；无后继 plan 时 phase=COMPLETED；否则更新 planId/stepIndex/routeId，并清空计数和交互等待字段。
- **checkpoint**：`createCheckpointAutopilot` 重建字段，step.js 将 waypointIndex 设为 0。

## 3. 测试映射

- `tests/input/autopilot-plan.test.js`：interact 一次且等待事件真实完成；拒绝交互后 stuck 且不重试；对话不推进超限；出口缺 flag 后报告原因。
- `tests/input/autopilot-combat.test.js`：从 checkpoint 自动完成遭遇；同一战斗确定性；不闪避的反向测试；遭遇超时 stuck。
- `tests/flows/autopilot-run.test.js`：真实地图路线、相同 seed/步数结果一致、道路阻挡后 stuck。
- `tests/rules/puzzles.test.js`：自动驾驶解开所有谜题；无法操作时给出 puzzle_not_moving。
- `tests/rules/step.test.js`：stepGame 将输入 autopilot 写入 state，并产生 phase change 事件。

## 4. 存档边界

存档 validator 要求 autopilot 与 checkpoint 的 planId/stepIndex/routeId 一致，检查 waypoint 范围、bestDistance/stallSteps 合法性及 stuckReason 与 phase 的关系；同时要求 actionSent=false、waitSteps=0、seenLineIndex=null。其意图是只保存 checkpoint 稳定状态，而不保存进行中的交互/对话等待过程。

## 5. 风险与未决项

1. 字段列表来自 state.js 注释、初始化对象和 validator 白名单；本轮没有执行 AST 全量字段写入搜索，不能保证无新增临时字段。
2. `stallSteps` 同时用于 walk 与 encounter 语义，虽然共用字段，但各自的重置条件必须保持一致。
3. `ARRIVED` 在终态短路中出现；需继续核对它在当前数据/转换中的生产入口和 validator 对其处理方式。
4. 对话/谜题等待都使用 `waitSteps`，需保证 nextStep 或 checkpoint 重建时完整清零。
5. 目前测试标题覆盖主要失败模式，但没有执行测试，也没有将每个字段分支逐行映射到断言。

## 6. 当前结论

Autopilot 已经是一个由纯规划函数产生新状态、由 step 统一写回 GameState 的子系统，字段约束也集中在 save validator。主要维护风险在共享计数器的语义、等待字段重置和终态覆盖完整性。当前证据不支持引入新的状态机库；下一步应先验证 ARRIVED 的生产/保存边界，并用自动化搜索确认字段写入完整性。
