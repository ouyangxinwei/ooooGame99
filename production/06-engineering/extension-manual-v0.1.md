# 扩展手册

- 状态：当前参考（0151，2026-12-22）。
- 读者：以后接手开发的人或 AI。先查这里，再读对应的数据文件和规格。
- 规则和数值以 `design/` 为准；怎样协作见[协作总规范](../00-governance/collaboration-standard-v0.1.md)，写代码的要求见[工程规范](README.md)。

## 1. 先记住三件事

1. **先改设计，再改数据，最后才考虑写代码。** 大部分内容只需要在 `game/data/` 加一条。
2. **数据之间用 ID 连接。** 已经发布过的 ID 不能删、不能改名，旧存档里会写着它。
3. **画面不决定规则。** 能不能走、打没打中，由 `game/rules/` 决定；`game/render/` 只负责画出来。

改完运行：

```powershell
npm run check -- --write
```

```powershell
npm test
```

第一条检查内容有没有写错、图片在不在，并更新[数值总表](content-number-table.md)。第二条是全部自动测试。

另有两个小工具：

```powershell
npm run links
```

```powershell
npm run save -- CH03-CP04 save.json
```

第一条检查文档之间的链接，`npm test` 也会检查。第二条让自动演示跑到指定的存档点，生成那里的存档，在游戏里导入就能从那里开始看；已有的文件不会被覆盖，看完请删掉，不要提交。

## 2. 想加什么，改哪里

