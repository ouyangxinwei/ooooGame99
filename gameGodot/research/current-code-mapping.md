# Godot 当前代码映射

源码基准：`e957a057c41c16bbb87a4fc941238cab0d615395`。本表是初步映射，后续按实际文件逐项核实。

| 当前模块 | 迁移方式 | 预估难度 |
|---|---|---|
| 纯规则 `game/rules/` | GDScript 普通类/RefCounted | 中低 |
| GameState 八个分区 | Dictionary 或类型化数据对象 | 中低 |
| 固定步进 `step.js` | 独立规则服务，不能依赖渲染帧率 | 中 |
| 数据 `game/data/` | 先 JSON，稳定后评估 Resource | 中低 |
| 输入 | InputMap + 输入适配器 | 中 |
| Canvas 渲染 | Node2D/CanvasItem 重写 | 高 |
| HTML/CSS UI | Control/Theme 重做 | 中高 |
| JSON 存档 | FileAccess/JSON 适配与迁移 | 中 |

## 首轮迁移切片

| 项目 | 内容 |
|---|---|
| 已选模块 | `game/rules/movement.js` |
| 对应代码 | `code/MovementRules.gd` |
| 实验记录 | `research/first-migration-experiment-001-movement.md` |
| 验收向量 | `prototypes/movement-test-vectors.md` |
| 状态 | L2：已写草案，未导入/运行 |

必须保持：固定逻辑步顺序、输入意图顺序、种子随机可复现、A01–A06 自动模拟、存档字段语义、键盘/触屏/手柄各自行为。第一轮不搬整个 CanvasRenderer，先迁移状态结构和一个纯规则函数。

待验证：Godot 具体版本、Web 导出体积与加载、移动浏览器输入、手柄、存档路径和兼容性。
