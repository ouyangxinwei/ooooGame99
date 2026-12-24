# 游戏许愿池（wishPoolGame）

> **这里是拓展事项池，不是正式设计书。** 最新正式设计以 [design/](../design/README.md) 为准；事项是否进入正式设计和开发，仍须按制作人决策及项目流程执行。

- 当前事项：12 项（01–12）；编号不因移动文件夹而改变。
- 下一个可用编号：**13**。
- 分类文件夹只表达当前管理状态，不等于正式设计批准或开发授权。

## 编号规则

- 每个独立事项使用两位数字编号；编号在本目录内独立递增。
- 移动、暂缓、完成均不改变编号；编号不重排、不复用。
- 每项至少保留 README.md；复杂事项可增加研究稿、设计稿和验证资料。
- 跨分类移动时保留原编号和历史资料。

## 当前状态

### 优先做（当前实际推进重点）

| 编号 | 事项 | 当前安排 |
|---|---|---|
| 04 | [成就与统计系统](优先做/04-achievements-player-statistics/README.md) | 当前优先推进 |
| 11 | [章节传送点与跨章节回访](优先做/11-teleport-points/README.md) | 当前优先推进；先完成规则与存档设计 |

### 优先做目录中的后续候选（暂不立即启动）

| 编号 | 事项 | 当前安排 |
|---|---|---|
| 07 | [程序化地图与随机内容生成](优先做/07-procedural-generation/README.md) | 保留候选；待 04、11 之后重新排期 |
| 08 | [动态环境与世界模拟](优先做/08-dynamic-world-simulation/README.md) | 保留候选；待 04、11 之后重新排期 |

07 和 08 的通俗说明分别写在各自 README 中。04、07、08 的设计书写入顺序和工作量估算见[工作量计划](优先做/04-07-08-09-设计书写入顺序与开发工作量.md)。其中 09 已暂缓，不再计入当前优先实施合计。

### 暂时不做

| 编号 | 事项 |
|---|---|
| 01 | [大型地图、摄像机与场景加载](暂时不做/01-large-world-camera/README.md) |
| 02 | [无障碍与个性化体验](暂时不做/02-accessibility-personalization/README.md) |
| 03 | [在线账号与云端数据同步](暂时不做/03-online-account-cloud-sync/README.md) |
| 06 | [Mod 与第三方内容扩展](暂时不做/06-mod-content-extension/README.md) |
| 09 | [NPC 日常行为与关系模拟](暂时不做/09-npc-behavior-relationship/README.md) |
| 10 | [拍照、录像与分享](暂时不做/10-photo-video-sharing/README.md) |

### 已完成（研究/整理）

“已完成”仅指对应许愿池研究或整理事项完成，不自动表示游戏内功能已全部实现。

| 编号 | 事项 |
|---|---|
| 05 | [游戏过程记录、回放与幽灵系统研究整理](已完成/05-gameplay-recording-replay/README.md) |
| 12 | [解谜机制研究与多引擎技术积累边界整理](已完成/12-puzzle-mechanics-cross-engine-study/README.md) |

## 事项边界

- 游戏专属玩法、剧情、关卡和体验事项归入本目录。
- 可供多个项目复用的通用技术、架构、工程方法和工具归入 [todoCommon](../todoCommon/README.md)。
- 已部分实现的系统必须区分已有能力与真实缺口。
- 正式设计以 `design/` 为准；实施任务和验收以 `production/work-orders/` 为准。
- 不得绕过[第一章当前优先制作规则](../production/00-governance/chapter-1-first-priority-policy-v0.1.md)。

## 流程

研究完成、优先级调整、正式设计批准、开发启动和游戏功能验收是不同阶段。具体状态定义见 [workflow-v0.1.md](workflow-v0.1.md)。

**本目录分类不改变项目当前章节制作规则，也不自动创建开发授权。**
