# R3.2｜Unreal Engine 5.6 最小宿主适配骨架设计 V0.1

- 日期：2026-12-24
- 基线：R3.0 三引擎宿主契约、R3.1 引擎无关 Host Stub
- 首选目标：Unreal Engine 5.6（版本目标，不代表已安装或已验证）
- 语言：C++（本文件定义结构与伪代码，不提交可编译 UE 源码）
- 本轮范围：只设计 Unreal 一个引擎的最小适配骨架；不创建 UE 工程，不改正式游戏。

## 1. 本阶段决定

R3.2 首先选择 Unreal Engine，原因是它能作为 C++ 宿主适配的代表，帮助验证“普通 C++ 规则对象与引擎对象分离”的设计边界。Unity 与 Godot 本阶段暂不展开，避免同时维护三套未经验证的骨架。

**本轮交付是可实施的结构设计，不是 Unreal 插件或可编译工程。** 由于当前研究环境尚未提供真实 UE 5.6 工程、编译器和编辑器运行证据，不写入未经验证的 UE API 调用，也不声称已通过 Unreal 编译。

设计只映射 R3.0 的共同契约，并以 R3.1 Host Stub 的宿主行为作为轻量参照。正式 `game/` 规则代码、Save V4、行为向量及 fixture 均不修改。

## 2. 设计目标与非目标

### 目标

1. 使用一个清晰的 Unreal 组合根组装 RuleSession、Scheduler、InputAdapter、PresentationPort 和 SavePort。
2. 让规则状态和确定性规则步保持普通 C++ 数据/对象，不依赖 Actor、UObject、UWorld 或组件生命周期。
3. 只允许一个宿主入口推进固定 60Hz 逻辑步；Actor Tick 不各自推进规则。
4. 把引擎输入事件转为有序 Intent；设备事件对象不进入 GameState。
5. 先提交规则状态，再把快照和有序事件同步给表现对象。
6. 将 Save V4 映射为普通序列化 DTO；不保存 UObject、Actor、资源指针或输入缓存。
7. 为后续真实工程建立最小、可审计、可分步编译的目录和验收顺序。

### 非目标

- 不在本轮创建 `.uproject`、Target.cs、Build.cs 或 Content 资源。
- 不实现完整游戏、关卡、角色、战斗、动画、UI、音频或资源加载。
- 不让 Unreal Physics / CharacterMovement 成为现有规则碰撞的权威替代。
- 不要求所有规则对象继承 UObject，也不建设通用 Gameplay Framework。
- 不做 Unity/Godot 的平行实现。
- 不声称 UE 5.6 API、编译、运行、性能或打包已经验证。

## 3. 最小模块边界

未来若创建独立验证工程，建议使用单一 Runtime Module，先不拆插件：

```text
Source/
  SilentRealm/
    SilentRealm.Build.cs
    Public/
      Core/
        GameStateTypes.h
        IntentTypes.h
        RuleEvents.h
        RuleSession.h
      Host/
        FixedStepScheduler.h
        UnrealGameHostSubsystem.h
      Input/
        UnrealIntentAdapter.h
      Presentation/
        UnrealPresentationBridge.h
      Save/
        SaveV4Dto.h
        UnrealSavePort.h
    Private/
      Core/
        RuleSession.cpp
      Host/
        FixedStepScheduler.cpp
        UnrealGameHostSubsystem.cpp
      Input/
        UnrealIntentAdapter.cpp
      Presentation/
        UnrealPresentationBridge.cpp
      Save/
        UnrealSavePort.cpp
```

这是建议的源文件职责布局，不是已存在仓库路径。真实工程可按 Unreal 模块规范调整 Public/Private 暴露范围，但不能因此破坏依赖方向。

### 依赖方向

```text
Unreal callbacks / Enhanced Input / SaveGame / Actors
                    |
                    v
          Unreal Host Adapter Layer
                    |
          +---------+----------+
          |         |          |
          v         v          v
      Scheduler  Intent     Save DTO /
                 Adapter    Save Port
          |         |
          +----+----+
               v
       Plain C++ RuleSession
               |
        State + Ordered Events
               |
               v
      Presentation Bridge
               |
        Actor / Component / UI
```

硬约束：`Core` 不得 include `CoreMinimal.h`、`UObject`、`AActor`、`UWorld`、Enhanced Input 或 SaveGame 类型。若后续为了 Unreal 反射/序列化增加 DTO，应放在适配层，不反向污染规则核心。

## 4. 类型与对象归属

