# rng 深度审计记录（G0-A / 第二项）

- 审计对象：`game/core/rng.js`
- 对照测试：`tests/core/rng.test.js`、`tests/rules/state.test.js`、`tests/save/save-codec.test.js`
- 关联实现：`game/rules/state.js`、`game/save/save-validation.js`、`game/save/save-migrations.js`
- 审计状态：**核心源码、直接初始化路径和存档边界已完成第一轮阅读；动态验证待执行**
- 结论级别：**A（值得保留并继续研究），但当前是否需要抽成独立模块，取决于实际随机数消费场景**
- 本文只记录审计结论，不修改运行代码，不授权公共模块抽取。

## 1. 当前实现与 API

源文件：[game/core/rng.js](../../../game/core/rng.js)

当前导出两个函数：

| API | 行为 | 状态处理 |
|---|---|---|
| `createRngState(seed)` | 要求 seed 是整数，再用无符号 32 位转换归一化 | 返回普通对象 `{ seed, state }` |
| `nextRandom(rng)` | 执行一次 Mulberry32 step，返回 `[0,1)` 的数值 | 不修改输入，返回新 `rng` 对象 |

算法要点：

- 状态更新：`(state + 0x6d2b79f5) >>> 0`。
- 使用 `Math.imul` 和位运算产生 32 位输出。
- 输出值除以 (2^{32})，因此范围为 `[0, 1)`。
- 模块自身不保存状态；调用者必须接收并传递返回的新状态。

源码注释明确要求随机状态作为普通数据保存在 `GameState.rng`，并进入存档。

## 2. 已核实的集成路径

### 2.1 初始状态创建

[game/rules/state.js](../../../game/rules/state.js) 导入 `createRngState`。在 `createInitialState({ data, checkpointId, seed })` 构造完整 GameState 时，写入：

```js
rng: createRngState(seed)
```

因此 RNG seed 来自 app 层传入的初始 seed，状态属于 GameState，而不是 RNG 模块内部的单例。

### 2.2 控制器创建

[game/app/controller.js](../../../game/app/controller.js) 接收 seed，并通过 `openingState()` 调用 `createInitialState`。控制器负责持有当前 GameState；规则执行返回新 state 后由 controller 替换。

本轮读取到的 combat 规则注释明确说明当前战斗不使用随机数，结果由相同输入确定。现有代码路径是否还有其他实际随机数消费点，需要在后续全仓调用关系审计中最终确认。

### 2.3 存档持久化与校验

[save-validation.js](../../../game/save/save-validation.js) 将 `rng` 作为 GameState 的固定分区，且只允许 `seed`、`state` 两个字段。校验要求两者都是 0 到 0xffffffff 范围内的整数。

[save-codec.test.js](../../../tests/save/save-codec.test.js) 覆盖：

- 保存、转文本、解析、反序列化后，GameState（包含 RNG）完全一致。
- 恢复出来的状态是独立副本。
- 缺少 rng 分区会拒绝。
- rng.state 为小数时会以 RNG_INVALID 拒绝。

这建立了 RNG 状态跨存档恢复的基本契约。

## 3. 当前测试证据

[tests/core/rng.test.js](../../../tests/core/rng.test.js) 当前覆盖：

1. 相同 seed 生成相同序列。
2. 不同 seed 生成不同序列（测试样本）。
3. 输出始终位于 `[0, 1)`。
4. `nextRandom` 不修改输入状态。
5. 非整数 seed 抛出 TypeError。

[tests/rules/state.test.js](../../../tests/rules/state.test.js) 检查初始状态包含标准分区；[save-codec.test.js](../../../tests/save/save-codec.test.js) 检查 RNG 状态随存档往返和无效状态拒绝。

**本轮没有执行 Node 测试。** 以上仅是静态阅读测试代码确认的覆盖范围，不代表测试已通过。

## 4. 复用价值与风险

### 4.1 可复用的技术部分

- 无外部依赖的确定性伪随机算法。
- 显式状态输入/输出，不依赖模块级全局状态。
- 纯函数式单步推进，适合回放、确定性测试和状态快照。
- seed/state 作为普通数据，可随宿主状态保存、复制和恢复。
- 不依赖浏览器 API 或具体游戏引擎。

