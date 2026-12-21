# C01｜压力板触发石门 机制研究卡 V0.2

> **研究性质：原创、引擎无关的抽象练习。** 本文不是任何既有游戏的关卡复刻，也不是《沉寂之境》已批准的正式玩法设计或开发任务。

## 0. 状态与元信息

- 机制编号：C01
- 主分类：P03 机关联动
- 关联分类：P01 空间与路径（门改变通路可达性）；P06 时间与时机（本版不含计时，仅预留扩展）
- 文档版本：0.2
- 研究阶段：S1 机制观察与引擎无关规格
- 研究状态：**规格审查完成，待制作人确认**
- 代码成熟度：**L1（引擎无关伪代码）**；没有引擎代码，没有编译或运行证据
- 创建日期：2026-12-21
- 最近更新：2026-12-21
- 关联许愿池：WP-0002
- 关联候选：C01（首批候选机制清单）
- 是否正式游戏设计：否
- 是否创建 Work Order：否

## 1. 研究目标与范围

### 1.1 本次要回答的问题

定义一个最小机关闭环：唯一有效玩家进入压力板区域后，压力板激活并使石门打开；玩家离开后，压力板解除激活并使石门关闭。规则必须能正确处理重复通知、快速进出、对象失效和场景生命周期，且不依赖具体引擎。

### 1.2 本次包含

- 一个压力板触发区域。
- 一扇由压力板控制的石门。
- 单人玩家作为唯一有效触发对象。
- 以“当前区域内有效玩家 ID 集合”作为压力板激活依据；当前版本只允许一个玩家，使用集合是为了去重并保留未来扩展空间，不代表本版支持多对象。
- 压力板状态变化驱动石门目标状态变化。
- 重复进入/离开、快速连续事件、无效对象、过期场景事件和场景退出的规则定义。
- 引擎无关伪代码和可执行前的测试规格。

### 1.3 本次明确不包含

- 箱子、敌人、NPC 或多个玩家触发（留作扩展）。
- 多块压力板、重量阈值、顺序机关、计时器和延迟关闭。
- 石门阻挡检测、挤压/伤害、门口占位和路径寻路。
- 门体动画、音效、粒子、镜头效果和 UI。
- 关卡布局、谜题提示、美术表现和正式章节内容。
- Godot、Unity、Unreal Engine 的工程或代码实现。
- 正式存档持久化、跨场景状态迁移和网络同步。

### 1.4 项目优先级约束

本研究是独立学习资料，不要求第一章加入压力板或石门，也不构成第一章开发需求。研究不得阻塞第一章当前唯一内容制作重点。若将来考虑用于本作，必须另行完成原创设计、现有系统复用分析并获得制作人批准。

## 2. 目标体验

- 玩家观察：能够识别压力板的触发区域，以及石门是否响应。
- 玩家理解：进入区域会压下压力板；离开后压力板复位；门的目标状态由压力板当前状态决定。
- 玩家决策：通过进入/离开区域改变通路状态。
- 成功反馈：压力板呈现激活状态，石门呈现打开状态。
- 失败/异常反馈：本版不设计失败惩罚；无效对象不会触发机关。调试样例应能观察到忽略原因。
- 体验节奏：即时响应、规则单一、适合作为机关事件与状态同步的入门样例。

## 3. 机制对象与职责

| 对象/参与者 | 职责 | 关键属性/状态 | 与其他对象的关系 |
|---|---|---|---|
| 玩家 | 本版唯一有效触发对象 | stable actor ID；是否处于触发区域 | 进入/离开压力板区域 |
| 压力板触发区域 | 接收进入/离开通知 | 区域 ID；当前有效对象 ID 集合 | 将区域占用变化提供给压力板规则 |
| 压力板逻辑 | 根据有效对象集合计算激活状态 | occupant IDs；INACTIVE / ACTIVE | 激活状态变化时通知石门控制逻辑 |
| 石门逻辑 | 响应压力板状态，维护目标开闭状态 | CLOSED / OPEN | 目标状态由压力板 ACTIVE / INACTIVE 决定 |
| 场景/规则协调者 | 管理对象注册、事件顺序和场景退出清理 | 场景生命周期；对象有效性 | 防止残留占用记录导致机关卡死 |

