# R2.6｜CASE-01 Intent / Movement 与 CASE-02 Area Entry 跨语言复核 V0.1

- 日期：2026-12-24
- 前置：R2.2 行为向量、R2.5 Python CASE-03 / CASE-04 参考模型
- Python 实现：`scripts/cross_engine_reference_model.py`
- Python 单测：`tests/cross-engine/test_reference_model.py`
- 向量生成器：`scripts/generate-cross-engine-vectors.mjs`
- 自动化：`.github/workflows/cross-engine-reference-validator-node26.yml`
- Actions： [R2.6 跨语言专项验证 Run #8](https://github.com/ouyangxinwei/ooooGame99/actions/runs/51497039763)（completed / success）
- 正式游戏规则代码：未修改；生成器仅增加行为向量输入上下文

## 1. 验证范围

R2.6 扩展 Python 独立参考模型至 CASE-01 与 CASE-02。为避免复制完整游戏引擎，本阶段只对稳定、可明确表达的行为投影进行独立重放，并与既有完整向量中的对应字段比较。

## 2. CASE-01：Intent 顺序与移动行为

生成器在 CASE-01 输入中加入可审计的 movement profile：
- 初始角色位置与朝向；
- 移动速度、固定步长和角色碰撞半尺寸；
- 当前区域边界、障碍矩形及 flags；
- 单 Intent 与有序 Intent 序列。

Python 独立实现轴向分离碰撞、边界检查、条件障碍开放、方向归一化、固定步距离及 facing/moving 更新。验证器将计算结果与完整向量 `expected.single.nextState.player` 和 `expected.ordered.nextState.player` 的 x/y/facing/moving 投影比较。

同时对原向量的输入前后状态快照做不变性复核（由单测及向量预期结构检查约束）。该模型只覆盖当前 CASE-01 中的 move Intent，不宣称实现所有 Intent 类型或完整 stepGame。

## 3. CASE-02：区域进入事件

生成器将初始区域 ID 和该区域按数据定义顺序排列的 area_enter event ID 写入 CASE-02 输入。

Python 根据“首次进入区域”契约独立构造：
- 首个事件 `area.entered`；
- 每个首次完成的区域进入事件 `event.completed`；
- `from=not_started`、`to=completed`、`cause=area_entered`；
- 已完成事件状态；
- 第二个逻辑步无重复事件。

与完整向量的事件类型、关键上下文和事件状态投影逐项比较。此模型不模拟所有 onComplete 副作用或其他故事事件类型。

## 4. 自动化验证

Node 26 重新生成五组向量；Python 3.12 独立复核 CASE-01～CASE-04；既有 JavaScript 参考模型继续复核 CASE-03 / CASE-04；manifest、SHA-256 和元数据验证继续执行。上述专项工作流已在 [Actions Run #8](https://github.com/ouyangxinwei/ooooGame99/actions/runs/51497039763) 完成，所有步骤成功。

通过标准是 CASE-01 / CASE-02 的独立计算投影与生成向量对应字段完全一致，且 CASE-03 / CASE-04 既有跨语言验证不回归。

## 5. 限制

- CASE-01 只覆盖当前基线中的移动 Intent 与玩家移动投影。
- CASE-02 只覆盖当前基线中的 area_enter 事件顺序和完成状态投影。
- 尚未独立复现完整 GameState、全部事件副作用或所有 Intent。
- CASE-05 尚未有 Python 独立模型。
- Unreal C++、Unity C#、Godot GDScript 和真实引擎集成均未验证。
- 正式游戏规则代码未修改。
