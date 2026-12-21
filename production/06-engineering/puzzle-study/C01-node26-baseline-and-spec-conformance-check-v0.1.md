# C01｜Node.js 26 基线复测与规格一致性检查 V0.1

- 日期：2026-12-21
- 关联：WP-0002、C01 机制研究卡 V0.2、C01 可执行参考模型与 S2 验证准备 V0.1
- 状态：**独立 Node.js 26 GitHub Actions 工作流已提交；首次运行结果待确认**
- 性质：研究验证记录，不属于正式游戏代码、Work Order 或第一章玩法开发。

## 1. 目的

在进入任何游戏引擎适配之前，完成两个彼此独立的检查：

1. 使用 Node.js 26 重新运行 C01 引擎无关参考模型的 18 项自动化测试，确认其在项目当前 Node.js 基线下可执行。
2. 对照 C01 V0.2 的规则、状态转换表和 T01–T18，检查参考模型及测试是否真实覆盖规格，避免只因测试全部通过就误认为实现与规格完全一致。

## 2. 固定输入与范围

- 规格基准：`mechanisms/C01-pressure-plate-stone-gate-study-card-v0.2.md`
- 参考实现：`reference-model/c01-reference-model.mjs`
- 自动化测试：`reference-model/c01-reference-model.test.mjs`
- 既有验证记录：`C01-executable-reference-harness-v0.1.md`
- 当前已知历史结果：Node.js v22.16.0 下 18/18 通过。
- 本轮目标运行时：Node.js 26（以实际输出的完整版本号为证据）。
- 不新增 npm 依赖，不修改项目级 `package.json`，不修改现有部署工作流。

## 3. Node.js 26 复测步骤

在参考模型目录执行：

```bash
node --version
node --test c01-reference-model.test.mjs
```

通过标准：

- `node --version` 输出为 Node.js 26.x。
- T01–T18 全部执行完成。
- 结果为 18 tests、18 pass、0 fail（或 Node 测试运行器等价的完整通过摘要）。
- 保存实际运行版本与测试摘要；不得把 Node.js 22 的结果改写为 Node.js 26 结果。

如果无法取得 Node.js 26 运行环境，应记录阻塞原因并保持状态为“待验证”，不得以静态兼容性判断代替实测。

## 4. 规格一致性审查清单

逐项对照 C01 V0.2，检查实现与测试：

- [ ] 单人玩家是唯一有效触发对象；箱子、NPC 等非玩家对象不激活压力板。
- [ ] 通过 actor ID 集合去重；重复 Enter 不产生重复状态转换。
- [ ] 只有已登记 actor ID 的 Exit 才能移除占用；未知 Exit 不影响当前占用。
- [ ] 压力板状态严格等于有效占用集合是否为空。
- [ ] 石门目标状态严格映射为压力板状态，不使用 toggle。
- [ ] 只有实际状态转换才发出对应状态事件，且每次恰好一次。
- [ ] 错误 areaId 的 Enter/Exit 不影响目标机关。
- [ ] 当前场景的 ActorInvalidated 可清理有效占用；未知对象失效通知不影响当前玩家。
- [ ] Scene Unloaded 先关闭旧场景事件入口，再清理临时占用状态。
- [ ] 旧 sceneId 的迟到事件不能修改当前场景状态。
- [ ] 新场景初始状态为空、未激活、门目标关闭，且不产生虚假状态事件。
- [ ] 事件按单一逻辑入口的调用顺序串行处理；不把同步 dispatch 测试夸大为引擎异步队列验证。
- [ ] T01–T18 的每个测试均对应其声明的场景、操作和预期结果；测试名称、断言和规格无明显错位。

发现差异时先记录“规格缺口 / 实现缺口 / 测试缺口”，不要静默修改规格或扩大范围。任何规则变化都应先更新 C01 规格，再同步模型和测试。

## 7. 初步审查与复测记录

- 静态对照发现原 T09 只断言了错误 areaId 的 Exit，未同时覆盖规格要求的错误 areaId Enter；原 T14 只发送旧场景 Enter，未覆盖旧场景 Exit 与 Invalidated；原 T10 未在卸载后继续发送事件以断言入口已关闭。
- 已补强同一组 T09、T10、T14 测试，不增加测试编号、不改变 C01 机制规则：T09 现在分别检查错误区域 Enter/Exit；T10 在卸载后发送迟到 Enter；T14 分别发送旧场景 Enter/Exit/Invalidated 并检查三次均被拒绝。
- 补强后的 18 项测试已在 Node.js v22.16.0 下重新运行：18 tests、18 pass、0 fail。
- Node.js 26 基线复测仍待执行。当前执行容器只有 Node.js v22.16.0，且无法连接 nodejs.org 下载 Node.js 26；没有把 v22 结果冒充为 v26。
- 本次静态检查不覆盖真实引擎回调、异步事件队列、物理碰撞或场景生命周期；T18 仅验证同步 dispatch 调用顺序，不是并发/调度器测试。

## 5. 独立 GitHub Actions 验证工作流

工作流文件：`.github/workflows/c01-reference-model-node26.yml`。

- 触发：main 相关路径推送、Pull Request 相关路径变更，或手动 `workflow_dispatch`。
- Node 版本：从根目录 `package.json` 的 `engines.node` 读取，避免重复维护版本号。
- 执行：仅在本参考模型目录运行 `node --test c01-reference-model.test.mjs`。
- 权限：仅 `contents: read`。
- 不执行 npm install、不运行正式游戏测试、不上传部署产物、不调用 Pages 部署 action。
- 工作流已随本方案提交；只有 GitHub Actions 实际完成运行后，才能记录 Node.js 26 版本和测试结果。首次运行状态尚未确认。

## 6. 明确不在本轮范围内

- 不选择 Godot、Unity 或 Unreal Engine 作为正式游戏引擎。
- 不创建任何引擎工程或引擎适配代码。
- 不验证真实碰撞回调、物理行为、场景节点生命周期、动画或浏览器表现。
- 不创建 Work Order，不修改正式 Design，不启动第一章机关开发。
- 不把参考模型的 Node.js 测试通过标记为引擎 L3/L4/L5。

## 7. 后续准入条件

只有在 Node.js 26 复测通过、规格一致性检查完成且差异已处理后，才进入“是否制作单一引擎最小适配样例”的讨论。届时必须由制作人单独确认具体引擎、准确版本、样例范围和验证环境；该确认仅代表研究样例，不等于正式引擎选型。