**职责边界：** 触发区域负责报告对象进出，不直接控制石门；压力板规则负责计算激活状态；石门只响应目标状态，不反向修改压力板。

## 4. 通用规则定义

### 4.1 前置条件

1. 压力板、触发区域和石门均已在当前场景注册。
2. 玩家具有稳定且唯一的 actor ID；每个场景实例具有独立 sceneId。
3. 只有登记为有效玩家的对象可以触发本版压力板。
4. Enter/Exit 事件必须携带 sceneId、触发区域 ID 和 actor ID；Invalidated 事件必须携带 sceneId 和 actor ID。
5. 当前场景事件由单一逻辑队列串行处理；事件顺序以队列接收顺序为准。

### 4.2 核心判定

- 有效玩家 ID 集合非空：压力板为 ACTIVE。
- 有效玩家 ID 集合为空：压力板为 INACTIVE。
- 石门目标状态直接映射：ACTIVE → OPEN；INACTIVE → CLOSED。
- 机关状态由当前集合重新计算，不通过“每收到一次事件就切换一次”的 toggle 方式处理。

### 4.3 事件规则

- 首次收到当前场景中有效玩家进入：将 actor ID 加入集合；若集合由空变为非空，压力板激活并请求石门打开。
- 重复收到同一 actor ID 进入：集合保持不变，不重复触发状态变化。
- 收到当前场景中已登记玩家 ID 离开：从集合移除；若集合由非空变为空，压力板解除激活并请求石门关闭。
- 收到未知 actor ID 离开：忽略，不得把其他对象的占用状态清除。
- 收到无效对象进入：忽略。
- 同一状态重复设置：保持幂等，不重复发出状态变化事件。
- 快速进出：由单一逻辑队列按接收顺序串行处理事件，每次重新计算；处理完成后的压力板状态必须与集合内容一致。不同线程不得并发修改占用集合。

### 4.4 成功条件

- 玩家进入后：压力板 ACTIVE，石门目标状态 OPEN。
- 玩家离开且无其他有效对象后：压力板 INACTIVE，石门目标状态 CLOSED。
- 所有重复/异常事件处理后，集合内容、压力板状态和石门目标状态仍一致。

### 4.5 失败条件与恢复

本机制没有解谜失败状态。以下属于输入/生命周期异常：
- 未知对象或无效对象事件：忽略并可记录诊断信息。
- 重复进入/离开：幂等处理。
- 场景卸载：清空本场景的临时占用集合，并按场景销毁策略释放机关对象；重新进入场景时从初始状态重新建立。
- 触发区域或玩家异常销毁：场景协调者必须执行对应 actor ID 的清理，不能留下永久占用记录。所有事件必须携带 sceneId；场景卸载后或 sceneId 不匹配的迟到事件必须忽略，避免旧场景回调污染新场景。

### 4.6 重置规则

- 新场景实例创建时：集合为空，压力板 INACTIVE，石门目标状态 CLOSED。
- 本版不提供锁存开关：玩家离开后门关闭。
- 本版不保存临时重叠对象集合；场景退出后按初始状态重建。若未来需要跨场景保持开门状态，应作为新需求定义持久化世界状态，不得直接把临时 overlap 集合写入存档。

## 5. 输入、输出与反馈

| 类型 | 名称 | 说明 | 可观察方式 |
|---|---|---|---|
| 输入 | ActorEntered(sceneId, areaId, actorId) | 对象进入触发区域 | 事件日志/测试调用 |
| 输入 | ActorExited(sceneId, areaId, actorId) | 对象离开触发区域 | 事件日志/测试调用 |
| 输入 | ActorInvalidated(sceneId, actorId) | 玩家销毁或离开场景 | 生命周期通知 |
| 输入 | SceneUnloaded(sceneId) | 当前场景卸载 | 场景生命周期事件 |
| 输出/事件 | PressurePlateActivated | 集合由空变为非空 | 压力板状态变更 |
| 输出/事件 | PressurePlateDeactivated | 集合由非空变为空 | 压力板状态变更 |
| 输出/事件 | GateTargetChanged(OPEN/CLOSED) | 石门目标状态变化 | 门逻辑状态/测试断言 |
| 反馈 | PlateVisualState | 压力板表现状态 | 本次只定义状态，不实现视觉 |
| 反馈 | GateVisualState | 石门表现状态 | 本次只定义状态，不实现动画 |
| 诊断 | TriggerEventIgnored(reason) | 无效或重复事件被忽略/幂等处理 | 测试记录或调试日志 |

