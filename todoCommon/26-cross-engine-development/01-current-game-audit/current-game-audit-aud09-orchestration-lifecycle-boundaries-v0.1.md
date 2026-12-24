# AUD-09｜主流程编排、生命周期与系统边界审计 V0.1

- 审计对象：`ooooGame99` 当前 `main` 分支
- 基线提交：`0b86b0bacedc00c4d778d3661448be3d85862835`
- 审计范围：应用启动、组装、游戏会话、控制器、页面循环、输入/渲染/声音协作、错误与退出路径
- 审计方式：入口与关键模块源码静态审阅，结合 AUD-01 至 AUD-08 已有结论
- 执行边界：未执行测试、未启动浏览器、未运行真实引擎；未修改正式游戏代码
- 结论等级：源码结构事实与静态风险判断；运行时表现仍需验证

## 1. 结论摘要

当前项目已经形成相对清晰的分层主流程：

`main.js → bootstrap.js → session.js → controller.js` 负责入口、组装、数据校验和逻辑控制；`page.js` 负责浏览器页面循环，并协调 renderer、UI、声音和设备输入；`game/rules/` 负责规则状态转换。

主要结论：

1. **规则与应用控制已有明确边界。** `controller.js` 不直接使用浏览器 API，持有 GameState、运行状态、固定步进调度和运行控制命令；规则通过 `stepGame` 推进。
2. **组合根集中在 bootstrap。** 浏览器服务、输入设备、存储、设置、游戏数据、会话和页面在启动阶段被组装。这个位置是未来引擎平台入口适配的主要候选，但不代表应该现在抽象出统一引擎框架。
3. **页面循环是当前运行时的主要协调器。** `page.js` 每帧采样手柄、推进 controller、读取快照、渲染、更新 UI 与声音，再请求下一帧。逻辑步与渲染帧已有分离，但页面循环仍与浏览器 RAF、ResizeObserver、DOM、Canvas 直接耦合。
4. **控制器的状态替换和运行状态属于应用层，不属于 GameState/存档。** 暂停、恢复、重启、返回开始界面、存档恢复、导入、失败遭遇自动重启等由 controller 管理；AUD-02 的持久化边界与此一致。
5. **页面停止不是完整销毁。** 页面错误路径会设置 stopped 标记、停止后续 RAF、静音并释放部分 UI 定时器/面板资源；但源码没有统一的 page dispose/shutdown API，也没有对 ResizeObserver、页面事件监听、音频上下文、渲染资源提供成套释放流程。这是跨引擎生命周期设计需要明确的边界，不应直接推断为当前可复现的内存泄漏。
6. **异步启动后任务缺少统一取消/失效门闩。** 例如页面启动后的版本检查 Promise 会在完成时更新 controller 和版本提示；静态代码未显示页面销毁时取消该任务或忽略过期结果。需要在未来生命周期契约中明确。
7. **事件流存在同步回调约束。** controller 每逻辑步收集规则事件并同步调用 `onEvents`；回调被文档要求不得抛异常，异常会进入 step 的失败处理路径。跨引擎适配时必须明确事件顺序、同步/异步语义及错误隔离责任。

## 2. 主流程与职责链

### 2.1 启动链

| 阶段 | 代码入口 | 当前职责 | 边界判断 |
|---|---|---|---|
| 页面入口 | `game/main.js` | 延迟动态加载 bootstrap；捕获模块加载错误并显示启动错误界面 | 浏览器页面入口，需由目标平台入口替换 |
| 组合根 | `game/app/bootstrap.js` | 配置日志、解析 URL 参数、构建游戏数据、输入设备、存储/设置、session 和 page | 当前浏览器平台的依赖组装点 |
| 会话创建 | `game/app/session.js` | 校验数据，创建 controller；将启动异常转换为结果 | 轻量应用服务，可作为概念边界保留 |
| 逻辑控制 | `game/app/controller.js` | 管理 GameState、运行状态、固定逻辑步、存档操作和游戏命令 | 高价值引擎无关候选，但其应用控制语义仍需契约化 |
| 页面运行 | `game/app/page.js` | 创建 DOM shell、Canvas renderer、UI、声音和页面循环 | 浏览器表现/平台协调层，需在引擎中重建 |

