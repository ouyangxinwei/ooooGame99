# 全库设计与代码对照表 V0.1

- 状态：当前有效。2026-12-22 对全部 `design/` 和 `game/` 双向核对的结果，对象是游戏 0.1.33。
- 用途：查某个文件和另一边是否一致。编号的内容见[差异清单](design-development-sync-register-v0.1.md)第 0 节。
- 维护：新增设计或代码文件时，在这里加一行，否则 `npm test` 会失败。做完一个缺口后，同时改差异清单和这里。

| 结论 | 含义 |
|---|---|
| 已对齐 | 没有发现还没登记的不同 |
| 有缺口 | 设计写了，游戏还没做到，见编号 |
| 等决定 | 两边不同，等制作人选，见编号 |
| 未做 | 第三、四章，游戏里还没有 |
| 纯技术 | 玩家看不到，设计不需要写 |
| 索引、不涉及游戏、不作依据 | 不需要和游戏一致 |

核对方法：逐份读设计和代码，部分规则用实际运行控制器确认。画面结论来自代码和图片，没有全部截图确认；没有真人试玩。人工核对仍可能有遗漏。

## 1. 设计文件

最外层的 `proposals/`（未批准）和 `design/99-history/`（历史）不核对。

| 文件 | 结论 | 说明 |
|---|---|---|
| [00-overview/authoritative-design-document-index-v0.1.md](../../design/00-overview/authoritative-design-document-index-v0.1.md) | 索引 | 已补视觉规范 |
| [00-overview/design-document-organization-history-and-plan.md](../../design/00-overview/design-document-organization-history-and-plan.md) | 不涉及游戏 |  |
| [00-overview/design-document-overlap-review-v0.1.md](../../design/00-overview/design-document-overlap-review-v0.1.md) | 不涉及游戏 |  |
| [00-overview/game-experience-targets-v0.1.md](../../design/00-overview/game-experience-targets-v0.1.md) | 已对齐 |  |
| [00-overview/gameplay-and-presentation-decisions-v0.2.md](../../design/00-overview/gameplay-and-presentation-decisions-v0.2.md) | 有缺口 | G11 |
| [00-overview/independent-design-principles-v0.1.md](../../design/00-overview/independent-design-principles-v0.1.md) | 已对齐 |  |
| [00-overview/overall-production-direction-v0.1.md](../../design/00-overview/overall-production-direction-v0.1.md) | 已对齐 |  |
| [01-story/character-relationships-and-character-arcs-v0.1.md](../../design/01-story/character-relationships-and-character-arcs-v0.1.md) | 已对齐 | 居民见 M13；第三、四章未做 |
| [01-story/four-chapter-mainline-skeleton-l1-v0.1.md](../../design/01-story/four-chapter-mainline-skeleton-l1-v0.1.md) | 已对齐 | 第三、四章未做 |
| [01-story/four-chapter-story-flow-and-event-continuity-v0.1.md](../../design/01-story/four-chapter-story-flow-and-event-continuity-v0.1.md) | 已对齐 | 第三、四章未做 |
| [01-story/story-framework-v0.2.md](../../design/01-story/story-framework-v0.2.md) | 已对齐 | 第三、四章未做 |
| [02-gameplay/chapter-return-state-contract-v0.1.md](../../design/02-gameplay/chapter-return-state-contract-v0.1.md) | 不作依据 | 跨章节回访，制作人决定暂时不做，见[许愿池](../../wishPoolGame/暂时不做/11-teleport-points/README.md) |
| [02-gameplay/chapter-teleport-and-cross-chapter-return-v0.1.md](../../design/02-gameplay/chapter-teleport-and-cross-chapter-return-v0.1.md) | 不作依据 | 旧版，已被 V0.2 取代 |
| [02-gameplay/chapter-teleport-and-cross-chapter-return-v0.2.md](../../design/02-gameplay/chapter-teleport-and-cross-chapter-return-v0.2.md) | 不作依据 | 跨章节回访，制作人决定暂时不做，见[许愿池](../../wishPoolGame/暂时不做/11-teleport-points/README.md) |
| [02-gameplay/character-build-items-and-trade-v0.1.md](../../design/02-gameplay/character-build-items-and-trade-v0.1.md) | 已对齐 |  |
| [02-gameplay/combat-enemy-and-boss-design-v0.1.md](../../design/02-gameplay/combat-enemy-and-boss-design-v0.1.md) | 已对齐 | 第三、四章未做 |
| [02-gameplay/distributed-restoration-and-regional-linking-rules-v0.1.md](../../design/02-gameplay/distributed-restoration-and-regional-linking-rules-v0.1.md) | 已对齐 | 连接部分属第三、四章，未做 |
| [02-gameplay/puzzle-design-v0.1.md](../../design/02-gameplay/puzzle-design-v0.1.md) | 已对齐 | 正式谜题从第二章开始 |
| [02-gameplay/sourceflow-rules-v0.1.md](../../design/02-gameplay/sourceflow-rules-v0.1.md) | 已对齐 | 连接能力属第三、四章，未做 |
| [03-level-design/README.md](../../design/03-level-design/README.md) | 索引 |  |
| [03-level-design/chapter-01-level-design-v0.1.md](../../design/03-level-design/chapter-01-level-design-v0.1.md) | 不作依据 | 旧版，以第一章主设计为准 |
| [03-level-design/chapter-01/README.md](../../design/03-level-design/chapter-01/README.md) | 索引 |  |
| [03-level-design/chapter-01/areas/01-border-village.md](../../design/03-level-design/chapter-01/areas/01-border-village.md) | 有缺口 | M13 |
| [03-level-design/chapter-01/areas/02-dry-creek-trail.md](../../design/03-level-design/chapter-01/areas/02-dry-creek-trail.md) | 有缺口 | M06、M07 |
| [03-level-design/chapter-01/areas/03-dry-creek-forest.md](../../design/03-level-design/chapter-01/areas/03-dry-creek-forest.md) | 已对齐 |  |
| [03-level-design/chapter-01/areas/04-old-waterway-ruins.md](../../design/03-level-design/chapter-01/areas/04-old-waterway-ruins.md) | 有缺口 | M05 |
| [03-level-design/chapter-01/areas/05-sourceflow-node.md](../../design/03-level-design/chapter-01/areas/05-sourceflow-node.md) | 有缺口 | M05 |
| [03-level-design/chapter-01/areas/06-return-to-village.md](../../design/03-level-design/chapter-01/areas/06-return-to-village.md) | 有缺口 | M13 |
| [03-level-design/chapter-01/chapter-01-acceptance-checklist-v1.0.md](../../design/03-level-design/chapter-01/chapter-01-acceptance-checklist-v1.0.md) | 有缺口 | 验收项随 G、M 完成 |
| [03-level-design/chapter-01/chapter-01-area-map-and-connections-v1.0.md](../../design/03-level-design/chapter-01/chapter-01-area-map-and-connections-v1.0.md) | 已对齐 |  |
| [03-level-design/chapter-01/chapter-01-event-registry-v1.0.md](../../design/03-level-design/chapter-01/chapter-01-event-registry-v1.0.md) | 已对齐 |  |
| [03-level-design/chapter-01/chapter-01-master-v1.0.md](../../design/03-level-design/chapter-01/chapter-01-master-v1.0.md) | 已对齐 |  |
| [03-level-design/chapter-01/chapter-01-texts-v1.0.md](../../design/03-level-design/chapter-01/chapter-01-texts-v1.0.md) | 已对齐 |  |
| [03-level-design/chapter-02/chapter-02-event-registry-v1.0.md](../../design/03-level-design/chapter-02/chapter-02-event-registry-v1.0.md) | 已对齐 | 由自动测试比较 |
| [03-level-design/chapter-02/chapter-02-master-v1.0.md](../../design/03-level-design/chapter-02/chapter-02-master-v1.0.md) | 有缺口 | 图片 M23，声音 M24 |
| [03-level-design/chapter-02/chapter-02-texts-v1.0.md](../../design/03-level-design/chapter-02/chapter-02-texts-v1.0.md) | 已对齐 | 由自动测试比较 |
| [03-level-design/chapter-02-level-design-v0.1.md](../../design/03-level-design/chapter-02-level-design-v0.1.md) | 有缺口 | 玩法已实现；图片 M23，声音 M24 |
| [03-level-design/chapter-03/chapter-03-event-registry-v1.0.md](../../design/03-level-design/chapter-03/chapter-03-event-registry-v1.0.md) | 已对齐 | 由自动测试比较 |
| [03-level-design/chapter-03/chapter-03-master-v1.0.md](../../design/03-level-design/chapter-03/chapter-03-master-v1.0.md) | 有缺口 | 图片 M25，声音 M26 |
| [03-level-design/chapter-03/chapter-03-texts-v1.0.md](../../design/03-level-design/chapter-03/chapter-03-texts-v1.0.md) | 已对齐 | 由自动测试比较 |
| [03-level-design/chapter-03-level-design-v0.1.md](../../design/03-level-design/chapter-03-level-design-v0.1.md) | 有缺口 | 玩法已实现；图片 M25，声音 M26 |
| [03-level-design/chapter-04/chapter-04-event-registry-v1.0.md](../../design/03-level-design/chapter-04/chapter-04-event-registry-v1.0.md) | 有缺口 | 画面 M27、声音 M28 |
| [03-level-design/chapter-04/chapter-04-master-v1.0.md](../../design/03-level-design/chapter-04/chapter-04-master-v1.0.md) | 有缺口 | 画面 M27、声音 M28 |
| [03-level-design/chapter-04/chapter-04-texts-v1.0.md](../../design/03-level-design/chapter-04/chapter-04-texts-v1.0.md) | 有缺口 | 画面 M27、声音 M28 |
| [03-level-design/chapter-04-level-design-v0.1.md](../../design/03-level-design/chapter-04-level-design-v0.1.md) | 有缺口 | 画面 M27、声音 M28 |
| [03-level-design/chapter1-gameplay-experience-and-level-interactions-v0.1.md](../../design/03-level-design/chapter1-gameplay-experience-and-level-interactions-v0.1.md) | 已对齐 |  |
| [03-level-design/first-playable-segment-outline-v0.1.md](../../design/03-level-design/first-playable-segment-outline-v0.1.md) | 已对齐 | 历史切片范围 |
| [04-visual-art/chapter1-environment-art-and-asset-requirements-v0.1.md](../../design/04-visual-art/chapter1-environment-art-and-asset-requirements-v0.1.md) | 有缺口 | M05、M07、M13 |
| [04-visual-art/chapter1-environment-visual-design-progress-v0.1.md](../../design/04-visual-art/chapter1-environment-visual-design-progress-v0.1.md) | 已对齐 | 阶段记录 |
| [04-visual-art/chapter1-graybox-visual-review-checklist-v0.1.md](../../design/04-visual-art/chapter1-graybox-visual-review-checklist-v0.1.md) | 不作依据 | 针对旧原型，已注明 |
| [04-visual-art/chapter1-scene-and-map-overall-design-v0.1.md](../../design/04-visual-art/chapter1-scene-and-map-overall-design-v0.1.md) | 已对齐 |  |
| [04-visual-art/chapter1-scene-asset-candidate-research-v0.1.md](../../design/04-visual-art/chapter1-scene-asset-candidate-research-v0.1.md) | 不涉及游戏 | 候选研究 |
| [04-visual-art/character-art-and-animation-requirements-v0.1.md](../../design/04-visual-art/character-art-and-animation-requirements-v0.1.md) | 有缺口 | M01–M04 |
| [04-visual-art/character-enemy-boss-concept-brief-v0.1.md](../../design/04-visual-art/character-enemy-boss-concept-brief-v0.1.md) | 有缺口 | M14、M23；第三、四章未做 |
| [04-visual-art/character-lan-design-progress-v0.1.md](../../design/04-visual-art/character-lan-design-progress-v0.1.md) | 有缺口 | M01 |
| [04-visual-art/four-protagonists-animation-requirements-matrix-v0.1.md](../../design/04-visual-art/four-protagonists-animation-requirements-matrix-v0.1.md) | 有缺口 | M02、M23；第三、四章未做 |
| [04-visual-art/game-visual-style-standard-v0.1.md](../../design/04-visual-art/game-visual-style-standard-v0.1.md) | 有缺口 | M02、M04 |
| [04-visual-art/protagonist-animation-candidate-audit-v0.1.md](../../design/04-visual-art/protagonist-animation-candidate-audit-v0.1.md) | 不涉及游戏 | 候选研究 |
| [04-visual-art/protagonist-animation-candidate-audit-v0.2.md](../../design/04-visual-art/protagonist-animation-candidate-audit-v0.2.md) | 不涉及游戏 | 候选研究 |
| [04-visual-art/protagonist-animation-candidate-comparison-v0.1.md](../../design/04-visual-art/protagonist-animation-candidate-comparison-v0.1.md) | 不涉及游戏 | 候选研究 |
| [04-visual-art/ui-vfx-props-asset-candidate-research-v0.1.md](../../design/04-visual-art/ui-vfx-props-asset-candidate-research-v0.1.md) | 不涉及游戏 | 候选研究 |
| [04-visual-art/vfx-environment-feedback-and-sourceflow-visual-design-v0.1.md](../../design/04-visual-art/vfx-environment-feedback-and-sourceflow-visual-design-v0.1.md) | 已对齐 |  |
| [05-ui-audio/game-presentation-consistency-and-feedback-guidelines-v0.1.md](../../design/05-ui-audio/game-presentation-consistency-and-feedback-guidelines-v0.1.md) | 已对齐 |  |
| [05-ui-audio/game-ui-and-interaction-design-v0.1.md](../../design/05-ui-audio/game-ui-and-interaction-design-v0.1.md) | 有缺口 | G28 |
| [05-ui-audio/music-and-sound-design-v0.1.md](../../design/05-ui-audio/music-and-sound-design-v0.1.md) | 有缺口 | G09 |
| [README.md](../../design/README.md) | 索引 | 已补视觉规范 |

