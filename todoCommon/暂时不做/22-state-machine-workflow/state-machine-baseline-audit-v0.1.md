# 状态机与业务流程：当前实现基线审计 V0.1

- 审计对象：`ouyangxinwei/ooooGame99`，分支 `main`
- 审计范围：当前仓库可读取的 `game/`、`tests/`、章节设计/任务索引；重点检查状态数据结构、状态更新入口、事件/任务/章节转换、运行控制、自动模拟、存档恢复及异常路径。
- 审计性质：静态代码与测试文档审阅；不是运行时测试报告，也没有修改游戏代码。
- 对应通用主题：[22 状态机与业务流程建模](README.md)

## 1. 结论摘要

**当前项目已经有明确的状态数据模型和按固定逻辑步推进的纯函数规则层，但没有证据表明项目采用了一个统一、显式的通用状态机框架。**

目前状态管理分散在几个有职责边界的部分：
- `GameState` 保存可序列化的游戏进度与实体状态。
- `rules/story.js` 管理事件、对话、任务、目标和出口推进。
- `rules/step.js` 作为固定逻辑步的协调入口，按既定顺序应用输入、事件、战斗、检查点、出口转换、奖励和自动驾驶。
- `app/controller.js` 管理游戏运行/暂停/恢复/重启、存档和每帧调度。
- `core/run-status.js` 单独定义运行控制状态，不写入 GameState 或存档。
- 自动驾驶另有自己的阶段状态与卡住原因。

因此，当前最有价值的下一步不是引入状态机库，而是把这些已有状态域、转换入口和跨域约束绘制成一张可核对的转换地图，再针对关键边界补充验证。

## 2. 已确认的状态域

| 状态域 | 当前数据/枚举 | 主要维护位置 | 备注 |
|---|---|---|---|
| 游戏进度 | `progress.chapterId`、`areaId`、`enteredAreaId`、`checkpointId`、`quests`、`objectiveId`、`stage` | `game/rules/state.js`、`story.js`、`step.js` | 多个字段共同表达章节和主线进度 |
| 事件/对话 | `events[eventId].status`：`in_progress` / `completed`；对话另有 `dialogueId`、`lineIndex` | `game/rules/story.js` | 未开始事件通常没有条目；重读线索另有 review 语义 |
| 任务 | `progress.quests`：`active` / `completed` | `story.js`、`commissions.js` | 未激活任务可不存在；不是完整的通用任务状态枚举 |
| 世界/遭遇 | `world`，运行中遭遇及失败状态 | `game/rules/combat.js`、`step.js`、`controller.js` | 战斗失败后由控制器安排回到存档点，不等同于整个运行失败 |
| 自动驾驶 | `autopilot.phase`、`stepIndex`、`waypointIndex`、`stuckReason` 等 | `game/rules/constants.js`、`step.js` 及自动驾驶规则 | 与玩家实际输入模式分离 |
| 应用运行控制 | `not_started`、`running`、`paused`、`failed` | `game/core/run-status.js`、`game/app/controller.js` | 明确不属于 GameState，也不进入存档 |
| 存档生命周期 | 解析、迁移、校验、恢复、导入、保存 | `game/save/`、`game/app/save-store.js`、`controller.js` | 存档校验包含故事一致性约束 |

## 3. 已确认的转换入口和执行顺序

### 3.1 GameState 创建与更新

- `game/rules/state.js` 是新 GameState 的创建入口。
- `game/rules/step.js` 的模块说明明确：每个固定逻辑步通过 `stepGame(state, { intents, autopilot }, data)` 产生下一状态；除此之外，状态创建和存档反序列化也是状态来源。
- `step.js` 的主要顺序为：处理输入意图 → 区域进入事件 → 更新/启动遭遇 → 检查检查点 → 检查出口与区域/章节转换 → 发放奖励 → 更新自动驾驶事件。
- 同一步中对话完成、遭遇结束、检查点和存档的先后顺序有明确处理，避免在半完成事件/战斗状态下保存。

### 3.2 故事事件、任务和目标

