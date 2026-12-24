# R3.3｜Unreal 适配风险模拟与故障场景推演 V0.1

- 日期：2026-12-24
- 基线：R3.1 引擎无关 Host Stub、R3.2 Unreal Engine 5.6 最小宿主适配骨架设计
- 模拟方式：桌面推演（tabletop simulation），通过故障注入设定和预期结果检查设计
- 本轮范围：识别设计风险、检验契约充分性；不创建 UE 工程，不修改正式游戏代码
- 结论等级：设计推演结果，不是 Unreal API、编译、运行或设备验证

## 1. 目标与判定口径

将 R3.1/R3.2 的宿主契约放入故障场景，检查固定步调度、输入缓冲、状态提交、表现派发、World/Actor 生命周期、异步结果、存档恢复、坐标与物理边界。

没有实现的功能标记为“设计缺口”；假设不写成已复现 bug。模拟不要求真实引擎。

| 标签 | 含义 |
|---|---|
| 符合现有契约 | R3.1/R3.2 已明确规定，桌面推演符合预期 |
| 设计缺口 | 现有文档/Stub 未充分定义，不能假定正确 |
| 未来 UE 验证 | 逻辑契约明确，但 UE 生命周期/API/对象行为需真实工程验证 |

## 2. 模拟采用的契约

- 逻辑步长 1/60 秒；单帧最多补 5 步。
- 超限时最多执行 5 步，丢弃剩余 backlog 并记录诊断。
- 一次性 Intent 为 FIFO、消费一次；held Intent 每个逻辑步持续提供。
- Pause / Resume / State Replace / Shutdown：重置 accumulator 并清理输入。
- 规则状态是权威数据；Actor、Component、UI 只投影状态。
- 每一步先提交规则状态，再派发表现事件。
- 表现回调失败不得回滚规则状态或重跑规则步。
- Restore 先验证候选状态，验证通过后才整体替换。
- generation 不匹配或宿主不处于 RUNNING 的异步结果必须拒绝。
- 一个会话只允许一个逻辑步调度所有者。

## 3. 风险场景总表

| ID | 故障场景 | 推演结论 | 级别 |
|---|---|---|---|
| SIM-01 | 帧率骤降，单帧积累超过 5 个逻辑步 | 丢弃超额积压并记录诊断，避免无限追帧 | 符合现有契约 |
| SIM-02 | Pause 前 accumulator 有余量，Resume 后首帧很大 | Pause/Resume 清零，避免补算暂停时间 | 符合现有契约 |
| SIM-03 | 一次性 Interact 到达后连续多个逻辑步 | FIFO 只消费一次，不重复触发 | 符合现有契约 |
| SIM-04 | 键盘与手柄同一逻辑步输入冲突 | 缺少设备优先级、轴合并和去重规则 | 设计缺口 |
| SIM-05 | World 切换后旧 Actor 仍被表现层引用 | 需解除旧映射并重建；UE 对象时序待验证 | 未来 UE 验证 |
| SIM-06 | 异步资源结果在 State Replace 后返回 | generation 不匹配时拒绝应用 | 符合现有契约；UE 接线待验证 |
| SIM-07 | 状态提交后表现订阅者失败 | 保留规则状态、记录错误、不重跑规则步 | 符合现有契约 |
| SIM-08 | 多步补算中第 N+1 步规则调用失败 | 前序已提交步保留，失败后恢复策略未定义 | 设计缺口 |
| SIM-09 | 存档读取、迁移或验证失败 | 不替换当前活动状态 | 符合现有契约 |
| SIM-10 | Restore 后旧输入、旧帧时间或异步结果残留 | 清输入、reset scheduler、增加 generation | 符合现有契约 |
| SIM-11 | Actor Tick 与 Subsystem Tick 同时推进 | 会产生双时钟/重复推进，必须单一所有者 | 设计约束；UE 接线待验证 |
| SIM-12 | Actor 销毁后重建 | GameState 不依赖 Actor 生命周期，通过稳定 ID 重建表现 | 符合设计原则；UE 待验证 |
| SIM-13 | Unreal 物理与规则碰撞结果不同 | 规则层仍为权威，物理不得回写 | 符合现有契约 |
| SIM-14 | 逻辑坐标转换轴、单位或锚点错误 | 可能翻转、偏移或比例错误；需 profile 和样例 | 设计缺口 + UE 待验证 |
| SIM-15 | Shutdown 后委托/异步回调再次触发 | 解绑、generation 失效并拒绝已关闭会话的工作 | 符合契约；UE 委托待验证 |