## 6. 状态模型

### 6.0 状态转换表（含无效事件）

| 当前状态 | 输入/条件 | 下一状态 | 动作 |
|---|---|---|---|
| INACTIVE | 当前场景有效玩家 Enter 目标区域 | ACTIVE | 记录玩家 ID；发出激活与开门目标事件 |
| ACTIVE | 已登记玩家 Exit 目标区域 | INACTIVE | 移除玩家 ID；发出解除激活与关门目标事件 |
| INACTIVE | 未知玩家 Exit / 重复 Exit | INACTIVE | 忽略；不发状态变更事件 |
| ACTIVE | 重复 Enter 同一玩家 ID | ACTIVE | 集合保持不变；不发状态变更事件 |
| 任意 | 非玩家 Enter、错误 areaId | 原状态 | 忽略；不改变集合 |
| 任意 | sceneId 不匹配或场景事件入口已关闭 | 原状态 | 忽略迟到事件 |
| ACTIVE | 当前玩家 ActorInvalidated | INACTIVE | 清理玩家 ID；按状态变化规则关闭门 |
| 任意 | 当前 sceneId 的 SceneUnloaded | 场景对象销毁 | 先关闭事件入口，再清空临时集合并释放对象 |

状态表中的无效输入必须单独测试；不能只验证状态图中的两条有效转换。

### 6.1 压力板状态

| 状态 | 进入条件 | 离开条件 | 说明 |
|---|---|---|---|
| INACTIVE | 有效玩家 ID 集合为空 | 首个有效玩家进入 | 初始状态 |
| ACTIVE | 有效玩家 ID 集合非空 | 当前玩家离开或失效 | 本版最多一个有效玩家，只关心集合是否为空 |

### 6.2 石门逻辑目标状态

| 状态 | 进入条件 | 离开条件 | 说明 |
|---|---|---|---|
| CLOSED | 压力板 INACTIVE | 压力板变为 ACTIVE | 初始目标状态 |
| OPEN | 压力板 ACTIVE | 压力板变为 INACTIVE | 仅表示逻辑目标，不代表动画已完成 |

### 6.3 状态转换

```mermaid
stateDiagram-v2
    [*] --> INACTIVE
    INACTIVE --> ACTIVE: 有效占用集合从 0 变为 1+
    ACTIVE --> INACTIVE: 有效占用集合从 1+ 变为 0
```

石门目标状态始终由压力板状态映射：

```text
Plate.INACTIVE => GateTarget.CLOSED
Plate.ACTIVE   => GateTarget.OPEN
```

### 6.4 一致性不变量

1. `plate.active == (occupantIds.size > 0)`。
2. `gate.target == (plate.active ? OPEN : CLOSED)`。
3. occupantIds 中每个 ID 都必须对应一个当前有效且处于该触发区域的对象。
4. 同一 actor ID 在集合中最多出现一次。
5. 忽略无效事件后，不得改变以上不变量。
6. 视觉动画可以滞后于逻辑目标状态，但不能反向决定逻辑状态。

### 6.5 异常状态与恢复

- 重复进入：集合去重；不重复激活。
- 事件串行：同一场景的 Enter、Exit、Invalidated 事件必须在同一逻辑队列中按接收顺序处理，不允许并发修改集合。
- 场景隔离：只有 sceneActive 为 true 且事件 sceneId 等于 activeSceneId 时才接受区域事件；场景卸载后先关闭事件入口，再清理集合。
- 重复离开：第二次离开是未知 ID，忽略。
- 玩家失效/销毁：清理其 ID；若集合变空，正常解除激活。
- 场景卸载：清空临时集合；新场景实例按初始状态创建。
- 存档保存与恢复：本版不覆盖；临时占用集合不持久化。未来若加入永久机关状态，另行定义 schema 和恢复顺序。
- 输入中断/快速连续操作：逐条处理事件并以集合为准，不使用计数器累加作为唯一事实来源。

## 7. 规则流程与引擎无关伪代码

以下为 **L1 伪代码，不是任何引擎可直接运行的代码**。

