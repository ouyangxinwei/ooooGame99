# 0122｜A01 实体与地标局部放大审查图 V0.1

> **已归档（2026-12-22）。** 最终结果见[归档索引](README.md)；游戏规则以 `design/` 为准。文中的状态和“待实施”是当时的记录。

- 日期：2026-12-22
- 状态：Actions 已成功生成两张局部放大 contact sheet 和裁剪坐标 CSV；已进行第一轮视觉检查。
- 关联：0120、0121。
- 目的：将 8 个现有 obstacle 与 8 个背景地标分别放大，避免只在整图缩放视图中判断边界。

## 1. 输出

1. `0122-a01-obstacle-detail-contact-sheet-v0.1.jpg`：8 个现有 obstacle 的局部放大图，红框仅表示当前逻辑 obstacle，不代表真实实体边界。
2. `0122-a01-visual-landmark-contact-sheet-v0.1.jpg`：上左房屋、上中房屋、左中房屋、可见水井、古树广场、木桥、农田、东北出口八个地标的局部图。
3. `0122-a01-detail-crop-coordinate-index-v0.1.csv`：每个局部图的逻辑坐标裁剪范围及对应源图像素范围。

## 2. 已生成证据

- [8 个 obstacle 局部放大图](../assets/0122-a01-obstacle-detail-contact-sheet-v0.1.jpg)
- [8 个背景地标局部放大图](../assets/0122-a01-visual-landmark-contact-sheet-v0.1.jpg)
- [局部裁剪双坐标索引](../assets/0122-a01-detail-crop-coordinate-index-v0.1.csv)
- Actions：[0120 Background Review Run #4](https://github.com/ouyangxinwei/ooooGame99/actions/runs/50946141757)，结果 success。

第一轮高分辨率检查再次确认：house-03/04 与房屋视觉位置不符；well 矩形在可见井体右侧；bridge decor 位于农田区域而实际木桥在下方偏中部；dry-canal-east 横穿作物区；古树 obstacle 需要重新确认树干 footprint。

## 3. 坐标规则

局部图先从 960×540 逻辑投影图裁剪；源图像素范围按已确认的运行时映射反算：
- `sourceX = logicX × 1672 / 960`
- `sourceY = logicY × 941 / 540`

每个面板保留比例缩放，不强行拉伸到固定宽高。CSV 记录裁剪框，便于回到源图原生像素继续测量。

## 4. 重要边界

- 红框仅表示当前碰撞数据。
- 放大图中的可见屋顶、树冠、阴影、围栏、装饰石块不自动成为碰撞体。
- 不从视觉近似直接生成正式 obstacle 或 walkable polygon。
- 本轮不改游戏逻辑、不调整玩家 halfSize、不改变 A06 共享关系。

## 5. 后续验收

Actions 成功后，逐张核对：
1. 旧 obstacle 矩形究竟覆盖了什么画面实体。
2. 实体真正的硬碰撞 footprint（墙体/建筑底座/树干/井体/桥头等）。
3. 哪些地面可走、哪些边界不确定。
4. 每个判断是否有足够原生像素证据。

随后建立 0123 实体 footprint 初稿和 0124 主线 walkable corridor 初稿。若图像或边界仍无法可靠判读，优先保留 NEEDS_REVIEW，并推荐用户在地图编辑器/图像软件中人工确认，而不是猜测。

## 6. 验收状态

| 项目 | 状态 |
|---|---|
| 8 个 obstacle 局部放大面板 | 已生成并检查 |
| 8 个背景地标局部放大面板 | 已生成并检查 |
| 原图像素与逻辑坐标双标尺 CSV | 已生成 |
| 实体 footprint 描边 | 未完成 |
| 主线 walkable corridor 描边 | 未完成 |
| 正式碰撞修改 | 未修改 |

---

0122 只建立可复核的局部证据，不宣称已完成碰撞边界测量。