- `game/rules/story.js` 的 `startInteraction` 检查目标是否存在、是否可见、距离、是否忙碌、是否已完成及前置条件。
- `advanceDialogue` 逐行推进对话，最后一行完成事件；重读线索不会再次发放原结果。
- `completeEvent` 统一应用事件完成后的 flags、任务完成/启动和 objective 变化。
- `checkExit` 根据事件、旗标、任务、战斗状态及位置条件决定是否推进 stage 或切换区域。
- `EVENT_STATUS` 与 `QUEST_STATUS` 在 `game/rules/constants.js` 中集中定义，但 stage、objective、flags 仍主要依赖项目数据与规则函数组合。

### 3.3 应用运行控制

`game/app/controller.js` 明确限制：
- `start` 仅允许从 `not_started` 启动。
- `pause` 仅允许从 `running` 暂停。
- `resume` 仅允许从 `paused` 恢复。
- `restart` 和 `returnToStart` 仅允许在运行或暂停时执行。
- `goToNextChapter` 只有 `getNextChapter` 返回下一章时才允许。
- 遭遇失败通过 `restartPending` 延迟到下一逻辑步前恢复；它不是应用级 `failed`。
- 规则步发生不可恢复异常时，才将应用运行状态设为 `failed` 并停止后续逻辑步。

### 3.4 存档与一致性

`game/save/save-validation-story.js` 对存档进行跨字段校验，包括：
- 存档不允许持有进行中的事件。
- 任务状态只接受 active/completed，且任务存在性与启动来源需一致。
- objective 必须存在于数据定义。
- stage 必须是数据定义的合法 stage，当前 area 必须与 stage 允许的区域一致。
- 已完成事件必须满足前置条件，其 flags、任务结果必须存在。
- 已解谜事件与 solved flag 必须一致。
- 已经过的出口条件仍需成立。
- objective 必须与已经过的 stage、出口及事件结果顺序相符。

这说明项目已有相当多的状态不变量，并非完全依赖流程测试。

## 4. 已确认的测试覆盖

以下是从测试源文件确认存在的覆盖点；这里只确认测试代码存在，不代表本次已经在本地执行通过。

| 测试文件 | 已覆盖的场景 |
|---|---|
| `tests/rules/state.test.js` | 初始 GameState 分区、初始检查点位置、非法检查点 |
| `tests/rules/event-status.test.js` | 事件未开始/进行中/完成/重读状态的判断 |
| `tests/rules/story.test.js` | 交互前置条件、距离、忙碌、对话推进、事件结果、出口门槛、重复进入、检查点与事件完成顺序 |
| `tests/flows/run-control.test.js` | 开始前不推进、暂停/恢复、重启、运行状态快照、长帧丢步告警 |
| `tests/flows/autopilot-run.test.js` | 自动驾驶路线、确定性、路径阻挡后进入 stuck 且不无限循环 |
| `tests/flows/full-route.test.js`、`mainline.test.js` | 第一章主线/完整路线、事件顺序、任务和旗标结果、检查点存档、路线差异 |
| `tests/flows/encounter-failure.test.js` | 遭遇失败、恢复到最近存档、重复失败、暂停后恢复、避免重复恢复、软锁防护 |
| `tests/flows/save-restore.test.js` | 存档恢复、导入拒绝不污染现状、写入失败、旧版本迁移及恢复一致性 |
| `tests/flows/chapter-two.test.js` | 第一章到第二章转换、章节门槛、第二章全路线和检查点存档 |
| `tests/flows/chapter-three.test.js` | 第二章到第三章转换、第三章流程与存档回放 |
| `tests/flows/chapter-four.test.js`、`chapter-four-choice.test.js` | 第四章流程、结局选择前置条件、重复选择防护、选择后的存档边界 |

## 5. 当前实现的优势

1. **状态更新入口相对集中。** 规则层通过固定步推进，避免多个 UI 组件直接任意修改 GameState。
2. **纯函数规则层便于验证。** 故事、移动、战斗和其他规则以状态输入/输出的方式组织。
3. **运行状态与游戏进度分离。** 暂停/运行/应用失败不会混入玩家存档。
4. **事件结果集中应用。** 事件完成后的 flags、任务和目标变化由统一函数处理。
5. **存档校验不止检查字段类型。** 还校验事件、任务、stage、area、flags 和 objective 之间的逻辑一致性。
6. **自动模拟已有防卡死机制。** 自动驾驶能报告 stuck 原因；遭遇失败能恢复到最近存档；全章节流程有端到端测试。
7. **跨章节流程有回归测试。** 测试覆盖第二、三、四章，不应再把研究目标局限在第一章。

