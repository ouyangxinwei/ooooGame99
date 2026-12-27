# R2.1｜CH01 测试数据基线与行为向量生成规格 V0.1

- 日期：2026-12-24
- 仓库：`ouyangxinwei/ooooGame99`
- 分支：`main`
- 前置契约：[R2｜最小跨引擎行为契约草案 V0.1](../02-behavior-contracts/current-game-contract-r2-v0.1.md)
- 研究范围：锁定首批 CH01 测试数据 profile、用例输入和 JSON 字段投影
- 本轮性质：源码与现有测试静态核对；**没有执行 Node 26 测试，没有生成真实 expected JSON 向量**
- 正式游戏代码：未修改

## 1. R2.1 本轮结论

第一批行为向量统一使用当前仓库的真实测试数据构建入口和既有 fixture，不复制一份手工编造的游戏数据，也不为跨引擎验证引入新的游戏规则。

**锁定的 profile：`CH01-BASELINE-2026-12-24`**

| 项目 | 固定选择 |
|---|---|
| 游戏数据来源 | `tests/fixtures/game-data.js` 的 `loadGameData()`，即 `buildGameData()` 的当前结果 |
| 数据冻结 | 沿用正式测试构建方式；不得在向量生成时自行改写数据 |
| 初始规则状态 | `createInitialState({ data, checkpointId: "CH01-CP01", seed: 1 })` |
| 首次进入区域 | 由初始状态 `enteredAreaId: null` 驱动，不手工预置进入事件 |
| 存档基线 | `tests/fixtures/saves/v1-ch01-cp02.json` 与 `v2-ch01-cp02.json` |
| 当前存档版本 | 以源码 `SAVE_SCHEMA_VERSION` 为准；当前静态源码为 V4 |
| RNG | 直接使用 `createRngState` / `nextRandom` |
| Scheduler | 直接使用 `createStepScheduler`；分别覆盖 10ms 合成步长与游戏真实 `STEP_MS` |
| 生成基准 | 当前仓库 Node ESM 实现；运行环境要求 Node 26.x |

### 1.1 源码证据（本轮读取的 main 文件）

| 路径 | 当前 blob SHA | 用途 |
|---|---|---|
| `package.json` | `8c046d2d58956f77511b35dcee3fac85b78d98ae` | Node 26.x、原生 `node --test`、ESM |
| `tests/fixtures/game-data.js` | `f357b9cbb0b4d4662d8c1ae0c5438a2f04331f2b` | `loadGameData()` / `buildGameData()` |
| `tests/rules/step.test.js` | `47deaa69fca91f2ee69cd5aa5ae0d2899e2b5990` | CASE-01、CASE-02 的真实断言 |
| `tests/core/rng.test.js` | `78d405214124844b5231b7eaa690c4e9b151bb02` | CASE-03 的真实断言 |
| `tests/app/step-scheduler.test.js` | `2bd0b18ed998c1350f0b4867e588bfcc766a39be` | CASE-04 的真实断言 |
| `tests/save/save-codec.test.js` | `5f2f7ed842dc272cab8470e9107458c6a1c23ddf` | CASE-05 当前版本往返与 V2 恢复 |
| `tests/save/save-migration.test.js` | `fc20bd7db637d3083c079d9daae4c25a62f7264` | CASE-05 V1→V4 与 V2→V4 迁移断言 |
| `tests/fixtures/saves/v1-ch01-cp02.json` | `1b85a52e932d31daf54063d1389dfcedbd142f53` | 真实 V1 输入 |
| `tests/fixtures/saves/v2-ch01-cp02.json` | `c089770d9e176a16f306cf36332c31846eed6a9d` | 真实 V2 输入 |

以上 SHA 是本轮读取到的文件 blob SHA，不是 commit SHA。生成向量前必须重新读取当前 `main` 并记录实际使用的源码树 commit，避免把过期基线误当成最新实现。

