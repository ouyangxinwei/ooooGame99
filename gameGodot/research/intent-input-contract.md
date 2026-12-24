# Godot 代码参考 004：Intent 输入数据契约

- **定位：** 当前规则系统的输入数据边界；记录 JavaScript Intent 类型与字段，并提供 GDScript 数据工厂草案。
- **源码基准：** 本次直接核对 `ooooGame99/main`；`game/rules/intents.js` blob `e155ccf28a6e5e1eb95e040886dee51059eb489c`。
- **相关源码：** `game/rules/step.js`、`game/app/controller.js`、`game/input/keyboard.js`、`game/input/autopilot.js`，以及装备、技能树、交易、物品规则。
- **状态：** 静态源码映射和 GDScript 参考草案；未准备 Godot 环境、未建工程、未解析、未运行、未测试。

## 1. Intent 的定位

Intent 是“希望规则系统在一个逻辑步中尝试执行什么动作”的普通数据对象。

- `intents.js` 定义稳定的 `type` 字符串和构造函数，不持有游戏状态。
- 键盘和 Autopilot 都只负责产出 Intent；它们不直接修改 GameState。
- `stepGame` 按数组顺序消费本逻辑步的 Intent，并由规则决定动作是否有效、是否被拒绝或忽略。
- 规则不根据 Intent 的来源分支。键盘、Autopilot、未来触屏/手柄应共享同一数据契约。

因此 Intent 不应携带 Node、Actor、按键事件、UI 控件引用、真实时间戳或“来源是键盘/自动驾驶”等宿主信息。

## 2. 当前 Intent 类型与字段

以下按当前 `INTENT_TYPE` 和构造函数/消费规则整理。字段名保留 JavaScript 原样（包括 camelCase），便于未来迁移时与源规则逐项对照。

| type | 字段 | 必需/可选 | 说明 |
|---|---|---|---|
| `move` | `dx: number`, `dy: number` | 两者必需 | 方向分量；构造时必须是有限数值。规则会归一化长度大于 1 的向量。 |
| `interact` | 无 | — | 交互当前可触达目标；目标由规则根据当前状态查找。 |
| `advance_dialogue` | 无 | — | 推进当前对话行；最后一行可能结束对话。 |
| `attack` | 无 | — | 普通攻击意图。 |
| `equip` | `slot: string`, `itemId: string|null` | 两者必需；`itemId` 可为 null | `null` 表示卸下装备/回到初始武器。 |
| `upgrade` | `weaponId: string` | 必需 | 升级指定武器。 |
| `use_item` | `itemId: string|null` | 字段必需；值可为 null | null 时由规则选择第一个可用物品。构造函数默认 null。 |
| `skill` | 无 | — | 使用当前武器技能。 |
| `carried_skill` | 无 | — | 使用已携带的技能。 |
| `skill_tree` | `action: string`, `id: string|null` | 两字段必需；`id` 可为 null | action 当前由技能树规则解释（learn/carry/reset）；构造函数默认 id=null。 |
| `trade` | `side: string`, `shopId: string`, `itemId: string` | 全部必需 | side 当前语义为 buy/sell；交易对象和商品 ID 明确携带。 |
| `perceive` | 无 | — | 请求短暂揭示附近水道。 |
| `answer` | `accepted: boolean` | 必需 | 对当前询问作是/否回答。 |
| `leave` | 无 | — | 请求离开当前章节/流程；能否离开由规则判断。 |
| `choose` | `targetId: string` | 必需 | 对应发起选择的目标 ID。 |
| `next_chapter` | 无 | — | 请求进入下一章节；是否允许由当前状态决定。 |

### 可选字段的准确理解

当前构造器返回的对象中，没有“可省略不传”的业务字段。容易被误称为可选字段的情况实际是：

- `use_item.itemId`：字段始终存在，值可为 null，且构造器默认 null。
- `skill_tree.id`：字段始终存在，值可为 null，且构造器默认 null。
- `equip.itemId`：字段始终存在，允许 null，但构造器要求调用方显式传入。
- `move.dx/dy`：均必需；当前 JS 构造器只对这两个数值做有限性校验。
- 其他无字段 Intent 只有 `type`。

当前 `intents.js` 文件头的 Public API 注释没有列全后续新增的 `upgrade`、`perceive`、`carried_skill`、`skill_tree` 等构造函数；本表以文件实际导出和 `step.js` 分支为准，而不是只照抄文件头注释。

## 3. 规则消费边界

`stepGame(state, input, data)` 要求：

- `input.intents` 是数组；每个元素必须有已知 `type`。
- 按数组顺序逐个处理，不应擅自排序、合并或去重。
- 未知 type 会抛出 `FatalError`（`intent.unknown`），这是程序错误，不是普通的动作拒绝。
- 已知 Intent 即使当前情境不允许，也可能被规则忽略或产生拒绝事件；例如遭遇战中装备/升级/技能树变更会被拒绝，某些攻击/移动会受战斗或对话状态约束。
- 规则返回新状态和有序 Rule Events；Intent 本身不是事件，也不代表动作一定成功。