`main.js` 通过动态 import 把模块加载错误与应用启动错误分开；`bootstrap.js` 的职责说明明确将其定义为浏览器入口和组装点；`session.js` 先调用 `validateGameData` 再创建 controller。

### 2.2 每帧与每逻辑步

当前页面帧流程（`game/app/page.js`）：

1. 若页面已 stopped，则退出，不再安排下一帧。
2. 计算本帧 elapsed time，并更新 lastTime。
3. 轮询 gamepad。
4. 调用 `controller.advance(elapsed)`。
5. 检查逻辑运行是否 FAILED。
6. 获取 controller snapshot 并调用 renderer.draw。
7. 更新 story、hints、touch controls、menus、sound。
8. 更新自动存档提示和状态变化后的控件。
9. 安排下一次 `requestAnimationFrame`。

controller 的 `advance` 仅在 RUNNING 时推进固定步；每个逻辑步只消费一种输入来源（manual 或 autopilot），执行 `stepGame`，更新冻结状态、事件、提醒与检查点存档。由此可见：

- 渲染帧频率不是规则步频。
- 暂停时页面仍可继续绘制和更新界面，但 controller 不推进逻辑状态。
- controller 的固定步调度器在 resume、restart、状态整体替换时重置累积时间。
- 逻辑事件由 controller 同步交给 page 的 `onEvents` 回调，再由页面分发给声音、renderer 和 UI 菜单。

这与 AUD-05 的固定步进结论一致；目标引擎必须保留逻辑步语义，而不必照搬浏览器 RAF 的具体实现。

## 3. 生命周期与状态所有权

| 生命周期对象 | 当前所有者 | 创建/启动 | 停止/替换 | 当前观察 |
|---|---|---|---|---|
| GameState | controller | createInitialState / 导入或恢复 | restart、returnToStart、restore/import、每步新状态 | 深冻结；不是页面 DOM 状态 |
| 运行状态 | controller | NOT_STARTED → RUNNING | PAUSED、FAILED、返回开始界面等 | 与 GameState 分开 |
| 固定步调度器 | controller | 创建时初始化 | pause/resume、重启、状态替换时 reset | 累积时间不存档 |
| 输入设备采样器 | bootstrap 创建、page/controller 协作 | 创建 keyboard/touch/gamepad/menu | 部分命令 clear；page 无统一 detach | 设备 API 需平台适配 |
| 页面 RAF | page | startPage 末尾请求首帧 | stopped 后不再排下一帧 | 没有保存 RAF handle 或显式 cancel |
| ResizeObserver | page | 观察 stage | 没有显式 disconnect | stopped 后 callback 进入 layout 并提前返回 |
| 页面事件监听 | bootstrap/page/page-sound | addEventListener | 未见统一 removeEventListener | 生命周期解绑边界不完整 |
| renderer / 图片资源 | page / renderer / asset store | 页面创建 renderer 时加载图片 | renderer 返回 resize/draw/handleEvents，无 dispose | 未提供统一资源销毁入口 |
| 音频上下文与循环 | page-sound / sound-player | 首次用户操作 unlock 后创建 | quiet 将环境音目标电平置零 | 未提供 stop/dispose/close API |
| UI 定时器/面板 | UI 组件 / page | 创建 banner、debug panel 等 | fail 中释放 panel、notices、saveNote | 部分释放已存在，但不是全页销毁 |
| 异步版本检查 | page | 页面创建后启动 Promise | 无显式取消或过期结果门闩 | 需定义页面失效后的回调策略 |

这里的“未见”表示在本次审阅的模块和公开 API 中未发现对应统一清理接口，不代表浏览器一定无法回收所有对象，也不等于已经确认资源泄漏。

## 4. 错误处理与故障隔离

### 4.1 已有的故障边界

- `main.js`：动态模块加载失败时显示最小启动错误界面。
- `bootstrap.js`：数据构建、输入/服务组装或页面启动期间异常时记录错误并显示错误界面。
- `session.js`：数据校验或 controller 初始化异常时返回 `{ ok: false, error }`。
- `controller.js`：单个逻辑步异常时将运行状态置为 FAILED，保存失败摘要并记录日志，避免继续推进不一致状态。
- `page.js`：布局、渲染、UI 刷新或帧循环异常时调用 fail，停止后续帧、静音、释放部分 UI 对象并显示错误界面。
- `sound-player.js`：声音失败会记录一次警告并尝试断开 master gain；注释说明声音是装饰，失败不应阻断游戏。