## 2. 五组用例的固定输入

### CASE-01｜单步规则输入、状态不可变与 Intent 顺序

**入口：** `tests/rules/step.test.js`

固定输入：
- data：profile 的 `loadGameData()`。
- state：CH01-CP01、seed 1 创建，并按测试方式 deep-freeze。
- 单 Intent 子例：`createMoveIntent(1, 0)`。
- 顺序子例：两个连续的 `createMoveIntent(1, 0)`。
- autopilot：输入状态中的 `state.autopilot`。

输出投影：
- `inputStateBefore`、`inputStateAfter`：完整规范化 GameState，用于证明输入没有变化。
- `nextState.progress`、`nextState.player`、`nextState.autopilot`、`nextState.rng`。
- `events`：完整有序事件数组。
- `identityChecks`：仅记录对象身份断言的布尔结果；对象引用本身不进入 JSON。

### CASE-02｜首次进入区域事件只触发一次

**入口：** `tests/rules/step.test.js`

固定输入：
- 同一 CH01-CP01 初始状态，seed 1。
- 第一步：空 Intent 数组，autopilot 使用当前状态值。
- 第二步：使用第一步输出状态，重新按测试方式 deep-freeze，再执行空 Intent。

输出投影：
- `first.state.progress`、`first.state.events`、`first.events`。
- `second.state.progress`、`second.state.events`、`second.events`。
- 必须保留事件数组顺序；不得按 type 排序。
- 需要记录第一次进入区域与完成 `CH01-E001` 的事件，以及第二步无重复事件这一结果。

### CASE-03｜固定 seed RNG 序列和状态推进

**入口：** `tests/core/rng.test.js`

固定输入：
- 序列子例：seed 42，连续调用 20 次。
- 状态子例：seed 7，调用一次。
- 不整数 seed 1.5 的拒绝行为保留为负向断言，不伪装成 RNG 输出。

输出投影：
- 初始 `{ seed, state }`。
- 每次调用的 `value` 和新 `rng`。
- 最终 RNG 状态。
- 每个 value 必须按 JSON number 输出，不做小数位截断；校验范围为 `[0, 1)`。
- 不允许仅记录最终状态而省略中间序列。

### CASE-04｜Scheduler 累积、超限丢弃与 reset

**入口：** `tests/app/step-scheduler.test.js`

固定子例：
1. `stepMs=10, maxStepsPerFrame=5`：依次 advance 6ms、6ms。
2. 新 scheduler：依次 advance 1000ms、10ms。
3. 新 scheduler：advance 9ms、reset、advance 2ms。
4. 游戏实际步长：`STEP_MS`，连续 600 次 advance(`STEP_MS`)；每次都应得到 1 step。

输出投影：
- 每次 advance 的 `elapsedMs`、`steps`、`dropped`。
- reset 作为显式操作记录在 trace 中。
- 不能把内部 accumulator 当作公开状态；只能用后续行为体现余数是否保留或清空。
- 第 4 子例应保留 600 次结果，允许用连续数组表示，不得只记录“测试通过”。

### CASE-05｜旧版存档迁移、当前版本往返与独立恢复

**入口：** `tests/save/save-codec.test.js`、`tests/save/save-migration.test.js`

固定输入：
- 原样读取 V1 fixture：`v1-ch01-cp02.json`。
- 原样读取 V2 fixture：`v2-ch01-cp02.json`。
- 当前版本往返：使用测试 helper `currentSave(FIXTURE_V2)` 得到当前版本 state，再执行 serialize → text → parse → deserialize。
- 元数据固定采用 codec 测试中的 `createdAt: "2026-12-20T00:00:00.000Z"`、`gameVersion: "test"`。

