# R4.1.4｜RNG 全仓库消费路径与状态写回审计 V0.1

- 仓库：`ouyangxinwei/ooooGame99`
- 审计基线：`main`，commit `902797c651d4f9542ca53497767f6a41e612184f`
- 前置文档：R4.1.2 规则模块依赖图；R4.1.3 规则迁移验收矩阵与首个微型端口候选。
- 目标：确认 RNG 算法定义、生产运行时调用、GameState 初始化/推进/保存/恢复路径，以及测试/工具/实验中的独立随机实现。
- 方法：读取当前 main 的 Git tree；对仓库源代码文件做标识符文本扫描，并对命中的生产路径、Save 路径和测试/参考模型进行逐段源码核对。
- 扫描范围：314 个 `.js`、8 个 `.mjs`、29 个 `.py`、5 个 `.html` 文件；另对关键源码逐段复核。
- 限制：这是当前提交的静态文本扫描与源码审阅，不是 AST/动态调用图、运行时 trace 或真实引擎验证；不排除动态属性访问、外部注入代码或非文本资源中的隐式行为。本轮未运行测试。

## 1. 结论摘要

1. **当前正式游戏运行时没有调用 `nextRandom()` 的生产消费点。** 在仓库代码扫描中，`nextRandom` 的调用出现在 RNG 单元测试和跨引擎向量生成工具；没有发现 `game/` 正式运行时代码调用它。
2. `game/core/rng.js` 提供确定性 Mulberry32 算法：`createRngState(seed)` 初始化状态，`nextRandom(rng)` 返回随机值和新状态，且不修改输入对象。
3. 正式游戏目前只在创建初始 GameState 时调用 `createRngState`。调用链为：`game/data/game-config.js: defaultSeed` → `game/app/session.js` → `game/app/controller.js` → `game/rules/state.js: createInitialState`。
4. `stepGame` 不推进 RNG。其返回对象通过 `...state` 保留原来的 `rng` 分区，没有调用 RNG 算法，也没有生成新的 RNG state；controller 将该返回状态冻结并作为当前状态。
5. Save V4 仍将 `rng` 作为八个 GameState 分区之一持久化。序列化会复制完整状态，反序列化从存档恢复 RNG，不会重新初始化；验证器要求 seed/state 均为 uint32 范围内的整数。
6. 因此，RNG 当前是**已实现、已测试、已保存，但尚未被正式玩法消费的基础能力**。它保留了未来确定性随机玩法的接口和存档兼容位置，但不是当前实际玩法逻辑的活跃依赖。
7. R4.1.3 将 RNG 推荐为首个微型端口候选，需要据此调整：**不建议现在优先做 RNG 的目标语言端口**。保留 CASE-03 与参考模型作为数值语义基准即可。若要验证现有玩法逻辑的跨语言迁移价值，建议先准备一个纯几何函数的独立向量集，再评估 Geometry/Movement 微型端口。

## 2. 正式运行时 RNG 路径

### 2.1 定义与初始化

文件：`game/core/rng.js`

- `createRngState(seed)`：
  - 要求 `Number.isInteger(seed)`；
  - 用 `seed >>> 0` 归一化为 uint32；
  - 返回 `{ seed: normalized, state: normalized }`。
- `nextRandom(rng)`：
  - 算法为 Mulberry32；
  - 状态增量为 `0x6d2b79f5`，通过 `>>> 0` 做 uint32 回绕；
  - 使用 `Math.imul` 完成 32 位乘法语义；
  - 输出为 `((t ^ (t >>> 14)) >>> 0) / 4294967296`，范围为 `[0, 1)`；
  - 返回新对象 `{ value, rng: { seed: rng.seed, state: nextState } }`，不修改输入。
- 模块头注释声明 RNG state 由 GameState.rng 和存档承载，并要求规则可从相同初始状态与 seed 重放。

### 2.2 生产初始化调用链

| 顺序 | 文件 | 源码事实 | 作用 |
|---|---|---|---|
| 1 | `game/data/game-config.js` | `defaultSeed: 20261220` | 当前默认新游戏 seed |
| 2 | `game/app/session.js` | 将 `data.config.defaultSeed` 传给 `createController` | 启动层选择默认 seed |
| 3 | `game/app/controller.js` | `openingState()` 调用 `createInitialState({ data, checkpointId, seed })` | 创建新运行状态；start/restart/from-opening 会重新走该路径 |
| 4 | `game/rules/state.js` | `rng: createRngState(seed)` | 把 RNG 初始值写入 GameState 八分区 |

