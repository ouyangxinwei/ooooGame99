# Unreal Engine 代码参考库

- **用途：** 为未来可能的 Unreal Engine 迁移积累重要模块的实现代码参考，不是当前迁移工程。
- **源码基准：** `e957a057c41c16bbb87a4fc941238cab0d615395`（ooooGame99）。
- **目标语言：** 核心规则优先考虑 C++；需要场景或编辑器编排时再记录 Blueprint 方向。
- **上手难度初判：** 高；这是学习和理解门槛判断，不代表未来迁移工作量。
- **当前原则：** 只写重要模块的代码草案与必要说明；不准备开发环境、不创建完整工程、不编译、不运行、不测试。

统一规则见仓库根目录 [ENGINE-CODE-REFERENCE-GUIDELINES.md](../ENGINE-CODE-REFERENCE-GUIDELINES.md)。

## 参考方向

| 当前 JS 源模块 | Unreal 参考方向 |
|---|---|
| `game/rules/` | 普通 C++ 规则代码，保持与引擎对象解耦 |
| GameState / `state.js` | C++ 数据结构；确有需要时再考虑 USTRUCT |
| `step.js` | 独立逻辑步规则服务，未来再决定与 Tick 的关系 |
| `game/data/` | JSON；必要时再评估 DataAsset / DataTable |
| 输入、渲染、UI、存档 | 先记录关键映射和引擎差异，暂不铺开完整实现 |

后续按重要性选择真实源模块，先理解 JavaScript 的数据结构和行为，再写 C++ / Blueprint 对照草案。未来迁移时按届时 Unreal 版本、项目类型和构建方式重新核对；当前示例不保证可直接运行。