| 概念 | 建议类型形状 | 是否引擎对象 | 归属 |
|---|---|---:|---|
| GameState | 普通 struct / 明确字段类型 | 否 | Core |
| Intent | 普通 enum + struct | 否 | Core |
| RuleEvent | 普通 enum + payload struct | 否 | Core |
| RuleSession | 普通 C++ class | 否 | Core |
| FixedStepScheduler | 普通 C++ class | 否 | Host/Core utility |
| Host owner | `UGameInstanceSubsystem` 候选 | 是 | Host adapter |
| Input adapter | 普通 C++ service；必要时由 subsystem 持有 | 否（优先） | Input adapter |
| Presentation bridge | 可为 UObject/Subsystem 或受控对象 | 视实现 | Presentation adapter |
| 角色/场景对象 | `AActor` / `UActorComponent` | 是 | Presentation |
| Save envelope | `USaveGame` 包装普通 DTO，或独立平台 DTO | 外壳是 | Save adapter |

规则核心不直接持有 `TObjectPtr`、`TWeakObjectPtr`、`FSoftObjectPath`、Actor 或组件引用。表现层可维护“稳定逻辑实体 ID → Actor 引用”的映射，但此映射属于可重建运行时缓存，不进入 GameState 和存档。

## 5. 宿主所有者与生命周期

### 5.1 首选候选：UGameInstanceSubsystem

单人游戏首轮建议用一个 `UGameInstanceSubsystem` 作为会话组装根候选：

- 它适合承载跨 World/关卡的会话服务入口。
- `Initialize` 只负责创建/组装依赖，不自动开始游戏规则。
- `Deinitialize` 调用幂等 Shutdown，解绑输入/事件并使异步结果失效。
- 不在 Subsystem 中缓存当前关卡 Actor 作为规则状态。
- World/关卡切换时由显式生命周期入口通知 Host 暂停或替换 Presentation Bridge；不假设 World 对象跨关卡有效。

如果未来需求明确为“每个 World 独立一份会话”，再评估 `UWorldSubsystem`。本轮不同时引入 GameInstanceSubsystem 与 WorldSubsystem 两个所有者，以免形成双重时钟或重复会话。

### 5.2 生命周期映射表

| 契约事件 | Unreal 侧建议入口 | 必须动作 |
|---|---|---|
| 初始化 | Subsystem `Initialize` / 显式 StartSession | 建立服务、加载/验证初始状态、generation 初始化 |
| 开始 | 显式 `StartSession` | 状态转 RUNNING，启用单一宿主帧入口 |
| 帧推进 | 一个明确的 Tick/World callback | 读取 elapsed，驱动 Scheduler；禁止 Actor 分散推进 |
| 暂停 | 游戏暂停/菜单策略入口 | 状态转 PAUSED，reset accumulator，清输入缓冲 |
| 恢复 | 显式 Resume | 再次 reset accumulator，然后接受新帧时间 |
| 状态替换 | 读档/章节切换完成后 | 先验证候选状态，再整体替换、增加 generation、清输入 |
| World 离开 | 显式 World transition 通知 | 解除旧 World 的表现绑定，旧回调/异步结果失效 |
| 关闭 | Subsystem `Deinitialize` | 幂等 Shutdown、停止接收新输入、解绑委托、释放引用 |

注意：具体 Tick 接入方式（Subsystem 是否启用 Tick、独立 Actor/Component 驱动或其他项目级宿主）留给真实工程阶段确认。无论选哪种，只允许一个入口拥有 accumulator 和规则步推进权。

## 6. 固定步调度和 Intent 适配

### 6.1 调度契约

- 固定逻辑步：`1.0 / 60.0` 秒。
- 单次引擎帧最多补 5 步。
- 超限时最多执行 5 步，清空累积 backlog，并产生宿主诊断 `fixed-step-backlog-dropped`。
- 暂停/恢复、状态替换、World/session generation 变化时 reset accumulator。
- 不能直接把 Unreal Tick delta 或物理子步次数视为逻辑步次数。
- 逻辑计算使用契约明确的数值语义；引擎浮点/向量类型只在边界转换。

### 6.2 Intent

输入适配器接收引擎输入事件，转换成普通 Intent：

```cpp
enum class EGameIntentType : uint8
{
    Move,
    Interact,
    Confirm,
    Cancel
};

struct FGameIntent
{
    EGameIntentType Type;
    int32 AxisX = 0;
    int32 AxisY = 0;
};
```

