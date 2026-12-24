# 解谜机制研究（与引擎迁移分开管理）

- **事项编号：** 12
- **当前状态：** 已完成（本轮研究资料与职责边界整理）
- **范围调整日期：** 2026-12-24

## 1. 本事项现在负责什么

本事项只负责《沉寂之境》解谜机制本身的抽象研究，例如机关规则、状态变化、玩家反馈、边界条件和测试案例。

本事项不再承担 Godot、Unity、Unreal Engine 三套游戏迁移项目的统一管理，也不再扩展为通用的三引擎入门或泛化技术比较。

## 2. 已有研究成果

- [C01 机制研究卡 V0.2](../../../production/06-engineering/puzzle-study/mechanisms/C01-pressure-plate-stone-gate-study-card-v0.2.md)：压力板触发石门的引擎无关规则规格。
- [C01 可执行参考模型](../../../production/06-engineering/puzzle-study/C01-executable-reference-harness-v0.1.md)：Node.js 参考模型及测试证据。
- [解谜机制研究资料库](../../../production/06-engineering/puzzle-study/README.md)：机制分类、模板和案例索引。

## 3. 引擎迁移研究的新位置

以当前 `ooooGame99/game/` 真实代码为基础的假设迁移，统一放在仓库根目录三个独立项目中：

- [gameGodot](../../../gameGodot/README.md)
- [gameUnity](../../../gameUnity/README.md)
- [gameUnrealEngine](../../../gameUnrealEngine/README.md)

三个项目分别研究当前游戏模块如何映射、如何编写目标语言代码、伪代码/原型、环境要求、可行性验证和工作量。它们使用同一源代码基准和同一功能范围，便于比较。

## 4. 资料边界

- 本事项中的机制规格和引擎无关参考模型继续保留，不因迁移研究拆分而删除。
- 既有跨引擎规划文档和早期 Unreal Blueprint 适配计划保留作历史记录；其三引擎机制样例规划不再作为当前迁移项目的执行入口。
- 不在本事项中新增泛化的引擎入门教程。
- 某个具体机关机制若需要在目标引擎验证，其代码与验证记录归入对应的 `gameGodot/`、`gameUnity/` 或 `gameUnrealEngine/`，并链接回机制规格。
- 本事项不自动批准把研究机制加入正式游戏，也不改变第一章当前制作优先级。

## 5. 完成状态边界

本轮完成的是研究资料归整、职责边界明确和迁移项目拆分。Node.js 参考模型通过测试，不等于任何目标引擎的碰撞、场景行为、UI 或存档已验证。目标引擎代码必须按各迁移目录的成熟度分别记录。
