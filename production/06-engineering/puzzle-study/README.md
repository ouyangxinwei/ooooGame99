# 解谜机制研究资料库

- 状态：**S0 已完成；C01 V0.2 规格已确认；引擎无关参考模型在 Node.js v22.16.0 与 v26.15.0 下均 18/18 通过；2026-12-24 起三引擎整体迁移研究转入仓库根目录独立项目**
- 所属主题：[解谜机制研究规划 V0.1](../puzzle-mechanics-cross-engine-study-plan-v0.1.md)（2026-12-24 范围调整后仅负责解谜机制规格）
- 关联许愿池：[12-解谜机制研究](../../../wishPoolGame/已完成/12-puzzle-mechanics-cross-engine-study/README.md)
- 整体游戏假设迁移入口：[Godot](../../../gameGodot/README.md) · [Unity](../../../gameUnity/README.md) · [Unreal Engine](../../../gameUnrealEngine/README.md)
- 适用范围：本仓库允许保存的通用机制抽象、原创练习规格和技术学习记录。

## 从这里开始

1. [通用机制目录](mechanism-catalog-v0.1.md)：P01–P10 的分类定义、边界和研究问题。
2. [统一机制研究卡模板](templates/mechanism-study-card-template-v0.1.md)：后续每项机制规格的统一格式。
3. [首批候选机制清单](initial-candidate-mechanisms-v0.1.md)：候选练习、建议顺序和选择理由；不构成开发排期。
4. [C01 压力板触发石门研究卡 V0.2](mechanisms/C01-pressure-plate-stone-gate-study-card-v0.2.md)：首个 S1 引擎无关机制规格，已完成审查并获制作人确认。
5. [C01 可执行参考模型与 S2 验证准备](C01-executable-reference-harness-v0.1.md)：不锁定正式引擎的参考模型、测试结果和后续边界。
6. [Node.js 26 基线复测与规格一致性检查](C01-node26-baseline-and-spec-conformance-check-v0.1.md)：Node.js 26 实测记录与规格核对结论。
7. [C01 Unreal Engine 5.6 Blueprint 适配样例计划](C01-unreal-56-blueprint-adapter-sample-plan-v0.1.md)：第一个引擎适配样例的范围、技术结构候选和验收门槛。
8. [总研究规划](../puzzle-mechanics-cross-engine-study-plan-v0.1.md)：研究目标、跨引擎路线、成熟度和准入规则。

## 使用约定

- 先写清引擎无关的规则，再考虑引擎实现。
- 一项机制一张研究卡；复杂机制可拆分子机制，但应说明关系，避免重复分类。
- 机制目录是分类入口，不等于每个类别已经完成研究。
- 候选清单不是 Work Order，不代表已经批准开发或进入第一章。
- Godot、Unity、Unreal 的样例必须独立维护；正式引擎未确定前，不创建正式游戏工程或多引擎兼容层。
- 代码成熟度统一使用总规划中的 L0–L5 标记，并提供可复现证据。
- 本仓库只保留通用抽象和原创项目自身成果。第三方作品的专属研究资料应放在独立研究资料库；不得复制具体关卡、谜题组合、地图、角色、剧情、文本、截图、音视频、资源数据或反编译代码。

## 当前状态

| 交付项 | 状态 |
|---|---|
| 研究框架与机制分类 | 已建立（S0） |
| 统一研究卡模板 | 已建立（S0） |
| 首批候选机制清单 | 已建立（S0） |
| C01 V0.2 机制规格 | 已获制作人确认（S1）；机制卡成熟度仍为 L1 |
| 引擎无关参考模型 | 已建立 |
| Node.js v22.16.0 测试 | 18/18 通过 |
| Node.js v26.15.0 测试 | **18/18 通过；GitHub Actions Run #1 success** |
| 规格一致性审查 | 已完成；T09/T10/T14 测试覆盖已补强 |
| 早期 Unreal Engine 5.6 Blueprint 适配计划 | 保留为历史记录；不再作为整体迁移入口 |
| Godot / Unity 整体迁移 | 已转入仓库根目录对应独立项目；尚未建立引擎工程 |

C01 参考模型测试通过不等于真实引擎验证通过。旧 Unreal Engine 5.6 Blueprint 适配计划仅作历史留档，不代表本作正式引擎已选定。整体迁移研究以本文末尾的 2026-12-24 范围调整为准，不影响第一章当前唯一内容制作重点。


## 2026-12-24 范围调整

本资料库当前只维护引擎无关的解谜机制研究规格、案例与测试。整体游戏迁移研究已拆分为仓库根目录三个独立项目：[Godot](../../../gameGodot/README.md)、[Unity](../../../gameUnity/README.md)、[Unreal Engine](../../../gameUnrealEngine/README.md)。早期 Unreal Blueprint 计划文件保留作历史记录，不再作为整体迁移工作的入口。具体机制若需目标引擎验证，代码和证据放入对应迁移项目，并从该项目链接回本机制卡。
