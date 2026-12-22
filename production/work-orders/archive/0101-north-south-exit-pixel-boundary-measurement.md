# 0101｜北/南出口原图像素边界精测与净空证据建立

> **已归档（2026-12-22）。** 最终结果见[归档索引](README.md)；游戏规则以 `design/` 为准。文中的状态和“待实施”是当时的记录。

- 日期：2026-12-22
- 状态：进行中（原图像素裁剪与 RGB 扫描线证据已由 Actions 生成；道路边界人工判读与净空计算待完成）
- 优先级：P0
- 类型：0098 G1 的测量子任务；只读图像分析，不修改游戏配置
- 关联：0098 第一场景碰撞、出生点与双出口配置实施；0099 坐标证据提取；0100 坐标候选审查

## 1. 目标

直接使用原始背景 WEBP（2048×1152），分别测量北侧中央道路和南侧中央土路的道路视觉边界、连续可通行净空、玩家 halfSize=6 完整身体可通过范围、玩家中心点出口触发矩形候选，以及顶部/底部外围障碍应保留的开口范围。

输出必须可复核到原图像素坐标，并换算为 480×270 世界坐标。未达到高置信度的边界必须标记为待人工确认，不能进入 `slice-config.js`。

## 2. 已批准的产品决策（不得重新打开）

- 北侧主要出口独立定义，临时目标 `ruins`。
- 南侧主要出口独立定义，临时目标 `ruins`。
- clearing 东侧旧出口暂时保留为兼容路线，不删除、不改向。
- ruins 西侧返回 clearing 的出口保持不变。
- 西南弯曲小径为装饰，不触发场景切换。
- 不新增第三张地图。
- 玩家碰撞 halfSize=6；怪物显示高度 44 世界像素，逻辑碰撞参数不因本任务改变。

## 3. 原图坐标与换算规范

- 原图：`asset/create-a-high-quality-pixel-art-game-background-fo.webp`，2048×1152。
- 世界：480×270。
- 比例：64/15 原图像素/世界单位。
- 世界坐标 = 原图像素坐标 × 15/64；原图坐标 = 世界坐标 × 64/15。
- 原点在左上角；边界使用半开区间 `[left,right) × [top,bottom)`。
- 先保留原图整数像素坐标；换算世界坐标保留两位小数。不得先四舍五入到世界整数再做净空计算。

## 4. 测量方法

1. 直接读取原始 WEBP 像素，不以缩略图、JPEG 插值图或网格线作为边界依据。
2. 北侧重点检查道路与上边界相接处；南侧重点检查道路与下边界相接处。以道路中心线为定位参考，在多个相邻扫描行/列上记录道路左右视觉边缘，不能只取单一像素行。
3. 同时记录植被、石块、树根、树冠阴影与草地纹理等干扰项。若无法可靠区分道路边缘，输出无插值原像素裁剪并标记低/中置信度，不得主观填补。
4. 检查从画布边界向场景内部的连续通路，不仅检查出口口沿宽度；转弯处也要验证玩家方形包络不会切入障碍。
5. 玩家 halfSize=6，身体包络为以玩家逻辑位置为中心的 12×12 世界单位方形。通道还应记录额外操作余量；刚好 12 单位须标记“理论可过、操作余量不足”。
6. 出口规则检测玩家逻辑位置点是否进入矩形。触发矩形必须落在实际可到达区域，与身体净空分开记录；北、南分别定义、分别测试。
7. 当前 clearing 顶部障碍 `(0,0,480,34)`、底部障碍 `(0,252,480,18)` 封闭整条边。只按有证据的道路净空拆分，其他旧障碍不因整洁而删除。
8. 记录原图整数像素坐标，再换算世界坐标（保留两位小数）。置信度分高/中/低；用于配置的关键边界必须达到高置信度。

## 5. 必须交付

北、南分别填写：
- 多行采样的道路左/右视觉边缘（原图像素与世界坐标）；
- 最窄连续可通行净空；
- halfSize=6 身体中心可行走范围；
- 玩家中心点出口触发矩形；
- 顶部/底部障碍拆分边界；
- 判读方法、证据附件和置信度。

附件包括原图无插值局部裁剪、标注扫描线/采样点的复核图，以及可机器复核的 CSV 或 Markdown 坐标表。若写测量脚本，必须说明输入图来源、尺寸、坐标换算与采样规则；不能将人工估计伪装成自动识别。

## 6. 验收门槛

- [ ] 北侧道路边缘有多行原图像素采样，边界连续性已解释。
- [ ] 南侧道路边缘有多行原图像素采样，边界连续性已解释。
- [ ] 北/南最窄连续净空已测量。
- [ ] halfSize=6 的 12×12 身体包络可通过性已复核，含转弯区域。
- [ ] 触发矩形与身体通行净空分开记录。
- [ ] 顶部/底部障碍拆分建议与原图边界一致。
- [ ] 所有用于配置的关键边界置信度为高；其余项目明确等待人工确认。
- [ ] 0100 中置信度估读仅保留为历史候选，不作为配置输入。
- [ ] 测量结果交付 0098 G1；未完成前 0098 不进入 G2/G3。

## 7. 范围限制与当前恢复点

- 不修改 `slice-config.js`、游戏规则、测试、正式 `game/**`、存档或部署。
- 不修改出生点、怪物碰撞、攻击距离；不删除东侧旧出口；不把西南小径设为出口。
- 当前配置仍为顶部障碍 y=0..34、底部障碍 y=252..270，clearing 仍只有东侧出口。
- 0100 的候选读数（北 x≈194..223、南 x≈195..235 世界坐标，误差约 ±2）只作历史参考。
- 本任务完成后先提交 G1 坐标清单和证据，再由 0098 进入配置实施；不得先改配置再补证据。