## 2. 代码文件

图片见差异清单 0.4 节。

| 文件 | 结论 | 说明 |
|---|---|---|
| [app/bootstrap.js](../../game/app/bootstrap.js) | 有缺口 | G28 |
| [app/controller.js](../../game/app/controller.js) | 已对齐 |  |
| [app/game-data.js](../../game/app/game-data.js) | 已对齐 |  |
| [app/page-screens.js](../../game/app/page-screens.js) | 已对齐 | |
| [app/save-slots.js](../../game/app/save-slots.js) | 已对齐 | |
| [app/settings.js](../../game/app/settings.js) | 已对齐 | |
| [app/page-menus.js](../../game/app/page-menus.js) | 已对齐 |  |
| [app/reward-notice.js](../../game/app/reward-notice.js) | 已对齐 |  |
| [app/save-store.js](../../game/app/save-store.js) | 已对齐 |  |
| [app/session.js](../../game/app/session.js) | 纯技术 |  |
| [app/sound-player.js](../../game/app/sound-player.js) | 已对齐 |  |
| [app/step-scheduler.js](../../game/app/step-scheduler.js) | 纯技术 |  |
| [app/version-check.js](../../game/app/version-check.js) | 有缺口 | G28 |
| [app/viewport.js](../../game/app/viewport.js) | 已对齐 |  |
| [core/control-mode.js](../../game/core/control-mode.js) | 纯技术 |  |
| [core/errors.js](../../game/core/errors.js) | 纯技术 |  |
| [core/freeze.js](../../game/core/freeze.js) | 纯技术 |  |
| [core/logger.js](../../game/core/logger.js) | 纯技术 |  |
| [core/rng.js](../../game/core/rng.js) | 纯技术 |  |
| [core/input-device.js](../../game/core/input-device.js) | 纯技术 | |
| [core/run-status.js](../../game/core/run-status.js) | 纯技术 |  |
| [core/version.js](../../game/core/version.js) | 纯技术 |  |
| [data/areas/ch01-a01-border-village.js](../../game/data/areas/ch01-a01-border-village.js) | 有缺口 | M13 |
| [data/areas/ch01-a02-dry-creek-trail.js](../../game/data/areas/ch01-a02-dry-creek-trail.js) | 有缺口 | M06、M07 |
| [data/areas/ch01-a03-dry-creek-forest.js](../../game/data/areas/ch01-a03-dry-creek-forest.js) | 已对齐 |  |
| [data/areas/ch01-a04-old-waterway-ruins.js](../../game/data/areas/ch01-a04-old-waterway-ruins.js) | 有缺口 | M05 |
| [data/areas/ch01-a05-sourceflow-node.js](../../game/data/areas/ch01-a05-sourceflow-node.js) | 有缺口 | M05 |
| [data/areas/ch01-a06-return-to-village.js](../../game/data/areas/ch01-a06-return-to-village.js) | 有缺口 | M13 |
| [data/areas/ch02-a01-old-trade-road.js](../../game/data/areas/ch02-a01-old-trade-road.js) | 有缺口 | 画面 M23 |
| [data/areas/ch02-a02-post-canyon.js](../../game/data/areas/ch02-a02-post-canyon.js) | 有缺口 | 画面 M23 |
| [data/areas/ch02-a03-city-outskirts.js](../../game/data/areas/ch02-a03-city-outskirts.js) | 有缺口 | 画面 M23 |
| [data/areas/ch02-a04-living-quarter.js](../../game/data/areas/ch02-a04-living-quarter.js) | 有缺口 | 画面 M23 |
| [data/areas/ch02-a05-regulating-station.js](../../game/data/areas/ch02-a05-regulating-station.js) | 有缺口 | 画面 M23 |
| [data/areas/ch02-a06-water-corridor.js](../../game/data/areas/ch02-a06-water-corridor.js) | 有缺口 | 画面 M23 |
| [data/areas/ch02-a07-water-chamber.js](../../game/data/areas/ch02-a07-water-chamber.js) | 有缺口 | 画面 M23 |
| [data/areas/ch02-a08-guard-hall.js](../../game/data/areas/ch02-a08-guard-hall.js) | 有缺口 | 画面 M23 |
| [data/areas/ch03-a01-main-gallery.js](../../game/data/areas/ch03-a01-main-gallery.js) | 有缺口 | 画面 M25 |
| [data/areas/ch03-a02-divide-station.js](../../game/data/areas/ch03-a02-divide-station.js) | 有缺口 | 画面 M25 |
| [data/areas/ch03-a03-dry-edge.js](../../game/data/areas/ch03-a03-dry-edge.js) | 有缺口 | 画面 M25 |
| [data/areas/ch03-a04-old-node-settlement.js](../../game/data/areas/ch03-a04-old-node-settlement.js) | 有缺口 | 画面 M25 |
| [data/areas/ch03-a05-keepers-records.js](../../game/data/areas/ch03-a05-keepers-records.js) | 有缺口 | 画面 M25 |
| [data/areas/ch03-a06-proving-ground.js](../../game/data/areas/ch03-a06-proving-ground.js) | 有缺口 | 画面 M25 |
| [data/areas/ch03-a07-second-node.js](../../game/data/areas/ch03-a07-second-node.js) | 有缺口 | 画面 M25 |
| [data/areas/ch04-a01-core-outskirts.js](../../game/data/areas/ch04-a01-core-outskirts.js) | 有缺口 | 画面 M27 |
| [data/areas/ch04-a02-repairers-camp.js](../../game/data/areas/ch04-a02-repairers-camp.js) | 有缺口 | 画面 M27 |
| [data/areas/ch04-a03-outer-works.js](../../game/data/areas/ch04-a03-outer-works.js) | 有缺口 | 画面 M27 |
| [data/areas/ch04-a04-control-room.js](../../game/data/areas/ch04-a04-control-room.js) | 有缺口 | 画面 M27 |
| [data/areas/ch04-a05-guard-hall.js](../../game/data/areas/ch04-a05-guard-hall.js) | 有缺口 | 画面 M27 |
| [data/areas/ch04-a06-confluence.js](../../game/data/areas/ch04-a06-confluence.js) | 有缺口 | 画面 M27 |
| [data/areas/ch04-a07-home.js](../../game/data/areas/ch04-a07-home.js) | 有缺口 | 画面 M27 |
| [data/assets.js](../../game/data/assets.js) | 有缺口 | M01–M04 |
| [data/autopilot-routes.js](../../game/data/autopilot-routes.js) | 已对齐 |  |
| [data/ch01-encounters.js](../../game/data/ch01-encounters.js) | 已对齐 |  |
| [data/ch01-story.js](../../game/data/ch01-story.js) | 已对齐 |  |
| [data/ch02-play.js](../../game/data/ch02-play.js) | 已对齐 |  |
| [data/ch02-story.js](../../game/data/ch02-story.js) | 已对齐 |  |
| [data/ch02-walks.js](../../game/data/ch02-walks.js) | 已对齐 |  |
| [data/ch03-play.js](../../game/data/ch03-play.js) | 已对齐 |  |
| [data/ch03-story.js](../../game/data/ch03-story.js) | 已对齐 |  |
| [data/ch03-walks.js](../../game/data/ch03-walks.js) | 已对齐 |  |
| [data/ch04-play.js](../../game/data/ch04-play.js) | 已对齐 |  |
| [data/ch04-story.js](../../game/data/ch04-story.js) | 已对齐 |  |
| [data/ch04-walks.js](../../game/data/ch04-walks.js) | 已对齐 |  |
| [data/checkpoints.js](../../game/data/checkpoints.js) | 已对齐 |  |
| [data/equipment.js](../../game/data/equipment.js) | 已对齐 |  |
| [data/enemy-kinds.js](../../game/data/enemy-kinds.js) | 已对齐 | 图形是临时的 |
| [data/game-config.js](../../game/data/game-config.js) | 已对齐 |  |
| [data/growth.js](../../game/data/growth.js) | 已对齐 |  |
| [data/items.js](../../game/data/items.js) | 已对齐 |  |
| [data/puzzle-hints.js](../../game/data/puzzle-hints.js) | 已对齐 |  |
| [data/rewards.js](../../game/data/rewards.js) | 已对齐 |  |
| [data/shops.js](../../game/data/shops.js) | 已对齐 |  |
| [data/skills.js](../../game/data/skills.js) | 已对齐 |  |
| [data/skill-tree.js](../../game/data/skill-tree.js) | 已对齐 |  |
| [data/sounds.js](../../game/data/sounds.js) | 有缺口 | G09 |
| [data/trial.js](../../game/data/trial.js) | 已对齐 |  |
| [data/trial-boss.js](../../game/data/trial-boss.js) | 已对齐 |  |
| [data/trial-puzzles.js](../../game/data/trial-puzzles.js) | 已对齐 |  |
| [data/trial-devices.js](../../game/data/trial-devices.js) | 已对齐 |  |
| [data/trial-explore.js](../../game/data/trial-explore.js) | 已对齐 | 人物是临时图形 |
| [data/trial-foes.js](../../game/data/trial-foes.js) | 已对齐 |  |
| [data/trial-enemies.js](../../game/data/trial-enemies.js) | 已对齐 |  |
| [data/ui-text.js](../../game/data/ui-text.js) | 已对齐 |  |
| [data/world-map.js](../../game/data/world-map.js) | 已对齐 | |
| [data/weapons.js](../../game/data/weapons.js) | 已对齐 |  |
| [index.html](../../game/index.html) | 纯技术 |  |
| [input/autopilot.js](../../game/input/autopilot.js) | 已对齐 |  |
| [input/gamepad-device.js](../../game/input/gamepad-device.js) | 已对齐 | |
| [input/keyboard.js](../../game/input/keyboard.js) | 已对齐 |  |
| [input/manual-input.js](../../game/input/manual-input.js) | 已对齐 |  |
| [input/menu-input.js](../../game/input/menu-input.js) | 纯技术 |  |
| [input/touch.js](../../game/input/touch.js) | 已对齐 |  |
| [main.js](../../game/main.js) | 已对齐 |  |
| [render/asset-store.js](../../game/render/asset-store.js) | 纯技术 |  |
| [render/backdrop-layer.js](../../game/render/backdrop-layer.js) | 已对齐 |  |
| [render/canvas-renderer.js](../../game/render/canvas-renderer.js) | 已对齐 |  |
| [render/combat-layer.js](../../game/render/combat-layer.js) | 已对齐 |  |
| [render/flow-effects.js](../../game/render/flow-effects.js) | 已对齐 | |
| [render/foe-figures.js](../../game/render/foe-figures.js) | 已对齐 | 临时图形 |
| [render/guardian-figure.js](../../game/render/guardian-figure.js) | 有缺口 | M14 |
| [render/gatekeeper-figure.js](../../game/render/gatekeeper-figure.js) | 有缺口 | 临时画面，正式画面见 M23 |
| [render/overflow-figure.js](../../game/render/overflow-figure.js) | 有缺口 | 临时画面，正式画面见 M25 |
| [render/confluence-looks.js](../../game/render/confluence-looks.js) | 有缺口 | 临时画面，正式画面见 M27 |
| [render/core-guardian-figure.js](../../game/render/core-guardian-figure.js) | 有缺口 | 临时画面，正式画面见 M27 |
| [render/core-looks.js](../../game/render/core-looks.js) | 有缺口 | 临时画面，正式画面见 M27 |
| [render/deep-looks.js](../../game/render/deep-looks.js) | 有缺口 | 临时画面，正式画面见 M25 |
| [render/land-looks.js](../../game/render/land-looks.js) | 有缺口 | 临时画面，正式画面见 M23 |
| [render/combat-sprites.js](../../game/render/combat-sprites.js) | 有缺口 | M04 |
| [render/perception-layer.js](../../game/render/perception-layer.js) | 已对齐 | |
| [render/pickup-marks.js](../../game/render/pickup-marks.js) | 已对齐 |  |
| [render/puzzle-layer.js](../../game/render/puzzle-layer.js) | 已对齐 |  |
| [render/scene-marks.js](../../game/render/scene-marks.js) | 已对齐 | |
| [render/map-layer.js](../../game/render/map-layer.js) | 已对齐 | |
| [app/player-notices.js](../../game/app/player-notices.js) | 已对齐 | |
| [app/puzzle-reminder.js](../../game/app/puzzle-reminder.js) | 已对齐 |  |
| [app/session-saves.js](../../game/app/session-saves.js) | 已对齐 | |
| [app/page.js](../../game/app/page.js) | 已对齐 | |
| [app/page-sound.js](../../game/app/page-sound.js) | 已对齐 | |
| [app/browser.js](../../game/app/browser.js) | 已对齐 | |
| [render/greybox-layer.js](../../game/render/greybox-layer.js) | 已对齐 | |
| [core/sound-event.js](../../game/core/sound-event.js) | 已对齐 | |
| [app/sound-watcher.js](../../game/app/sound-watcher.js) | 已对齐 | |
| [render/picture-changes.js](../../game/render/picture-changes.js) | 已对齐 | 有背景图时，会变的水和闸门画在图上（0211） |
| [render/ruins-layer.js](../../game/render/ruins-layer.js) | 有缺口 | 临时画面，正式画面见 M05 |
| [render/marker-layer.js](../../game/render/marker-layer.js) | 已对齐 |  |
| [render/npc-facing.js](../../game/render/npc-facing.js) | 已对齐 | 伊芙转身，见 A01（0175） |
| [rules/checkpoints.js](../../game/rules/checkpoints.js) | 已对齐 |  |
| [rules/commissions.js](../../game/rules/commissions.js) | 已对齐 |  |
| [rules/combat.js](../../game/rules/combat.js) | 已对齐 |  |
| [rules/constants.js](../../game/rules/constants.js) | 纯技术 |  |
| [rules/data-check-assets.js](../../game/rules/data-check-assets.js) | 纯技术 |  |
| [rules/data-check-build.js](../../game/rules/data-check-build.js) | 纯技术 |  |
| [rules/data-check-choices.js](../../game/rules/data-check-choices.js) | 纯技术 |  |
| [rules/data-check-combat.js](../../game/rules/data-check-combat.js) | 纯技术 |  |
| [rules/data-check-puzzles.js](../../game/rules/data-check-puzzles.js) | 纯技术 |  |
| [rules/data-check-references.js](../../game/rules/data-check-references.js) | 已对齐 | 工程内容 |
| [rules/data-check-sounds.js](../../game/rules/data-check-sounds.js) | 纯技术 |  |
| [rules/data-check-story.js](../../game/rules/data-check-story.js) | 纯技术 |  |
| [rules/data-check.js](../../game/rules/data-check.js) | 纯技术 |  |
| [rules/enemy-behaviours.js](../../game/rules/enemy-behaviours.js) | 已对齐 |  |
| [rules/enemy-turns.js](../../game/rules/enemy-turns.js) | 已对齐 |  |
| [rules/event-status.js](../../game/rules/event-status.js) | 已对齐 | 工程内容 |
| [rules/fight-devices.js](../../game/rules/fight-devices.js) | 已对齐 |  |
| [rules/pursuit.js](../../game/rules/pursuit.js) | 已对齐 |  |
| [rules/puzzle-hints.js](../../game/rules/puzzle-hints.js) | 已对齐 |  |
| [rules/geometry.js](../../game/rules/geometry.js) | 纯技术 |  |
| [rules/intents.js](../../game/rules/intents.js) | 纯技术 |  |
| [rules/item-effects.js](../../game/rules/item-effects.js) | 已对齐 |  |
| [rules/movement.js](../../game/rules/movement.js) | 已对齐 |  |
| [rules/perception.js](../../game/rules/perception.js) | 已对齐 | |
| [rules/player-build.js](../../game/rules/player-build.js) | 已对齐 |  |
| [rules/player-items.js](../../game/rules/player-items.js) | 已对齐 |  |
| [rules/player-stats.js](../../game/rules/player-stats.js) | 已对齐 |  |
| [rules/puzzles.js](../../game/rules/puzzles.js) | 已对齐 |  |
| [rules/queries.js](../../game/rules/queries.js) | 已对齐 |  |
| [rules/rewards.js](../../game/rules/rewards.js) | 已对齐 |  |
| [rules/shops.js](../../game/rules/shops.js) | 已对齐 |  |
| [rules/skill-effects.js](../../game/rules/skill-effects.js) | 已对齐 |  |
| [rules/skill-tree.js](../../game/rules/skill-tree.js) | 已对齐 |  |
| [rules/stamina.js](../../game/rules/stamina.js) | 已对齐 |  |
| [rules/state.js](../../game/rules/state.js) | 纯技术 |  |
| [rules/step.js](../../game/rules/step.js) | 已对齐 |  |
| [rules/weapon-upgrades.js](../../game/rules/weapon-upgrades.js) | 已对齐 |  |
| [rules/world-map.js](../../game/rules/world-map.js) | 已对齐 | |
| [rules/story.js](../../game/rules/story.js) | 已对齐 |  |
| [rules/visibility.js](../../game/rules/visibility.js) | 已对齐 | 工程内容 |
| [save/save-codec.js](../../game/save/save-codec.js) | 已对齐 |  |
| [save/save-errors.js](../../game/save/save-errors.js) | 已对齐 |  |
| [save/save-migrations.js](../../game/save/save-migrations.js) | 已对齐 |  |
| [save/save-relocations.js](../../game/save/save-relocations.js) | 已对齐 |  |
| [save/save-validation-build.js](../../game/save/save-validation-build.js) | 已对齐 |  |
| [save/save-validation-story.js](../../game/save/save-validation-story.js) | 已对齐 |  |
| [save/save-validation.js](../../game/save/save-validation.js) | 已对齐 |  |
| [style.css](../../game/style.css) | 已对齐 |  |
| [ui/confirm-dialog.js](../../game/ui/confirm-dialog.js) | 已对齐 | |
| [ui/version-note.js](../../game/ui/version-note.js) | 已对齐 | |
| [ui/turn-note.js](../../game/ui/turn-note.js) | 已对齐 | |
| [ui/menu-window.js](../../game/ui/menu-window.js) | 纯技术 | |
| [ui/file-picker.js](../../game/ui/file-picker.js) | 纯技术 | |
| [ui/bag-panel.js](../../game/ui/bag-panel.js) | 已对齐 |  |
| [ui/control-hints.js](../../game/ui/control-hints.js) | 已对齐 |  |
| [ui/controls.js](../../game/ui/controls.js) | 已对齐 |  |
| [ui/debug-panel.js](../../game/ui/debug-panel.js) | 有缺口 | G28 |
| [ui/error-screen.js](../../game/ui/error-screen.js) | 已对齐 |  |
| [ui/game-shell.js](../../game/ui/game-shell.js) | 纯技术 |  |
| [ui/notice-banner.js](../../game/ui/notice-banner.js) | 已对齐 |  |
| [ui/panel-elements.js](../../game/ui/panel-elements.js) | 纯技术 |  |
| [ui/shop-panel.js](../../game/ui/shop-panel.js) | 已对齐 |  |
| [ui/skill-page.js](../../game/ui/skill-page.js) | 已对齐 |  |
| [ui/story-overlay.js](../../game/ui/story-overlay.js) | 已对齐 |  |
| [ui/touch-controls.js](../../game/ui/touch-controls.js) | 已对齐 |  |
