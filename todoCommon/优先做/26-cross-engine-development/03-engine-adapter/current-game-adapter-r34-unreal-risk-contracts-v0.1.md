# R3.4｜Unreal 适配五项风险契约补齐 V0.1

- 日期：2026-12-24
- 基线：R3.1 引擎无关 Host Stub、R3.2 Unreal Engine 5.6 宿主骨架设计、R3.3 风险桌面推演
- 目标：把 R3.3 识别的五项设计缺口转成可执行、引擎无关的契约约束
- 工作方式：文档级契约细化与反例推演；本轮不编写/修改 Host Stub，不创建或运行 Unreal 工程
- 结论边界：本文件冻结逻辑语义与宿主责任；UE API 接线、对象生命周期及真实运行表现仍待未来工程验证

## 1. 本轮决策摘要

| 缺口 | R3.4 决策 | 仍保留的边界 |
|---|---|---|
| GAP-01 多设备输入仲裁 | 在宿主边界归一化、聚合；规则层只接收设备无关 Intent | 具体设备 API 与断连通知由引擎适配器实现 |
| GAP-02 规则步中途失败 | 单步原子提交；失败即进入 FAILED，保留最后成功状态，不自动重试 | 具体错误码映射由 RuleSession 实现定义 |
| GAP-03 表现事件失败 | 规则状态先提交；订阅者隔离、best-effort、失败不重试规则步 | 订阅者数量及具体 UI/动画/音频接线由项目决定 |
| GAP-04 坐标映射 profile | 冻结配置字段、转换方向、校准样例和容差检查方法 | 不臆定 XY/XZ、单位比例或脚底锚点数值；须由真实场景/美术规格确认 |
| GAP-05 World transition | 定义暂停、失效旧 generation、解绑旧表现、新 World 重建、显式恢复的事务顺序 | 会话跨 World 保留还是重建必须由产品配置明确选择 |

## 2. GAP-01｜多设备输入仲裁契约

### 2.1 边界与数据

所有设备输入先由 Input Adapter 转换为设备无关的原始输入记录。记录至少包含：

- `action`：规范化动作标识，例如 move、interact、confirm、cancel。
- `kind`：`held` 或 `one-shot`。
- `value`：方向/轴值或动作值；离散轴统一归一化到 -1、0、1。
- `sourceId`：设备来源标识，仅供宿主仲裁和诊断，不进入规则状态。
- `sequence`：宿主单调递增的接收序号；同一采样批次内用它稳定排序。

规则层不得读取设备名称、硬件 ID、按键码或引擎输入对象。

### 2.2 仲裁规则

1. **采样边界**：输入事件先进入宿主缓冲区，在逻辑步开始前形成该步输入快照；该步执行期间到达的事件留待下一步。
2. **方向 held 合并**：同一逻辑步将所有活动来源的离散方向分量求和，并分别 clamp 到 [-1, 1]。相反方向抵消；多个同向来源不会放大速度。
3. **一次性动作去重**：同一逻辑步同一语义动作最多产生一个 Intent。重复来源只保留一个；保留记录按最小 sequence 决定，避免设备枚举顺序影响结果。
4. **Intent 排序**：输出顺序按固定动作优先级表，再按 sequence 稳定排序。优先级表属于契约版本化数据，不允许依赖 map/hash 遍历顺序。
5. **设备断连**：断连时清除此 sourceId 的所有 held 状态；已入队的一次性动作按正常队列语义处理，不伪造释放/交互事件。
6. **生命周期清理**：Pause、Restore、State Replace、World transition、Shutdown 均清空 held 与尚未消费的 one-shot 输入。
7. **输入重复**：操作系统键盘自动重复不得重复生成 one-shot；Adapter 必须依据按下沿/释放沿维护动作状态。

### 2.3 反例推演

- 键盘右 + 手柄左：X 分量相加为 0，不产生水平移动。
- 键盘右 + 手柄右：结果仍为 +1，不产生双倍速度。
- 键盘与手柄同一采样批次均触发 Interact：只输出一个 Interact。
- 手柄断连：其方向 held 立即移除；键盘仍可继续控制。
- 逻辑步执行中收到 Confirm：当前步不可见，下一逻辑步才可能消费。

