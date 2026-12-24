# Unity 代码参考库

- **用途：** 为未来可能的 Unity 迁移积累重要模块的实现代码参考，不是当前迁移工程。
- **源码基准：** `e957a057c41c16bbb87a4fc941238cab0d615395`（ooooGame99）。
- **目标语言：** C#。
- **上手难度初判：** 中；这是学习和理解门槛判断，不代表未来迁移工作量。
- **当前原则：** 只写重要模块的代码草案与必要说明；不准备开发环境、不创建完整工程、不编译、不运行、不测试。

统一规则见仓库根目录 [ENGINE-CODE-REFERENCE-GUIDELINES.md](../ENGINE-CODE-REFERENCE-GUIDELINES.md)。

## 参考方向

| 当前 JS 源模块 | Unity 参考方向 |
|---|---|
| `game/rules/` | 普通 C# 规则类，尽量不依赖 MonoBehaviour |
| GameState / `state.js` | C# 类型化状态数据对象 |
| `step.js` | 与渲染帧率分离的固定逻辑步服务 |
| `game/data/` | JSON；必要时再考虑 ScriptableObject |
| 输入、渲染、UI、存档 | 先记录关键映射和引擎差异，暂不铺开完整实现 |

后续按重要性选择真实源模块，先理解 JavaScript 的数据结构和行为，再写 C# 对照草案。未来迁移时按届时 Unity 版本重新核对 API、生命周期和项目架构；当前示例不保证可直接运行。
