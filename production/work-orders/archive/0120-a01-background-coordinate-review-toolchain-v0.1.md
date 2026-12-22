# 0120｜A01 原始背景坐标映射与像素审查工具链 V0.1

> **已归档（2026-12-22）。** 最终结果见[归档索引](README.md)；游戏规则以 `design/` 为准。文中的状态和“待实施”是当时的记录。

- 日期：2026-12-22
- 状态：工具链已运行成功；三份审查证据已生成并提交。已核对 Canvas 渲染器使用 `drawImage(image, 0, 0, area.width, area.height)` 将完整背景图直接绘制到 960×540 逻辑区域，因此脚本 X/Y 独立缩放公式与运行时投影一致。视觉实体与碰撞矩形的语义对齐仍待审查。
- 关联：0115、0116、0117、0118、0119。
- 目标：把原始背景 PNG 转成可供人工判读的逻辑坐标审查图，建立可复现的像素→逻辑坐标换算依据。

## 1. 本批实现

新增 `scripts/generate_a01_background_review.py`，使用 Pillow 读取正式 A01 背景：
`game/asset/a_detailed_top_down_isometric_ish_pixel_art_rpg.png`

生成三份证据：
1. 原图缩放审查图：`0120-a01-source-review-v0.1.jpg`
2. 叠加 20 单位细网格、100 单位主网格、当前八个 obstacle、R01/R02 waypoint 中心线、伊芙交互半径和出口 trigger 的审查图：`0120-a01-logic-overlay-review-v0.1.jpg`
3. 原图尺寸、逻辑尺寸、X/Y 独立缩放系数、宽高比误差及解释边界：`0120-a01-image-mapping-metrics-v0.1.json`

新增 `.github/workflows/0120-a01-background-review.yml`：
- 背景图、生成脚本或 workflow 变化时自动执行；也支持 Actions 手动启动。
- 使用 Python 3.12 + Pillow。
- 只提交三份审查证据，不改游戏运行时代码。
- 生成文件不在自身触发路径中，避免自动提交后循环触发。

## 2. 坐标换算原则

逻辑画布固定为 960×540。脚本记录：
- `scale_x = 960 / source_width`
- `scale_y = 540 / source_height`
- `logical_x = source_x * scale_x`
- `logical_y = source_y * scale_y`

即使源图和逻辑画布宽高比接近，也不把“宽高比接近”当成美术构图映射已验证。必须继续通过地标、道路交叉点、房屋角点和出口位置确认是否存在裁切、留白或非均匀缩放。

## 3. 已生成结果与运行时映射确认

- 原图：1672×941 px；逻辑画布：960×540。
- 原图宽高比：1.7768331562；逻辑宽高比：1.7777777778；相对差异约 0.0531%。
- Canvas 渲染器实际调用：`context.drawImage(villageBackground, 0, 0, area.width, area.height)`，且 A01 area 为 960×540；源图完整绘制到逻辑画布，不执行裁切。
- 因此当前映射为 `logicX = sourceX × 960 / 1672`、`logicY = sourceY × 540 / 941`。此映射复现运行时显示坐标，不代表障碍物与画面实体已经对齐。
- 已生成：`assets/0120-a01-source-review-v0.1.jpg`、`assets/0120-a01-logic-overlay-review-v0.1.jpg`、`assets/0120-a01-image-mapping-metrics-v0.1.json`。

## 4. 审查图颜色说明

- 红色：当前 obstacle 矩形，仅代表现行逻辑碰撞配置。
- 青色：R01/R02 名义 waypoint 中心线，仅代表固定自动路线。
- 黄色：伊芙 marker 与 40 单位参考交互半径。
- 橙色：现有 A01 出口 trigger。
- 网格：逻辑坐标参考，不是道路边界。

**禁止将叠加图上的红框、青线、装饰区域直接解释为真实背景边界或已确认可行走区。**

## 5. 本轮不做的事

- 不自动猜测道路多边形或实体轮廓。
- 不自动修改 obstacle、playerHalfSize、移动规则、导航、剧情或存档。
- 不将任何区域状态改成 `WALKABLE_CONFIRMED`。
- 不把脚本运行成功等同于浏览器走图通过。

## 6. 后续执行顺序

1. 等待 Actions 生成三份审查证据。
2. 读取审查图并核对图像地标与逻辑坐标。
3. 如有必要调整映射（例如实际存在裁切/留边），先修正映射脚本再重生成。
4. 只有映射确认后，才按道路可见边缘逐段建立人工审查 polygon / CSV。
5. 对八个 obstacle 逐一比较视觉实体和 16×16 玩家身体净空，输出差异清单。
6. 仅对有明确证据的差异提出最小碰撞修改；保留 A06 共享障碍回归。
7. 最后执行 R01→伊芙→R02→出口端到端和浏览器实际走图。

## 7. 验收状态

| 项目 | 状态 |
|---|---|
| 原始背景 PNG 可被仓库自动化环境读取 | 已确认 |
| 生成原图审查图 | 已生成 |
| 生成坐标叠加审查图 | 已生成 |
| 记录精确 X/Y 映射参数 | 已生成并与运行时 drawImage 调用核对 |
| 地标与真实美术构图映射人工确认 | 未完成 |
| 道路/实体像素边界描绘 | 未完成 |
| 碰撞差异测量及运行时验证 | 未完成 |

---

本工作单建立可重复的审查工具链，不预判道路边界，也不更改正式玩法配置。


## 8. 审查证据直达链接

- [原始背景审查图 960×540](../assets/0120-a01-source-review-v0.1.jpg)
- [逻辑坐标叠加审查图](../assets/0120-a01-logic-overlay-review-v0.1.jpg)
- [映射指标 JSON](../assets/0120-a01-image-mapping-metrics-v0.1.json)