以上是形状示意，不是当前游戏全部 Intent 的最终 schema。适配器必须将按下沿的一次性动作放入 FIFO，将持续方向作为 held state；每个逻辑步输出稳定顺序的 Intent 数组。Pause、Resume、Restore、Shutdown 时清空两类缓存。键盘、触屏、手柄优先级和复合输入仲裁另立决策，不在此文假定。

## 7. 规则调用与表现同步

建议的宿主流程（伪代码）：

```cpp
void AdvanceHost(double ElapsedSeconds)
{
    if (Lifecycle != EHostLifecycle::Running)
        return;

    const FStepPlan Plan = Scheduler.Advance(ElapsedSeconds);

    for (int32 Index = 0; Index < Plan.Steps; ++Index)
    {
        const TArray<FGameIntent> Intents = InputAdapter.ConsumeForOneStep();
        FStepResult Result = RuleSession.StepOnce(Intents);

        // Commit authoritative plain-data state before presentation callbacks.
        CurrentState = MoveTemp(Result.State);
        PresentationBridge.ApplySnapshot(CurrentState);
        PresentationBridge.DispatchOrderedEvents(Result.Events);
    }

    if (Plan.bDropped)
        Diagnostics.Record(TEXT("fixed-step-backlog-dropped"));
}
```

要求：
- `RuleSession::StepOnce` 不接收 `DeltaSeconds`，只推进恰好一个逻辑步。
- `CurrentState` 是宿主持有的普通契约数据；Actor transform 只能由它投影得到。
- 表现层回调不得反向修改当前规则状态。
- 表现通知失败应被适配层记录/隔离；不能重跑 RuleSession 来补偿。
- Unreal C++ 项目通常不依赖 C++ 异常做业务错误流。核心接口应返回明确结果/错误对象；适配层按错误类别处理，避免把“捕获异常”当作通用 UE 生命周期策略。

## 8. 坐标与物理策略

现有逻辑坐标冻结为 960×540、左上原点、Y 向下。Unreal 世界坐标通常采用不同的轴向/单位习惯，故必须建立显式转换函数：

`LogicToUnreal(logicPoint, mappingConfig) -> FVector`
`UnrealToLogic(worldPoint, mappingConfig) -> FLogicPoint`

但在真实项目确定 2D/3D 平面、比例、原点、角色脚底锚点前，不指定 XY 或 XZ，也不把 960×540 直接解释为厘米。

首轮规则碰撞仍是权威：
- 规则层矩形移动、轴向碰撞和触发判定决定 GameState 位置。
- Actor/Component 只表现同步规则结果。
- Collision/Shape 可用于可视化、编辑器辅助或对照测试，不可直接覆盖规则位置。
- 不默认启用 CharacterMovement 作为规则移动实现。
- 逻辑障碍物和视觉装饰必须保持不同数据来源。

## 9. Save V4 映射

保存边界建议分为两层：

1. **契约 DTO**：普通字段数据，遵循现有 Save Schema V4 字段/迁移语义。
2. **Unreal 包装**：未来可使用 `USaveGame` 子类作为平台保存容器，但包装对象只承载 DTO 字段，不持有 Actor、UObject 资源、输入状态、Scheduler accumulator 或 World 引用。

恢复顺序：
`Read → Parse DTO → Migrate → Validate → Build candidate GameState → Atomic ReplaceState → Clear input/cache → Reset scheduler`

只有候选状态全部验证通过，才允许替换活动状态。文件读写失败、反序列化失败或版本不支持，不得破坏当前活动状态。不能把 Unreal 的对象序列化能力当成 Save V4 兼容性的证明。

## 10. R3.1 Host Stub 到 Unreal 的映射

| R3.1 概念 | Unreal 候选 | 映射验收 |
|---|---|---|
| `FixedStepScheduler` | 普通 C++ Scheduler | 同样的 elapsed 序列产生相同 steps/dropped/reset |
| `IntentBuffer` | 普通 C++ Input Adapter | FIFO 一次性动作、held Intent、清空语义一致 |
| `HostStub` | GameInstanceSubsystem + 单一驱动入口 | 生命周期、generation、shutdown 一致 |
| `step_once` | 普通 C++ RuleSession::StepOnce | 一个调用恰好一个规则步 |
| presentation subscribers | Presentation Bridge / delegates | 先提交状态、事件有序、表现错误隔离 |
| `restore_state` | Save DTO + validated ReplaceState | 验证失败不改变当前 state |
| CASE-01～05 | 同一向量输入与规范化输出 | 不维护 Unreal 专属 expected |