| 想加的东西 | 改哪个文件 | 注意 |
|---|---|---|
| 武器 | `data/weapons.js` | 想带技能就写 `skillId`；升级写在 `upgrades` |
| 装备 | `data/equipment.js` | 部位在同一文件的 `EQUIPMENT_SLOTS` |
| 物品、道具 | `data/items.js` | 能使用的写 `use` |
| 新的道具效果 | `rules/item-effects.js` 加一个函数 | 再由物品的 `use.effect` 指定 |
| 等级 | `data/growth.js` | 数值是“比 1 级多多少”，不是比上一级；每级自动多 1 个技能点 |
| 技能 | `data/skills.js` | 由武器的 `skillId` 带来，或写进 `data/skill-tree.js` 让玩家学；`action` 选择做什么，`staminaCost` 是气力 |
| 可以学的东西 | `data/skill-tree.js` | 一直有效的写 `modifiers` 或 `skillChanges`；已发布的 ID 和顺序不能改，存档里会写到 |
| 新的技能效果 | `rules/skill-effects.js` 加一个函数 | 再由技能的 `effect.kind` 指定；新的动作加在 `SKILL_ACTIONS` |
| 让事件或敌人给东西 | `data/rewards.js` | `id` 写事件或敌人的 ID；旧存档里已完成的事件不会补发 |
| 商店 | `data/shops.js` | 人物的 `shopId` 决定谁是商人；第一章暂不放商人 |
| 敌人 | `data/ch01-encounters.js` 的 `ENEMY_TYPES` | 数值即可；`behaviour` 选择行为 |
| 有几个形态的 Boss | 敌人类型写 `forms` 和 `changeSteps`，每个形态有自己的 `hp`、`pattern` | 每个形态至少一种新招式；例子是 `data/trial-boss.js` |
| 半圆的危险范围 | 招式写 `telegraphHalf: true` | 朝出手时主角的方向，身后安全 |
| 投掷、冲刺、挡住正面的敌人 | 敌人类型写 `aimsAtPlayer`、`laneLength`、`guardsFront` 等字段 | 例子是 `data/enemy-kinds.js`；说明在 `rules/enemy-behaviours.js` |
| 新的敌人行为 | `rules/enemy-behaviours.js` 加一个函数 | 自动演示也要能打赢，见第 4 节 |
| 一场战斗 | 同一文件的 `ENCOUNTERS`，加 `data/ch01-story.js` 的事件 | `enemies` 写 1 到 3 个；轮流出手的数值在 `data/game-config.js` 的 `combat` |
| 战斗中放水的阀门 | 遭遇写 `devices`：阀门标记、水道、上游水池和水流方向 | 数值在 `data/game-config.js` 的 `fightDevices`；自动演示要用它时，战斗步骤写 `deviceStand`；例子是 `data/trial-devices.js` |
| 谜题 | 区域里放 `puzzle` 类标记和 `puzzle` 类交互物；`puzzles` 表写部件、位置和由位置算出的旗标；事件类型 `puzzle` | 水面、闸门和路按旗标显示和开关；检查会确认解得开；写法见 `rules/puzzles.js` 开头，例子是 `data/trial-puzzles.js` |
| 只来回切换、不用解的机关 | 谜题写 `keepsMoving: true` 和 `isSwitch: true`，不需要提示；交互物写 `actions`（每个位置一个词，说现在按下去会做什么）和 `says`（到了某个位置说的话） | 例子是 `data/ch03-play.js` 的 `puzzle.ch03-link` |
| 谜题到了某种状态时说一句话 | 谜题写 `saysWhen: { 自己的旗标: 对白编号 }`；每次旗标亮起时显示一次，有人说话时带名字 | 例子：第四章停下启动，三道闸门全关 |
| 不能反悔的选择 | 事件写 `kind: "choice"`：每个 `options` 写 `ask`（问的话）、`dialogueId` 和 `setFlags`，另写 `unfinished`（委托没做完时先说的话）；交互物写 `option` | 问过并确认以后才决定，之后不再存档；写法见 `rules/data-check-choices.js`，例子是 `CH04-E016` |
| 事件做完马上去别的地方，或者马上结束 | 出口写 `afterEvent: 事件编号`，不写 `trigger` 和标记 | 例子是 `CH04-A06-HOME` 和 `CH04-A07-END`；新阶段写 `endsCommissions: true` 时，没做完的委托随后结束 |
| 按选择显示不同的结束文字 | 出口的 `onReach` 写 `objectiveVariants: [{ flag, objectiveId }]` | 旗标只能是选择设置的；例子是 `CH04-A07-END` |
| 符合条件才多说一句 | 事件写 `replies`，每组写 `eventId`（做过的事）或 `flag`（旗标） | 例子是 `CH01-E009`、`CH04-E035` |
| 自动演示两条路线选不同的 | 步骤写 `mainOnly: true`（只在主线路线）或 `detour: true`（只在全部内容路线） | 例子是 `CH04-A06-PLAN` |
| 剧情启动以前先画成别的样子 | 谜题写 `seenBefore: { flag, places }`；旗标亮起以前按 `places` 画部件，规则不变 | 旗标必须是谜题事件的前提，漏写时检查会报 |
| 谜题的提示 | 第一章在 `data/puzzle-hints.js`，试玩场地在自己的 `puzzleHints` | 每个谜题三句；漏写时检查会报 |
| 试玩场地 | 新建 `data/trial-….js`，在 `app/game-data.js` 的 `TRIAL_PLACES` 登记 | 网址加 `?trial=名称`；内容代替第一章，另有存档；例子是 `data/trial-enemies.js`、`data/trial-boss.js`、`data/trial-puzzles.js`、`data/trial-devices.js`、`data/trial-foes.js`、`data/trial-explore.js` |
| 委托 | 任务写 `commission`（委托人、1–3 步）；提出它的对话事件写 `offers: true`；人物写 `repeats: true` 可以再谈 | 规则在 `rules/commissions.js`；例子是 `data/trial-explore.js` |
| 说明里已经看得到的变化 | 查看类事件写 `flagsFirst: true`，状态键在第一句话出现时就设置，任务、目标和奖励仍等说完 | 规则在 `rules/story.js`；例子是 `data/ch03-story.js` 的 CH03-E013 |
| 第二次来才发生的事件，要换目标 | 事件写 `laterStage`（它属于后来的哪个阶段） | 它的条件里要有那个阶段的区域才能做到的事，检查会确认；例子是 CH03-E023 |
| 图里暂时关着的路 | 区域写 `closedWays`（范围、状态键、一句话），走近时说明原因；真正挡路的是同一个状态键的门 | 例子是 `data/areas/ch03-a01-main-gallery.js` |
| 可以走回的区域、捷径 | 出口只写 `onReach.transition`，不写阶段；阶段写 `alsoAreaIds`；捷径两边的门用同一个旗标 | 自动演示用 `untilExit` 走这种出口，计划写 `startsWithFlags` |
| 隐藏区域 | 用 `cover: true` 加 `openWhenFlag` 的障碍盖住，外面放一个能查看的线索 | 地图标记只写 `after`，发现后才显示 |
| 可以调查的东西、人物、对话 | `data/ch01-story.js`，加区域文件里的标记 | 见第 3 节 |
| 地图上能捡走的东西 | 区域文件的 `pickups`：物品、给它的事件和位置 | 事件完成就消失，不用改存档；新物品要在 `render/pickup-marks.js` 画一个小图 |
| 对话里提到玩家看过的东西 | `data/ch01-story.js` 里事件的 `replies` | 例子是 `CH01-E009`；看没看过按事件是否完成判断 |
| 文字 | 剧情在 `data/ch01-story.js`，界面在 `data/ui-text.js` | 剧情文字要同时写进[正式文本](../../design/03-level-design/chapter-01/chapter-01-texts-v1.0.md)，测试会对照 |
| 图片 | `data/assets.js` | 按[素材目录](../05-assets-and-tools/art-asset-catalog-v0.1.md)，来源和许可也要登记 |
| 声音 | `data/sounds.js` | `SOUNDS` 是声音，`SOUND_CUES` 是什么时候响；换成录音只要把 `tones` 改成 `file` 和 `volume` |
| 地图窗口里的地点 | `data/world-map.js` | |
| 设置里的一项 | `app/settings.js`（保存）、`app/page-screens.js`（显示）、`data/ui-text.js`（文字）、`app/page.js` 的 `changeSettings`（生效） | 设置不进存档 |

