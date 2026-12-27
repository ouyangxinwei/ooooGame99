# R3｜三引擎最小宿主适配原型设计 V0.1

- 日期：2026-12-24
- 基线分支：`main`
- 前置：AUD-01～AUD-10、R2～R2.7
- 研究目标：为 Unreal Engine、Unity、Godot 定义可比较但不强制同构的最小宿主适配原型
- 本轮范围：架构设计、职责映射、伪 Stub、共同验收协议
- 本轮不做：真实引擎工程、引擎 API 代码、正式游戏重构、图形/性能/打包验证

## 1. 结论与设计决定

R2 已把行为基线推进到五组可重放用例。R3 不再扩大规则参考模型，而是研究这些已定义行为如何由不同引擎的宿主层驱动。

采用以下原则：

1. **共同的是行为契约，不是类结构。** 三个引擎只需实现同一组输入、输出、时序和生命周期语义，不要求拥有同名类或相同组件层级。
2. **规则状态是权威状态。** GameState 与规则步结果决定游戏逻辑；Actor、GameObject、Node、物理组件、动画和 UI 都是宿主/表现对象，不得成为规则状态的隐式真相来源。
3. **规则步独立于渲染帧和物理帧。** 宿主从单调时间源累计时间，按契约驱动固定 1/60 秒逻辑步。不得默认把 Tick、Update、FixedUpdate、_process 或 _physics_process 次数等同规则步次数。
4. **输入设备只产生 Intent。** 键盘、触屏、手柄和引擎输入事件先进入适配层；规则层只接收逐逻辑步消费的有序 Intent 数组。
5. **事件先提交规则状态，再通知表现层。** 规则事件顺序保持稳定；表现订阅者失败不得反向改变已经完成的规则状态转换。
6. **持久化只保存契约数据。** Save V4 不包含引擎对象、资源句柄、输入缓存、scheduler accumulator 或场景节点引用。
7. **先 Stub 后真实引擎。** 本轮只定义最小宿主形状和验收，不宣称目标引擎 API、工程或构建已经验证。

当前推荐的最小闭环：

`Engine Callback → Host Adapter → Fixed-Step Scheduler → Rule Step → State + Ordered Events → Presentation Adapter`

Save / Restore 作为独立边界：

`Save Port → Save V4 Codec Contract → Validated GameState → Session State Replacement`

## 2. 从现有项目继承的冻结行为基线

| 项目 | 当前基线 | 适配要求 |
|---|---|---|
| 逻辑状态 | GameState 八个分区；普通数据 | 引擎对象不得写入 GameState |
| 逻辑坐标 | 960×540；左上原点；X 向右、Y 向下 | 引擎坐标转换显式、可测试 |
| 玩家碰撞 | 当前规则层矩形身体、矩形障碍、先 X 后 Y 的轴分离移动 | 首轮不以引擎物理碰撞替换规则结果 |
| 固定逻辑步 | 1/60 秒 | 独立 accumulator |
| 单次补步上限 | 5 步 | 显式执行上限与 dropped 语义 |
| 超限策略 | 执行最多 5 步后清空累积积压并标记 dropped | 不可默默改为无限追赶或保留 backlog |
| 暂停恢复 | 暂停不推进；恢复前 reset accumulator | 不补算暂停期间时间 |
| 输入消费 | 每逻辑步消费一次有序 Intent；自动驾驶每步基于最新 state 规划 | 设备采样与逻辑消费分离 |
| 规则事件 | 每步返回有序事件 | 表现事件派发不得改变规则结果 |
| 存档 | Save Schema V4 | 只序列化契约数据；恢复时替换状态并清理旧输入/缓存 |
| 资源/表现 | 当前 Web Canvas / DOM / Web Audio 等 | 在目标引擎重建，不纳入规则核心 |

依据：AUD-04（坐标/碰撞/表现边界）、AUD-05（固定步）、AUD-06（Intent 消费）、AUD-07（平台服务）、AUD-09（生命周期）、R2/R2.1 与 R2.7。

特别说明：当前矩形移动规则是确定性的业务行为。若未来改用 Unreal/Unity/Godot 物理系统直接驱动角色，接触边界、滑墙、轴顺序和触发时机都可能不同。R3 首轮不允许物理组件覆盖权威规则位置；可以把规则结果同步到引擎表现对象。是否在后续版本迁移到引擎物理，必须另立决策并建立差异用例。