## 6. 需要继续核实的风险与缺口

以下是静态审计发现的待验证点，不等于已确认存在缺陷：

1. **缺少一份跨状态域的权威转换总表。** 目前状态分别定义在 progress、events、quests、world、autopilot 和 app run status 中。需要整理谁能写入、何时写入、哪些字段必须同步。
2. **stage / objective / flags 是数据驱动但不完全枚举化。** 需要确认数据校验是否能覆盖所有非法组合，以及多章切换、返回旧区域、支线跨阶段等边界。
3. **同一事件状态存在特殊语义。** `in_progress` 既可代表对话/遭遇，重读线索还附带 review；选择事件也有不可回退与存档边界。需要将这些特殊分支放入转换表。
4. **多个系统共享 flags。** flags 与事件、谜题、场景可见性、出口和任务结果关联紧密；应抽查是否存在同一 flag 多处写入、缺少事件来源或隐式依赖。
5. **自动驾驶状态与游戏进度之间的同步关系复杂。** 尤其是跨区域/章节后重建 autopilot、从手动模式保存后继续自动模拟、重复/跳过 waypoint 等，应建立显式不变量清单。
6. **遭遇失败与应用级失败语义不同。** 已有测试覆盖部分恢复路径；仍需核对其他异常退出、存档损坏、恢复失败与用户主动重启的组合。
7. **测试覆盖的边界不等于转换覆盖完整。** 目前可确认有广泛流程测试，但尚未建立“每个状态转换都有正向、反向/拒绝、重复、异常恢复测试”的映射矩阵。
8. **当前静态审阅没有运行测试。** 需要在仓库实际环境运行 `npm test`、`npm run check`、`npm run links`，并记录实际结果；不能用测试文件存在替代测试通过证据。

## 7. 建议的下一步（仍属于研究，不是重构）

按以下顺序继续：

1. **建立状态域清单**：每个状态域记录字段、合法值、初始值、持久化与 owner。
2. **建立写入点/转换入口矩阵**：逐一追踪 progress、events、quests、flags、world、puzzles、autopilot 的写入函数和触发事件。
3. **建立关键流程转换表**：优先覆盖章节推进、事件完成、任务启停、出口条件、遭遇胜败、检查点保存、读档恢复、结局选择。
4. **建立不变量与负向测试矩阵**：非法转换、重复事件、事件顺序变化、状态字段不一致、读档恢复及软锁。
5. **在本地执行现有测试**：将静态发现与真实测试结果分开记录。
6. **再决定最小改进**：优先补齐测试、明确规则或修复具体条件；只有证据显示现有结构无法维护时，才提出局部抽象。暂不引入状态机库。

## 8. 审计限制

- 本报告依据当前 `main` 分支可读取的源码和测试文件。
- 未执行本地 Node.js 测试命令，未验证 GitHub Actions 本次状态。
- 未完整逐行审查所有章节数据、每个事件定义和所有状态写入点；因此第 6 节列为待核实风险，而非已确认 bug。
- 没有修改 `game/` 代码、测试、正式设计或 Work Orders。

## 9. 主要证据入口

- [GameState 创建](../../../game/rules/state.js)
- [固定步状态推进](../../../game/rules/step.js)
- [故事事件与任务转换](../../../game/rules/story.js)
- [状态常量](../../../game/rules/constants.js)
- [应用运行控制](../../../game/app/controller.js)
- [运行状态枚举](../../../game/core/run-status.js)
- [存档故事一致性校验](../../../game/save/save-validation-story.js)
- [第一章主线端到端测试](../../../tests/flows/mainline.test.js)
- [第一章完整路线测试](../../../tests/flows/full-route.test.js)
- [遭遇失败与恢复测试](../../../tests/flows/encounter-failure.test.js)
- [第二章流程测试](../../../tests/flows/chapter-two.test.js)
- [第三章流程测试](../../../tests/flows/chapter-three.test.js)
- [第四章流程测试](../../../tests/flows/chapter-four.test.js)