两份规格写得更细：[角色构筑与物品](module-specs/规格-角色构筑与物品.md)、[道具、技能、商店与声音](module-specs/规格-道具技能商店与声音.md)。已有系统能做什么，查[能力索引](system-capability-index.md)。

## 3. 例子：加一个可以调查的东西

1. 在 `design/` 的区域文件和正式文本里写好它在哪里、显示什么；事件、标记和奖励还要登记到[事件登记表](../../design/03-level-design/chapter-01/chapter-01-event-registry-v1.0.md)，否则 `npm test` 会报“游戏有，设计没有”。
2. 区域文件（`data/areas/…`）的 `markers` 加一个位置。
3. `data/ch01-story.js` 加四条：
   - `FLAGS`：记录“看过了”；
   - `DIALOGUES`：显示的文字；
   - `INTERACTABLES`：把位置、名字和事件连起来，类型用 `observable`；
   - `EVENTS`：类型 `observe`，写清什么时候能看、看完设置哪个标记。
4. 要给奖励，在 `data/rewards.js` 加一条。
5. 要让“全部内容”的自动演示经过它，在 `data/autopilot-routes.js` 加一段标着 `detour` 的路线。**放在本区域最后一个存档点的步骤之后。** 插在前面会让旧存档读不进来，除非同时改 `data/checkpoints.js` 的 `planStepIndex`，并在 `save/save-relocations.js` 写转换。

`CH01-E013`（A02 的旧设施记录）就是这样做的，可以照着写。

## 4. 例子：加一个新区域

1. 设计文件先写好布局、目标和出口。
2. 新建 `data/areas/` 文件，并在 `app/game-data.js` 登记。
3. 前一个区域的出口写 `transition`，指向新区域。
4. 依次补：检查点（`checkpoints.js`）、阶段和目标（`ch01-story.js`）、自动路线（`autopilot-routes.js`）、地图窗口（`world-map.js`）。
5. 先用色块把流程走通，再加背景图。程序画的例子见 `render/ruins-layer.js`。
6. 运行检查。它会指出路线撞墙、存档点够不着、目标缺失等问题。
7. 自动演示走不通，就不算完成。

## 5. 需要先问制作人的事

- 改动存档里的内容。允许时，还要在 `save/save-migrations.js` 写旧存档的转换，并保留旧存档的测试。
- 引入新工具或第三方代码、修改自动部署、修改工程规范。
- 开始第二章以后的内容。

## 6. 现在还做不到的

- 选择用哪种道具（现在用最先得到的）。
- 音乐。

设计和开发的全部差距见[对照登记](../03-progress-records/design-development-sync-register-v0.1.md)。
