# R2｜最小跨引擎行为契约草案与确定性用例候选 V0.1

- 日期：2026-12-24
- 仓库：`ouyangxinwei/ooooGame99`
- 分支：`main`
- 源码树基线：`fe2d2419e0420aa14b4b7a6a7aadc8546b8e5928`
- 前置结论：[AUD-10｜跨引擎预适配综合结论](../01-current-game-audit/current-game-audit-aud10-cross-engine-readiness-conclusion-v0.1.md)
- 研究目标：定义最小、可序列化、可跨语言重放的行为契约候选，并从当前测试中选择第一批确定性用例
- 范围：契约草案与用例选择；不实现模拟执行器，不修改游戏正式代码
- 验证声明：本轮为源码/测试静态审阅；未运行 npm test、未生成正式行为向量、未启动浏览器或真实引擎

## 1. 本轮决策

建议将跨引擎契约分为三个层次，避免把引擎调度、游戏规则和持久化协议混成一个接口：

1. **规则行为契约（Rule Contract）**：普通数据形式的 GameState、Intent、单个固定逻辑步的输入/输出、有序 Rule Events，以及 RNG 状态。
2. **宿主驱动契约（Host Driving Contract）**：宿主把 elapsed time 转换为零个或多个逻辑步；管理暂停/恢复、输入采样和生命周期。它不改变单个规则步的定义。
3. **持久化契约（Save Contract）**：只对允许保存的检查点状态执行 schema 版本化、序列化、迁移和验证；不持久化引擎对象、输入缓存或 scheduler accumulator。

**首轮候选闭环：**

`Initial GameState → Intent(s) → One Fixed Rule Step → Ordered Events + New GameState → Save/Restore`

RNG 与 scheduler 作为独立确定性用例验证，不要求首轮把所有东西塞进同一个长流程。

本文件中的契约字段、JSON 结构和验收建议均为**草案**，不代表已冻结的公共 API，也不修改当前 Save Schema V4。

## 2. 证据基线

本轮选择候选用例时检查了以下当前 `main` 文件：

| 路径 | 用途 | 本轮采用的证据 |
|---|---|---|
| `game/rules/state.js` | GameState 创建 | 初始状态为普通数据；当前八个顶层分区由源码注释列明 |
| `game/rules/intents.js` | Intent 定义 | 输入来源统一映射为 Intent；规则不判断输入来源 |
| `game/rules/step.js` | 单步规则入口 | `stepGame` 接收 state、input、data，返回新 state 与 events |
| `game/core/rng.js` | 确定性随机数 | Mulberry32；状态显式传入/返回，不修改输入对象 |
| `game/app/step-scheduler.js` | 宿主固定步调度 | elapsed milliseconds 转为逻辑步；超出每帧上限会丢弃积压 |
| `game/save/save-codec.js` | 存档边界 | parse → migrate → validate → 独立 GameState |
| `tests/rules/step.test.js` | 规则步测试证据 | 状态不变性、Intent 顺序、事件首次触发、未知 Intent 拒绝 |
| `tests/core/rng.test.js` | RNG 测试证据 | seed 确定性、输出范围、输入不变性、非法 seed |
| `tests/app/step-scheduler.test.js` | scheduler 测试证据 | 时间累积、步数上限、超限丢弃、reset |
| `tests/save/save-codec.test.js` | 存档测试证据 | 往返、独立副本、旧版迁移、非法存档拒绝 |
| `tests/save/save-migration.test.js` | 迁移测试证据 | V1 与 V2 同一运行状态迁移结果、再次导入稳定性 |
| `tests/fixtures/saves/v1-ch01-cp02.json` | 旧版存档 fixture | schemaVersion 1，CH01-CP02 |
| `tests/fixtures/saves/v2-ch01-cp02.json` | 旧版存档 fixture | schemaVersion 2，与 V1 fixture 表示同一运行状态的后续 schema |

