# logger 深度审计记录（G0-A / 第一项）

- 审计对象：`game/core/logger.js`
- 对照测试：`tests/core/logger.test.js`、`tests/app/diagnostics.test.js`
- 关联调用：`game/app/bootstrap.js`、`game/app/controller.js`、`game/app/page.js`、`game/app/browser.js`、`game/ui/debug-panel.js`
- 审计状态：**源码与已定位调用路径完成第一轮阅读；动态验证待执行**
- 结论级别：**A（值得提炼研究），但不建议按现状原样抽取**
- 本文只记录审计结论，不修改运行代码，不授权公共模块抽取。

## 1. 真实实现与 API

源文件：[game/core/logger.js](../../../game/core/logger.js)

当前导出：

| API | 当前行为 | 生命周期/状态 |
|---|---|---|
| `configureLogging(options)` | 配置最小日志级别、时间函数、输出 sink、缓冲容量 | 修改模块级共享配置 |
| `createLogger(moduleName)` | 返回冻结的 debug/info/warn/error 方法 | logger 对象本身无独立状态；每次写入共享模块缓冲区 |
| `getRecentLogs(count=20)` | 返回缓冲区尾部记录的数组副本 | 不复制或重新冻结 entry |
| `exportLogs()` | 将当前缓冲区序列化为 JSON 字符串 | 导出全部当前缓冲记录 |
| `resetLogs()` | 清空缓冲区并恢复默认配置 | 注释声明仅供测试隔离 |

每条 entry 当前包含：

- `time`：配置的 `now()` 返回值；未配置时为 `null`。
- `level`：DEBUG / INFO / WARN / ERROR。
- `module`、`event`：调用方传入。
- `context`：浅复制后冻结的对象。
- `error`：可选，仅保留 message 和 stack。

日志先进入内存缓冲区，再按阈值传给 sink。低于阈值的记录仍留在缓冲区。

## 2. 已核实的集成关系

### 2.1 初始化和配置

[bootstrap.js](../../../game/app/bootstrap.js) 是当前配置入口：

- 根据 URL 参数 `?log=debug` 选择 DEBUG，否则 INFO。
- 注入 ISO 时间函数。
- 注入 `consoleSink(win.console)`。
- 创建 `app/bootstrap` logger，并向 session/controller/settings/save-slots 等模块传入命名 logger。

[ browser.js ](../../../game/app/browser.js) 中的 `consoleSink` 把日志级别映射到 console 对应方法；浏览器 API 因此位于 app 适配层，不在 core logger 内。

### 2.2 运行时写入

- [controller.js](../../../game/app/controller.js) 接收 logger 依赖，并在开始、暂停、恢复、重启、步进丢失等运行事件中写入日志。
- [page.js](../../../game/app/page.js) 直接导入 `getRecentLogs` 供调试面板读取；页面异常通过注入的 logger 记录。
- [debug-panel.js](../../../game/ui/debug-panel.js) 只读最近日志，用于显示最后一个 WARN/ERROR 和最近规则事件；不会写入业务日志。
- [diagnostics.test.js](../../../tests/app/diagnostics.test.js) 从完整页面启动路径验证启动、失败、调试级别和若干诊断日志。

这说明 logger 当前同时服务于应用启动、游戏运行控制、浏览器诊断和调试 UI。它不是仅由一个业务模块私有使用的工具。

## 3. 当前测试证据

[logger.test.js](../../../tests/core/logger.test.js) 已覆盖：

1. entry 标准字段、时间注入、错误摘要与 entry 冻结。
2. 未配置时使用 null 时间且不输出 sink。
3. 缓冲容量上限和默认容量 500。
4. sink 按级别过滤，同时缓冲区保留 DEBUG。
5. JSON 导出与 reset。
6. 未知级别（TRACE）被拒绝。

[diagnostics.test.js](../../../tests/app/diagnostics.test.js) 还覆盖页面集成中的启动日志、失败日志、调试日志开关和不应产生逐帧日志等场景。

**本轮没有执行 Node 测试。** 上述为静态阅读测试代码得出的覆盖范围，不代表测试在当前环境已通过。

## 4. 复用价值和边界

### 4.1 可复用的技术部分

- 分级日志记录模型。
- 注入时间源与输出 sink。
- 有界内存缓冲区。
- 结构化上下文和错误摘要。
- 日志导出接口。
- 让核心日志代码不直接依赖浏览器 API 的分层方式。