```text
state:
  activeSceneId = current scene ID
  sceneActive = true
  occupantIds = empty set
  plateActive = false
  gateTarget = CLOSED

acceptEvent(sceneId):
  return sceneActive and sceneId == activeSceneId

onActorEntered(sceneId, areaId, actorId):
  if not acceptEvent(sceneId):
    return
  if areaId != pressurePlateAreaId:
    return

  if actorId is not a valid player:
    return

  wasActive = (occupantIds is not empty)
  occupantIds.add(actorId)       // Set add is idempotent
  isActive = (occupantIds is not empty)

  if wasActive != isActive:
    plateActive = isActive
    gateTarget = OPEN if isActive else CLOSED
    emit corresponding plate and gate state-change events

onActorExited(sceneId, areaId, actorId):
  if not acceptEvent(sceneId):
    return
  if areaId != pressurePlateAreaId:
    return

  wasActive = (occupantIds is not empty)
  if actorId not in occupantIds:
    return

  occupantIds.remove(actorId)
  isActive = (occupantIds is not empty)

  if wasActive != isActive:
    plateActive = isActive
    gateTarget = OPEN if isActive else CLOSED
    emit corresponding plate and gate state-change events

onActorInvalidated(sceneId, actorId):
  if not acceptEvent(sceneId):
    return
  if actorId not in occupantIds:
    return
  wasActive = (occupantIds is not empty)
  occupantIds.remove(actorId)
  isActive = (occupantIds is not empty)
  if wasActive != isActive:
    plateActive = isActive
    gateTarget = OPEN if isActive else CLOSED
    emit corresponding plate and gate state-change events

onSceneUnloaded(sceneId):
  if sceneId != activeSceneId:
    return
  sceneActive = false       // close event gate before cleanup
  clear scene-local occupantIds
  plateActive = false
  gateTarget = CLOSED
  destroy scene-local plate and gate state
```

**实现提示（不绑定引擎）：** 应以集合而不是整数计数作为占用事实来源。计数器方案容易因重复 Enter/Exit、对象销毁或事件丢失出现负数、残留计数。实际引擎适配时，仍须验证其碰撞回调是否可能重复、漏发或在销毁时不成对出现。

## 8. 测试案例

以下均为待执行测试规格，不代表已经在任何引擎中运行。每项测试应独立执行并记录结果；T11 为序列/不变量测试，不替代其余单项异常测试。

