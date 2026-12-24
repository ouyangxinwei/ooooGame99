# Godot 代码参考 003：固定逻辑步进与 stepGame 编排

- **定位：** Godot 侧固定逻辑步与单步规则编排的架构参考；不是可运行的 StepGame 实现。
- **源码基准：** `e957a057c41c16bbb87a4fc941238cab0d615395`（既有跨引擎代码参考基准）。
- **本次核对：** `ooooGame99/main` 在 `01d34490be16111dd54c9c63e36d165283fba702` 时的源码。
- **主要源文件：** `game/rules/step.js`、`game/rules/constants.js`、`game/app/step-scheduler.js`、`game/app/controller.js`。
- **相关已有审计：** AUD-05 固定逻辑步进与引擎更新循环映射；R4.1.2 规则模块依赖、状态范围与迁移切片。
- **当前阶段：** 静态源码分析与结构参考；不准备 Godot 环境、不创建工程、不导入、不解析、不运行、不测试。

## 1. 先区分两个不同层次

当前游戏有两个职责不同的循环：

1. **宿主时间调度层**（当前在 `game/app/step-scheduler.js` 和 `game/app/controller.js`）：把真实经过时间转换为本次应执行的整数逻辑步数，管理每帧补步上限、暂停/恢复、输入来源、异常停止、日志/通知和存档触发。
2. **单步规则层**（`game/rules/step.js` 的 `stepGame`）：每次只推进一个逻辑步，接收当前 GameState、该步 intents/autopilot 和静态游戏数据，返回新 GameState 与有序 Rule Events。

Godot 参考中必须保持这条边界。不能把 `stepGame` 直接放进每帧回调并每帧只调用一次；也不能把 accumulator、暂停状态、输入队列或存档通知塞进 GameState。

## 2. 当前单步规则的输入输出契约

`stepGame(state, input, data)`：

- `state`：当前 GameState；当前应用持有的状态为 deep-frozen，规则函数不得修改输入状态。
- `input.intents`：本逻辑步的 Intent 数组，按生产顺序处理。
- `input.autopilot`：由输入/自动驾驶层为本逻辑步生成的下一份 autopilot 分区；规则步将其写入返回状态。
- `data`：冻结的静态游戏数据。
- 返回：`{ state: newState, events: orderedRuleEvents }`。
- 输入缺失、当前状态指向不存在的 area、未知 Intent 类型属于程序错误，会抛出 FatalError。

规则层不读取系统时钟、渲染帧 delta 或引擎节点；不直接保存存档、不显示 UI、不播放声音、不操作场景对象。

## 3. 八阶段执行顺序

下表按当前 `step.js` 的真实实现和文件头注释整理。阶段顺序是业务行为的一部分，不能为了代码组织方便随意重排。

| 顺序 | 阶段 | 主要职责 | 关键依赖/结果 |
|---|---|---|---|
| 准备 | 校验与本步上下文 | 检查 intents/autopilot、area 是否存在；检测首次进入 area；建立有序 events 列表和本步局部变量 | FatalError；首次进入会先产生 AREA_ENTERED |
| 1 | Intent 顺序处理 | 按输入顺序处理移动、攻击/技能意图、物品、交易、装备/升级、技能树、交互、感知、对话/选择、离开/下一章等 | movement、combat 查询、story、puzzles、shops、items/build 等规则 |
| 2 | 区域进入事件 | 对首次进入的 area 执行 area-enter events，推进对话、任务、flags 等剧情状态 | story；可能产生 EVENT_STARTED / EVENT_COMPLETED / FLAG_SET 等事件 |
| 3 | 正在进行的遭遇战更新 | 处理玩家动作、敌人行为、命中和战斗结果 | combat；胜利可能完成事件、设置 flags 并清理 world |
| 4 | 新遭遇战触发 | 检查玩家当前位置是否进入遭遇战触发区 | combat；可能创建 encounter |
| 5 | Checkpoint 检查 | 根据本步移动前后位置、progress/flags 判断到达 checkpoint；计算当前是否可保存 | checkpoints、story、combat；事件/遭遇仍进行时 checkpoint 可以到达但不可保存 |
| 6 | 出口与区域转换 | 检查出口条件；如转换则同一步更新 area、enteredAreaId、位置和朝向；执行新区域进入事件；若进入新章节 checkpoint，则更新 chapter/checkpoint/谜题 flags 并重建 checkpoint autopilot | story、state、puzzles；产生 AREA_EXITED / AREA_ENTERED / CHECKPOINT_REACHED |
| 7 | 奖励结算 | 发放本步刚完成或击败内容产生的奖励 | rewards；更新 player 并追加奖励事件 |
| 8 | Autopilot 变化事件 | 比较旧/新 autopilot 的 plan step、waypoint、phase；必要时生成 stuck 诊断事件 | 只派生 Rule Events；使用旧 state.autopilot 与本步 next autopilot 比较 |