测试文件中的断言是已存在的测试定义，不是本轮重新执行后的测试结果。

## 3. 契约对象草案

### 3.1 GameState

GameState 是规则层的纯数据状态，不包含引擎对象引用、DOM/Canvas 对象、场景节点、游戏对象实例或设备句柄。

当前源码列出的顶层分区为：

- `progress`
- `player`
- `flags`
- `events`
- `world`
- `puzzles`
- `autopilot`
- `rng`

契约要求：

- 逻辑步接收一个明确的输入状态，并产生一个新的状态值。
- 调用方不能依赖规则函数原地修改输入状态。
- 比较状态时应采用明确的字段投影或规范化 JSON，不将对象属性顺序、引擎对象 identity 当作行为语义。
- 对于跨语言实现，必须明确整数范围、无符号 32-bit 运算、浮点精度/容差、空值、布尔值和枚举字符串。
- 不应把当前所有内部字段一次性冻结成永远不可变的公共协议；第一轮只稳定被行为向量使用的字段。

### 3.2 Intent

Intent 是设备/自动驾驶到规则层的输入协议。输入来源不进入规则语义。

首轮建议只冻结实际用例涉及的字段：

| Intent | 最小字段 | 约束 |
|---|---|---|
| `move` | `type`、`dx`、`dy` | dx/dy 必须为有限数值；规则对方向向量的归一化由规则定义 |
| `interact` | `type` | 无额外设备信息 |
| 其他类型 | 以后按用例加入 | 不因预想中的引擎功能而提前复制完整 Intent 清单 |

输入设备的 key code、手柄 button index、触摸 pointer id、引擎 InputAction 等均属于宿主适配，不写入核心 Intent。

同一逻辑步中的 Intent 是有序数组；如果当前规则按数组顺序处理，跨引擎实现必须保留顺序，不得改成无序集合。

### 3.3 单个固定逻辑步

规则步接口的概念形态：

`step(state, { intents, autopilot }, gameData) → { state: nextState, events }`

契约要求：

- 一次调用代表恰好一个逻辑步，而不是一个渲染帧或物理帧。
- 调用输入必须包含规则所需的 intents 和 autopilot；缺失必要字段不得静默替换成任意默认值。
- 同一步中 Intent 顺序必须保留。
- 结果包含新的 GameState 和有序事件列表。
- 错误结果应区分不合法输入/数据问题与可恢复的外部存档错误；错误类型和错误代码是否跨引擎稳定，留待后续契约版本确认。
- 第一轮行为向量固定 game data profile，不允许不同实现悄悄加载不同版本的章节数据。

### 3.4 Rule Events

事件是规则步的输出，不等同于引擎 Event Bus 消息或动画通知。

首轮契约要求：

- 事件数组顺序具有意义。
- 每个事件至少有稳定的 `type`；只有用例确实需要时才比较 `context` 字段。
- 不能只比较事件数量而忽略事件类型和顺序。
- 表现层消费事件失败是否影响规则状态提交，当前实现存在同步回调边界；本轮先验证 `stepGame` 返回的事件数据，不把表现订阅失败纳入行为向量。
- 事件 schema 的完整版本化策略暂不冻结。

### 3.5 RNG

RNG 状态属于 GameState 的 `rng` 分区。当前实现为 Mulberry32，状态显式输入和返回。

跨语言必须明确：

- seed 与 state 的 32-bit 无符号归一化规则。
- 加法溢出按 32-bit 无符号回绕。
- 位运算、乘法溢出及无符号转换顺序。
- 输出数值区间为 [0, 1)。
- 同一初始 RNG 状态和相同调用次数必须得到相同序列与最终 state。

不能只比较随机输出的小数近似；建议同时比较每步 32-bit RNG state，并对输出浮点值使用明确的规范化规则。

### 3.6 Scheduler / Host Driving

Scheduler 属于宿主驱动层，不是 GameState 规则状态。

当前实现的基线语义：