## 4. 逐项桌面推演

### SIM-01｜帧率骤降与 backlog 超限
故障注入：某引擎帧的 elapsed 足以产生 9 个到期逻辑步。Scheduler 计算 due=9；本帧最多执行 5 步；丢弃剩余积压并清零 accumulator；记录 fixed-step-backlog-dropped；下一帧从新的 elapsed 开始。符合 R3.1 策略。该策略防止无限追帧，但主动丢弃模拟时间，未来需评估长时间卡顿后的体验。

### SIM-02｜暂停时存在 accumulator 余量
故障注入：Pause 前 accumulator 已累计半个逻辑步，暂停很久后 Resume。Pause 将生命周期置为 PAUSED，清 accumulator 和输入；Resume 再次 reset；恢复后的第一帧只使用恢复后的 elapsed。符合契约。未来 UE 需确认系统暂停、菜单暂停、World 暂停等入口都调用同一 Pause/Resume 契约。

### SIM-03｜一次性输入重复消费
故障注入：玩家按下一次 Interact，随后连续多个逻辑步执行。Interact 进入 one-shot FIFO；第一个逻辑步消费并清空；后续逻辑步不再看到同一动作。持续行为必须使用明确的 held Intent。符合 R3.1 缓冲语义；按下沿、释放沿、系统重复键和设备断连转换仍需定义。

### SIM-04｜键盘与手柄同时输入冲突
故障注入：同一逻辑步键盘向右、手柄向左，或两个设备同时发出 Interact。R3.1 只定义 FIFO 与 held 集合，没有定义设备优先级、轴值合并、相反方向抵消、重复动作去重和设备断连。属于设计缺口。建议定义统一 Input Arbitration：设备来源、采样时点、合并顺序、冲突策略、断连清理。

### SIM-05｜World 切换后旧 Actor 引用失效
故障注入：当前 World 卸载，表现映射仍留有旧 Actor 引用，新 World 创建新 Actor。预期：解除旧 World 的表现订阅和 Actor 映射；规则 GameState 按产品决策保留或替换，不由 Actor 销毁决定；新 World 就绪后按稳定逻辑实体 ID 重建映射；旧回调不得修改新 World。架构原则明确，但 UObject/World 生命周期、委托解绑时点和 Subsystem 回调时序需未来 UE 验证。

### SIM-06｜异步加载结果晚于 State Replace
故障注入：generation=4 时发起请求；Restore/章节替换令 generation 增至 5；旧请求此时返回。请求记录 generation=4；旧结果携带 4 返回；Host 对比当前 generation=5 并拒绝 apply；新会话不受污染。符合 generation 门闩原则。UE 适配时 generation 应由会话宿主统一发放；资源回调线程与对象有效性需真实验证。

### SIM-07｜表现事件派发失败
故障注入：RuleSession 成功返回状态与事件；状态提交后某个表现订阅者失败。新状态先提交；记录表现错误；按既定策略继续或停止其他订阅者；不回滚状态、不重跑规则步、不重复执行规则副作用。符合“不回滚”原则，但需冻结订阅者失败策略（best-effort 或 fail-fast）、事件顺序和多消费者规则。

### SIM-08｜多步补算中途规则失败
故障注入：单帧计划执行 3 步；第 1 步提交成功，第 2 步 RuleSession 失败，第 3 步不应执行。第 1 步已提交状态不能自动回滚；第 2 步没有有效结果不得提交半成品；宿主进入 FAILED 并停止后续步。剩余 accumulator、输入缓冲和恢复策略尚未完整定义。属于设计缺口。建议明确：停止本帧剩余步、保留最后已提交状态、清理未消费输入、reset scheduler、记录失败步索引和错误分类；只允许显式恢复，不自动重试未知副作用。