## 3. 最小宿主端口（概念契约）

这些是跨引擎适配职责，不是要求三个引擎实现完全同构的类。

### 3.1 Session / Rule Port

```text
RuleSession
  start()
  pause()
  resume()
  stepOnce(orderedIntents) -> { state, events }
  replaceState(validatedState)
  snapshot() -> readOnlyGameState
  shutdown(reason)
```

约束：
- `stepOnce` 恰好推进一个规则步；不得读取引擎 delta 或设备对象。
- `replaceState` 是整体替换：清空旧输入缓冲、旧状态衍生缓存，并重置调度器。
- `snapshot` 不向表现层暴露可变规则对象。
- `shutdown` 幂等；执行后拒绝新输入、逻辑步和异步结果提交。

### 3.2 Fixed-Step Host Port

```text
FixedStepHost
  configure(stepMs = 1000 / 60, maxSteps = 5)
  advance(elapsedMs) -> { steps, dropped }
  pause()
  resume()  // clear accumulator
  reset()
```

宿主驱动伪代码：

```text
onEngineFrame(elapsed):
  if lifecycle != RUNNING:
    return

  plan = scheduler.advance(elapsed)

  repeat plan.steps times:
    intents = inputAdapter.consumeForOneLogicalStep()
    result = session.stepOnce(intents)
    commit(result.state)
    dispatchPresentationEvents(result.events)

  if plan.dropped:
    recordHostDiagnostic("fixed-step-backlog-dropped")
```

约束：
- 这段流程是语义示意，不是可直接复制的引擎 API 代码。
- 一个渲染回调可以执行 0～5 个规则步。
- 手动输入的一次性动作只在一个逻辑步消费；持续方向可按既定输入策略在后续逻辑步继续产生 MOVE。
- 自动驾驶每个逻辑步重新读取最新 GameState 生成 Intent，不与手动输入混合。
- dropped 是宿主诊断信息，不写入 GameState。

### 3.3 Input Port

```text
InputAdapter
  captureDeviceEvents(engineEvents)
  consumeForOneLogicalStep() -> orderedIntents
  clear()
  shutdown()
```

首轮必须定义：
- 按下沿动作只产生一次，不因按住跨帧重复触发。
- 持续方向状态与一次性动作队列分开。
- 同一逻辑步中的 Intent 顺序稳定。
- 状态恢复、暂停、场景离开时清理输入缓存。
- 设备事件对象、键码、按钮索引、触摸 pointer id 不进入 Intent。

R3 不冻结键盘/触屏/手柄的产品级仲裁优先级。当前 Web 顺序（键盘、触屏、手柄、菜单）是现状证据，不是未来三个引擎必须复制的产品决策。

### 3.4 Presentation / Event Port

```text
PresentationPort
  applySnapshot(readOnlyState)
  consumeOrderedEvents(events)
  shutdown()
```

规则步返回的新 state 是权威结果。宿主先完成状态提交，再向表现层派发事件。动画、音效、粒子、UI 或场景节点的失败按平台表现错误处理；不得让表现回调异常回滚已提交的规则状态。需要记录错误，但不得重放规则步来“补偿”表现失败。

### 3.5 Save / Storage Port

```text
SavePort
  read(slotId) -> serializedSave
  write(slotId, serializedSave)
  import(serializedSave)
  export(serializedSave)
```

端口只处理序列化文本/字节或明确的普通数据。Save V4 的 parse → migrate → validate → restore 语义由存档契约负责；本地文件、云存储、引擎用户目录、平台权限等由宿主实现。保存/导入失败不得静默替换运行中的有效状态。

## 4. 三引擎宿主映射

### 4.1 Unreal Engine（C++ / Blueprint）

| 职责 | 候选映射 | 设计约束 |
|---|---|---|
| 组合根/会话所有者 | GameInstance 层或 Subsystem；按游戏是否跨关卡存活决定 | 只负责组装服务，不让规则状态依赖 UWorld 生命周期 |
| 规则会话 | 普通 C++ 领域对象，必要时由 UObject/Subsystem 托管 | 核心规则不要求 Actor 存在 |
| 帧驱动 | 一个明确的宿主 Tick 入口读取 delta 并驱动自有 accumulator | 不让每个 Actor 各自推进规则 |
| 输入 | Enhanced Input 等输入层映射为 Intent | 输入事件/Mapping Context 不进入 GameState |
| 表现 | Actor / Component / UI / Audio 订阅快照和事件 | Actor 位置是规则位置的表现投影；首轮不反向驱动规则 |
| 资源与存档 | 引擎资源加载和平台存档服务通过独立端口注入 | 资源对象引用不进入 Save V4 |

