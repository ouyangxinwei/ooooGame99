# 0098｜第一场景碰撞、出生点与双出口配置实施

- 日期：2026-12-22
- 状态：Ready（实施前置证据待完成）；代码尚未修改
- 优先级：P0
- 任务性质：隔离原型实现与验证，不改变正式游戏设计
- 交付责任人：参谋/执行 AI；制作人负责设计取舍与最终验收
- 前置输入：
  - [0097 第一场景坐标校准实施方案](0097-scene-coordinate-calibration-plan-v0.1.md)
  - [0097 北/南出口坐标判读记录](0097-north-south-exit-coordinate-review-v0.1.md)
  - [0097 代码与设计同步审查](0097-code-design-synchronization-audit-and-baseline-update.md)
  - [0096 隔离原型配置](../../experiments/0096-visual-combat-slice/src/data/slice-config.js)
- 后续交付对象：0096 第一场景可运行战斗样张与制作人验收
- 关联任务：0097 CAL-1 / CAL-2 / CAL-3 / CAL-4 / CAL-5

## 1. 目标

把 0096 隔离视觉战斗原型的 clearing 场景从旧东侧单出口布局，调整为已批准的北、南两个主要出口，并使玩家出生点、怪物出生点和障碍布局与背景画面相符；完成可重复的自动化规则测试，并为浏览器实测准备清晰验收记录。

本任务只处理实验原型，不代表正式第一章地图、正式关卡碰撞或正式战斗数值已经批准。

## 2. 已确认设计约束

1. 美术方向：高清平滑像素风，沿用现有精致高清像素风。
2. 场景世界画布：480×270；背景原图：2048×1152。
3. clearing 北侧中央道路与南侧中央土路是两个主要出口。
4. 西南弯曲小径仅为装饰路径，不得触发场景切换。
5. 玩家碰撞 halfSize = 6。
6. 怪物显示高度 = 44 世界像素；不得据此扩大怪物碰撞体或改变攻击参数。
7. ruins 西侧返回 clearing 的既有出口先保持不变。
8. 仅允许修改 `experiments/0096-visual-combat-slice/**` 与本任务所需文档；禁止修改正式 `game/**`、正式地图、存档 schema 和部署流程。

## 3. 当前代码事实

只读检查 main 当前 `slice-config.js` 确认：
- clearing 玩家出生点为 (90,160)。
- clearing 怪物出生点为 (330,140)，逻辑 halfSize=8。
- clearing 仍有 8 个旧障碍矩形。
- clearing 仍只有东侧出口 (466,130,14,46)，目标为 ruins。
- ruins 仍有西侧返回 clearing 的出口。
- 现有规则测试包含东侧出口切换断言，测试必须随配置变化而更新，不能只改配置不改测试。
- 现有 Node 测试入口位于仓库根 package.json：`npm test`，Node 版本要求 26.x。

## 4. 实施门禁（不得跳过）

### G1：图像证据与坐标清单
- 检查 [北侧出口专用裁剪图](../../experiments/0096-visual-combat-slice/docs/0097-north-exit-coordinate-review-v0.1.png) 与 [南侧出口专用裁剪图](../../experiments/0096-visual-combat-slice/docs/0097-south-exit-coordinate-review-v0.1.png)。
- 对每个出口分别记录原图像素边界、480×270 世界坐标、道路可通行范围、触发矩形、玩家 halfSize=6 净空和置信度。
- 坐标必须从原始图像证据复核，不得从缩略图目测后写成伪精确数值。
- 若图像仍不足以支持高置信度坐标，先补充更清晰裁剪/网格或交由制作人确认，暂停配置改动。

### G2：障碍与出生点
- 对外围边界分段，避免一个大矩形封死出口。
- 仅把有明确视觉依据的实体占地设为障碍；不把树冠、草地阴影或装饰全图当作碰撞体。
- 玩家出生点的完整碰撞框不得与障碍重叠。
- 怪物出生点须位于可行走区域；显示高度保持 44，逻辑碰撞 halfSize 保持现有值，除非另有明确批准。

### G3：隔离配置实施
- clearing 出口由旧东侧单出口改为北、南双出口。
- 西南装饰路径不配置出口触发区。
- 只修改证据支持的障碍和出生点；未能确认的旧障碍保留并明确标记，不为整洁而随意删除。
- 不修改 ruins 反向出口，除非发现直接冲突并先提交原因供制作人决定。

### G4：自动化测试
至少验证：
- clearing 恰有两个主要出口，且分别对应北、南区域。
- 两个出口分别请求正确的目标场景；目标场景 ID 存在。
- 西南装饰路径不会请求场景切换。
- 所有出口矩形位于世界画布内。
- 玩家出生点和 halfSize=6 碰撞框不与障碍重叠。
- 怪物出生点不与障碍重叠；怪物显示高度为 44，逻辑碰撞参数不被误改。
- ruins 西侧返回 clearing 的路径保持有效。
- 原有移动、碰撞、战斗、胜负和确定性测试无回归。

