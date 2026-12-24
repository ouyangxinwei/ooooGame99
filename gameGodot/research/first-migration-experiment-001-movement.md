# Godot 迁移实验 001：玩家移动规则

- **实验状态：** L2，已写 GDScript 草案；未在 Godot 编辑器导入、解析、运行或测试。
- **源代码基准：** `e957a057c41c16bbb87a4fc941238cab0d615395`（`ooooGame99/main`）。
- **源模块：** `game/rules/movement.js`
- **源测试：** `tests/rules/movement.test.js`
- **目标代码：** [MovementRules.gd](../code/MovementRules.gd)
- **测试向量：** [movement-test-vectors.md](../prototypes/movement-test-vectors.md)

## 选择原因

该模块是纯函数，不持有游戏状态，也不依赖 DOM、Canvas 或引擎生命周期。它覆盖真实规则：方向归一化、固定步长、边界阻挡、矩形障碍碰撞、沿墙滑动、剧情 Flag 解锁障碍和朝向判断。它比迁移整个 step.js、渲染层或 UI 更小，适合先验证 JavaScript 规则能否准确翻译为 GDScript。

## 必须保持的源码行为

1. 移动距离 = speed * stepSeconds，由外部固定逻辑步提供时间，不跟随渲染帧率。
2. 输入向量长度大于 1 时归一化，斜向移动不会更快。
3. X、Y 轴分别做碰撞检测；一个轴被阻挡时，另一个轴仍可移动。
4. 玩家身体按正方形半尺寸计算；越出区域边界即阻挡。
5. 障碍矩形采用严格重叠比较；仅接触边缘不算重叠。
6. 带 openWhenFlag 的障碍，仅当对应 Flag 严格为 true 时不再阻挡。
7. 零方向不移动；朝向按绝对值较大的轴决定，零方向保留上一朝向。

## 本次范围

实现 is_obstacle_open、is_body_blocked、move_body、facing_for。保持纯规则类，不创建 Node、CharacterBody2D 或场景；暂不处理输入采集、动画、摄像机、TileMap 和物理帧回调。代码按 GDScript 4 风格编写，Godot 版本尚未锁定。

## 结果与风险

- 已完成：根据当前 JS 源码编写 GDScript 草案。
- 未完成：Godot 工程创建、脚本解析、运行、自动化测试及 JS 输出逐项比对。
- 风险：浮点数比较、字典字段类型、空障碍列表、Godot 版本语法/API 仍需验证。
- 几何规则自行计算碰撞，不等同于 Godot 物理引擎碰撞回调；这是为了先保持源模块语义。

## 下一步

1. 建立最小无画面测试工程并加载脚本。
2. 将测试向量转为 GDScript 自动化测试或可重复测试场景。
3. 对照 Node.js 原测试输出核对坐标、移动、阻挡和朝向。
4. 通过后再决定是否迁移 state.js 或 step.js 的更大切片。