伪 Stub（职责示意，非 Unreal 可编译源码）：

```text
UGameInstanceSubsystem-like Host
  InitializeSession(data, savePort, presentationPort)
  TickHost(deltaSeconds)
  PauseSession()
  ResumeSession()
  ShutdownSession()

Plain C++ RuleSession
  StepOnce(intents)
  ReplaceState(validatedState)
  Snapshot()
```

注意：GameInstance / Subsystem / Actor 的具体选择取决于关卡切换、多人/单人、生命周期和引擎版本；本轮不指定唯一答案。Actor Tick 与物理子步不应成为规则调用的隐式入口。

### 4.2 Unity（C#）

| 职责 | 候选映射 | 设计约束 |
|---|---|---|
| 组合根/会话所有者 | 场景 Bootstrap MonoBehaviour 组装普通 C# 服务；需要跨场景时再决定持久化宿主 | 不把所有规则对象做成 MonoBehaviour |
| 规则会话 | 普通 C# 类/数据模型 | 规则不依赖 Transform、GameObject 或 Unity Time |
| 帧驱动 | 单一 Host MonoBehaviour 的 Update 接收 delta，调用独立 accumulator | FixedUpdate 不默认等于 60Hz 规则步 |
| 输入 | Input System 或项目输入层转为 Intent | 输入 action 与规则 Intent 分离 |
| 表现 | GameObject / Component / UI / Audio 消费只读快照和事件 | Transform 表现位置不能在首轮反向覆盖规则状态 |
| 资源与存档 | Asset/Addressables 与平台文件服务放在适配层 | UnityEngine.Object 不进入 Save V4 |

伪 Stub（职责示意，非 Unity 可编译源码）：

```text
HostBehaviour
  AwakeOrStart() -> compose RuleSession and ports
  Update(deltaTime) -> FixedStepHost.advance(deltaTime)
  OnPauseOrFocusChange() -> lifecycle policy
  OnDestroy() -> idempotent shutdown

Plain CSharp RuleSession
  StepOnce(intents)
  ReplaceState(validatedState)
  Snapshot()
```

注意：普通 C# 规则代码可以在不依赖 UnityEngine 的前提下独立测试；MonoBehaviour 只承担生命周期接线。是否采用 Update 或其他引擎回调，属于宿主选择，验收以行为向量为准。

### 4.3 Godot（GDScript / C#）

| 职责 | 候选映射 | 设计约束 |
|---|---|---|
| 组合根/会话所有者 | Main Scene 或 Autoload Node 负责组装；按跨场景存活需求选择 | 避免全局 Autoload 变成无边界万能服务 |
| 规则会话 | 纯数据对象/RefCounted 或独立 C# 类 | 不把 Node2D、SceneTree 或 Resource 引用放进 GameState |
| 帧驱动 | 一个宿主 Node 的 `_process(delta)` 调用独立 accumulator | 不默认使用 _physics_process 次数替代规则步 |
| 输入 | InputMap/InputEvent 适配为 Intent | InputEvent 不进入规则状态 |
| 表现 | Node2D / Control / Audio 节点订阅快照和事件 | Node transform 是表现投影，不是规则权威数据 |
| 资源与存档 | Resource/文件访问放在独立服务 | Resource 引用不进入 Save V4 |

伪 Stub（职责示意，非 Godot 可运行脚本）：

```text
Host Node or Autoload
  _ready() -> compose RuleSession and ports
  _process(delta) -> FixedStepHost.advance(delta)
  pause/resume lifecycle callbacks
  _exit_tree() -> idempotent shutdown

Plain RuleSession
  StepOnce(intents)
  ReplaceState(validatedState)
  Snapshot()
```

注意：Godot Node/SceneTree 生命周期与场景切换需要在真实项目中确认。Autoload 仅是候选组合根，不意味着所有会话状态都应全局化。

## 5. 逻辑坐标与引擎物理边界

