# errors 深度审计记录（G0-A / 错误类型与分类）

- 审计对象：`game/core/errors.js`
- 关联实现：`game/save/save-errors.js`、`game/app/session-saves.js`、`game/app/controller.js`、`game/app/bootstrap.js`
- 关联测试：`tests/app/diagnostics.test.js`（间接验证错误处理/诊断流程）；当前树中未发现专门的 `tests/core/errors.test.js`
- 审计状态：**核心源码及主要消费路径已静态审阅；动态验证待执行**
- 结论级别：**A（错误类型/结构化错误契约值得复用）；当前具体命名和严重级别语义需与宿主策略分离**
- 本文只记录审计结论，不修改运行代码，不授权公共模块抽取。

## 1. 当前 API 与实现

`game/core/errors.js` 无依赖，导出两个 Error 子类：

| API | 默认 code | 用途 |
|---|---|---|
| `RecoverableError(message, { code, context })` | `recoverable` | 可预期、调用方可恢复的问题 |
| `FatalError(message, { code, context })` | `fatal` | 继续执行不安全的程序/状态问题 |

两者均继承原生 `Error`，并设置：

- `name` 为对应类名；
- `code` 为字符串错误码；
- `context` 为对象，默认空对象。

模块无全局状态、无平台依赖、无第三方依赖。构造器没有验证 message、code 或 context 的运行时类型，也没有冻结/复制 context。

## 2. 已核实的消费路径

### 2.1 存档拒绝：RecoverableError

`game/save/save-errors.js` 导入 `RecoverableError`，定义 `SAVE_ERROR` 错误码集合，并通过 `rejectSave(code, message, context)` 抛出错误。

该模块另有 `boundContext`：
- 数字、布尔、null 保留；
- 字符串限制为 64 字符；
- 其他值只保留类型标记。

注释说明存档拒绝属于可恢复问题：调用方保持当前游戏状态并向玩家展示提示。这是领域层对通用错误类型的具体应用；SAVE_ERROR 码表和存档语义不应抽入游戏通用错误核心。

### 2.2 Session save：按类型区分预期拒绝与意外故障

`game/app/session-saves.js` 多处使用 `instanceof RecoverableError`：

- 本地存档读取/解析失败：可恢复错误转为日志和玩家提示。
- 写入失败：可恢复错误转为写入失败状态。
- 导入无效存档：可恢复错误返回 `{ ok:false, code }`。
- 非预期错误：记录 ERROR，并返回通用意外失败结果。
- 预期校验错误不会替换当前运行状态。

这说明错误类不仅用于展示，还承担跨模块控制流分类契约。

### 2.3 FatalError：规则层输入/状态错误

`game/rules/step.js` 导入 `FatalError`，在缺少 intents/autopilot 输入、引用不存在 area、遇到未知 intent type 时抛出带 code/context 的错误。

其注释把这些情况定义为编程错误/状态不一致，而不是玩家可恢复的游戏内拒绝。

### 2.4 应用边界处理

`game/app/controller.js` 的单步执行 catch 所有错误，将 runStatus 置为 FAILED，保存简化 failure message，并通过 logger 记录 ERROR；控制器不会让可能不一致的状态继续运行。

`game/app/bootstrap.js` 在启动装配失败时记录 `app.boot.failed`，并显示错误屏幕。错误对象的严重性如何呈现，最终由 app/UI 的策略决定，而不是由 core/errors 自己完成。

## 3. 测试证据与缺口

当前仓库树中没有专门的 `tests/core/errors.test.js`。已读取的 `tests/app/diagnostics.test.js` 覆盖启动失败和渲染失败的日志/界面表现，但这些测试主要验证应用边界处理，不是错误类构造器的单元测试。

建议补充：
1. 两类错误均继承 Error，name/code/context 保持预期。
2. 默认 code/context 行为。
3. 通过 `instanceof` 正确区分。
4. context 是否应复制或冻结的契约测试。
5. message/code/context 非法输入的预期行为。
6. Error `cause` 是否需要支持（当前构造器没有显式接收 options.cause）。
7. 序列化/日志边界：错误对象本身不应直接作为持久化业务状态。

**本轮未运行测试。** 上述现有测试范围来自静态阅读，不代表动态测试通过。

## 4. 可复用价值

可跨游戏复用的部分：