| ID | 类型 | 初始条件 | 操作/输入 | 预期状态与反馈 | 结果/证据 |
|---|---|---|---|---|---|
| T01 | 正常进入 | 当前场景有效；集合空；板 INACTIVE；门 CLOSED | 当前玩家进入目标区域 | 集合含玩家；板 ACTIVE；门目标 OPEN；状态变更事件各发出一次 | 待执行 |
| T02 | 正常离开 | 玩家在集合内；板 ACTIVE；门 OPEN | 玩家离开目标区域 | 集合空；板 INACTIVE；门目标 CLOSED；状态变更事件各发出一次 | 待执行 |
| T03 | 重复进入 | 玩家已在集合内 | 再次收到同 ID Enter | 集合仍只有一个 ID；状态不变；不重复发状态变更事件 | 待执行 |
| T04 | 重复离开 | 玩家已离开；集合空 | 再次收到同 ID Exit | 忽略；状态保持 INACTIVE/CLOSED；不发状态变更事件 | 待执行 |
| T05 | 无效对象进入 | 集合空 | 非玩家对象进入目标区域 | 忽略；集合空；门保持 CLOSED | 待执行 |
| T06 | 未知对象离开 | 玩家仍在集合内 | 收到其他 actorId 的 Exit | 忽略；玩家仍占用；板 ACTIVE、门 OPEN | 待执行 |
| T07 | 快速进出 | 集合空 | 按顺序 Enter 后立即 Exit | 按顺序产生 ACTIVE/OPEN 再 INACTIVE/CLOSED；最终集合空 | 待执行 |
| T08 | 玩家失效清理 | 玩家在集合内；板 ACTIVE | 收到当前场景的 ActorInvalidated | 移除玩家 ID；板 INACTIVE；门 CLOSED | 待执行 |
| T09 | 区域隔离 | 玩家在目标区域内 | 分别收到其他 areaId 的 Enter、Exit | 均不影响本压力板集合与门状态 | 待执行 |
| T10 | 场景卸载 | 玩家在集合内 | 收到当前 sceneId 的 SceneUnloaded | 先关闭该场景事件入口，再清空集合并释放对象 | 待执行 |
| T11 | 状态不变量序列 | 新场景初始状态 | 执行 Enter → Exit → Enter → Exit；每步后断言 | 每一步均满足集合、板状态、门目标状态三项不变量 | 待执行 |
| T12 | 非玩家对象边界 | 当前版本只允许唯一玩家 ID | 尝试注册箱子/NPC 等非玩家对象 | 非玩家对象被忽略；集合中仍只有玩家 ID | 待执行 |
| T13 | 未知对象失效通知 | 玩家在集合内 | 收到不在集合中的 actorId 的 ActorInvalidated | 忽略；不得清除玩家 ID；门保持 OPEN | 待执行 |
| T14 | 过期场景事件 | 场景 A 已卸载，场景 B 已激活 | 将 A 的迟到 Enter/Exit/Invalidated 事件发送到当前处理器 | 因 sceneId 不匹配而忽略；B 的状态完全不变 | 待执行 |
| T15 | 退出后重新进入 | 玩家当前不在集合内 | Enter → Exit → 再次 Enter | 最终集合含玩家；板 ACTIVE；门 OPEN；每次状态转换只发一次事件 | 待执行 |
| T16 | 状态事件幂等 | 初始 INACTIVE/CLOSED | 重复 Enter，再重复 Exit | 只在 INACTIVE→ACTIVE 和 ACTIVE→INACTIVE 时各发一次对应状态变更事件 | 待执行 |
| T17 | 场景初始化 | 新场景实例创建 | 初始化压力板与石门；随后检查状态 | 集合空、板 INACTIVE、门目标 CLOSED；初始同步不产生虚假重复变更事件 | 待执行 |
| T18 | 事件顺序与串行处理 | 当前场景有效；集合空 | 向同一逻辑队列按 Enter、Exit 顺序投递，不允许并发写集合 | 处理顺序与投递顺序一致；最终集合空、板 INACTIVE、门 CLOSED | 待执行 |

### 8.1 测试覆盖与通过标准

- **状态覆盖：** 必须访问 INACTIVE、ACTIVE 两种压力板状态及 CLOSED、OPEN 两种门目标状态。
- **有效转换覆盖：** 至少覆盖 INACTIVE→ACTIVE、ACTIVE→INACTIVE 两条有效转换。
- **无效事件覆盖：** 对重复 Exit、未知 actorId、非玩家对象、错误 areaId、过期 sceneId 等无效输入分别执行独立测试，避免一个失败掩盖另一个。
- **不变量检查：** 每个事件处理完成后均检查状态与集合一致，以及门目标与压力板状态映射一致。
- **副作用检查：** 无状态转换时不得重复发出状态变更事件；发生转换时对应事件恰好发出一次。
- **场景隔离：** 旧场景事件不得修改新场景状态；场景卸载后旧场景事件入口必须关闭。
- **顺序要求：** 当前规格假设单一逻辑队列串行处理事件；不定义多线程并发修改集合的行为。

**通过判定：** 所有适用测试均执行通过，未执行项不得标记通过；若某项因实现层限制无法测试，应记录限制、替代验证方式和残余风险。本卡当前仅定义测试规格，尚无执行结果。
## 9. 引擎实现对照（尚未启动）

本节保留为空白状态，避免把推测写成已验证的引擎结论。

### Godot
- 引擎版本 / 项目模板：未选定
- 节点与场景结构：待 S2 单独设计
- 脚本语言与职责：待定
- Area/Signal/状态实现：待研究
- 运行与复现步骤：未执行
- 验证等级与证据：无；当前没有 Godot 工程
- 常见问题及排查：待实际验证后记录

### Unity
- 引擎版本 / 项目模板：未选定
- GameObject 与 Component 结构：待 S2 单独设计
- C# 脚本与职责：待定
- Trigger/Event/状态实现：待研究
- 运行与复现步骤：未执行
- 验证等级与证据：无；当前没有 Unity 工程
- 常见问题及排查：待实际验证后记录