当前逻辑坐标为 960×540、左上原点、Y 向下。首轮统一把它作为领域坐标，不把 960×540 直接解释成目标引擎的世界单位。

每个引擎宿主必须提供独立且可测的转换：

`logicToWorld(logicPoint) -> enginePoint`
`worldToLogic(enginePoint) -> logicPoint`

首轮要求：
- 显式选择目标平面、比例、原点和 Y 轴方向。
- 对转换使用可逆样例（在约定容差内）。
- 逻辑矩形/触发器仍由契约规则判断；物理 Collider/Shape 仅作为可视化或后续对照，不成为权威判定。
- 障碍物数据需区分逻辑碰撞和视觉装饰；不能把 decor、occluders 自动转成物理体。
- 角色 Sprite/Actor/Node 的脚底锚点、遮挡、Y-sort、深度层属于表现适配，不改写逻辑坐标。

不在 R3 规定 Unreal 采用 XY 还是 XZ 世界平面，也不规定 Unity 使用 2D 或 3D 物理；这些是目标项目决策，必须在真实样例前明确。

## 6. 生命周期状态机与错误隔离

最小宿主生命周期：

```text
CREATED -> RUNNING <-> PAUSED
    |          |          |
    +----------+----------+ -> SHUTDOWN

RUNNING -> FAILED (仅规则/会话致命失败)
```

验收语义：
- PAUSED：不执行规则步；设备事件可按宿主策略忽略/缓冲，但 resume 前必须清理旧的一次性输入。
- RESUME：先清 scheduler accumulator，再接受新 elapsed。
- STATE REPLACEMENT：停止本轮逻辑推进，验证新状态，原子替换，清输入/派生缓存并 reset scheduler。
- SCENE LEAVE / SHUTDOWN：先阻止新输入和新帧，再解绑回调/事件，停止异步任务或使其失效，释放资源；多次调用结果相同。
- ASYNC RESULT：加载完成时必须校验 session/scene generation 仍有效；过期结果不得修改当前会话。
- RULE FAILURE：停止后续逻辑步并进入 FAILED。
- PRESENTATION FAILURE：记录/隔离，不回滚已提交 GameState；音频/视觉服务可按策略降级。

当前 AUD-09 已指出 Web 页面存在统一 shutdown/dispose 不完整等静态风险。R3 将其转为目标宿主验收要求，不把静态风险说成已复现资源泄漏。

## 7. 共同验证协议

所有宿主实现应消费相同 profile、向量和 CASE 输入；禁止每个引擎维护一份“相似但不同”的手工 expected。

| 用例 | 三引擎 Stub 必须证明 | 不在本轮证明 |
|---|---|---|
| CASE-01 | 单步 Intent 输入映射后，逻辑状态投影与参考向量一致；输入顺序不变 | 引擎物理碰撞、动画和帧率 |
| CASE-02 | 事件顺序、ID、一次性完成状态一致 | UI、音效、场景切换表现 |
| CASE-03 | RNG state 与输出序列一致 | 引擎内置随机 API 质量/性能 |
| CASE-04 | scheduler steps/dropped/reset 与向量一致 | 引擎真实帧时间稳定性 |
| CASE-05 | V1/V2 输入到 V4 状态投影一致；恢复为独立状态；非法输入拒绝 | 平台文件权限、云存档、引擎资源反序列化 |

每个实现输出：
- 规范化 JSON 结果；
- caseId 与 profile；
- 实际执行环境/语言/版本（若只是伪 Stub，标注为设计审阅而非运行环境）；
- 首个差异 JSON path；
- 未覆盖列表。

通过标准：相同输入下，三种宿主的契约输出都与当前 Node 向量及独立参考模型一致。该结果只能证明 Stub/实现遵循行为契约，不证明真实引擎项目、场景、物理、资源、UI、性能或打包正确。

## 8. 最小原型分期与退出条件