- 基于原生 Error 的类型化错误分类；
- 稳定的 machine-readable `code`；
- 面向诊断的 `context`；
- 通过 `instanceof` 区分可预期拒绝与不可继续执行的故障；
- 不让 UI、日志或具体存档模块成为错误类型核心的依赖。

对其他游戏，Recoverable/Fatal 这种二分法可能适用，但未必足够。网络重试、权限拒绝、资源缺失、取消操作、用户输入无效等情况可能需要额外语义；不应现在就扩张成大型错误框架。

## 5. 当前边界与风险

- **严重级别与恢复动作并非同一概念**：RecoverableError 代表调用方有恢复路径，不等同于永远 WARN；FatalError 也不必然等于整个应用进程崩溃。实际处理由 controller/session/UI 决定。
- **错误码命名域混合**：core 默认码是 `recoverable`/`fatal`，存档模块使用 `save.*`，规则层使用 `step.*`、`state.*`、`intent.*`。未来公共包应要求调用方提供自己的命名空间，不内置当前游戏码表。
- **context 可变且未约束**：调用者可传入任意对象，包括大型对象或敏感数据；当前 save 专用层主动限制 context，但 core 层没有通用约束。
- **没有 Error cause 支持**：现代 JS Error 可通过 `cause` 保留底层错误链；当前构造器只接收 code/context。是否增加需考虑 Node/browser 目标版本和日志契约。
- **序列化不等价于错误对象**：name/code/context 可用于结构化日志，但 Error stack 和原型不应假设能通过 JSON 完整保留。
- **分类粒度可能不足**：两个类只表达恢复策略大类；具体错误码和用户文案仍应由业务域持有。

## 6. 27 / 28 归属建议

| 内容 | 建议归属 | 理由 |
|---|---|---|
| 通用类型化错误基类/最小错误契约 | 28 application-common（优先） | 不是游戏专属，适用于任何软件 |
| 游戏运行中不可继续的规则错误分类 | 27 可提供薄层约定，当前 FatalError 可先作为样例 | 与游戏规则执行/状态完整性有关 |
| SAVE_ERROR 码表与 rejectSave | 留在当前游戏 save 域 | 明确绑定存档结构和校验业务 |
| controller 的 FAILED 状态及错误屏幕 | 留在 app/宿主 | 属于当前运行时生命周期/UI 策略 |
| 日志级别、玩家提示与错误码映射 | 留在应用适配层 | 需要按宿主和产品体验决定 |

因此建议主要把“结构化错误类型/错误码/context 最小契约”列入 28 application-common 候选；27 仅记录游戏规则层对 fatal/recoverable 的应用方式，不重复实现一套错误框架。

## 7. 提炼前建议

先不改变当前 API。进入 G1 时再评估一个足够小的契约：

```text
AppError extends Error
  code: namespaced string
  context: bounded diagnostic data
  cause?: original error

Recovery policy: owned by caller, not by the error class
```

需要明确：
- 错误类表达“发生了什么/可诊断身份”，恢复策略由调用者决定；
- code 必须由领域/应用命名空间提供；
- context 的大小、可序列化性和敏感信息约束；
- cause 链是否支持；
- 是否保留 Recoverable/Fatal 两个子类，还是改为单一 AppError + 分类字段；
- 与 logger 的 error 参数、日志结构如何衔接。

## 8. 待验证清单

- [ ] 在完整工作区执行 `npm run links`。
- [ ] 执行 `npm test`。
- [ ] 增加 core/errors 单元测试，验证继承、默认值、instanceof 和参数边界。
- [ ] 全仓核对所有 `RecoverableError` / `FatalError` 构造与 catch 点，确认无遗漏调用者。
- [ ] 明确是否需要 `cause`、context 复制/冻结及错误码命名约定。
- [ ] 在第二个非游戏应用中验证最小错误契约，再决定是否抽取 28 公共模块。

## 9. 阶段结论

当前 `core/errors.js` 是一个小型、零依赖、无状态的类型化错误模块。其结构化错误码/context 和调用方负责恢复策略的分层具备较高跨应用价值；SAVE_ERROR 码表、游戏规则错误码、controller FAILED 状态和 UI 处理则是领域/宿主职责。

**归属建议：优先进入 28-application-common 候选；27-game-common 只保留游戏运行时应用约定。**

本轮完成静态审阅，未执行测试、未修改运行代码、未抽取公共模块，也未完成第二应用验证。