## 9. 自动化原图证据导出工具（2026-12-22）

新增脚本：
- `experiments/0096-visual-combat-slice/tools/generate-exit-pixel-evidence.py`

脚本输出：
- 北/南道路口无插值原像素 PNG 裁剪；
- 单独的像素坐标尺 PNG（不覆盖原始裁剪）；
- 每 2 世界单位一条扫描线、每 4 原图像素采样一次的 RGB CSV，包含原图像素坐标和世界坐标。

输出文件名：
- `0101-north-mouth-native-v0.1.png`
- `0101-north-mouth-ruler-v0.1.png`
- `0101-north-scanlines-v0.1.csv`
- `0101-south-mouth-native-v0.1.png`
- `0101-south-mouth-ruler-v0.1.png`
- `0101-south-scanlines-v0.1.csv`

该工具只导出原始像素与可复核采样值，不做地形分类、不自动推断道路边界、不生成碰撞配置。工作流负责运行并提交证据文件；生成成功不等于坐标判读完成。


## 9. 自动化证据导出执行记录（2026-12-22）

- 工具脚本：[generate-exit-pixel-evidence.py](../../../experiments/0096-visual-combat-slice/tools/generate-exit-pixel-evidence.py)。
- 工作流：[0097 Generate Scene Coordinate Overlay](../../../.github/workflows/0097-generate-scene-overlay.yml)。
- 最终成功执行：[Actions Run #50910716302](https://github.com/ouyangxinwei/ooooGame99/actions/runs/50910716302)，结论 success。
- 北侧无插值原图裁剪：[native PNG](../../../experiments/0096-visual-combat-slice/docs/0101-north-mouth-native-v0.1.png)；[像素坐标尺 PNG](../../../experiments/0096-visual-combat-slice/docs/0101-north-mouth-ruler-v0.1.png)；[RGB 扫描线 CSV](../../../experiments/0096-visual-combat-slice/docs/0101-north-scanlines-v0.1.csv)。
- 南侧无插值原图裁剪：[native PNG](../../../experiments/0096-visual-combat-slice/docs/0101-south-mouth-native-v0.1.png)；[像素坐标尺 PNG](../../../experiments/0096-visual-combat-slice/docs/0101-south-mouth-ruler-v0.1.png)；[RGB 扫描线 CSV](../../../experiments/0096-visual-combat-slice/docs/0101-south-scanlines-v0.1.csv)。
- 工具只导出原图裁剪与 RGB 采样，不自动识别地形或推断碰撞边界。生成成功不代表道路边界、净空或出口坐标已经判定。
- 生成文件已在仓库中核对存在。尚未产出最终像素边界表；0098 仍不得进入 G2/G3。


## 10. 原像素坐标复核面板 V0.2（2026-12-22）

为降低移动端查看时的坐标辨识难度，新增 nearest-neighbour（最近邻、无平滑插值）复核面板生成器：
- 工具：[generate-exit-measurement-panels.py](../../../experiments/0096-visual-combat-slice/tools/generate-exit-measurement-panels.py)
- 北侧面板：[0101-north-measurement-panel-v0.2.png](../../../experiments/0096-visual-combat-slice/docs/0101-north-measurement-panel-v0.2.png)
- 南侧面板：[0101-south-measurement-panel-v0.2.png](../../../experiments/0096-visual-combat-slice/docs/0101-south-measurement-panel-v0.2.png)

面板将原图裁剪按整数倍最近邻放大 2 倍，并叠加 x 每 4 世界单位、y 每 2 世界单位的坐标辅助线。辅助线不是道路边界；底图仍为原图像素的最近邻放大。该工具不进行颜色分类、不自动识别地形、不推断碰撞矩形。坐标判读必须结合无标注 native PNG 与原图纹理，不得把网格线当成边界。


## 11. 坐标辅助复核面板生成记录（2026-12-22）

- 新增脚本：[generate-exit-measurement-panels.py](../../../experiments/0096-visual-combat-slice/tools/generate-exit-measurement-panels.py)。
- 面板采用原图像素最近邻 2 倍放大；叠加 x 每 4 世界单位、y 每 2 世界单位的辅助网格。
- 北侧：[0101-north-measurement-panel-v0.2.png](../../../experiments/0096-visual-combat-slice/docs/0101-north-measurement-panel-v0.2.png)。
- 南侧：[0101-south-measurement-panel-v0.2.png](../../../experiments/0096-visual-combat-slice/docs/0101-south-measurement-panel-v0.2.png)。
- 自动生成工作流：[Actions Run #50911146464](https://github.com/ouyangxinwei/ooooGame99/actions/runs/50911146464)，completed / success；两个面板均已提交并回读核实。
- 视觉复核仅能帮助定位候选边缘；道路纹理与植被过渡不构成自动、唯一的像素分类标准。当前没有把任何新估读值升级为高置信度坐标。
- 当前下一项是人工逐行判读北/南画布边缘道路开口，并确认道路两侧视觉边界；随后再算 12×12 玩家身体包络及障碍开口。未完成前不修改 `slice-config.js`。


## 12. 交接至 0102 人工边界标注与坐标复核（2026-12-22）

- 0101 已完成原图 native 裁剪、RGB 扫描线 CSV 和最近邻坐标辅助面板的生成与提交。
- 视觉检查可以定位北/南道路的大致区域，但土路、植被、树根、岩石与阴影之间存在纹理过渡；RGB 数值不能唯一判定碰撞边界。
- 因此将人工多行标注、过渡区区间表达、通道净空及 halfSize=6 身体包络复核拆为 [0102](0102-north-south-exit-manual-boundary-annotation-and-review.md)。
- 0102 是 0098 G1 的后续证据任务；本交接不表示 G1 通过，不授权修改 `slice-config.js`。