### 2.4 验收条件

- 相同输入记录集合无论设备枚举顺序如何，归一化结果一致。
- 反向方向抵消，同向方向不叠加增速。
- 同语义 one-shot 每步最多一次。
- 断连和生命周期清理不会留下幽灵 held 输入。
- 规则层输出/输入快照不含 sourceId、硬件码或引擎类型。

## 3. GAP-02｜规则步中途失败语义

### 3.1 单步事务

RuleSession 的一次 StepOnce 必须采用“输入快照 → 计算候选结果 → 成功结果整体提交”的边界：

- 规则计算期间不得部分修改 Host 当前权威 GameState。
- 成功时返回完整的新状态、事件列表及步序信息；Host 校验结果后一次性提交。
- 失败时返回明确错误结果；不得返回可被误认为成功的半成品状态或事件。
- 规则核心若有内部可变缓存，必须保证失败后不会污染下一次显式恢复；优先使用纯函数/候选状态方式。

### 3.2 多步补算中的失败

假设一个引擎帧计划执行 3 步：

- 第 1 步成功：提交第 1 步状态和事件。
- 第 2 步失败：不提交第 2 步任何状态或事件。
- 第 3 步：不执行。
- Host 生命周期转为 `FAILED`，停止接收新输入和后续 Advance。
- 保留第 1 步最后成功的权威状态；不回滚已提交步骤。
- 清理未消费输入并 reset scheduler accumulator，避免恢复时补算旧 backlog。
- 增加 generation，使失败前启动的异步工作失效。
- 记录失败步序号、generation、错误分类和本帧已成功提交步数。

### 3.3 恢复策略

- 不自动重试失败步骤：错误可能来自确定性输入、数据损坏或非纯副作用，盲目重试可能造成重复副作用。
- 只允许显式恢复入口：重新载入已验证检查点、从最后成功状态执行明确的恢复流程，或结束会话。
- 恢复完成前不得将 FAILED 隐式转换为 RUNNING。
- 失败步骤使用的输入不自动重放；如产品未来需要重放，必须由上层显式提交新的、可审计的输入批次。

### 3.4 验收条件

- 失败步骤不改变权威状态，不派发其事件。
- 前序成功步骤保持提交。
- 同帧后续步骤不执行。
- FAILED 状态拒绝 Advance 和新输入。
- 显式恢复前不自动重试、不恢复旧 accumulator 或旧输入。

## 4. GAP-03｜表现事件失败策略

### 4.1 提交顺序

每个逻辑步严格按以下顺序：

1. RuleSession 返回完整成功结果。
2. Host 原子提交权威 GameState 和递增的逻辑步序号。
3. Host 使用提交后的状态更新表现快照。
4. Host 按事件数组顺序派发事件。
5. Host 收集表现层错误诊断；不回滚状态、不再次调用 RuleSession。

### 4.2 订阅者策略

- 采用 **best-effort、按订阅者隔离**：某订阅者失败，不阻止其他订阅者收到同一事件。
- 同一订阅者抛错/返回失败后，Host 记录 subscriberId、eventId、stepIndex 和错误类别，再继续下一个订阅者。
- 同一事件对同一订阅者在本次派发中最多调用一次；失败不自动重试。
- 事件顺序以 RuleSession 返回的数组顺序为准；订阅者顺序使用显式注册序号，不依赖容器遍历顺序。
- 表现事件不是规则命令；表现层不得通过事件回调直接修改 GameState。
- 对必须影响规则结果的内容（例如任务完成、奖励发放），必须在规则步内完成并写入权威状态；不能依赖动画/UI/音频订阅者成功。

### 4.3 失败与诊断

表现失败不使 Host 自动进入规则 FAILED；它记录可观测诊断。若错误意味着 Presentation Bridge 整体不可用，可由上层显式将表现层标记为 DEGRADED 并重建，但规则时钟是否继续由产品策略单独控制。禁止以重新执行规则步作为表现补偿。

### 4.4 验收条件

- 一个订阅者失败时，其他订阅者仍按序收到事件。
- 规则状态和步序号保持已提交值。
- 规则步调用次数不因表现失败增加。
- 失败订阅者不会在同一派发中被自动重试。
- 表现回调无法写入权威状态。