### 4.2 需要明确的责任

1. **规则失败与平台失败分开。** 规则/逻辑步失败可以使 run FAILED；声音、资源加载、平台设备能力失败应按其服务策略降级，不能未经定义就传播为规则失败。
2. **事件回调异常策略。** controller 的 step try/catch 包含 `onEvents` 调用；因此回调抛错会使本步失败。未来契约应说明是回调必须不抛错，还是由事件分发器隔离表现层错误。
3. **异步任务错误与取消。** 图片加载、音频文件加载、版本检查等存在异步行为；需要定义加载失败、页面已退出、场景已切换时结果如何处置。
4. **错误屏幕后的资源责任。** 当前 fail 负责阻止后续页面帧，但没有一个总控 shutdown 统一释放所有页面服务。未来引擎实现需要定义明确的退出顺序和幂等性。

## 5. 系统边界判断

### A. 可复用候选

- `game/rules/step.js` 及规则数据驱动的状态转换。
- controller 对运行状态、逻辑步、输入 Intent 和存档服务的协调语义（需要先把行为契约稳定下来）。
- `session-saves.js` 的存档加载、校验、迁移、检查点保存、导入和恢复流程（存储 IO 本身通过端口提供）。
- 事件类型、事件上下文、规则步输出及关键流程断言。
- `session.js` 中“先验证数据再创建控制器”的应用服务概念。

### B. 需要适配

- `bootstrap.js`：保留 composition root 的角色，但替换浏览器依赖创建方式。
- `page.js`：将 RAF、ResizeObserver、DOM、Canvas、页面输入事件替换为目标引擎的生命周期和回调。
- 输入设备轮询、焦点/菜单、存储、文件导入导出、声音、资源加载。
- 页面错误界面和版本检查等 Web 特有服务。
- renderer 与 UI 的具体组织和对象生命周期。

### C. 预计重写或不迁移

- HTML shell、DOM UI 组件和 CSS 布局。
- Canvas 绘制层及其 DOM 资源创建方式。
- 浏览器 URL 参数、文件下载、localStorage、Web Audio、ResizeObserver 和 RAF 具体实现。

这里“预计重写”针对平台实现，不意味着规则语义或用户体验必须重做。

### D. 尚无法判断

- 目标引擎中 controller 应作为单一管理对象、多个系统，还是场景/节点组件协作。
- Unreal、Unity、Godot 的暂停、后台、场景切换和对象销毁时序能否直接承载当前语义。
- 异步资源预加载、场景卸载、对象池与音频循环的真实成本。
- 多场景、多线程或引擎物理系统加入后，现有逻辑步与事件顺序是否需要调整。

## 6. 跨引擎适配的最小生命周期契约候选

本节是 AUD-09 的设计候选，不是批准新增正式代码接口。

### 6.1 应用会话

- `createSession(config, services)`：校验必要数据并创建会话。
- `start()` / `pause()` / `resume()` / `restart()` / `returnToStart()`：运行状态命令。
- `advanceFixedStep(inputIntents)`：推进一个逻辑步；由引擎适配器决定何时调用。
- `getSnapshot()`：只读快照，避免渲染层直接改写规则状态。
- `shutdown(reason)`：幂等结束会话，清除运行时输入/回调引用，停止接收新命令。

### 6.2 平台服务端口

按需注入，不建立臃肿的万能接口：

- `InputSource`：采样设备并输出统一 Intent。
- `SaveStorage`：读写存档文本或结构化数据。
- `Clock/Scheduler`：提供单调时间与固定逻辑步驱动。
- `AudioPort`：播放一次性事件与环境音，支持静音、停止和释放。
- `AssetProvider`：按稳定资源 ID 获取资源，并定义加载失败与卸载策略。
- `ViewPort/Renderer`：接收只读 snapshot 和表现事件，不持有规则写权限。
- `LifecycleHost`：应用激活、暂停、场景离开、销毁通知。