- 规则步长为 1/60 秒，scheduler 接收 elapsed milliseconds。
- 时间余数跨帧累计。
- 单次 advance 最多返回 5 个逻辑步。
- 待执行步数超过 5 时，返回 5 步并丢弃累积积压。
- reset 清除累计时间。
- 暂停/恢复的生命周期语义由宿主协调；scheduler accumulator 不进入存档。

首轮将 scheduler 作为单独测试，不与单步规则输出混测。真实引擎中由哪个回调驱动 scheduler，仍由各引擎宿主决定。

### 3.7 Save / Restore

持久化契约以当前 Save Schema V4 为兼容基线，但本轮不重写或修改 schema。

要求：

- 存档只表示当前规则允许保存的检查点状态。
- 外层版本、创建时间、游戏版本、检查点 ID 和 state 需要保持一致性校验。
- 导入按 parse → migrate → validate → 独立状态恢复处理。
- 无效存档必须拒绝，不能部分覆盖当前状态。
- 状态恢复后不得恢复旧引擎对象、旧输入缓存或 scheduler accumulator。
- 迁移结果应可重复；当前版本存档再次读取不得无故改变状态。
- 当前 V1/V2 fixtures 可用于迁移行为；它们并不是目标引擎专用存档格式。

## 4. 第一批 5 个确定性行为用例候选

以下五项建议作为第一批行为向量的候选。选择理由是已有测试明确断言、输入输出边界较窄、能够覆盖规则/时间/RNG/持久化的关键语义。正式 JSON fixture 尚未创建。

### CASE-01｜单步规则输入、状态不可变与 Intent 顺序

- 来源：`tests/rules/step.test.js`
- 相关源码：`game/rules/step.js`、`game/rules/intents.js`、`game/rules/state.js`
- 已有断言：规则步返回新 state；冻结输入状态不变；两个 MOVE Intent 按顺序应用；未知 Intent 抛出 FatalError。
- 建议向量：固定 CH01-CP01、固定 seed 和固定 game-data profile；输入一个 MOVE Intent，记录玩家位置/朝向/移动状态的必要投影；再用双 MOVE 用例检查数组顺序。
- 预期比较：状态投影、输入 state 未变、必要事件顺序。
- 注意：当前测试用 `loadGameData()` 和配置速度，不能只抄一个期望坐标而不锁定 game-data profile。

### CASE-02｜首次进入区域事件只触发一次

- 来源：`tests/rules/step.test.js`
- 相关源码：`game/rules/step.js`、`game/rules/state.js`
- 已有断言：初始 CH01-CP01 的第一步产生 `area.entered`、`event.completed`，完成事件 ID 为 `CH01-E001`；紧接的第二步不再产生事件。
- 建议向量：初始状态 + 空 Intent；执行两次单步；分别记录两次事件列表和第二步后的事件状态。
- 预期比较：第一步事件类型及顺序、事件 ID、第二步事件为空、事件状态为 completed。
- 价值：验证事件顺序、状态推进和重复触发保护，不需要设备或渲染。

### CASE-03｜固定 seed 的 RNG 序列和状态推进

- 来源：`tests/core/rng.test.js`
- 相关源码：`game/core/rng.js`
- 已有断言：相同 seed 得到相同序列；不同 seed 得到不同序列；输出在 [0,1)；输入 RNG 不被修改；非整数 seed 被拒绝。
- 建议向量：选定一个固定 seed（建议 42），记录若干连续调用的每个 32-bit state 与输出值。
- 预期比较：state 精确相等；value 使用明确的跨语言数值表示/容差。
- 价值：尽早发现 C++、C#、GDScript 等语言中的无符号运算、溢出和浮点差异。
- 注意：具体期望数值需从当前实现执行生成并人工复核；本轮没有执行脚本，因此不在此伪造序列数据。

### CASE-04｜Scheduler 累积、超限丢弃与 reset

