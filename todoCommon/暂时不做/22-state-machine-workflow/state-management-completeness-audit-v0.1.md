# 状态管理完整性审计 V0.1

- 审计分支：`main`
- 审计方式：GitHub 仓库树核对 + 关键源码、数据、validator、测试文件逐文件静态读取。
- 仓库树：递归树返回完整（`truncated=false`）；当时统计到 232 个 `game/` 文件、109 个 `tests/` 文件。
- 重要限制：GitHub 代码搜索本轮未返回有效命中；没有本地 checkout、ripgrep 或 AST 工具执行环境。因此本报告不是全仓赋值穷尽审计，也没有运行测试。

## 1. 结论摘要

1. **没有发现足以支持引入统一状态机框架的证据。** 现有实现已将故事状态、谜题派生状态、战斗运行态、感知显示态和 Autopilot 规划态分置于相应规则模块；存档 validator 对状态组合进行校验。
2. **Flag 数据一致性已有实际静态防线。** 章节数据定义 flags，故事事件声明 setFlags；`save-validation-story.js` 校验存档 flag 必须是已知 ID、值为 true，并验证普通 flag 能追溯到已完成事件；`data-check-story.js` 还校验部分数据引用和事件可设置性。但本轮未取得全量 ID 的 writer/reader/test 交叉表。
3. **World 至少有 encounter 与 perception 两个运行时子域。** encounter 由战斗规则管理并在胜利时清除，失败后由 Controller 恢复；perception 是短时状态，按逻辑步倒计时、离区清除。存档编码器明确不保存 perception；存档 validator 对 world 分区有约束。未完成全仓所有 `world.*` 属性写入点的 AST 穷尽检索。
4. **Autopilot 的 ARRIVED 是已声明/被识别的终态，但生产入口未在本轮已读的生产代码中找到。** `planAutopilot` 将 ARRIVED 与 COMPLETED、STUCK 一样短路；本轮读取的规划函数、step 写回路径未见设置 ARRIVED 的分支。由于缺少全仓搜索，不能断言仓库绝无其他生产入口。应将其视为“疑似未使用/来源待确认”，不是已确认缺陷。
5. **测试断言覆盖了多项关键行为，但尚无本轮测试执行结果。** 本报告引用的是测试源码中的断言，不是 CI 通过证据。

## 2. Flag ID 完整性

### 已确认的结构

- 普通故事 flags 定义于章节 story data（例如 `game/data/ch01-story.js` 的 `FLAGS` 和事件 `onComplete.setFlags`）。
- 章节事件规则通过 `game/rules/story.js` 处理普通旗标；谜题派生 flags 由 `game/rules/puzzles.js` 根据 puzzle parts 状态推导。
- `game/save/save-validation-story.js` 检查：
  - 存档中的 flag ID 必须存在于 `data.flags`，且值必须为 true；
  - 普通 flag 必须能从已完成事件的 `onComplete.setFlags` 找到来源；
  - puzzle 派生 flag 由 `isPuzzleFlag` 单独处理；
  - 事件需求 flag、出口需求 flag 与已保存状态必须一致。
- `game/rules/data-check-story.js` 包含对 flag 引用存在性、是否有事件可设置该 flag 等数据检查；`game/rules/data-check.js` 也检查 checkpoint flag 引用。

### 本轮识别的边界与风险

- CH01、CH02 数据可见显式 flag 定义、事件写入、条件读取；CH02 中存在模板生成 ID（例如 `ch02_split_well_${share}`），说明简单文本 grep 不能单独证明全量。
- CH02 事件数据将 `ch01_perception_tutorial_done` 作为跨章节 flag 使用；从数据语义看属于跨章依赖，需要在完整 ID 交叉表中保留，而非当作悬空引用。
- 尚未建立所有章节、trial/puzzle 数据的完整 ID → 定义 → writer → reader → test 对照表；不能确认是否存在所有形式的多 writer、未定义引用或无人消费定义。

**判断：** 现有 validator 和 data-check 提供了有效的完整性约束；下一步价值在于生成可复查的全量交叉表，而不是另建 flag manager。

## 3. World 生命周期完整性

### 已确认子域

| 子域 | 创建/更新 | 清理/恢复 | 存档边界 |
|---|---|---|---|
| `world.encounter` | `game/rules/combat.js` 在进入触发范围时创建并持续更新 | 胜利后清空；失败后标记 failed，由 Controller 从 session save 恢复 | 遭遇中/失败待恢复不应成为可保存 checkpoint |
| `world.perception` | `game/rules/perception.js` 创建 `{stepsLeft}` 并逐步递减 | 到期删除；区域切换清除 | `game/save/save-codec.js` 序列化时排除 perception |

### 测试断言证据

- `tests/rules/combat.test.js`：遭遇触发、战斗更新、击败敌人完成事件并设置 flag、同一步清空 world；checkpoint 与遭遇状态的 saveability。
- `tests/flows/encounter-failure.test.js`：失败后恢复、重复失败不软锁、暂停后延迟恢复、恢复只执行一次。
- `tests/rules/perception.test.js`：能力/区域/战斗/对话门槛、持续步数、到期清理、离区清理、保存时排除 perception。

### 未决项

- 本轮关键规则文件中未发现第三个已知顶层 world 子域；但由于没有全仓 AST 赋值检索，不能将“已确认两个”写成“全仓只有两个”。
- 序列化代码明确剔除 perception；其余 world 内容仍受 save validator 和 checkpoint 可保存条件约束。后续新增任何 world 子域时，应同时定义退出清理、失败恢复和序列化策略。