输出投影：
- V1：`migratedFrom`、迁移后 `schemaVersion`、完整迁移后 save/state。
- V2：`migratedFrom`、迁移后 `schemaVersion`、完整迁移后 save/state。
- 往返：序列化 save、规范化文本、恢复后的完整 state、恢复对象与输入对象独立的断言。
- 至少保留一项非法输入拒绝向量，优先采用已有测试中的非整数 RNG state 或额外字段案例，并记录确切 `SAVE_ERROR` code。
- 时间字段和元数据是输入的一部分，不得在生成器中替换为当前时间。

## 3. JSON 行为向量外形

建议每个 case 一个独立 JSON 文件，避免一个超大文件难以定位差异：

```text
todoCommon/优先做/26-cross-engine-development/vectors/
  CH01-BASELINE-2026-12-24/
    manifest.json
    CASE-01.json
    CASE-02.json
    CASE-03.json
    CASE-04.json
    CASE-05.json
```

每个文件采用以下顶层结构（字段名为协议草案，生成前允许根据实际输出做最小调整）：

```json
{
  "vectorVersion": 1,
  "profile": "CH01-BASELINE-2026-12-24",
  "caseId": "CASE-01",
  "source": {
    "repository": "ouyangxinwei/ooooGame99",
    "sourceCommit": "待生成时填写",
    "generator": "current-node-implementation",
    "nodeVersion": "待生成时填写"
  },
  "input": {},
  "expected": {},
  "assertions": []
}
```

规范：
1. 所有期望值必须由当前仓库实现真实执行后提取；禁止手工猜测或从测试断言反推完整状态。
2. 对象 key 仅在比较时按字典序规范化；数组顺序严格保留。
3. 数值不做任意精度截断；非有限数值不得静默转成 null。
4. 不包含对象引用、函数、undefined、Error 实例或运行时宿主对象。
5. 事件数组、Intent 数组、RNG 输出序列和 Scheduler trace 必须保留顺序。
6. 每个向量都记录源 commit、Node 版本、profile 和 caseId。
7. 变更规则源码或 profile 时，生成新向量并保留旧版来源，不静默覆盖历史基线。

## 4. 生成与复核门槛

生成器应是**只读研究工具**：导入当前游戏模块、读取既有 fixture、执行固定输入、提取 JSON；不写回 `game/`、`data/`、`tests/` 或正式存档。

必须依次完成：
1. 在 Node 26.x 环境中确认当前 `main` commit 与源码文件 SHA。
2. 运行对应的原始测试文件，确认基准测试本身通过。
3. 运行生成器，输出 CASE-01～CASE-05 JSON。
4. 对每个向量做 JSON parse、schema/字段投影检查和稳定序列化检查。
5. 独立重放至少一次，比较实际输出与 expected；差异报告必须定位 JSON path。
6. 人工抽查 CASE-02 事件顺序、CASE-03 RNG 中间值、CASE-04 丢弃行为、CASE-05 迁移后完整状态。
7. 只有全部通过后，才把对应 case 标为“已生成并复核”。

## 5. 当前状态与限制

| 项目 | 状态 |
|---|---|
| CH01 profile 选择 | 已锁定（本文件） |
| 五个 case 的固定输入 | 已锁定（本文件） |
| 五个 case 的输出投影 | 已定义（本文件） |
| JSON 向量文件 | 尚未生成 |
| Node 26 原始测试执行 | 本轮未执行 |
| 向量重放与独立验证器 | 尚未实现 |
| Unreal / Unity / Godot 真实引擎验证 | 不属于本阶段 |

本轮通过 GitHub 源码读取完成静态核对，但没有可用的仓库 Node 26 执行结果。因此不能声称向量已从 Node 基准实现生成，也不能把源码审阅当成测试通过。

## 6. 下一步

下一步只做一个受控任务：在可执行 Node 26 的仓库工作区中实现只读向量生成脚本，先生成 CASE-01 和 CASE-02 并复核，再按相同协议扩展 CASE-03～CASE-05。若执行环境不可用，应先解决执行环境，不要用手工构造 expected JSON 代替真实输出。