- 来源：`tests/app/step-scheduler.test.js`
- 相关源码：`game/app/step-scheduler.js`、`game/rules/constants.js`
- 已有断言：分段时间累积到一个 step；单次长帧最多执行 5 步并丢弃积压；reset 清除累计时间；精确步长重复输入稳定产生一步。
- 建议向量：将 scheduler 视为独立宿主算法，使用测试中 stepMs=10 的小数值向量验证通用逻辑；另用 STEP_MS 验证真实配置。
- 预期比较：每次 advance 的 `steps` 和 `dropped`；reset 后余数清零。
- 价值：确保引擎帧率和物理帧设置不会改变单步规则契约。
- 注意：此项不是规则核心的跨引擎行为；只有当未来确实需要统一 scheduler 语义时才把它纳入适配层验收。

### CASE-05｜旧版存档迁移、当前版本往返与独立恢复

- 来源：`tests/save/save-codec.test.js`、`tests/save/save-migration.test.js`
- 相关源码：`game/save/save-codec.js`、`game/save/save-migrations.js`、`game/save/save-validation.js`
- fixture：`tests/fixtures/saves/v1-ch01-cp02.json`、`tests/fixtures/saves/v2-ch01-cp02.json`
- 已有断言：V1 fixture 可迁移；同一运行状态的 V1 迁移结果与 V2 fixture 状态一致；迁移后的存档再导入保持不变；当前版本序列化/反序列化返回相同但独立的 state；非法字段/类型/检查点会被拒绝。
- 建议向量：至少包括 V1→当前 schema、V2→当前 schema、当前 schema serialize→parse→restore 三条路径；拒绝用例第一轮只选一个稳定错误码作为负向向量。
- 预期比较：迁移来源版本、当前 schema version、checkpoint ID、必要 GameState 投影、RNG 状态和恢复对象独立性。
- 价值：验证持久化协议不依赖浏览器 localStorage 或引擎资源对象。
- 注意：测试中的 `currentSave()` 会先调用 `migrateSave` 把旧 fixture 转换到当前 schema；行为向量应明确区分原始 fixture 版本和迁移后的当前版本。

## 5. 建议的行为向量 JSON 外形（草案）

下列仅说明字段组织方式，不是正式 schema，也不是可直接执行的完整用例：

```json
{
  "contractVersion": "0.1-draft",
  "caseId": "CASE-02",
  "title": "opening-area-event-is-emitted-once",
  "provenance": {
    "test": "tests/rules/step.test.js",
    "source": "game/rules/step.js"
  },
  "gameDataProfile": "CH01-test-data",
  "initial": {
    "checkpointId": "CH01-CP01",
    "seed": 1
  },
  "operations": [
    {
      "kind": "rule-step",
      "intents": []
    },
    {
      "kind": "rule-step",
      "intents": []
    }
  ],
  "expect": {
    "eventsByOperation": [
      ["area.entered", "event.completed"],
      []
    ],
    "stateProjection": {
      "events": {
        "CH01-E001": {
          "status": "completed"
        }
      }
    }
  }
}
```

字段说明：

| 字段 | 目的 |
|---|---|
| `contractVersion` | 行为向量格式版本，与游戏 Save Schema 分离 |
| `caseId` | 稳定用例 ID |
| `title` | 人类可读描述 |
| `provenance` | 对应的现有测试和源码证据 |
| `gameDataProfile` | 固定的游戏数据基线；后续需补充可校验版本/hash |
| `initial` | 可重建初始状态的最小参数，或显式初始状态快照 |
| `operations` | 有序操作序列，第一版只需 rule-step / rng-next / scheduler-advance / save-restore |
| `expect` | 状态投影、事件、错误或 scheduler 结果 |

正式向量应避免复制整个大型游戏数据。若只依赖 CH01 测试数据，应建立可版本化的 test-data profile，并记录内容摘要；不能让不同引擎各自用“看起来一样”的手工数据。

## 6. 规范化比较规则