**判断：** 当前两个子域的生命周期责任较清晰；应补齐全仓写入点清单作为后续维护基线，不建议仅为此增加 world manager。

## 4. Autopilot 字段与终态

### 已确认行为

- `game/input/autopilot.js` 是纯规划函数：从 snapshot 读取真实状态，返回 intents 与新的 autopilot 状态；由 `game/rules/step.js` 统一写回。
- `COMPLETED`、`STUCK`、`ARRIVED` 均在规划入口被当作终态短路，不再产生 intents。
- `nextStep` 在计划步骤推进时更新 planId/stepIndex/routeId，并清零 waypointIndex、bestDistance、stallSteps、stuckReason、actionSent、waitSteps、seenLineIndex。
- walk 和 combat 分支都使用 stallSteps，但各自有明确语义与阈值；walk 的 waypoint 进展会重置计数，combat 每步累计，超过 encounterStuckSteps 后 STUCK。
- `game/save/save-validation.js` 对 phase、checkpoint plan/step/route 一致性、交互等待字段、waypoint 范围、bestDistance、stallSteps 和 stuckReason 进行验证。

### ARRIVED 专项判断

- `game/rules/constants.js` 声明 `AUTOPILOT_PHASE.ARRIVED`。
- `game/input/autopilot.js` 仅在终态判断中读取 ARRIVED；已读取的规划分支没有设置 ARRIVED。
- `game/rules/step.js` 的 Autopilot 写回路径负责接收规划结果及 checkpoint 重建；已检查片段未显示 ARRIVED 生产逻辑。
- `game/rules/queries.js` 的路线目标显示使用的是 COMPLETED 对应的 arrived UI 属性，不等于将 Autopilot phase 设为 ARRIVED。

**判断：** ARRIVED 目前应标为“定义并被消费，但生产来源待确认”。若全仓确认无写入者，应考虑删除死枚举/死分支或补上明确语义；本轮不做代码修改。

### 测试映射

- `tests/input/autopilot-plan.test.js`：交互只发送一次、拒绝后 STUCK、不推进对话超时、出口缺 flag 后报告原因；并断言等待字段在 nextStep 后清零。
- `tests/input/autopilot-combat.test.js`：自动驾驶完成遭遇、反向关闭闪避后受击、遭遇超时 STUCK。
- `tests/flows/autopilot-run.test.js`：真实地图路线推进、主路阻挡后 STUCK 且不无限循环。
- `tests/rules/step.test.js`：stepGame 写回传入 autopilot 状态并产生 phase change 事件。
- 当前测试列表中未定位到专门验证 ARRIVED 生产与恢复/存档边界的测试。

## 5. 状态转换—测试证据等级

| 状态域/转换 | 已定位的测试断言 | 证据等级 |
|---|---|---|
| 普通 flag：事件完成→写入；重复事件不重复处理 | `tests/rules/story.test.js`；`tests/rules/combat.test.js` 对击败敌人后 flag 与 world 清理有明确断言 | 已读取部分断言源码；未执行 |
| Puzzle 派生 flag：位置变化→重算 | `tests/rules/puzzles.test.js`；save read 重算相关断言在该测试文件 | 测试文件定位；本轮未逐项摘录全部断言 |
| Encounter：创建→更新→胜利清理 | `tests/rules/combat.test.js` | 已读取具体断言 |
| Encounter：失败→恢复、暂停恢复、重复失败 | `tests/flows/encounter-failure.test.js` | 已读取具体断言 |
| Perception：触发→倒计时→到期/离区清理→不持久化 | `tests/rules/perception.test.js` | 已读取具体断言 |
| Autopilot：交互/对话/出口阻塞 | `tests/input/autopilot-plan.test.js` | 已读取具体断言 |
| Autopilot：战斗决策/超时 | `tests/input/autopilot-combat.test.js` | 已读取具体断言 |
| Autopilot：地图跑通/阻挡 stuck | `tests/flows/autopilot-run.test.js` | 已读取测试名与主要断言 |
| Autopilot 状态写回 | `tests/rules/step.test.js` | 已读取具体断言 |
| ARRIVED 生产与边界 | 本轮未定位专门生产断言 | 缺少测试证据 |

## 6. 尚未完成的验证

1. 本地 `rg` / AST 全量扫描 Flag ID、world 属性、Autopilot 字段所有赋值点。
2. 对所有章节、trial、puzzle 数据做全量 flag 定义与引用交叉表。
3. 确认 ARRIVED 是否在 app/controller/其他生产模块中赋值；若无 writer，登记为死分支候选。
4. 对 `stallSteps` 的全部赋值、清零和跨 step 切换边界做机械化清单。
5. 在受控环境实际执行项目测试与静态检查，并记录 commit SHA、命令、退出码和 CI run URL。

## 7. 本轮结论

现有代码已具备分层状态管理、存档一致性校验、遭遇失败恢复、perception 生命周期清理和 Autopilot stuck 检测。当前最明确的改进点是提高状态字段与测试之间的可追踪性；ARRIVED 生产入口值得专项确认。没有证据支持现在引入统一状态机框架或进行大规模状态管理重构。

本报告为静态审计结果，不代表测试通过，也不授权修改游戏运行逻辑。