### 需要特别保留的顺序关系

- 区域首次进入的标记在 Intent 阶段前准备，但 area-enter events 在 Intent 阶段后处理。
- 正在进行的 encounter 先更新，再检查玩家是否触发新的 encounter。
- Checkpoint 在战斗/剧情更新后判断，因此同一步结束对话或击败敌人时，可能获得完成后的可保存状态。
- 区域转换发生在 checkpoint 检查之后；普通区域切换不会自动创建新存档点。进入下一章节 checkpoint 是特殊路径。
- 新区域的进入事件在同一步执行，不延迟到下一步。
- Rewards 在出口/区域转换之后结算。
- Autopilot 事件最后生成，比较本步开始时的旧状态与输入提供的新 autopilot。
- Rule Events 按实际发生顺序累积；UI、声音、日志和存档由外层 controller 消费，不属于 stepGame 本身。

## 4. 依赖结构：不要把 step.js 当成一个孤立模块搬运

当前 `step.js` 是规则聚合入口，直接协调多组规则：

| 规则子系统 | 被 step 调用的代表性能力 | 未来 Godot 参考方向 |
|---|---|---|
| Intent | 类型常量、输入意图分发 | 先定义稳定的 Intent 数据契约 |
| Movement / Geometry | 玩家位置、碰撞和朝向 | 复用已写的 MovementRules；几何规则按需补齐 |
| Story / Checkpoints | 对话、事件、选择、出口、checkpoint | 保持为独立规则服务，不塞进 StepGame 巨型类 |
| Combat / Fight devices | 更新 encounter、启动 encounter、机关交互 | 先拆清状态结构和子规则，再考虑集成 |
| Perception | 更新、执行感知、揭示水道 | world 临时状态规则；不要与渲染可见性混淆 |
| Player build / stats / items | 装备、属性、物品、技能、升级 | 各自独立的数据/规则接口 |
| Puzzles / Shops / Rewards | 谜题操作、交易、奖励 | 保留输入输出和事件契约 |
| State / Constants | checkpoint autopilot 构造、固定步长、事件类型 | 复用 GameState 参考；常量和事件标识保持稳定 |

这与仓库已有 R4.1.2 的依赖切片一致：step 是较晚集成的聚合入口，不应在底层规则模块尚未明确时整块照搬。

## 5. Godot 的概念映射

### 5.1 宿主固定步进

Godot 提供固定频率的 `_physics_process(delta)`，默认物理 tick 为 60Hz；`_process(delta)` 则随渲染帧率变化。官方文档说明两者是不同处理节奏，物理频率也可在项目设置中调整。

但当前游戏的规则 1/60 秒逻辑步与 Godot 物理 tick 不是天然等价的承诺。未来实现时有两个候选方向：

- **独立 accumulator（更贴近现有 Web 宿主契约）：** 从宿主回调取得真实 elapsed，累积时间，按固定 1/60 秒切分，执行整数个规则步，并显式实现最多 5 步及超限丢弃策略。
- **使用 `_physics_process` 作为驱动来源：** 只有当未来项目明确锁定物理 tick 配置、暂停/恢复和补步语义，并确认不需要第二套 accumulator 时才考虑。它不能自动复现当前 scheduler 的所有策略。