第一版建议采用以下比较策略：

1. **JSON 类型严格**：number 不等于 string；null 不等于字段缺失；boolean 不转成数字。
2. **对象键无序、数组有序**：对象比较按键集合和值比较；Intent 与 events 数组必须保留顺序。
3. **状态投影优先**：只比较用例声明的字段；若做完整 GameState 比较，必须明确其稳定性范围。
4. **整数精确**：ID、计数器、索引、seed、RNG state、schema version 精确比较。
5. **浮点字段显式策略**：对坐标等字段声明绝对/相对容差；不允许全局任意 epsilon 掩盖真实差异。
6. **时间字段固定**：行为向量使用固定时间值，不使用当前系统时钟。
7. **随机性固定**：必须显式 seed；禁止依赖平台默认随机数。
8. **错误可比较**：负向用例比较稳定 error code / category，不比较语言运行时堆栈文本。
9. **数据基线固定**：game data、资源 ID 和 fixture 版本需有来源和摘要。
10. **不比较引擎对象**：Actor、GameObject、Node、Component、纹理句柄、文件句柄等不属于核心行为输出。

## 7. 首轮实施顺序

| 顺序 | 工作 | 产物 | 验收 |
|---|---|---|---|
| 1 | 锁定 test-data profile 与字段投影 | 数据基线说明 | 不同执行器能取得同一份输入数据 |
| 2 | 生成 CASE-01 / CASE-02 规则向量 | JSON fixtures | 当前 JS 实现可重复重放 |
| 3 | 生成 CASE-03 RNG 向量 | RNG JSON fixture | 32-bit state 精确一致 |
| 4 | 生成 CASE-04 scheduler 向量 | scheduler JSON fixture | 步数、丢弃、reset 结果一致 |
| 5 | 生成 CASE-05 存档迁移向量 | save JSON fixtures | 迁移/往返/拒绝结果一致 |
| 6 | 编写独立参考验证器 | 只读验证脚本 | 读取向量并输出结构化差异，不改主游戏代码 |

建议第一轮先把 CASE-01、CASE-02、CASE-03、CASE-05 作为核心行为契约；CASE-04 是宿主调度契约，可以独立推进。若时间或复杂度需要缩减，先保留规则、事件、RNG、存档四类，不要为了凑五个用例降低确定性。

## 8. 不纳入本轮的内容

- 不修改 `game/rules/`、controller、scheduler、save schema 或正式测试。
- 不把当前 Node 测试文件整体搬到 Unreal、Unity 或 Godot。
- 不实现键盘、触屏、手柄、UI、渲染、音频或资源加载适配。
- 不在行为向量中加入 Canvas 坐标、引擎对象 ID 或平台文件路径。
- 不创建三套引擎 Stub，不创建真实引擎工程。
- 不声称行为向量通过真实引擎验证。
- 不在没有执行当前 JS 基准实现的情况下手工编造 expected RNG 数值或状态快照。

## 9. 本轮完成情况与下一步

**本轮已完成：**
- 明确规则行为、宿主调度、持久化三个契约层。
- 形成 GameState、Intent、单步规则、事件、RNG、scheduler、save/restore 的契约草案。
- 从现有测试和 fixture 选出 5 个确定性用例候选，并给出来源、输入、预期输出和注意事项。
- 明确规范化比较规则及不纳入范围。

**本轮未完成：**
- 未冻结正式跨语言 schema。
- 未生成正式 JSON 行为向量。
- 未运行 Node 测试或执行脚本生成期望值。
- 未实现参考验证器。
- 未进行 Unreal、Unity、Godot 或真实设备验证。

**下一步建议：** 先锁定 CH01 test-data profile，并在当前 Node 基准实现上实际执行 CASE-01 至 CASE-05 的选定路径，自动生成并人工复核 expected JSON；再建立只读参考验证器。该工作应保持在独立的跨引擎研究目录内，避免修改主游戏正式规则代码。