结论：正式运行时对 RNG 的唯一已确认算法调用是初始化 `createRngState`；没有已确认的生产调用方消费 `nextRandom`。

### 2.3 单步推进与写回

文件：`game/rules/step.js`、`game/app/controller.js`

- `stepGame(state, input, data)` 执行 Intent、剧情、战斗、checkpoint、区域转换、奖励和 autopilot 阶段。
- 最终返回对象的状态部分使用 `...state`，然后替换 progress、player、flags、events、world、puzzles、autopilot。
- 返回对象没有显式替换 `rng`，也没有调用 `nextRandom`。
- controller 的 `stepOnce()` 执行 `stepGame` 后将 `result.state` deep-freeze 并赋给当前 state。
- 因此 RNG 分区在每个正常逻辑步中保持原值；它不是隐式地在每帧或每步推进。

这里的“保持原值”指当前实现没有推进 RNG state；不能仅凭 `...state` 推断未来新增随机调用后仍然无需定义状态写回规则。

### 2.4 重启、恢复与存档

| 路径 | RNG 行为 | 源码依据 |
|---|---|---|
| 新游戏 / 从开局重启 | 使用当前配置 seed 重新调用 `createInitialState`，回到初始 RNG state | `app/session.js`、`app/controller.js`、`rules/state.js` |
| 运行中正常逻辑步 | 当前实现保留旧 RNG 分区，不推进 | `rules/step.js` |
| checkpoint 保存 | 保存完整 GameState 的 RNG 分区 | `save/save-codec.js` |
| 读取存档 / 导入存档 | 从存档恢复 RNG，不重新调用 `createRngState` | `save/save-codec.js` |
| 失败后从保存点恢复 | 用存档状态替换当前状态，因此 RNG 也来自存档 | `app/controller.js`、`app/session-saves.js` |
| V1/V2 历史迁移 | 现有迁移测试检查迁移后 progress 和 rng 分区保留 | `tests/save/save-migration.test.js` |

Save 约束：
- `save-codec.js` 将完整 GameState（八个分区，包括 rng）通过 `structuredClone` 复制到 Save V4。
- `deserializeSave` 的源码注释明确说明不会重新初始化 RNG；位置、路线进度、autopilot phase 和 RNG 都从存档恢复。
- `save-validation.js` 检查 `rng.seed` 和 `rng.state` 都是整数且处于 `0..0xFFFFFFFF`。
- RNG 缺失会触发缺字段错误；非法 RNG state 会触发 `save.rng_invalid`。

## 3. 全仓库调用分类

### 3.1 正式游戏代码

| 文件 | 命中内容 | 分类 | 是否消费 GameState RNG |
|---|---|---|---|
| `game/core/rng.js` | 定义 `createRngState`、`nextRandom` | 算法定义 | 否 |
| `game/rules/state.js` | 导入并调用 `createRngState` | 生产初始化 | 只初始化，不消费序列 |
| `game/app/controller.js` | 接收 seed，调用 `createInitialState` | 生产初始化编排 | 否 |
| `game/app/session.js` | 传入 `data.config.defaultSeed` | 生产配置入口 | 否 |
| `game/data/game-config.js` | 定义 `defaultSeed: 20261220` | 静态配置 | 否 |
| `game/rules/step.js` | 通过 `...state` 保留 rng；不导入 RNG API | 逻辑步状态传递 | 否 |
| `game/save/save-codec.js` | 完整保存/恢复 rng 分区 | 持久化 | 不生成随机数 |
| `game/save/save-validation.js` | 校验 seed/state uint32 | 输入验证 | 不生成随机数 |
| `game/app/sound-player.js` | `createNoise()` 用局部 seed=1 和乘数 16807 生成音频噪声 buffer | 表现层音频噪声 | **否**；不是 `core/rng`，不读写 GameState |

正式运行时没有发现 `nextRandom` 的调用点。音频噪声生成虽然使用局部伪随机序列，但它是音频缓冲区构造细节，与游戏规则 RNG、GameState.rng 和存档 seed 分离。

### 3.2 测试、生成器和参考模型

