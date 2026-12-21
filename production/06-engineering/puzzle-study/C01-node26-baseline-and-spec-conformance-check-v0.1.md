# C01｜Node.js 26 基线复测与规格一致性检查 V0.1

- 日期：2026-12-21
- 关联：WP-0002、C01 机制研究卡 V0.2、C01 可执行参考模型与 S2 验证准备 V0.1
- 状态：**Node.js 26 基线验证正式通过；18/18 测试通过；规格一致性检查已完成**
- 性质：研究验证记录，不属于正式游戏代码、Work Order 或第一章玩法开发。

## 1. 目的

在进入游戏引擎适配之前，完成两个彼此独立的检查：

1. 使用 Node.js 26 运行 C01 引擎无关参考模型的 18 项自动化测试。
2. 对照 C01 V0.2 的规则、状态转换表和 T01–T18，检查参考模型及测试是否覆盖规格。

## 2. 固定输入与范围

- 规格基准：`mechanisms/C01-pressure-plate-stone-gate-study-card-v0.2.md`
- 参考实现：`reference-model/c01-reference-model.mjs`
- 自动化测试：`reference-model/c01-reference-model.test.mjs`
- 目标运行时：Node.js 26。
- 不新增 npm 依赖，不修改项目级 `package.json`，不修改现有部署工作流。

## 3. Node.js 26 实测结果

通过独立 GitHub Actions 工作流执行，结果如下：

| 项目 | 实测结果 |
|---|---|
| Workflow | C01 Reference Model - Node 26 |
| Run | #1 |
| Run ID | 50726368971 |
| Commit | `0ac1d19cea1e22f0ab94683a3bac41f0d528318b` |
| Node.js | **v26.15.0** |
| 测试命令 | `node --test c01-reference-model.test.mjs` |
| 测试总数 | 18 |
| 通过 | **18** |
| 失败 | **0** |
| 跳过 / 取消 | 0 / 0 |
| Workflow conclusion | **success** |

运行证据：[GitHub Actions Run #1](https://github.com/ouyangxinwei/ooooGame99/actions/runs/50726368971)。

因此，C01 引擎无关参考模型在 Node.js v22.16.0 和 Node.js v26.15.0 下均通过当前 18 项测试。Node.js 基线验证正式完成。

## 4. 规格一致性审查

已按 C01 V0.2 检查以下规则与测试：

- 单人玩家是唯一有效触发对象；箱子、NPC 等非玩家对象不激活压力板。
- 通过 actor ID 集合去重；重复 Enter 不产生重复状态转换。
- 只有已登记 actor ID 的 Exit 才能移除占用；未知 Exit 不影响当前占用。
- 压力板状态严格等于有效占用集合是否为空。
- 石门目标状态严格映射为压力板状态，不使用 toggle。
- 只有实际状态转换才发出对应状态事件，且每次恰好一次。
- 错误 areaId 的 Enter/Exit 不影响目标机关。
- 当前场景的 ActorInvalidated 可清理有效占用；未知对象失效通知不影响当前玩家。
- Scene Unloaded 先关闭旧场景事件入口，再清理临时占用状态。
- 旧 sceneId 的迟到事件不能修改当前场景状态。
- 新场景初始状态为空、未激活、门目标关闭，且不产生虚假状态事件。
- 事件按单一逻辑入口的调用顺序串行处理；不把同步 dispatch 测试夸大为引擎异步队列验证。
- T01–T18 的测试场景、操作和断言与规格相对应。

补强记录：T09 分别检查错误区域 Enter/Exit；T10 在卸载后发送迟到 Enter；T14 分别检查旧场景 Enter、Exit、Invalidated。补强不改变 C01 机制规则。

## 5. 验证边界

本次通过证明的是引擎无关参考模型在 Node.js 26 下通过 18 项自动化测试，不证明：

- Unreal Engine、Unity 或 Godot 中的实现已经编译或运行；
- 真实物理碰撞、Overlap 回调、动画、门体阻挡或场景生命周期正确；
- T18 之外的异步队列、并发或引擎调度行为已得到验证。

C01 机制研究卡成熟度仍按其自身证据标记；Node.js 测试通过不能替代引擎 L3/L4 验证。

## 6. 独立 GitHub Actions 工作流

工作流文件：`.github/workflows/c01-reference-model-node26.yml`。

- Node 版本从根目录 `package.json` 的 `engines.node` 读取。
- 仅运行 C01 参考模型目录下的 Node 内置测试。
- 权限仅为 `contents: read`。
- 不安装第三方依赖，不运行正式游戏测试，不上传部署产物，不调用 Pages 部署 action。

## 7. 下一阶段

首个引擎适配研究样例规划为 **Unreal Engine 5.6 + Blueprint + C01 压力板触发石门**。具体范围、架构候选、验证门槛见 [C01 Unreal Engine 5.6 Blueprint 适配样例计划](C01-unreal-56-blueprint-adapter-sample-plan-v0.1.md)。

该方向仅是第一个研究适配样例，不代表本作正式引擎选型。尚未创建 Unreal 工程或引擎代码；不创建 Work Order，不修改正式 Design，不启动第一章机关开发。