特别注意：`trade`、`equip`、`upgrade`、`skill_tree`、`use_item` 等携带参数的 Intent，其参数由对应规则解释；输入层不负责验证玩家是否拥有物品、商店是否可达或是否处于战斗中。

## 4. 键盘与 Autopilot 如何产生 Intent

### 键盘输入（`game/input/keyboard.js`）

当前手动输入适配器：

- WASD 按住产生合并后的一个 `move(dx, dy)`；短按也会通过 tapped 集合至少保留到一次逻辑步。
- E → `interact`
- Space → `advance_dialogue`
- J → `attack`（每次按下只入队一次，不因 key repeat 重复触发）
- K → `skill`
- L → `carried_skill`
- F → `perceive`
- Q → `use_item(null)`
- Escape、B、M 和方向键焦点移动由输入/界面层处理，不作为本规则 Intent。
- 每个逻辑步调用 `takeIntents()` 时，先产生移动 Intent，再按动作键的按下顺序追加动作 Intent；随后清空 tapped 和 action 队列，但持续按住的移动键会继续影响后续逻辑步。
- 暂停、失焦、页面隐藏、重启/恢复等会 clear 输入缓存，避免遗留按键。

键盘当前并不直接产生全部 16 种 Intent。装备、升级、交易、技能树等属于其他界面/命令入口；它们仍应调用相同 Intent 契约，不应另造规则旁路。

### 自动驾驶（`game/input/autopilot.js`）

- 每个逻辑步读取 GameState 快照和静态数据，返回 `{ intents, autopilot }`。
- 当前主要产生 `move`、`interact`、`advance_dialogue`、`attack`、`answer`、`choose`、`leave` 等 Intent；不同计划阶段会返回空数组。
- Autopilot 只返回意图和下一份 autopilot 数据，不直接修改坐标、flags、events 或 quests。
- 它的内部进度存放在 `GameState.autopilot`；规则步将其写入下一份状态。

### Controller 的单一来源原则

`game/app/controller.js` 每个逻辑步只取一个输入来源：

- manual 模式：`manualInput.takeIntents()`，并将当前 `state.autopilot` 原样传入，键盘运行不推进 Autopilot。
- autopilot 模式：调用 `planAutopilot`，使用其 intents 和下一份 autopilot。
- 模式在 run 开始前选择，运行中锁定；切换控制模式需要回到开始界面。
- 下一章节按钮是一个额外命令：Controller 将 `next_chapter` Intent 追加到本步 intents 尾部。

这意味着“键盘与自动驾驶同时争夺角色控制权”不是当前架构的默认行为。未来如加入手柄或触屏，应替换/扩展输入适配器，最终仍产出同样的 Intent 数组。

## 5. Godot GDScript 表达草案

对应代码见 [IntentData.gd](../code/IntentData.gd)。

采用轻量 `RefCounted` + 静态工厂，返回普通 Dictionary：

- `type` 字符串与 JS 当前值保持一致，避免跨语言映射时产生不必要的 ID 转换。
- 字段名保持 camelCase，便于直接映射现有规则数据。
- 没有字段的 Intent 只含 `type`。
- 可空字段仍保留键，并用 null 表达；不把 null 偷换成空字符串或删除字段。
- 不在工厂中加入“当前是否可攻击/是否有库存/商店是否可达”等游戏规则判断。
- 不增加 source 字段；输入来源由 Controller/宿主控制层管理。
- `move` 保留有限数值约束。其他字段的语义校验仍由对应规则承担。

Dictionary 方案更贴近当前 JS 普通对象，也与现有 GameState 草案保持一致。未来若 Godot 项目需要强类型，可再考虑以 RefCounted 数据类或自定义 Resource 表达；这属于实际迁移阶段的架构决策，不在本参考稿中提前定死。

## 6. 当前确认与未确认事项

**已从源码确认：**
- 16 种 Intent 类型和当前构造器字段形状。
- Intent 不记录来源；键盘和 Autopilot 都通过同一工厂创建普通对象。
- Controller 每逻辑步只选择一种控制来源。
- Intent 数组按生产顺序处理；未知类型会导致 FatalError。

**需要未来按届时项目复核：**
- GDScript 版本对 Variant/null、静态函数和有限数值检查的实际语法兼容性。
- 是否继续使用 Dictionary，或在真实 Godot 工程中改为类型化数据类。
- 未来键盘/触屏/手柄的具体映射与输入缓存策略；本轮不设计手柄按键方案。
- 是否需要在开发工具层增加 Intent schema 校验或调试来源标记。若增加，来源信息应留在宿主诊断层，不应污染规则数据契约。

## 7. 本轮范围

**完成：** 当前 JS 类型/字段梳理、键盘与 Autopilot 来源关系、Controller 单一来源原则、GDScript 静态工厂草案。

**未做：** 没有改动正式 JS 规则；没有创建完整 Godot 工程；没有准备环境、编译、运行或测试；没有把 Intent 工厂包装成可运行游戏输入系统；没有实现手柄/触屏支持。
