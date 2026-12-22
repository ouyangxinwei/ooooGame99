# 候选玩法清单 V0.1

> **提案，未批准。** 第 1 节的内容不能直接作为开发依据；正式规则见[权威设计索引](../00-overview/authoritative-design-document-index-v0.1.md)。

- 日期：2026-12-22，由原来的 31 份提案整理而成。
- 第 2 节是制作人已经决定的事。

## 1. 还没采用的 6 项

按优先度排列。开始一项前，先写草案给制作人看。

| 编号 | 内容 | 正式设计现在的规定 | 还缺什么 | 主要来源 |
|---|---|---|---|---|
| C1 | 场景机关参与战斗，例如放水改变战场 | [战斗设计](../02-gameplay/combat-enemy-and-boss-design-v0.1.md)第 4、5 节：第二章教“利用场景与机关应对敌人”，Boss 与场景机关有联系 | 哪些机关能在战斗中用、对敌我的影响、怎么复位。现在战斗中不能交互；关键谜题进行时也不安排高强度战斗 | [融合设计](../99-history/proposals/systems/战斗探索解谜融合设计.md) |
| C2 | 新敌人：远程、突进、防御 | 战斗设计第 3 节：类型已批准，用在后续章节 | 每种的招式、预警、躲法、和其他敌人怎么搭配 | [敌人与 Boss](../99-history/proposals/systems/敌人与Boss行为及遭遇设计.md) |
| C3 | 支线、隐藏区域、捷径和回访 | [玩法与表现决策](../00-overview/gameplay-and-presentation-decisions-v0.2.md)第 4 节：方向已批准 | 支线怎样接、记录和完成；捷径和回访带来什么。支线不能是理解主线的必要条件 | [核心循环](../99-history/proposals/experience/玩家体验与核心循环设计.md) |
| C4 | 谜题分层提示：先指出哪里可疑，再说规则，最后给方向 | [谜题设计](../02-gameplay/puzzle-design-v0.1.md)第 2 节：感知只给线索，不直接给答案 | 什么时候出现、由谁说、能不能关掉 | [通用设计经验](general-design-lessons.md)第 4 节 |
| C5 | 同一障碍有多种解法 | 没有规定；现有试验谜题各有一种结果 | 只用在少数可选地点；每种解法要有不同代价，不能卡死 | [跨系统组合](../99-history/proposals/systems/跨系统组合玩法与玩家解决问题的自由度.md) |
| C6 | 难度和辅助选项 | [界面设计](../05-ui-audio/game-ui-and-interaction-design-v0.1.md)只提到文字可读性和视觉辅助 | 真人试玩后再判断需不需要 | [核心循环](../99-history/proposals/experience/玩家体验与核心循环设计.md) |

第二至四章的实际内容暂缓，见[第一章优先规则](../../production/00-governance/chapter-1-first-priority-policy-v0.1.md)。开发这些规则前，要先由制作人同意范围。

## 2. 不采用（制作人 2026-12-22 决定）

- 以高自由度 ARPG 为主体。本作是轻量动作冒险，探索、战斗、解谜均衡。
- 武器连段、取消、输入缓冲。
- 属性克制、元素反应、多种伤害类型。
- 异常状态、韧性与破防。
- 属性点、暴击、护甲。
- 装备随机词条、套装。
- 制作合成。
- 伙伴和召唤。
- 昼夜和天气变化。
- 多人联机。
- 塔防等其他游戏类型。
- 气力以外的资源条。

以后想要时，再由制作人提出。

## 3. 已采用的内容在哪里

| 内容 | 正式文件 |
|---|---|
| 武器、装备、等级、道具、商店、武器升级、技能树、气力、地图拾取 | [角色构筑设计](../02-gameplay/character-build-items-and-trade-v0.1.md) |
| 第一章 Boss、敌人绕路、多个敌人、Boss 形态逐章增加 | [战斗设计](../02-gameplay/combat-enemy-and-boss-design-v0.1.md) |
| 五种谜题 | [谜题设计](../02-gameplay/puzzle-design-v0.1.md) |
| 第一章导流谜题、感知操作 | [A04](../03-level-design/chapter-01/areas/04-old-waterway-ruins.md)、[Sourceflow 规则](../02-gameplay/sourceflow-rules-v0.1.md) |