## 5. GAP-04｜坐标映射 profile 契约

### 5.1 冻结配置结构

Unreal Presentation Adapter 必须显式提供一个只读 MappingProfile，至少包含：

| 字段 | 含义 |
|---|---|
| `profileId` / `version` | 映射配置稳定标识和版本 |
| `logicWidth` / `logicHeight` | 当前逻辑画布尺寸；基线为 960×540 |
| `worldPlane` | Unreal 世界映射平面；候选值需由工程选择，不在本文预设 |
| `logicXAxis` / `logicYAxis` | 逻辑轴分别映射到的世界轴及正负方向 |
| `unitsPerLogicUnit` | 世界单位与逻辑单位的比例 |
| `originWorld` | 逻辑原点对应的世界位置 |
| `anchor` | 角色/实体表现锚点，例如中心或脚底；按实体类型配置 |
| `tolerance` | 往返转换允许误差 |
| `boundsPolicy` | 逻辑边界外的投影策略；不得改变规则碰撞结果 |

### 5.2 转换契约

- `LogicToWorld` 和 `WorldToLogic` 必须成对定义，并使用同一个 profile。
- 映射必须可逆到配置容差内；若存在投影维度，逆转换必须明确忽略/验证非映射维度。
- 坐标转换只发生在 Presentation/Editor Adapter 边界；规则移动、碰撞、区域触发仍使用逻辑坐标。
- Actor Transform、物理碰撞结果或摄像机位置不得回写权威逻辑位置。
- profile 变更必须提升版本，并提供可复现的校准样例；禁止静默改变比例、轴向或锚点。

### 5.3 必备校准样例

每个 profile 至少提供以下输入及期望世界投影：

- 左上角 (0, 0)；
- 右上角 (960, 0)；
- 左下角 (0, 540)；
- 右下角 (960, 540)；
- 中心点 (480, 270)；
- 四条逻辑边界；
- 一个实体脚底锚点和一个矩形碰撞盒边界样例。

### 5.4 当前明确未决

本轮不把 2D 平面定为 XY 或 XZ，不假定 1 逻辑单位等于 1 厘米，也不决定世界原点和具体脚底锚点。上述值需要结合真实关卡、美术坐标、相机与碰撞体布局共同确认。R3.4 关闭的是“缺少配置契约”问题，不代表具体 Unreal 映射数值已冻结或验证。

## 6. GAP-05｜World transition 事务顺序

### 6.1 会话策略必须显式配置

World transition 必须指定以下一种策略，禁止由 Subsystem 类型或 Actor 销毁行为隐式决定：

- `PRESERVE_SESSION`：规则会话/GameState 保留；旧 World 表现绑定全部销毁，新 World 重新创建表现投影。
- `REPLACE_SESSION`：旧会话结束，新 World 创建新的初始/已验证恢复状态，使用新 session identity。

### 6.2 统一事务顺序

1. Host 进入 TRANSITIONING，拒绝新输入和新的规则 Advance。
2. 增加 generation，令旧 World 的异步加载和延迟回调失效。
3. 清空 held/one-shot 输入并 reset accumulator。
4. 停止旧 World 的表现事件订阅；解绑输入、World 委托和 Actor 映射。
5. 等待新 World 达到明确的 Ready 条件；不得仅凭旧 World teardown 已开始就假定新 World 可用。
6. 按会话策略保留或替换规则状态。若需要 Restore，必须先完成候选状态解析、迁移和验证，再原子替换。
7. 创建新的 Presentation Bridge；依据稳定逻辑实体 ID 重建 Actor/Component 映射并应用当前权威快照。
8. 检查 Host、World identity 和 generation 一致，清理过期回调。
9. 只有显式 Resume/Start 完成后才进入 RUNNING；不得因新 World 加载完成自动推进规则。

### 6.3 中途失败