| 文件 | 用途 | 是否正式玩法消费 |
|---|---|---|
| `tests/core/rng.test.js` | 测试相同 seed 序列、不同 seed、输出范围、输入不变和非整数 seed 拒绝；是当前 `nextRandom` 的直接测试调用方 | 否 |
| `scripts/generate-cross-engine-vectors.mjs` | 调用正式 RNG API 生成 CASE-03 行为向量 | 否，研究生成器 |
| `scripts/cross-engine-reference-model.mjs` | 独立 JavaScript RNG 参考模型 | 否，验证工具 |
| `scripts/cross_engine_reference_model.py` | 独立 Python RNG 参考模型 | 否，验证工具 |
| `tests/cross-engine/reference-model.test.mjs` | 验证独立 JS 参考模型 | 否，测试 |
| `scripts/cross_engine_host_stub.py` | 检查参考 Host Stub 对非法 RNG 存档状态的拒绝 | 否，模拟宿主 |
| `tests/cross-engine/test_reference_model.py` | 验证 Python 参考模型 | 否，测试 |
| `tests/cross-engine/test_host_stub.py` | 验证 Python Host Stub | 否，测试 |
| `tests/rules/boss-forms.test.js` | 测试绘制辅助代码中使用局部 seed/LCG 构造测试样本 | 否，测试数据 |
| `scripts/background-tools.js` | 使用局部 `makeRandom(seed)` 生成背景素材处理布局 | 否，素材工具 |
| `experiments/0096-visual-combat-slice/src/render/effects-layer.js` | 使用 `Math.random()` 生成实验性粒子/叶片效果 | 否，实验表现代码 |

### 3.3 其他随机相关实现的边界

- `game/app/sound-player.js` 的噪声缓冲区使用局部、固定 seed 的简单 LCG。它不是 `core/rng.js` 的 Mulberry32，不写回 GameState，也不影响规则重放。
- `experiments/0096-visual-combat-slice` 的 `Math.random()` 只出现在实验表现层效果代码；当前不能把该实验文件视为正式游戏运行时的一部分。如果将实验表现代码并入正式游戏，需要另行决定粒子随机性是否必须可重放。
- `scripts/background-tools.js` 的局部随机函数服务于素材生成/排布；不应迁移到游戏规则 RNG。
- 测试中的局部随机数仅生成测试/绘图样本，不构成生产随机消费路径。

## 4. RNG 当前行为契约与缺口

### 4.1 已确认契约

1. seed 必须是 JavaScript integer；之后通过无符号 32 位转换归一化。
2. RNG state 是普通数据对象 `{ seed, state }`，不是引擎对象或进程级全局状态。
3. `nextRandom` 是纯转换：旧状态不变，返回随机值和下一状态。
4. 输出在 `[0,1)`；内部整数运算依赖 32 位位运算与 `Math.imul` 语义。
5. Save 验证器只接受 uint32 范围的 seed/state；反序列化保留存档 RNG 状态。
6. 当前正式玩法没有推进 RNG，因此 CASE-03 验证的是基础算法本身，不是当前真实游戏流程中的随机行为。

### 4.2 尚未冻结或覆盖的输入语义

- `createRngState` 对负整数和大于 uint32 的整数会通过 `>>> 0` 归一化；现有测试只明确覆盖非整数 seed 拒绝，没有完整覆盖负数、`0xFFFFFFFF`、`0x100000000` 等边界。
- `nextRandom` 没有对传入对象、seed/state 类型或范围做显式验证；当前算法依赖调用方提供有效 RngState。
- Save validator 对持久化数据有严格 uint32 检查，但这不等同于 `nextRandom` 自身有输入校验。
- 当前没有生产玩法消费调用，因此“每次消费后如何写回 GameState.rng”尚无真实调用示例或规则层契约。
- 若未来需要随机掉落、敌人随机决策、程序化生成等行为，必须明确随机消费发生的逻辑阶段、调用顺序、每步消耗数量、失败/重试是否推进状态，以及保存/恢复后是否继续同一序列。

## 5. 对 R4.1.3 首个微型端口建议的修正

R4.1.3 曾建议先做 RNG 微型端口，理由是 CASE-03 的向量和独立参考模型较成熟。R4.1.4 发现 RNG 当前没有正式玩法消费点，因此需要区分两种目标：