### SIM-09｜存档损坏或迁移失败
故障注入：文件读取成功，但 DTO 解析失败、迁移版本不支持、必需字段缺失或 RNG 状态非法。在独立候选对象执行读取/解析/迁移/验证；任一步失败即中止；活动 GameState 和 generation 不被部分候选数据覆盖；记录错误类别。符合原子 Restore 原则。Stub 对验证失败不替换 state 有测试覆盖；真实文件系统和 UE SaveGame 包装未验证。

### SIM-10｜Restore 成功后旧缓存残留
故障注入：Restore 成功，但旧 accumulator 有半步时间、FIFO 有 Interact、旧异步请求尚未返回。验证候选状态；原子替换 GameState；generation 增加；清 one-shot/held Intent；reset accumulator 和旧事件缓存；拒绝旧 generation 结果。符合 R3.1/R3.2。Restore 是整体事务边界，不能只替换 GameState 而遗漏 scheduler/input/generation。

### SIM-11｜两个 Tick 所有者同时运行
故障注入：Subsystem 每帧推进一次，Actor Tick 同时调用 RuleSession.StepOnce。同一帧规则推进两次，破坏单一 60Hz 逻辑时钟；多个 Scheduler 还可能产生不同 accumulator。必须由单一 Host owner 持有唯一 Scheduler 和 Advance 入口；RuleSession 不向 Actor 暴露直接推进权。设计约束明确，真实 UE 工程需用结构和自动化断言保证唯一入口。

### SIM-12｜Actor 销毁后重建
故障注入：角色 Actor 因 World 切换或表现重建而销毁，稍后生成新 Actor。GameState 中逻辑数据和稳定实体 ID 保留；解除旧引用；新 Actor 从当前规则快照初始化；后续规则更新继续由 GameState 驱动。符合权威状态/表现投影原则。Spawn/Destroy、GC 和引用有效性需 UE 验证。

### SIM-13｜引擎物理与规则碰撞不一致
故障注入：规则层计算位置 P，Unreal Physics 因碰撞体或子步差异将 Actor 推到 P'。GameState 仍以 P 为权威；Actor 从 P 投影；物理偏移不得反写规则状态；需要对照时只记录差异。符合契约。若未来决定以引擎物理为权威，必须单独修订行为契约、向量和存档语义。

### SIM-14｜逻辑坐标映射错误
故障注入：逻辑 Y 向下映射到 Unreal 轴向时符号错误，或比例/原点/角色锚点不一致。可能出现角色上下颠倒、整体偏移、碰撞框与贴图不重合、地图边界偏差。防护：显式配置平面、轴向、比例、原点和锚点；为四角、中心、边界及脚底点定义转换样例；正反向转换检查容差；规则碰撞仍使用逻辑坐标。当前未冻结轴、单位和锚点，属于设计缺口；真实映射需 UE 工程验证。

### SIM-15｜Shutdown 后回调再次到达
故障注入：Subsystem 已 Deinitialize，但输入委托、异步加载或延迟任务仍尝试访问 Host。Shutdown 幂等；generation 失效；解绑输入/事件委托；回调即使到达也先检查宿主状态和 generation；不得重新启动或写入关闭会话。符合契约方向；真实 UE 委托解绑、任务取消、回调线程和对象有效性仍需验证。

## 5. 模拟发现的设计缺口

### GAP-01｜多设备输入仲裁
定义来源、采样时点、held 合并、方向冲突、一次性动作去重、断连清理和顺序稳定性。先形成引擎无关输入契约，不急于写 Enhanced Input 代码。

### GAP-02｜规则步中途失败语义
明确多步执行中某一步失败时：保留最后已提交状态；停止本帧剩余步骤；不自动重试；清理输入和 scheduler backlog；记录失败步、generation、错误分类；通过显式恢复路径重启。

### GAP-03｜表现事件失败策略
明确派发是 best-effort 还是 fail-fast、是否允许多个订阅者、事件顺序如何保证、是否需要按逻辑事件 ID 做表现去重。规则事件已提交，不得因表现失败再次执行规则副作用。