### Unreal Engine
- 引擎版本 / 项目模板：未选定
- Actor 与 Component 结构：待 S2 单独设计
- Blueprint/C++ 职责：待定
- Overlap/Event/状态实现：待研究
- 运行与复现步骤：未执行
- 验证等级与证据：无；当前没有 Unreal 工程
- 常见问题及排查：待实际验证后记录

### 跨引擎差异（待验证）
- 规则层保持一致的部分：有效对象集合、空/非空判定、状态映射、幂等要求和测试不变量。
- 必须按引擎重写的部分：碰撞/区域回调、对象生命周期、事件订阅和场景卸载处理。
- 物理、生命周期、事件或存档差异：需在各引擎准确版本中实际验证。
- 不应强行抽象的部分：引擎自身节点/组件生命周期、碰撞过滤配置和动画驱动方式。

## 10. 资料来源与原创性检查

- 可观察事实：本卡不记录任何特定第三方作品的专属关卡或谜题内容。
- 研究者分析/推断：以有效对象 ID 集合表达区域占用，可使重复事件具备幂等处理能力；此为本次规则设计选择，后续仍需测试验证。
- 原创项目独立提出的方案：单玩家触发、压力板状态由集合空/非空决定、石门目标状态直接映射、场景退出清理。
- 公开资料来源：本卡为独立抽象练习，未依赖第三方作品攻略、截图、地图或代码。测试设计参考 ISTQB CTFL v4.0.1 的状态转换测试原则，采用状态覆盖、有效转换覆盖及无效转换尝试；该参考只用于测试方法，不涉及游戏内容。参见 [ISTQB CTFL Syllabus v4.0.1](https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf)。
- 是否含第三方专属表达：否。
- 是否完成原创性隔离审查：已按本仓库第三方作品研究与原创项目隔离规范进行文档级自检；不构成法律意见。
- 待核验的许可/来源事项：无第三方素材或代码纳入。

## 11. 结论与后续决定

### 当前结论

C01 已完成一次规格审查与测试补强。关键设计选择是：**压力板状态由唯一有效玩家的占用集合决定，石门目标状态由压力板状态映射；不使用 toggle，也不把计数器作为唯一事实来源。事件按单一逻辑队列串行处理，并通过 sceneId 隔离场景生命周期。**

### 本轮审查发现并处理的问题

1. 原稿提到多个有效对象，但范围实际限定单玩家；V0.2 统一为单玩家，集合结构只保留未来扩展能力。
2. 原稿未明确旧场景迟到事件可能污染新场景；V0.2 为事件增加 sceneId，并规定卸载时先关闭事件入口。
3. 原稿未明确事件并发处理方式；V0.2 规定同一机关使用单一逻辑队列串行处理。
4. 原 12 项测试未明确无效状态迁移的独立覆盖、状态事件精确次数和场景重新加载隔离；V0.2 扩充为 18 项并增加通过标准。

### 尚未解决的问题

1. 若门正在开启动画时压力板再次解除，表现层如何取消/反向播放动画（属于引擎样例阶段）。
2. 门关闭前是否需要检查门口阻挡（本版排除，若加入须增加明确规则和测试）。
3. 若将来需要跨场景保持开门状态，应定义持久化世界状态与临时占用状态的区别。
4. 各引擎如何保证碰撞回调转入单一逻辑队列、如何在场景卸载时注销回调，须在 S2 实际验证。

### 后续决定

- 是否建议进入引擎样例：**暂不建议自动进入；待 S1 规格审查通过并由制作人单独批准 S2。**
- 是否建议转化为本作原创设计：**否；当前仅为通用学习案例。**
- 制作人决定与日期：本次仅确认推进 S1 规格研究；尚未批准正式游戏设计或引擎开发。
- 下一步：由制作人确认 V0.2 的范围、规则与测试标准；确认后再选是否进入 S2。

## 12. 变更记录

| 日期 | 版本 | 变更内容 | 依据 |
|---|---|---|---|
| 2026-12-21 | 0.1 | 建立 C01 引擎无关机制规格初稿 | S1 研究推进决定 |
| 2026-12-21 | 0.2 | 完成规格审查；统一单玩家范围，增加 sceneId 生命周期隔离、串行事件规则、状态转换表及 18 项测试通过标准 | C01 规格审查与测试补强 |