- **语言数值语义试验**：RNG 仍然是非常合适的小型算术兼容性样例，可用于验证 uint32、位运算和乘法回绕。
- **现有游戏逻辑迁移试验**：RNG 当前没有活跃业务调用，端口它不能验证一个正在运行的玩法子系统，也不会直接推进现有游戏迁移。

据此调整：
1. 暂不把 RNG 排为第一个正式玩法微型端口。
2. 保留 CASE-03、JS/Python 参考模型和现有 RNG API，不删除、不改动 Save V4 的 rng 分区。
3. 如果未来玩法加入随机逻辑，再补充调用点和状态写回契约，然后启动 RNG 端口。
4. 现阶段更适合先为 `geometry.js` 的纯函数建立独立向量，候选可从 `rectsOverlap`、`growRect`、`segmentIntersectsRect` 中选取；确认边界语义后，再考虑扩展到 `isBodyInTelegraph` 和 `movement.js`。
5. Geometry 的向量补齐前，不声称其已具备跨语言端口准入条件。

## 6. 风险登记

| ID | 风险 | 影响 | 建议 |
|---|---|---|---|
| R414-01 | RNG 算法已实现但没有生产消费点 | 把基础设施测试误当成活跃玩法覆盖，导致端口优先级失真 | RNG 保留为基础契约/数值试验，不作为当前第一玩法端口 |
| R414-02 | GameState.rng 被保存但每步不推进 | 维护者可能误以为逻辑步会自动消耗随机序列 | 明确记录“初始化并持久化，当前不消费” |
| R414-03 | nextRandom 不校验输入 RngState | 目标语言若自行增加/省略校验，可能产生不一致 | 端口前冻结前置条件及非法输入行为 |
| R414-04 | createRngState 接受任意整数后归一化 | 负数/超 uint32 seed 的跨语言转换可能不一致 | 增加边界向量，明确采用 modulo 2^32 还是拒绝 |
| R414-05 | 实验表现层存在 Math.random | 未来复制实验代码时可能破坏表现可重放性 | 实验并入正式运行时前单独审查 |
| R414-06 | 音频噪声使用独立局部 LCG | 可能被误认为游戏 RNG 的消费点 | 保持音频表现随机与 GameState RNG 分离 |
| R414-07 | RNG API 当前无正式消费路径 | 缺少消费顺序、每步推进、回滚等真实调用契约 | 未来新增随机玩法时，先定义消费点与状态写回位置 |

## 7. R4.1.4 验收状态

- [x] 审阅 `core/rng.js` 算法与初始化接口。
- [x] 确认默认 seed 配置和 session/controller/state 初始化链。
- [x] 确认 `stepGame` 不调用 `nextRandom`，并保留原 rng 分区。
- [x] 确认 controller 每步将 stepGame 返回状态写回当前状态。
- [x] 确认 Save V4 保存、恢复和校验 rng 分区。
- [x] 扫描当前 main 的 314 个 JS、8 个 MJS、29 个 Python、5 个 HTML 文件中的 RNG/随机相关标识符。
- [x] 分类正式运行时、测试、参考模型、素材工具和实验表现层的独立随机实现。
- [x] 修正“RNG 是首个玩法端口”的优先级判断。
- [ ] AST 级 import/call graph 与动态运行时调用 trace（本轮未执行）。
- [ ] 为负 seed、uint32 上下界和非法 RngState 补充专门向量。
- [ ] 为 Geometry 纯函数建立 CASE-06 行为向量。
- [ ] 选择目标语言并批准微型端口（当前未选择、未批准）。

## 8. 下一步建议

建议进入 **R4.1.5｜Geometry 纯函数行为向量与首个活跃规则端口准入评估**：

1. 先审阅 `geometry.js` 和当前引用方，冻结矩形边界、线段相交、浮点容差和负尺寸等输入语义。
2. 设计 CASE-06，优先覆盖 `rectsOverlap`、`growRect`、`segmentIntersectsRect` 的正向、边界、退化和负向输入。
3. 为向量生成/比较建立独立验证，不改正式规则代码。
4. 评估是否将纯几何函数作为首个实际玩法规则微型端口；暂不选 C++/C#/GDScript，也不创建引擎工程。

---

**结论状态：R4.1.4 RNG 消费路径与状态写回审计完成。** 当前正式玩法没有 `nextRandom` 消费调用；GameState.rng 目前只初始化、透传和持久化。本文是静态源码审计结论，不代表动态调用图或目标引擎验证。