### 6.3 必须明确的行为语义

- pause 后是否停止逻辑步、声音、输入采样和动画，各自独立定义。
- resume 不补算后台暂停期间的 elapsed time。
- scene leave / shutdown 必须停止新输入与新帧，且清理动作幂等。
- 规则事件有稳定顺序；平台表现订阅者不得改变规则结果。
- 异步加载结果必须检查所属会话/场景是否仍有效。
- 存档恢复/导入属于整体状态替换，必须清除旧输入缓冲和旧状态衍生缓存。
- 错误按规则、应用、平台服务分级，明确降级或终止范围。

## 7. 三引擎映射原则

| 概念责任 | Unreal Engine | Unity | Godot |
|---|---|---|---|
| 组合根 | GameInstance / Subsystem 等候选 | Bootstrap/Composition Root、服务对象等候选 | Autoload / Main Scene 初始化等候选 |
| 会话/控制器 | UObject / Subsystem / Actor 组合需评估 | 普通 C# 服务或 MonoBehaviour 外围托管需评估 | RefCounted / Node 服务组合需评估 |
| 固定步驱动 | Tick 中累积并调用逻辑步；避免规则直接依赖 Actor Tick | Update/FixedUpdate 外围驱动；不要默认物理步等同规则步 | _process/_physics_process 外围驱动；规则步独立 |
| 输入 | Enhanced Input 等平台输入转 Intent | Input System 转 Intent | InputMap 转 Intent |
| 视图与事件 | Actor/Component/UI/Audio 等订阅表现事件 | GameObject/Component/UI/Audio 等订阅表现事件 | Node/Control/Audio 等订阅表现事件 |
| 资源生命周期 | Asset Manager/Streamable 等需真实验证 | Addressables/Resources 等需真实验证 | Resource/SceneTree 生命周期需真实验证 |

该表只做概念定位，不承诺具体 API、版本或最佳实践，也不表示已经建立任何引擎工程。

## 8. AUD-09 后续风险优先级

| 优先级 | 风险/问题 | 处理建议 |
|---|---|---|
| P1 | 页面/会话缺少统一、幂等的 shutdown/dispose 语义 | 在 AUD-10 纳入最小行为契约；不立即改主游戏 |
| P1 | 固定逻辑步与引擎帧/物理步的驱动责任 | 保留独立逻辑步，目标引擎适配器驱动 |
| P1 | 事件回调异常可能导致逻辑步失败 | 冻结事件顺序、同步语义和错误隔离责任 |
| P2 | 异步资源/版本检查可能晚于页面失效完成 | 未来引入 session/scene generation 或取消令牌语义 |
| P2 | 输入设备、存档恢复和状态替换需要统一清理输入缓冲 | 定义 state replacement 的前置/后置条件 |
| P2 | 音频、图片、UI 定时器缺少完整资源释放面 | 由各平台适配器实现释放，核心只声明生命周期意图 |
| P3 | URL 参数、浏览器页面错误和版本检查绑定 Web | 作为 Web 启动层能力，不迁移进规则核心 |

优先级是跨引擎设计风险排序，不是当前游戏缺陷严重程度判定。

## 9. 建议 AUD-10 聚焦内容

AUD-10 应汇总 AUD-01 至 AUD-09，回答：

1. 哪些核心行为契约已经有足够源码证据，可以作为首个跨引擎模拟样例？
2. 最小样例是否只需覆盖 GameState + Intent + fixed step + rule events + save fixture？
3. 哪些平台服务只需定义端口，哪些表现功能应留给引擎重写？
4. 生命周期、事件错误隔离、状态替换和异步任务有效性应如何成为验收条件？
5. 哪些问题必须等真实 Unreal/Unity/Godot 环境才能判断？

AUD-10 完成前，不建议启动统一抽象层开发，也不建议复制现有 Web UI/Canvas 结构到引擎工程。

## 10. 本轮未执行事项

本轮没有运行 `npm test`、浏览器、真实输入设备、Unreal、Unity 或 Godot；没有测量内存、CPU、GPU、音频或资源加载性能；没有验证生命周期风险是否在实际运行中触发；没有修改正式游戏代码。本文是基于当前 main 的关键入口与模块源码所做的静态边界审计。