- 新 World 未 Ready 或表现映射构建失败：Host 保持 TRANSITIONING/FAILED 的明确状态，不允许双 World 同时驱动一个会话。
- `PRESERVE_SESSION`：规则状态可保留，但不能把旧 World 表现引用带入新 World。
- `REPLACE_SESSION`：候选新状态未验证前，不销毁/覆盖最后有效规则状态。
- 失败恢复必须显式选择重试 World 构建、回到可用 World，或结束会话；不能自动创建第二个 Scheduler。

### 6.4 验收条件

- transition 期间规则 Advance 与输入均被拒绝。
- 旧 generation 回调不能触及新 World。
- 新 World 的表现对象由权威状态重建，不依赖旧 Actor。
- 同一会话始终只有一个 Scheduler/Advance owner。
- 会话保留/替换策略可从配置和日志中识别。

## 7. 五项契约的交互边界

| 组合场景 | 必须满足 |
|---|---|
| World transition + 多设备输入 | transition 开始先清理所有 source held 状态和待消费 one-shot |
| Rule step failure + presentation events | 失败步无事件派发；前序已提交步不回滚 |
| Presentation subscriber failure + 后续逻辑步 | 不重放规则步；是否继续由规则 Host 状态决定，表现层错误单独诊断 |
| Restore + generation | 只在候选状态验证通过后原子替换；成功替换使旧异步结果失效 |
| Coordinate profile + Actor rebuild | 新 Actor 从逻辑快照经同一版本 profile 投影，不继承旧 Actor transform |

## 8. 可转为 Host Stub 的后续测试清单

本文件定义测试预期，但本轮不实现测试：

| 测试 ID | 对应契约 | 关键断言 |
|---|---|---|
| R34-01 | 输入仲裁 | 相反方向抵消、同向不增速、one-shot 去重 |
| R34-02 | 输入采样边界 | 步内到达的输入只在下一步可见 |
| R34-03 | 设备断连 | 断连 source 的 held 状态清除 |
| R34-04 | 单步原子失败 | 失败不提交部分 state/events |
| R34-05 | 多步中途失败 | 前序成功保留、失败步不提交、后续步停止、Host FAILED |
| R34-06 | 表现订阅者隔离 | 一个失败不阻止其他订阅者，规则状态不回滚 |
| R34-07 | 表现不重试 | 订阅者失败不增加 RuleSession 调用次数 |
| R34-08 | World transition | 输入/Advance 暂停、generation 失效、映射重建顺序 |
| R34-09 | 会话策略 | PRESERVE_SESSION 与 REPLACE_SESSION 结果可区分 |
| R34-10 | 坐标 profile | 配置字段完整，角点/中心/边界转换可逆到容差内 |

## 9. 状态与下一阶段门槛

- **R3.4 文档契约补齐：完成。** 五项缺口均已有明确逻辑语义、失败处理和验收条件。
- **R3.4 代码实现：未执行。** 没有修改 Host Stub、参考模型、正式游戏代码或测试。
- **R3.4 自动化测试：未执行。** R34-01～R34-10 是下一阶段候选，不是已通过测试。
- **Unreal 工程验证：未执行。** 未创建 .uproject，未运行 Editor、UBT、C++ 编译、Automation Test 或打包。
- **坐标具体参数：待真实关卡/美术规格确定。**
- **World 会话策略：由具体产品流程选择 PRESERVE_SESSION 或 REPLACE_SESSION，不能在通用契约中代替产品决定。**

建议下一步 R3.5：先把 R34-01～R34-10 中完全引擎无关的场景实现到 Python Host Stub，并与现有 CASE-01～CASE-05 回放并行；World/Actor/委托/坐标实际接线仍保留为未来 Unreal 验证项。

## 10. 关联文档

- [R3.1｜引擎无关最小 Host Stub](../03-engine-adapter/current-game-adapter-r31-host-stub-v0.1.md)
- [R3.2｜Unreal Engine 5.6 最小宿主适配骨架设计](../03-engine-adapter/current-game-adapter-r32-unreal-host-skeleton-v0.1.md)
- [R3.3｜Unreal 适配风险模拟与故障场景推演](../03-engine-adapter/current-game-adapter-r33-unreal-risk-simulation-v0.1.md)
- [R2.7｜CASE-05 Python 独立投影复核](../02-behavior-contracts/current-game-contract-r27-case05-python-v0.1.md)