这些特征使它具备跨游戏复用潜力；它也可能被非游戏应用用于可复现模拟，但应先验证其算法和接口需求是否匹配。

### 4.2 需要明确的边界

- **输入状态没有运行时校验**：`nextRandom` 假设 `rng.seed`、`rng.state` 是合法 uint32。若传入 null、缺字段、字符串或越界值，可能产生异常或非预期结果。
- **seed 归一化语义需写清**：任何整数都会通过无符号 32 位转换；负数和超过 32 位范围的整数会映射到 uint32。多个不同整数可能映射到同一初始状态。这是允许的设计还是应拒绝，需要在契约中明确。
- **算法版本未显式登记**：Mulberry32 算法一旦被存档状态、回放或联网同步依赖，未来更换算法会改变后续序列。若需要长期兼容，应明确算法标识/版本策略，或冻结当前算法。
- **seed 与 state 的一致性未在通用函数校验**：存档校验仅确认两者都是 uint32，没有要求 state 与 seed 存在特定关系；运行中 state 本来会推进，因此不能简单要求两者相等。
- **随机数消费顺序是隐式契约**：只要新增/删除一次 `nextRandom` 调用，后续随机序列就会整体变化。对回放、存档续玩和确定性模拟可能产生影响。
- **当前消费场景需进一步确认**：本轮确认了初始状态保存和存档校验路径，但没有确认所有实际 `nextRandom` 调用点，也没有确认当前版本是否已有运行中的随机数消费。不能仅因 RNG 状态存在于 GameState，就断言随机玩法已经使用它。

## 5. 提炼建议

当前实现已经很接近可独立复用的纯函数核心，不需要为了“公共化”而先改成 service 或单例。

建议保留核心形态：

- `createRngState(seed)`
- `nextRandom(rngState)`

如未来独立抽取，优先增加契约和测试，而不是引入框架或第三方依赖：

1. 明确 seed 输入范围及 uint32 归一化规则。
2. 明确 rng state 对象的结构与非法输入行为。
3. 增加已知 seed 的固定输出向量测试，防止算法无意变化。
4. 增加边界 seed（0、负数、最大 uint32、超过 uint32）的契约测试。
5. 明确算法版本兼容策略，特别是存档/回放依赖时。
6. 明确调用方必须保存返回的新状态，不能忽略 `result.rng`。

在确认实际消费点之前，不建议抽取独立包或改变现有 GameState/存档结构。

## 6. 初步分类

| 维度 | 判断 |
|---|---|
| 候选等级 | A：保留并优先进入 G1 |
| 建议归属 | 27 game-common 的确定性随机核心 |
| 引擎依赖 | 无 |
| 全局状态 | 无；显式传入/返回状态 |
| 当前可复用性 | 结构简单，具备较高可移植性 |
| 直接抽取 | 技术上较容易，但应先确认实际消费点和算法兼容策略 |
| 主要风险 | 输入契约、算法版本、随机数消费顺序 |
| 独立验证 | 在第二个不同类型游戏/模拟宿主中验证可复现性和状态恢复 |

## 7. 待验证与后续问题

- [ ] 执行 `node --test tests/core/rng.test.js`。
- [ ] 执行 `node --test tests/rules/state.test.js`。
- [ ] 执行 `node --test tests/save/save-codec.test.js`。
- [ ] 在完整工作区执行 `npm run links` 与 `npm test`。
- [ ] 完成全仓 `createRngState`、`nextRandom`、`rng` 和 `Math.random` 调用点核查，记录每个消费点及随机数用途。
- [ ] 补充固定算法输出向量和 uint32 边界测试。
- [ ] 明确 RNG 算法版本是否需要进入存档/回放兼容契约。
- [ ] 评估是否需要独立包；若当前游戏没有实际消费点，先保留为基础能力而不扩大范围。

## 8. 阶段结论

RNG 的核心设计比 logger 更容易跨项目复用：它没有模块级共享状态，采用纯函数式状态推进，也没有浏览器或引擎依赖。当前主要工作不是重写，而是确认随机数消费点、固定算法契约和补齐边界测试。

当前只完成核心源码、初始化路径和存档校验/测试的第一轮静态审计；没有执行测试、没有更改运行代码、没有建立公共模块，也没有宣称跨项目验证通过。