### 4.2 当前设计的耦合/限制

- **模块级单例状态**：`config` 与 `buffer` 是模块全局变量。一个宿主重新配置或 reset，会影响所有 logger 实例；多个应用实例、嵌入式游戏或并行测试无法独立配置。
- **全局读取 API**：`getRecentLogs` / `exportLogs` 不接受 logger 实例，调试面板绑定全局缓冲区。
- **测试专用 reset 暴露在公共 API**：生产代码也能调用，缺少实例边界。
- **context 仅浅冻结**：嵌套对象仍可被调用方修改；entry 虽冻结，嵌套值未必不可变。
- **sink 异常传播**：sink 调用没有隔离。若 sink 抛错，日志调用也会抛错；调用方可能因此进入自己的错误处理路径。需要明确这是期望的失败策略，还是日志设施应保证不影响业务执行。
- **参数校验不完整**：目前明确校验 level 和 capacity，但没有验证 now、sink 的类型，也没有验证 moduleName/event/context 的契约。
- **级别成员判断**：使用 `level in LEVEL_ORDER`，而 `LEVEL_ORDER` 是普通对象。继承属性名可能被当成合法 level；应通过 own-property 检查或无原型映射避免。
- **count 边界语义**：`getRecentLogs(0)` 当前会返回整个缓冲区（因为 `slice(-0)` 等同于 `slice(0)`）；负数和非整数也没有明确契约。需补充边界测试并决定行为。
- **错误/上下文数据治理**：exportLogs 导出整个缓冲区；未来跨应用使用时要明确敏感数据、容量、保留和导出策略，避免把 token、个人信息或大型对象写入日志。

## 5. 提炼建议

建议后续设计成“实例化核心 + 可选默认实例适配”的形态，而不是直接复制现有模块：

- `createLoggerService(options)` 创建独立服务实例，持有自己的配置和 buffer。
- `service.createLogger(moduleName)` 创建绑定该实例的 logger。
- `service.getRecentLogs()` / `service.exportLogs()` / `service.clear()` 在实例范围内工作。
- clock 和 sink 继续注入；浏览器 console sink 留在宿主适配层。
- 可选择提供轻量适配层以兼容当前调用方式，但不得为了兼容而长期保留隐式全局共享。
- 明确 sink 失败策略、上下文复制/冻结深度、数据脱敏责任、count 参数和级别验证契约。

以上是接口设计方向，不是要求立即修改当前游戏代码。现有 logger API 被多个目录使用；根据工程规范，改变公共日志接口前必须先提出方案并经制作人确认。

## 6. 初步分类

| 维度 | 判断 |
|---|---|
| 候选等级 | A：优先进入 G1 |
| 建议归属 | 28 application-common 的通用日志核心；27 仅保留游戏事件命名/调试展示适配 |
| 引擎依赖 | 当前 core 实现无浏览器 API；console sink 由 app 提供 |
| 多实例能力 | 当前不支持独立实例 |
| 直接抽取 | 不建议 |
| 优先改进方向 | 服务实例化、参数契约、异常隔离策略、边界测试 |
| 独立验证 | 需要在两个不同类型应用中验证，而非只在 ooooGame99 内验证 |

## 7. 待验证与后续问题

- [ ] 执行 `node --test tests/core/logger.test.js`。
- [ ] 执行 `node --test tests/app/diagnostics.test.js`。
- [ ] 在完整工作区执行 `npm run links` 与 `npm test`。
- [ ] 为 level 原型属性名、count=0、负数 count、非法 now/sink、嵌套 context、sink 抛错补充测试或明确契约。
- [ ] 统计所有 logger 创建点和所有 log method 调用点，确认无遗漏调用模式。
- [ ] 与 28 application-common 的日志候选登记合并评估。
- [ ] 在另一个非游戏应用中验证实例隔离、输出适配和数据治理。

## 8. 阶段结论

logger 是一个值得提炼的跨应用基础能力候选，但当前实现存在模块级共享状态和全局读取接口，不适合原样复制到多个宿主。更合理的方向是将其改造成可独立实例化的日志服务，并把浏览器 console、游戏调试面板和游戏事件语义留在宿主适配层。

当前只完成静态源码/测试阅读和调用关系核对；没有执行测试、没有更改运行代码、没有建立公共模块，也没有宣称跨项目验证通过。