| 子阶段 | 工作 | 交付物 | 完成条件 |
|---|---|---|---|
| R3.0（本轮） | 设计共同端口、引擎映射、生命周期、验证协议 | 本文 | 设计边界和未验证项清楚 |
| R3.1 | 建立与引擎无关的最小 Host Stub（先选现有可执行语言） | scheduler/session/input/save 的轻量模拟 | CASE-01～05 可由 Stub 组合驱动，且不导入正式游戏运行时代码 |
| R3.2 | 分别建立 Unreal C++、Unity C#、Godot GDScript 的最小适配骨架/伪 Stub | 三份独立映射说明或可编译最小工程（依设备条件决定） | 每份实现清楚指出生命周期入口、输入端口、规则调用和销毁路径 |
| R3.3 | 对齐三种实现的规范化输出 | 比较报告与差异清单 | 同一行为向量可比较，差异有明确原因 |
| R5（以后） | 选择一个引擎做真实工程抽样 | 工程、运行/构建日志 | 有真实引擎版本、设备和运行证据 |

停止条件：
- 若共享 Host 抽象需要复制大量引擎概念，停止抽象，保留行为契约并让每个引擎独立适配。
- 若某个接口没有至少两个实际消费者，不为“未来可能”增加层次。
- 若需要改正式游戏规则才能让 Stub 通过，先报告行为差异，不擅自修改主游戏。
- 若设备无法运行真实引擎，不以伪代码冒充引擎验证，继续在可执行轻量环境中验证契约。

## 9. 风险与待决事项

| ID | 问题 | 当前处理 |
|---|---|---|
| R3-Q01 | 规则位置与引擎物理位置谁是权威 | 首轮规则位置权威；物理映射仅表现/对照 |
| R3-Q02 | scheduler 是否在三个引擎都复制 dropped 策略 | 首轮复制当前向量语义；后续若产品决定改变，升级契约版本 |
| R3-Q03 | 键盘/触屏/手柄冲突优先级 | 不冻结当前 Web 优先级；R3.1 先测试单源输入，复合仲裁单独决策 |
| R3-Q04 | 事件派发异常是否能中断逻辑步 | 首轮状态先提交，表现订阅错误隔离 |
| R3-Q05 | session owner 放在哪里 | 各引擎独立选择，不强制相同结构 |
| R3-Q06 | Unreal XY/XZ、Unity 2D/3D、Godot Node2D 等坐标映射 | 保留为目标项目决策，真实样例前明确 |
| R3-Q07 | Save V4 跨语言数值/字段语义 | 继续用 R2 向量和 CASE-05 投影；不复制引擎资源对象 |

## 10. 本轮结论与未执行事项

**已完成设计：**
- 定义规则会话、固定步宿主、输入、表现事件、存档五类最小端口。
- 明确 Unreal、Unity、Godot 各自可采用的宿主/生命周期承载位置。
- 明确共同契约与引擎特定对象的边界。
- 明确逻辑坐标与物理系统首轮不混用。
- 定义暂停、恢复、状态替换、异步结果失效、幂等关闭及错误隔离语义。
- 定义 CASE-01～CASE-05 的共同验收协议和 R3.1～R3.3 最小原型路线。

**未执行/未证明：**
- 未创建 Unreal、Unity、Godot 工程。
- 未编写可编译 C++、C# 或 GDScript。
- 未启动任何真实引擎或编辑器。
- 未验证引擎 API、场景树、物理碰撞、输入设备、资源生命周期、图形性能或打包。
- 未修改正式游戏代码、正式规则、存档 schema 或测试 fixture。

## 11. 证据索引

- `todoCommon/优先做/26-cross-engine-development/01-current-game-audit/current-game-audit-aud04-coordinate-collision-render-coupling-v0.1.md`
- `todoCommon/优先做/26-cross-engine-development/01-current-game-audit/current-game-audit-aud05-fixed-step-engine-loop-v0.1.md`
- `todoCommon/优先做/26-cross-engine-development/01-current-game-audit/current-game-audit-aud06-intent-input-adapters-v0.1.md`
- `todoCommon/优先做/26-cross-engine-development/01-current-game-audit/current-game-audit-aud07-audio-assets-storage-viewport-v0.1.md`
- `todoCommon/优先做/26-cross-engine-development/01-current-game-audit/current-game-audit-aud09-orchestration-lifecycle-boundaries-v0.1.md`
- `todoCommon/优先做/26-cross-engine-development/02-behavior-contracts/current-game-contract-r2-v0.1.md`
- `todoCommon/优先做/26-cross-engine-development/02-behavior-contracts/current-game-contract-r21-ch01-profile-v0.1.md`
- `todoCommon/优先做/26-cross-engine-development/02-behavior-contracts/current-game-contract-r27-case05-python-v0.1.md`
