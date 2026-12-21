# 0097｜第一场景坐标校准实施方案 V0.1

- 日期：2026-12-21
- 状态：校准方案已建立；精确坐标待基于生成叠图逐区判读
- 适用范围：0096 隔离视觉战斗原型
- 关联任务：[0097 代码与设计同步整改](0097-code-design-synchronization-audit-and-baseline-update.md)
- 背景依据：[背景像素坐标审查 V0.1](0097-background-pixel-coordinate-review-v0.1.md)
- 坐标底图：[坐标叠图 PNG](../../experiments/0096-visual-combat-slice/docs/0097-scene-coordinate-overlay-v0.1.png)

## 1. 不可变设计基线

1. 场景世界画布为 480×270；背景原图为 2048×1152，比例为 4.266667 原图像素/世界单位。
2. 北侧中央道路与南侧中央土路是两个主要出口。
3. 西南弯曲小径仅作装饰，不得触发场景切换。
4. 玩家碰撞半尺寸当前为 6 世界单位；出口触发区应考虑玩家身体边界，不得把视觉道路边缘直接当作碰撞边缘。
5. 怪物显示高度为 44 世界像素；不得据此改动怪物 halfSize、攻击距离或正式战斗规格。
6. 所有改动限于 experiments/0096-visual-combat-slice/** 与必要任务文档；不得改正式 game/**、存档、正式地图或部署流程。

## 2. 当前代码基线（只作待校准对象）

文件：`experiments/0096-visual-combat-slice/src/data/slice-config.js`

- `clearing.obstacles` 仍是旧矩形障碍布局，包含上/左/下边界、右侧分段边界及三个内部矩形。
- `clearing.exits` 仍只有东侧出口，目标场景为 `ruins`。
- `ruins` 目前有西侧返回 `clearing` 的出口；在没有场景拓扑证据前不改动该反向出口。
- 此配置与最新北/南出口决定不一致，不能视为已完成。

## 3. 区域判读与校准表

| 区域 ID | 区域 | 当前设计判定 | 坐标状态 | 处理要求 |
|---|---|---|---|---|
| N-EXIT | 北侧中央道路开口 | 主要出口 | 待叠图逐像素确认 | 标出可通行走廊、触发矩形及玩家半尺寸余量 |
| S-EXIT | 南侧中央土路开口 | 主要出口 | 待叠图逐像素确认 | 同上；检查进入/离开场景时无贴边卡住 |
| SW-DECOR | 西南弯曲小径 | 装饰路径 | 不设置出口触发区 | 确认附近无误触发矩形；路径本身不强制阻挡 |
| OUTER | 外围植被、树木、岩石、池塘岸线 | 视觉边界/不可通行候选 | 待分段确认 | 采用少量贴合轮廓的矩形/多矩形近似，不用单一大矩形封死道路 |
| INNER-01 | 内部岩石/树桩等静态物 | 局部障碍候选 | 待逐项核对 | 以视觉物体底部占地为碰撞依据，避免整张图形都成为墙 |
| WATER-EDGE | 池塘及岸线 | 水域边界候选 | 待逐段确认 | 区分水体、岸边装饰和可走岸线，不把颜色过渡直接当碰撞线 |
| SPAWN | 玩家出生点 | 必须位于可行走区 | 待复核 | 出生点与 halfSize=6 的碰撞框均不得压入障碍 |
| MONSTER | 怪物出生点 | 必须位于可行走区 | 待复核 | 仅校准位置可达性；显示高度仍为 44，不扩大碰撞体 |

坐标未核实前，以上所有“待逐像素确认”区域均不得填写伪精确数值，也不得宣称碰撞校准通过。

## 4. 坐标判读方法

1. 使用已提交的坐标叠图 PNG，以 480×270 世界坐标为唯一配置单位。
2. 对每个区域先记录视觉边界的坐标范围，再记录最终碰撞矩形；两者分栏，避免将美术边缘等同物理边界。
3. 对出口先标出道路可通行走廊，再在走廊内部设置触发区；触发区须覆盖玩家脚底逻辑点的合理通行范围，同时不能与西南装饰小径重叠。
4. 矩形障碍以角色实际占地为准，优先使用少量清晰矩形；复杂自然边界可分段近似，避免过度拟合像素噪声。
5. 玩家半尺寸 6 必须纳入边界余量：出生点、走廊最窄处和出口触发位置均检查身体框，而非只检查中心点。
6. 任何仅凭压缩图、颜色阈值或未经核对的自动边缘检测得出的坐标，均只能作为候选，不能直接写入正式配置。

## 5. 实施顺序与门禁

### CAL-1：底图确认
- 确认 PNG 与原始 WebP 对应、缩放尺寸为 480×270、坐标刻度方向正确。
- 若图像无法清晰判读，先生成北/南/西南/外围分区裁剪图，不推进配置修改。

### CAL-2：建立坐标清单
- 为 N-EXIT、S-EXIT、SW-DECOR、OUTER、INNER-01、WATER-EDGE、SPAWN、MONSTER 分别记录候选范围。
- 每条坐标附判读依据和置信度（高/中/低）；低置信度项不得进入配置。

### CAL-3：修改隔离配置
- 将 clearing 的东侧出口替换为北、南两个主要出口；目标场景 ID 必须存在且语义明确。
- 确保西南装饰小径没有出口触发器。
- 只调整有证据支持的障碍矩形和出生点；保留无法确认的障碍项并标记待核对，不能为了“看起来整齐”删除。
- 不改 ruins 反向出口，除非验证发现其与本轮场景连接目标直接冲突，并先记录理由。

### CAL-4：自动化验证
至少覆盖：
- clearing 出口数量为两个且分别位于北/南区域；
- 北/南出口可产生正确的场景切换请求；
- 西南装饰路径不会产生场景切换；
- 出口触发矩形不越出世界画布；
- 玩家出生点不与障碍重叠；
- 玩家 halfSize=6 的边界检查通过；
- 怪物显示高度仍为 44 世界像素，碰撞半尺寸仍保持既有配置；
- ruins 返回路径和既有战斗规则无回归。

### CAL-5：浏览器验证与报告
- 在浏览器打开 0096 原型，检查北/南出口视觉识别、实际可达性、触发反馈和场景切换。
- 检查西南小径经过时不切场景。
- 打开碰撞/出口调试叠层，核对障碍与背景。
- 记录浏览器、视口、截图、测试命令与结果；没有实际执行的项目明确标记未验证。

## 6. 暂停条件

遇到以下任一情况，停止配置修改并先补证据：
- 坐标叠图的比例/原点/方向无法确认；
- 背景出口通道被树木、岩石或装饰遮挡，无法确认真实可行走范围；
- 两个出口与现有场景切换数据结构存在不兼容；
- 碰撞边界只能靠未经验证的颜色阈值推测；
- 修改需要触碰正式 game/**、存档或部署流程。

## 7. 当前结论

本文件先把坐标校准拆成可审查步骤，并明确现有旧配置与已批准设计之间的差异。当前不提供未经验证的精确矩形坐标；下一步先确认叠图的可读性并建立分区坐标清单，再改 `src/data/slice-config.js`。测试和浏览器验收必须在配置修改后真实运行，不得预先标记通过。


## 8. 叠图生成与当前配置审查图（2026-12-22）

### 8.1 生成状态

- GitHub Actions： [0097 Generate Scene Coordinate Overlay #4](https://github.com/ouyangxinwei/ooooGame99/actions/runs/50798637237)，状态 **completed / success**。
- 运行提交：`6d3de307ca0bcfda8b23d25f0b56731e322419d2`。
- 已成功执行坐标叠图生成、当前配置审查分区图生成及生成文件提交步骤。
- 生成文件均已核实存在于 main 的 `experiments/0096-visual-combat-slice/docs/`。

### 8.2 当前配置审查图

- [当前配置总览 PNG](../../experiments/0096-visual-combat-slice/docs/0097-scene-coordinate-review-current-config.png)
- [西北分区 PNG](../../experiments/0096-visual-combat-slice/docs/0097-scene-coordinate-review-north-west.png)
- [东北分区 PNG](../../experiments/0096-visual-combat-slice/docs/0097-scene-coordinate-review-north-east.png)
- [西南分区 PNG](../../experiments/0096-visual-combat-slice/docs/0097-scene-coordinate-review-south-west.png)
- [东南分区 PNG](../../experiments/0096-visual-combat-slice/docs/0097-scene-coordinate-review-south-east.png)
- [当前配置机器可读 JSON](../../experiments/0096-visual-combat-slice/docs/0097-scene-coordinate-review-current-config.json)
- [原始世界坐标网格叠图 PNG](../../experiments/0096-visual-combat-slice/docs/0097-scene-coordinate-overlay-v0.1.png)

### 8.3 审查边界与下一步

这些审查图只把当前 `slice-config.js` 的障碍矩形、出口矩形、玩家出生点和怪物出生点叠加到背景，用于发现旧配置与当前画面之间的明显偏差；它们**不是新坐标方案，也不构成碰撞正确性证明**。不得直接把图中旧矩形当作已批准的最终碰撞数据。

下一步按 §3 的 N-EXIT、S-EXIT、SW-DECOR、OUTER、INNER-01、WATER-EDGE、SPAWN、MONSTER 逐区判读，先记录视觉通道/物体边界、候选碰撞边界、置信度和依据；低置信度坐标不进入配置。完成坐标清单并审阅后，才进入 CAL-3 修改隔离配置。

当前仍未修改 `slice-config.js`，未运行 0096 实验测试、未做浏览器实测，未触碰正式 `game/**`、存档或部署流程。


## 9. 北侧与南侧出口坐标判读记录（2026-12-22）

- 已只读复核当前 `experiments/0096-visual-combat-slice/src/data/slice-config.js`：clearing 仍使用旧东侧出口 `(466,130,14,46)`，旧障碍矩形与旧出生点也仍在；玩家 halfSize 为 6。
- 新增 [北侧与南侧主要出口坐标判读记录 V0.1](0097-north-south-exit-coordinate-review-v0.1.md)，明确 N-EXIT、S-EXIT 的原图像素范围、世界坐标、通道/触发框分离、玩家身体余量、置信度和证据门槛。
- 当前仅建立判读底稿；由于尚未完成对原图高分辨率局部像素的可靠复核，北/南出口的精确坐标仍为空，不以缩略图估算替代证据。
- 西南装饰路径继续禁止配置出口触发器；ruins 西侧返回 clearing 的既有出口保持不变。
- 未修改 `slice-config.js`，未运行测试或浏览器验证；未触碰正式 `game/**`、存档或部署流程。


## 10. 北/南出口裁剪图生成完成与实施任务交接（2026-12-22）

- [北侧出口专用裁剪图](../../experiments/0096-visual-combat-slice/docs/0097-north-exit-coordinate-review-v0.1.png) 与 [南侧出口专用裁剪图](../../experiments/0096-visual-combat-slice/docs/0097-south-exit-coordinate-review-v0.1.png) 已由 GitHub Actions 生成并提交。
- 工作流 [Run #5](https://github.com/ouyangxinwei/ooooGame99/actions/runs/50906575188) 状态为 completed / success；生成裁剪图、提交生成文件步骤均成功。
- 当前 `slice-config.js` 仍是旧东侧单出口配置，尚未改动。
- 新建 [0098 第一场景碰撞、出生点与双出口配置实施](0098-first-scene-collision-spawn-and-dual-exit-implementation.md)，接续坐标判读与配置实施。
- 坐标门禁仍有效：必须先从原图/专用裁剪图核实原图像素范围、世界坐标、触发区和玩家 halfSize=6 净空；未达到高置信度不得写入配置。
- 本次交接未运行 `npm test`，未做浏览器验证，未触碰正式 `game/**`、存档或部署流程。


## 11. 出口触发与身体碰撞的代码语义核对（2026-12-22）

对 0096 规则与复用的移动规则进行只读核对后，确认出口触发使用玩家逻辑位置点（脚底锚点/中心点）是否落入矩形；玩家移动和世界边界则按 halfSize=6 的完整方形身体计算。因此，北/南出口坐标清单必须同时提供“玩家中心点触发范围”和“完整身体可通过的走廊净空”，不可将触发框与碰撞通道视为同一边界。

场景切换请求由规则层产生，资源加载与新场景状态重建由 app 层负责。现有行为允许玩家在怪物仍存活时离开场景，玩家失败时不触发出口；本次实施不改变这些规则。

相关只读代码：
- [出口规则](../../experiments/0096-visual-combat-slice/src/rules/slice-step.js)
- [身体碰撞复用规则](../../game/rules/movement.js)
- [场景状态创建](../../experiments/0096-visual-combat-slice/src/rules/slice-state.js)

本轮未修改规则代码，未运行测试；出口精确坐标仍待原图证据确认。