R3.1 是行为参照，不是 Unreal 代码规范的替代。真实 C++ 实现需逐条映射语义并用相同 JSON 行为向量验收。

## 11. 未来真实 UE 最小实施顺序

只有单独批准创建真实工程后，按以下顺序实施；每一步独立编译/验证，不一次性导入完整游戏：

1. 创建空白 UE 5.6 C++ 验证工程，记录引擎版本、编译器、平台和工程配置。
2. 先建立纯 C++ Core 类型与一个空 RuleSession；确认 Core 不依赖 Unreal 头文件。
3. 实现 Scheduler 并添加与 R3.1 相同的边界测试。
4. 建立 Subsystem 组合根和单一帧驱动入口；验证 Pause/Resume/Deinitialize。
5. 加入 Intent Adapter，只处理一个最小输入动作，不先引入完整设备仲裁。
6. 加入 Presentation Bridge，将规则坐标投影到一个占位 Actor；Actor 不回写规则状态。
7. 加入 Save DTO 与验证后状态替换，不接入复杂资源序列化。
8. 接入 CASE-01～CASE-05 JSON 向量，输出规范化结果并比较差异。
9. 只有逻辑验收稳定后，才考虑场景、动画、UI、音频和真实碰撞对照。

每一步都应记录编译、自动化测试和编辑器运行的真实证据；任何未运行项明确标记未验证。

## 12. 验收清单与退出条件

R3.2 设计完成的判断：
- [x] 本阶段只选择 Unreal，不并行扩展 Unity/Godot。
- [x] 组合根、普通 C++ 规则核心、单一 scheduler owner 的责任明确。
- [x] 输入、事件、Save V4、坐标和物理边界明确。
- [x] 从 R3.1 Host Stub 到 Unreal 的映射可追踪。
- [x] 给出未来真实工程的逐步实施顺序。
- [x] 明确未创建工程、未编译、未启动编辑器。

未来真实工程的验收（本轮未执行）：
- [ ] Core 可在不依赖 Unreal 头文件的目标中编译/单测。
- [ ] Unreal 适配模块可在目标 UE 版本编译。
- [ ] Scheduler / Intent / lifecycle 与 R3.1 语义一致。
- [ ] CASE-01～CASE-05 规范化 JSON 与共同向量一致。
- [ ] Pause/Resume/World transition/Deinitialize 无旧输入或过期异步结果污染。
- [ ] 真实 Actor 只呈现规则状态，不反向成为权威状态。
- [ ] Save V4 验证失败时保留原活动状态。

## 13. 本轮结论与未执行事项

**完成：** Unreal Engine 5.6 最小宿主适配骨架设计；目录建议、模块边界、Subsystem 组合根候选、生命周期、固定步、Intent、表现、坐标/物理、Save V4 和后续真实工程验收顺序。

**未完成/未证明：**
- 未创建 `.uproject` 或任何 Unreal 工程文件。
- 未编写可编译 C++ 或 Unreal 反射类型。
- 未安装、启动或运行 Unreal Editor。
- 未运行 Unreal Build Tool、编译器、Automation Test 或打包。
- 未验证 Enhanced Input、Subsystem Tick、SaveGame 或其他 UE API 的具体项目集成。
- 未创建 Unity / Godot 适配实现。
- 未修改正式游戏规则、存档、数据或资产。

## 14. 证据索引

- `todoCommon/优先做/26-cross-engine-development/01-current-game-audit/current-game-audit-aud04-coordinate-collision-render-coupling-v0.1.md`
- `todoCommon/优先做/26-cross-engine-development/01-current-game-audit/current-game-audit-aud05-fixed-step-engine-loop-v0.1.md`
- `todoCommon/优先做/26-cross-engine-development/01-current-game-audit/current-game-audit-aud06-intent-input-adapters-v0.1.md`
- `todoCommon/优先做/26-cross-engine-development/01-current-game-audit/current-game-audit-aud07-audio-assets-storage-viewport-v0.1.md`
- `todoCommon/优先做/26-cross-engine-development/01-current-game-audit/current-game-audit-aud09-orchestration-lifecycle-boundaries-v0.1.md`
- `todoCommon/优先做/26-cross-engine-development/02-behavior-contracts/current-game-contract-r27-case05-python-v0.1.md`
- `todoCommon/优先做/26-cross-engine-development/03-engine-adapter/current-game-adapter-r3-engine-host-design-v0.1.md`
- `todoCommon/优先做/26-cross-engine-development/03-engine-adapter/current-game-adapter-r31-host-stub-v0.1.md`
