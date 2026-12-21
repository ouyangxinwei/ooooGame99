# C01｜可执行参考模型与 S2 验证准备 V0.1

- 日期：2026-12-21
- 关联：WP-0002、C01 机制研究卡 V0.2
- 状态：**引擎无关参考模型已实现；Node.js v22.16.0 与 v26.15.0 下 18 项测试均通过；首个 Unreal Engine 5.6 Blueprint 适配样例已进入计划阶段**
- 研究成熟度：参考模型为已运行的独立验证样例；C01 机制卡本身仍标记 L1，不将参考模型结果冒充引擎验证。
- 性质：学习研究工具，不属于《沉寂之境》正式游戏代码，不创建 Work Order，不修改第一章制作范围。

## 1. 本阶段决定

在未确定本作正式游戏引擎的前提下，先建立一个使用 JavaScript ES Modules 与 Node 内置测试运行器的引擎无关参考模型。它将 C01 规则转换为可执行状态处理逻辑，验证状态不变量、幂等性、无效事件和场景隔离。

该参考模型不是正式引擎选择，也不是三引擎样例；不引入 npm 第三方依赖，不修改项目 `package.json`、`game/`、`tests/` 或部署配置。

## 2. 文件

- [参考状态模型](reference-model/c01-reference-model.mjs)：最小参考状态模型。
- [18 项自动化测试](reference-model/c01-reference-model.test.mjs)：与 C01 T01–T18 对应的 Node 内置测试。
- [Node.js 26 基线复测与规格一致性检查](C01-node26-baseline-and-spec-conformance-check-v0.1.md)：实际版本、测试结果与规格核对记录。
- [C01 Unreal Engine 5.6 Blueprint 适配样例计划](C01-unreal-56-blueprint-adapter-sample-plan-v0.1.md)：第一个引擎适配样例的范围与验证门槛。

## 3. 参考模型职责

- 维护玩家 actor ID 集合，压力板状态由集合是否为空推导。
- 石门目标状态只由压力板状态映射。
- Enter、Exit、Invalidated、Scene Unloaded 通过同步 dispatch 入口顺序处理。
- 拒绝非玩家对象、错误 areaId、未知 actor ID 和过期 sceneId。
- 状态变更事件只在实际状态转换时发出。
- 暴露状态快照、状态事件记录和诊断原因，供测试断言。

## 4. 验证结果

| 项目 | 结果 |
|---|---|
| T01–T18 | **18/18 通过** |
| Node.js v22.16.0 | 18 pass、0 fail |
| Node.js v26.15.0 | **18 pass、0 fail** |
| Node 26 Actions Run | [#1 success](https://github.com/ouyangxinwei/ooooGame99/actions/runs/50726368971) |
| 第三方依赖 | 无 |
| 规格一致性检查 | 已完成；T09/T10/T14 覆盖已补强 |
| Godot / Unity / Unreal 工程验证 | 尚未执行 |
| 真实碰撞回调与场景验证 | 尚未执行 |
| 人工操作/试玩 | 尚未执行 |

Node.js 26 实测使用 GitHub Actions 的 Node.js v26.15.0，执行 `node --test c01-reference-model.test.mjs`，结果为 18 tests、18 pass、0 fail。完整记录见 [Node.js 26 基线验证报告](C01-node26-baseline-and-spec-conformance-check-v0.1.md)。

本次结果证明参考模型在两个 Node.js 版本下通过现有测试断言，不证明任何游戏引擎中的碰撞、场景生命周期、动画或物理行为正确。T18 仅验证同步 dispatch 调用顺序，不代表真实异步队列或并发调度验证。

## 5. 范围限制

- 只验证一个玩家、一个触发区域和一个石门的逻辑闭环。
- dispatch 是同步串行入口；没有实现多线程事件队列或引擎回调调度器。
- 不实现真实碰撞、动画、音效、UI、门口阻挡、存档或跨场景持久化。
- 不把样例复制进正式游戏目录；未来引擎适配必须单独评估与批准。

## 6. 下一步

首个引擎适配样例拟使用 **Unreal Engine 5.6 + Blueprint**，继续实现 C01「压力板触发石门」的最小闭环。当前只完成样例计划，尚未创建引擎工程或适配代码。具体对象职责、Blueprint 结构候选、测试矩阵与 L3/L4 准入标准见 [适配样例计划](C01-unreal-56-blueprint-adapter-sample-plan-v0.1.md)。

该样例是研究路线的单引擎试验，不等于本作正式引擎选型；不创建 Work Order，不修改正式 Design，不启动第一章机关开发。
