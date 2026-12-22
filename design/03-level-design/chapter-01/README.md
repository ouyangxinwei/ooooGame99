# 第一章关卡设计索引

**开发者入口：先读[第一章关卡实施主设计 V1.0](./chapter-01-master-v1.0.md)，再按任务读取区域文件。**

## 区域设计文件
| ID | 区域 | 设计文件 |
|---|---|---|
| A01 | 边境村庄 | [01-border-village.md](./areas/01-border-village.md) |
| A02 | 枯溪入口与林间小径 | [02-dry-creek-trail.md](./areas/02-dry-creek-trail.md) |
| A03 | 枯溪森林深处 | [03-dry-creek-forest.md](./areas/03-dry-creek-forest.md) |
| A04 | 旧水道遗迹 | [04-old-waterway-ruins.md](./areas/04-old-waterway-ruins.md) |
| A05 | 源流节点 | [05-sourceflow-node.md](./areas/05-sourceflow-node.md) |
| A06 | 返回村庄 | [06-return-to-village.md](./areas/06-return-to-village.md) |

这是当前六个逻辑关卡段，不代表六张独立地图。未来可扩展为 N 个区域；新增后必须更新相关登记文件。

## 专项管理文件
- [区域地图与连接表](./chapter-01-area-map-and-connections-v1.0.md)
- [任务与事件登记表](./chapter-01-event-registry-v1.0.md)
- [正式文本](./chapter-01-texts-v1.0.md)
- [第一章验收清单](./chapter-01-acceptance-checklist-v1.0.md)

## 公共规则（权威来源）
- [故事框架](../../01-story/story-framework-v0.2.md)
- [四章事件连续性](../../01-story/four-chapter-story-flow-and-event-continuity-v0.1.md)
- [角色关系与人物弧线](../../01-story/character-relationships-and-character-arcs-v0.1.md)
- [Sourceflow 规则](../../02-gameplay/sourceflow-rules-v0.1.md)
- [节点恢复与区域连接规则](../../02-gameplay/distributed-restoration-and-regional-linking-rules-v0.1.md)
- [战斗规则](../../02-gameplay/combat-enemy-and-boss-design-v0.1.md)
- [第一章交互体验与规则](../chapter1-gameplay-experience-and-level-interactions-v0.1.md)
- [第一章场景与地图整体设计](../../04-visual-art/chapter1-scene-and-map-overall-design-v0.1.md)
- [第一章环境资源需求](../../04-visual-art/chapter1-environment-art-and-asset-requirements-v0.1.md)

## 维护规则
- 每项规则只有一个权威来源；区域文件描述本区域的使用方式。
- 状态区分草案、已确认、开发中、已验收；设计批准不代表实现完成。
- 区域 ID 稳定且不重复使用；拆分/合并保留映射说明。
- 未验证的按键、数值、坐标、事件 ID 和状态键不得写成最终技术契约。