### GAP-04｜坐标映射 profile
冻结 Unreal 平面轴、比例、原点、锚点、逻辑边界映射和容差。冻结前只保留转换接口，不写死 XY/XZ 或厘米换算。

### GAP-05｜World transition 事务顺序
明确旧 World 输入解绑、表现引用解除、新 World 就绪、Actor 映射重建和 Host Resume 的顺序。会话是否跨 World 保留由产品生命周期决定，不能由 Subsystem 类型隐式决定。

## 6. 后续候选测试

| 测试 ID | 场景 | 关键断言 |
|---|---|---|
| TEST-SIM-01 | 同一帧 3 步，第 2 步失败 | 第 1 步保留，第 3 步不执行，宿主进入 FAILED |
| TEST-SIM-02 | 多订阅者中一个失败 | 其他订阅者按策略执行，规则状态不回滚 |
| TEST-SIM-03 | State Replace 后旧 generation 返回 | 旧结果不调用 apply |
| TEST-SIM-04 | World transition 前后 Actor 重建 | GameState 不依赖 Actor 生命周期 |
| TEST-SIM-05 | 两个推进入口驱动同一会话 | 第二入口被结构性禁止或明确拒绝 |
| TEST-SIM-06 | 多设备冲突输入 | 合并/优先级规则确定且顺序稳定 |
| TEST-SIM-07 | 坐标角点与边界往返转换 | 映射方向正确，误差不超过配置容差 |
| TEST-SIM-08 | Restore 验证失败 | state、generation 和活动会话保持不变 |

## 7. 风险优先级

| 优先级 | 问题 | 建议时机 |
|---|---|---|
| P0 | 单一 Scheduler/Advance owner | 真实 UE 骨架编码前写入结构约束 |
| P0 | Restore 原子替换及 generation | 接入存档/异步任务前 |
| P1 | 多步中途规则失败语义 | 扩展 Host Stub 前补契约 |
| P1 | 多设备输入仲裁 | 接入键盘/手柄前补契约 |
| P1 | World transition 与 Actor 映射重建 | 创建 Subsystem/表现桥时补契约 |
| P1 | 坐标映射 profile | 创建第一个 Actor 表现对象前冻结 |
| P2 | 表现事件订阅者失败/去重 | 接入 UI、动画、音频等多个消费者前 |

## 8. 结论与下一步

1. R3.1/R3.2 的核心方向在大多数场景下具备合理防护：单一逻辑时钟、状态权威与表现分离、generation 门闩、原子 Restore。
2. 当前最重要的风险不是建设万能跨引擎框架，而是补齐五项具体契约：多设备输入仲裁、中途规则失败、表现事件失败策略、坐标 profile、World transition 顺序。
3. 在缺口明确前，不建议开始复杂 UE Actor、输入和表现系统；也不需要创建 Unity/Godot 工程。
4. 下一步先补齐 P0/P1 契约，再将可在引擎无关层验证的故障场景转成 Host Stub 测试。只有涉及 UObject、World、Subsystem、委托等真实行为时才安排 UE 验证。

## 9. 未执行事项

- 未创建或打开 Unreal 工程。
- 未运行 Unreal Editor、UBT、C++ 编译、Automation Test 或打包。
- 未运行真实帧率、物理、坐标、输入设备或图形性能测试。
- 未修改 game 正式规则、Save V4、fixture、资产或现有 Host Stub。
- 本文是基于已提交设计和模拟宿主行为的桌面推演；不证明 UE API、线程时序、GC、World teardown 或委托回调的真实表现。

## 10. 证据与关联文档

- [R3.1｜引擎无关最小 Host Stub](../03-engine-adapter/current-game-adapter-r31-host-stub-v0.1.md)
- [R3.2｜Unreal Engine 5.6 最小宿主适配骨架设计](../03-engine-adapter/current-game-adapter-r32-unreal-host-skeleton-v0.1.md)
- [R3.0｜三引擎宿主适配原型设计](../03-engine-adapter/current-game-adapter-r3-engine-host-design-v0.1.md)
- [R2.7｜CASE-05 Python 独立投影复核](../02-behavior-contracts/current-game-contract-r27-case05-python-v0.1.md)
