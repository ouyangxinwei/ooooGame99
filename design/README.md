# Design 文档索引

本目录存放《沉寂之境》的设计资料，按设计职责分类。整理过程、审查结论和历史版本均有记录；当前有效设计与历史资料应区分使用。

## 目录结构

| 目录 | 内容范围 |
|---|---|
| [00-overview/](./00-overview/) | 项目整体方向、体验目标、设计原则与跨系统决策 |
| [01-story/](./01-story/) | 世界观、故事框架、章节主线、事件连续性与角色剧情 |
| [02-gameplay/](./02-gameplay/) | 核心玩法规则、Sourceflow、区域恢复机制、战斗与敌人设计、角色构筑与道具交易、谜题 |
| [03-level-design/](./03-level-design/) | 各章节关卡；第一章采用主文档 + 可扩展区域文件 + 地图/事件/验收专项文件 |
| [04-visual-art/](./04-visual-art/) | 场景、环境、角色、敌人与特效的视觉及资源需求 |
| [05-ui-audio/](./05-ui-audio/) | UI、交互表现一致性、音乐与音效 |
| [99-history/](./99-history/) | 已被新版本替代的历史设计稿、早期提案；保留供追溯，不作为当前基线 |

未批准的设计提案在最外层的[设计提案区](../proposals/README.md)，不能作为开发依据，批准后才写入上面的正式文件。[许愿池](../wishPoolGame/README.md)和[通用待办库](../todoCommon/README.md)是拓展，也不算设计书；制作人决定要做时，先融合进这里再开发，见[项目 README](../README.md)《拓展的内容怎样变成游戏》。编号 06 不再使用。

## 设计基线与任务卡关系

- 本目录维护经制作人批准的正式游戏设计基线；各主题权威文件以[权威设计文档关系索引](./00-overview/authoritative-design-document-index-v0.1.md)为准。
- 新设计或设计变更通过 Production Work Order 提出并记录审查；涉及正式基线变更时，须经制作人明确批准后更新对应权威设计文件。
- Work Order 负责记录任务过程、审批、实现、测试和验收，不替代本目录中的正式设计。
- 代码实现、测试结果或任务卡更新不会自动改变正式设计基线。
- 任务流程和审核见[协作总规范](../production/00-governance/collaboration-standard-v0.1.md)。

## 关卡设计入口

第一章开发请从 [关卡设计总索引](./03-level-design/README.md) 进入，再打开[第一章索引](./03-level-design/chapter-01/README.md)。第一章主文档是关卡实施入口；故事、玩法、地图和美术仍由各自专项文档维护。

## 当前文档使用规则

1. 优先参考各主题目录中的最新有效版本；文件名中的版本号用于区分迭代。
2. `99-history/` 中的文档仅用于追溯历史，不应覆盖当前版本的设计结论。
3. 章节关卡、玩法规则、美术需求等职责不同的文档保持独立；第一章内部采用主文档统筹、区域文件承载细节、专项表维护连接与事件。
4. 后续如合并重复内容，应先核对独有信息、决策依据及引用关系，再更新索引。
5. 新增设计文档时，放入最匹配的主题目录，并在必要时更新本索引。

## 整理与审查记录

- [文档整理过程与后续计划](./00-overview/design-document-organization-history-and-plan.md)：记录本轮目录分类起因、原则和后续审查顺序。
- [文档重复内容审查记录 V0.1](./00-overview/design-document-overlap-review-v0.1.md)：记录各组文档对照结论、归档/保留决定及发现的设计冲突。
- [权威设计文档关系索引 V0.1](./00-overview/authoritative-design-document-index-v0.1.md)：明确每类设计主题由哪份文档负责完整定义，以及概要、专项、章节和阶段记录之间的职责边界。

## 美术资产准备资料

- [统一视觉风格规范 V0.1](./04-visual-art/game-visual-style-standard-v0.1.md)（视角、尺寸和绘制规则的权威文件）
- [四位主角动画需求矩阵 V0.1](./04-visual-art/four-protagonists-animation-requirements-matrix-v0.1.md)
- [主角动画候选横向评估 V0.1](./04-visual-art/protagonist-animation-candidate-comparison-v0.1.md)
- [第一章场景资产候选研究 V0.1](./04-visual-art/chapter1-scene-asset-candidate-research-v0.1.md)
- [UI、特效与道具资产候选研究 V0.1](./04-visual-art/ui-vfx-props-asset-candidate-research-v0.1.md)

以上为制作准备和公开候选研究资料，不代表外部素材已完成实物核验或采用。统一生产决策见 Production 的[美术资产总表与生产决策](../production/02-production-plans/visual-asset-master-register-and-production-decisions-v0.1.md)。

## 文档关系提示

各主题的权威维护文档、辅助文档职责、冲突判断顺序和后续维护规则，统一见[权威设计文档关系索引 V0.1](./00-overview/authoritative-design-document-index-v0.1.md)。

简要原则：同一主题只保留一个完整规则维护点；概要文档负责导航，章节文档负责具体应用，阶段记录保存过程，历史文档只用于追溯。
