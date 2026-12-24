# World 生命周期专项审计 V0.1

- 关键源码：`game/rules/state.js`、`game/rules/perception.js`、`game/rules/step.js`、`game/rules/combat.js`、`game/save/save-validation.js`。
- 结论性质：静态源码审计；未执行测试。

## 1. World 当前边界

`createInitialState` 初始化 `world: {}`。源码注释说明运行中的 encounter 和当前 perception 存放于 world；world 是运行时 partition，不属于当前 schema 的持久化状态。

本轮确认的顶层子域：

| 子域 | 创建/更新 | 清理/终止 | 约束与证据 |
|---|---|---|---|
| `world.encounter` | `combat.js:startEncounterIfEntered` 在玩家进入触发范围时创建 active encounter；`updateEncounter` 更新玩家/敌人/设备状态 | 胜利后清除 encounter；失败后保留 failed 状态，等待 Controller 恢复 | `save-validation.js` 将 world 列入 EMPTY_PARTITIONS，拒绝存档中非空 world |
| `world.perception` | `perception.js:revealWaterways` 创建 `{stepsLeft}`；可由玩家感知动作或故事事件触发 | `updatePerception` 每步递减并到期删除；`step.js` 离开当前区域时清除 perception；遭遇/条件限制阻止感知触发 | `tests/rules/perception.test.js` 覆盖重复触发限制、战斗/未学习/错误区域拒绝、倒计时、离区清除、不写入存档 |

## 2. Encounter 生命周期

1. 空 world 且玩家进入遭遇 trigger → 创建 `world.encounter.status=active`。
2. 每个逻辑步由 combat rules 更新敌人 phase、玩家攻击、设备阶段和生命值。
3. 玩家胜利 → 完成关联故事事件/旗标，并在同一步清空 encounter。
4. 玩家生命值归零 → encounter 标记 failed；后续战斗更新停止。
5. Controller 收到 `ENCOUNTER_FAILED` → 设置 `restartPending`；下一逻辑步前从 session save 恢复，暂停时延后。
6. 遭遇进行中或 failed 时不产生 checkpoint save；存档 validator 拒绝包含 world 内容的存档。

测试位置：
- `tests/rules/combat.test.js`：触发、战斗阶段、胜利同一步清空 world、失败后停止战斗、checkpoint saveability。
- `tests/flows/encounter-failure.test.js`：失败后一次恢复、重复失败不软锁、暂停后恢复、遭遇中不保存、导入非空 world 拒绝。
- `tests/input/autopilot-combat.test.js`：自动驾驶赢得遭遇后 world 清空。

## 3. Perception 生命周期

- 只能在学习对应能力、处于有 waterways 的区域、当前没有 perception、没有 encounter 且没有对话进行时触发。
- `revealWaterways` 只在当前 area 有 waterways 时添加 perception。
- `updatePerception` 每步递减 stepsLeft，剩余时间到期后删除属性。
- 区域转换时 `step.js` 主动删除 perception，避免把上一场景的显示状态带入新区域。
- perception 是短暂运行时展示状态，序列化时 world 被排空；读档不会恢复此前的剩余显示时间。

## 4. World 相关不变量

- 初始状态 world 为空。
- 遭遇期间 world.encounter 存在；胜利后必须清除；失败后保持 failed 直至 Controller 恢复。
- perception 与 encounter 不应同时由普通感知入口建立。
- perception 不跨区域保留。
- world 不写入当前存档 schema；读取存档后 world 应为空。
- checkpoint save 不应捕获 encounter 活跃或失败待恢复的瞬间。

## 5. 风险与未决项

1. 本轮确认了两个顶层子域，但未做全仓 AST 对 `world.*` 的穷尽扫描；新增 world 子域仍可能存在于其他模块。
2. `step.js` 中使用 `updatePerception`、故事事件 reveal 和 combat 规则等多个入口组合 world；后续新增 world 属性时需要明确清理策略。
3. 需要执行 `tests/rules/perception.test.js`、`tests/rules/combat.test.js`、`tests/flows/encounter-failure.test.js` 以取得运行证据。
4. 需检查区域切换和 checkpoint 变化是否覆盖所有未来新增的临时 world 子域。

## 6. 当前结论

目前 world 是受控的运行时容器，至少包含 encounter 和 perception 两个已确认子域。两者生命周期不同：encounter 受战斗与 Controller 恢复流程管理，perception 是按步数过期且离区清理的短暂显示状态。现有存档策略明确排除整个 world。没有证据要求重构 world 管理器；优先保持新增子域的创建/清理/存档边界成对定义。