当前仅记录选择条件，不做版本级 API 决策。官方参考：[Godot Idle and Physics Processing](https://docs.godotengine.org/en/stable/tutorials/scripting/idle_and_physics_processing.html)。

### 5.2 单步规则编排

建议未来在 Godot 中把概念职责拆成：

- `StepGame`：只负责单逻辑步的阶段编排，输入 GameState / intents / autopilot / game data，返回新状态和有序 Rule Events。
- 各规则服务：Movement、Story、Combat、Puzzles、Rewards 等分别承担领域逻辑。
- `GameLoopHost`：负责 accumulator、固定步数、暂停/恢复和输入逐步取用。
- `GameSessionController`：负责 run status、失败处理、通知、存档触发和表现层回调。

这是职责边界建议，不代表现在要创建上述全部类，也不意味着这些类名必须成为未来最终架构。

## 6. 本次为什么不直接写完整 StepGame.gd

当前 `step.js` 是聚合编排器，直接依赖大量规则模块。若现在写一个包含八个空阶段函数的 `StepGame.gd`，它看起来像已经完成了迁移结构，实际上没有实现移动、剧情、战斗、谜题、奖励等任何业务行为，容易造成“有代码即已完成”的错觉。

因此本轮选择交付**阶段顺序、状态边界和依赖映射**，暂不创建空壳 StepGame 代码。后续应先选一个有清晰边界的底层规则能力写成真实 GDScript 参考，再逐步累积到 StepGame 编排层。

## 7. 第二轮自我检查：可能不够全面的部分

| 缺口 | 本轮限制 | 后续补充方向 |
|---|---|---|
| Intent 每个类型的完整字段和分支语义 | 本轮按功能归类，没有逐个展开所有 intent 字段 | 单独读取 `intents.js` 和各调用规则，形成 Intent 对照表 |
| 每个子规则的完整状态读写范围 | 只整理 step 的直接调用与主流程职责 | 复用 R4.1.2；必要时按模块逐个核对输入输出和写入分区 |
| Rule Events 完整清单与 payload | 只举例关键事件，没有逐项复制全部常量 | 后续建立稳定事件契约表，区分规则事件和宿主通知 |
| Encounter 的内部子阶段 | 本轮只保留“玩家动作→敌人行为→命中→结果”的主顺序 | 单独研究 combat.js、enemy-turns.js、fight-devices.js |
| 同步区域转换与奖励的所有边缘条件 | 依据 step 主流程总结，未枚举所有剧情/关卡组合 | 未来需要真实迁移时按现有案例逐项对照 |
| Intent 与多逻辑步输入采样 | 只说明每步由 controller 获取输入 | 结合 input/keyboard 与 autopilot 进一步研究按键边沿、队列消费和多步帧行为 |
| 丢步策略是否应跨引擎统一 | AUD-05 已指出这是待决策项 | 未来迁移前明确“执行最多 5 步并清空全部积压”是业务要求还是当前 Web 宿主策略 |
| 渲染插值、物理碰撞同步 | 当前只讨论权威规则状态，不涉及表现层 | 未来若实现平滑显示，再单独设计前后状态插值，不改变 GameState |
| 源码后续变化 | 本轮以已记录基准和当前 main 交叉核对 | 每次新增代码参考前检查对应源模块变化并更新基准 |

## 8. 本轮完成与未完成

**已完成：**
- 复用仓库 AUD-05 对固定逻辑步和宿主循环的既有结论，避免重复审计。
- 静态检查当前 `step.js`、`constants.js`、`step-scheduler.js`、`controller.js` 和相关测试源码。
- 整理单步输入输出契约、准备阶段、八个执行阶段和关键先后关系。
- 区分宿主调度层与纯规则层。
- 记录 Godot 固定步驱动候选方案、依赖边界和本轮不完整项。
- 决定暂不生成空壳 StepGame 代码，避免误导为已实现。

**明确未做：**
- 没有改动游戏正式 JS 规则。
- 没有编写或运行 Godot StepGame。
- 没有安装 Godot、创建工程、编译、运行或测试。
- 没有验证 Godot 的实际物理循环、输入采样或性能表现。

## 9. 下一份 Godot 代码参考建议

不要立即翻译整个 `step.js`。建议先研究 **Intent 数据契约**（`game/rules/intents.js`）：它是 step 的输入边界，规模相对可控，可以明确每种动作的稳定类型和字段，再决定是否写一份 GDScript Intent 参考。之后再挑选一个纯规则子系统作为下一份真实业务代码草案。