执行仓库根目录 `npm test`，记录 Node 版本、实际命令、通过/失败数量及失败详情。不得仅凭静态阅读标记测试通过。

### G5：浏览器验收
- 实际打开 0096 原型，分别接近北、南出口，验证可达性、触发和场景切换。
- 经过西南装饰小径，确认不会误触发。
- 检查玩家与怪物出生、障碍阻挡、战斗闭环。
- 如浏览器实测环境不可用，明确标记“待浏览器验证”，不得以自动化测试替代。

## 5. 修改边界

允许：
- `experiments/0096-visual-combat-slice/src/data/slice-config.js`
- `experiments/0096-visual-combat-slice/tests/**`
- 为本原型验证所必需的同目录实验文件
- 本任务及相关校准记录

禁止：
- 正式 `game/**` 规则、正式地图、正式资产清单
- 存档 schema / migration
- 正式发布、部署或主线流程
- 把本次实验数值复制到正式游戏

## 6. 交付物

1. 北/南出口坐标清单（原图像素与世界坐标双列）。
2. 障碍、出生点、出口配置变更。
3. 对应自动化测试及完整执行记录。
4. 浏览器实测记录与截图；无法执行时保留明确待办。
5. 变更文件清单、commit SHA、Actions 状态和剩余风险。

## 7. 当前进度与阻塞

- 北/南出口专用裁剪图生成工作流已成功： [Actions Run #5](https://github.com/ouyangxinwei/ooooGame99/actions/runs/50906575188)。
- 两张裁剪图已由工作流提交到 main。
- 坐标底稿仍未填写精确出口边界；当前没有足够证据直接改写碰撞矩形。
- 本任务创建时未修改 `slice-config.js`，未运行实验测试，未做浏览器实测。

**当前执行策略：先完成 G1 坐标证据，再进入 G2/G3；不因制作人允许“假定方向没问题”而跳过精确坐标和碰撞净空核对。**


## 8. 规则实现核对补充（2026-12-22）

已只读检查 `slice-step.js`、`slice-state.js`、`slice-combat.js`、正式复用的 `game/rules/movement.js` 与 `game/rules/checkpoints.js`，确认：

1. 出口判定调用 `isInsideRect(next.player.x, next.player.y, exit.rect)`，检查的是玩家逻辑位置点（角色脚底锚点/中心点），不是整个碰撞框。
2. 玩家移动碰撞使用 `config.player.halfSize`，通过 `moveBody` 检查完整方形身体；世界边界也会阻挡完整身体越界。
3. 因此，北/南出口必须同时满足：玩家中心点可进入出口触发矩形、玩家完整碰撞框可通过对应外围开口；不能只把触发矩形贴到画布边缘。
4. 场景切换由 app 层异步加载资源后调用 `createSliceState` 重建新场景状态；规则层只发出 `pendingSceneChange` 请求。测试应分别验证规则请求和场景进入重建，不应把两者混为同一层。
5. 现有规则允许玩家在怪物仍存活时触发出口，但玩家失败状态不能触发；本任务不擅自改变这一既有行为。

对应代码：
- [slice-step.js](../../experiments/0096-visual-combat-slice/src/rules/slice-step.js)
- [slice-state.js](../../experiments/0096-visual-combat-slice/src/rules/slice-state.js)
- [slice-combat.js](../../experiments/0096-visual-combat-slice/src/rules/slice-combat.js)
- [movement.js](../../game/rules/movement.js)
- [checkpoints.js](../../game/rules/checkpoints.js)

本轮只读检查，没有修改上述规则代码，也没有运行测试。


## 9. 坐标证据前置任务交接（2026-12-22）

- 新增 [0099 北/南出口精细坐标证据提取与通行净空判读](0099-north-south-exit-coordinate-evidence-and-clearance-review.md)，负责 G1 的测量证据；0098 保持等待 G1 交付，不提前写入配置。
- 0099 的精细审查图使用 2 世界单位细网格与 10 世界单位主网格，坐标比例为 64/15 原图像素/世界单位。
- 0099 必须分别测量道路边界、玩家中心点触发矩形、玩家 halfSize=6 完整身体净空和外围障碍开口；不能把它们合并成一个矩形。
- 当前 0098 仍未修改 `slice-config.js`，未运行测试，未做浏览器实测。


## 10. 0099 精细坐标图生成进度（2026-12-22）

- 0099 的 2 世界单位细网格、10 世界单位主网格审查图已由 GitHub Actions #6 / #7 成功生成并提交。
- [北侧精细审查图 V0.2](../../experiments/0096-visual-combat-slice/docs/0099-north-exit-coordinate-review-v0.2.png)
- [南侧精细审查图 V0.2](../../experiments/0096-visual-combat-slice/docs/0099-south-exit-coordinate-review-v0.2.png)
- 坐标读数尚未完成，0098 继续保持 G1 门禁；不因图像生成成功而视为坐标已确认。
