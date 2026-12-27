# 素材放在哪里

游戏用的图片和声音都放在这个文件夹。每个素材有固定的文件名，提示词放在旁边，名字相同，结尾是 `.md`。

**图片生成的先后顺序、批次和验收要求，统一看[图片生成任务批次计划 V0.1](../../production/05-assets-and-tools/image-generation-batch-plan-v0.1.md)。** 本轮按第一章优先，先做画风与制作流程样板，再逐批处理场景、核心角色和敌人；第二至第四章暂缓批量制作。

## 1. 做一个素材的步骤

1. 打开素材旁边的 `.md`，复制提示词，附上里面写的参考图，用你的工具生成。
2. 改成表里的文件名，放进表里的文件夹。以后想换，直接覆盖。
3. 在仓库最外层的文件夹启动预览（需要已安装 Node.js）：

   ```powershell
   npm run preview
   ```

   如果 PowerShell 不让运行 npm，改用 `node scripts/preview-art.js`。

4. 打开 <http://localhost:8770/game/?art=1>。**地址最后要有 `?art=1`**，才看得到还没定稿的素材。
5. 用 `.md` 里写的存档，直接到那个地方看。预览有自己的存档，不影响你平时玩的进度。
6. 换了文件以后刷新页面就能看到。文件还没有时，游戏继续用程序画的画面和合成的声音。
7. 满意后告诉 AI“采用”，再由 AI 核对来源和许可，改成所有玩家都能看到。

图片要 PNG；声音要 MP3。

不确定文件放得对不对时，运行下面的命令。它会列出哪些已经放好、哪些还缺，以及文件名、格式或尺寸哪里要改：

```powershell
npm run assets
```

场景改过以后，参考图和存档要重新生成：`npm run previews`（需要 Edge 或 Chrome）。

## 2. 状态

| 状态 | 意思 |
|---|---|
| **可以做** | 提示词写好了，游戏也接好了，放进去就能看 |
| 只差提示词 | 游戏已经接好，参考图和存档也有了。画风要先看样板，定了再批量写提示词；现在自己写提示词试做，放进去也能看 |
| 等提示词 | 位置定了，提示词和游戏里的连接还没有做。先放文件也不会显示；图片还会让测试报“没有登记” |
| 临时图 | 游戏里已经有图，以后重做。提示词在[图片素材目录](../../production/05-assets-and-tools/art-asset-catalog-v0.1.md) |

## 3. 场景 `game/asset/backgrounds/`

每张场景图都一样：

- 位置照着参考图。参考图里没有的东西（水、水位、闸门、人物、敌人、谜题的机关）由游戏画在图上，**图里不要画**。
- 参考图里水道是干的、门口是空的，这是对的。
- 画风照着[村庄图](a_detailed_top_down_isometric_ish_pixel_art_rpg.png)。

| 区域 | 文件名 | 状态 |
|---|---|---|
| 第一章 A01、A06，第四章 A07 边境村庄 | `../a_detailed_top_down_isometric_ish_pixel_art_rpg.png` | 临时图 |
| 第一章 A02 枯溪小径 | `ch01-a02-dry-creek-trail.webp` | 临时图 |
| 第一章 A03 枯溪森林 | `ch01-a03-dry-creek-forest.webp` | 临时图 |
| 第一章 A04 旧水道遗迹 | `ch01-a04-old-waterway-ruins.png` | 只差提示词（[位置参考图](../../production/05-assets-and-tools/preview/ch01-a04-layout.png)、[存档](../../production/05-assets-and-tools/preview/ch01-a04-save.json)） |
| 第一章 A05 源流节点 | `ch01-a05-sourceflow-node.png` | 只差提示词（[位置参考图](../../production/05-assets-and-tools/preview/ch01-a05-layout.png)、[存档](../../production/05-assets-and-tools/preview/ch01-a05-save.json)） |
| 第二章 A01 旧商路 | `ch02-a01-old-trade-road.png` | 只差提示词（[位置参考图](../../production/05-assets-and-tools/preview/ch02-a01-layout.png)、[存档](../../production/05-assets-and-tools/preview/ch02-a01-save.json)） |
| 第二章 A02 驿站峡谷 | `ch02-a02-post-canyon.png` | 只差提示词（[位置参考图](../../production/05-assets-and-tools/preview/ch02-a02-layout.png)、[存档](../../production/05-assets-and-tools/preview/ch02-a02-save.json)） |
| 第二章 A03 城市外围 | `ch02-a03-city-outskirts.png` | 只差提示词（[位置参考图](../../production/05-assets-and-tools/preview/ch02-a03-layout.png)、[存档](../../production/05-assets-and-tools/preview/ch02-a03-save.json)） |
| 第二章 A04 生活区 | `ch02-a04-living-quarter.png` | 只差提示词（[位置参考图](../../production/05-assets-and-tools/preview/ch02-a04-layout.png)、[存档](../../production/05-assets-and-tools/preview/ch02-a04-save.json)） |
| 第二章 A05 调节分站 | [`ch02-a05-regulating-station.png`](backgrounds/ch02-a05-regulating-station.md) | **可以做** |
| 第二章 A06 输水廊道 | `ch02-a06-water-corridor.png` | 只差提示词（[位置参考图](../../production/05-assets-and-tools/preview/ch02-a06-layout.png)、[存档](../../production/05-assets-and-tools/preview/ch02-a06-save.json)） |
| 第二章 A07 蓄水室 | `ch02-a07-water-chamber.png` | 只差提示词（[位置参考图](../../production/05-assets-and-tools/preview/ch02-a07-layout.png)、[存档](../../production/05-assets-and-tools/preview/ch02-a07-save.json)） |
| 第二章 A08 守卫大厅 | `ch02-a08-guard-hall.png` | 只差提示词（[位置参考图](../../production/05-assets-and-tools/preview/ch02-a08-layout.png)、[存档](../../production/05-assets-and-tools/preview/ch02-a08-save.json)） |
| 第三章 A01 输水主廊 | `ch03-a01-main-gallery.png` | 只差提示词（[位置参考图](../../production/05-assets-and-tools/preview/ch03-a01-layout.png)、[存档](../../production/05-assets-and-tools/preview/ch03-a01-save.json)） |
| 第三章 A02 分流维护站 | `ch03-a02-divide-station.png` | 只差提示词（[位置参考图](../../production/05-assets-and-tools/preview/ch03-a02-layout.png)、[存档](../../production/05-assets-and-tools/preview/ch03-a02-save.json)） |
| 第三章 A03 失衡边缘 | `ch03-a03-dry-edge.png` | 只差提示词（[位置参考图](../../production/05-assets-and-tools/preview/ch03-a03-layout.png)、[存档](../../production/05-assets-and-tools/preview/ch03-a03-save.json)） |
| 第三章 A04 旧节点聚落 | `ch03-a04-old-node-settlement.png` | 只差提示词（[位置参考图](../../production/05-assets-and-tools/preview/ch03-a04-layout.png)、[存档](../../production/05-assets-and-tools/preview/ch03-a04-save.json)） |
| 第三章 A05 维护者记录区 | `ch03-a05-keepers-records.png` | 只差提示词（[位置参考图](../../production/05-assets-and-tools/preview/ch03-a05-layout.png)、[存档](../../production/05-assets-and-tools/preview/ch03-a05-save.json)） |
| 第三章 A06 双节点试验场 | `ch03-a06-proving-ground.png` | 只差提示词（[位置参考图](../../production/05-assets-and-tools/preview/ch03-a06-layout.png)、[存档](../../production/05-assets-and-tools/preview/ch03-a06-save.json)） |
| 第三章 A07 第二处节点 | `ch03-a07-second-node.png` | 只差提示词（[位置参考图](../../production/05-assets-and-tools/preview/ch03-a07-layout.png)、[存档](../../production/05-assets-and-tools/preview/ch03-a07-save.json)） |
| 第四章 A01 中央核心外围 | `ch04-a01-core-outskirts.png` | 只差提示词（[位置参考图](../../production/05-assets-and-tools/preview/ch04-a01-layout.png)、[存档](../../production/05-assets-and-tools/preview/ch04-a01-save.json)） |
| 第四章 A02 修复团体营地 | `ch04-a02-repairers-camp.png` | 只差提示词（[位置参考图](../../production/05-assets-and-tools/preview/ch04-a02-layout.png)、[存档](../../production/05-assets-and-tools/preview/ch04-a02-save.json)） |
| 第四章 A03 外围维护区 | `ch04-a03-outer-works.png` | 只差提示词（[位置参考图](../../production/05-assets-and-tools/preview/ch04-a03-layout.png)、[存档](../../production/05-assets-and-tools/preview/ch04-a03-save.json)） |
| 第四章 A04 核心控制室 | `ch04-a04-control-room.png` | 只差提示词（[位置参考图](../../production/05-assets-and-tools/preview/ch04-a04-layout.png)、[存档](../../production/05-assets-and-tools/preview/ch04-a04-save.json)） |
| 第四章 A05 守护室 | `ch04-a05-guard-hall.png` | 只差提示词（[位置参考图](../../production/05-assets-and-tools/preview/ch04-a05-layout.png)、[存档](../../production/05-assets-and-tools/preview/ch04-a05-save.json)） |
| 第四章 A06 源流汇合之地 | `ch04-a06-confluence.png` | 只差提示词（[位置参考图](../../production/05-assets-and-tools/preview/ch04-a06-layout.png)、[存档](../../production/05-assets-and-tools/preview/ch04-a06-save.json)） |

## 4. 人物 `game/asset/characters/`

| 人物 | 文件名 | 状态 |
|---|---|---|
| 岚（主角） | `player/player-sprite-sheet.png` | 临时图 |
| 伊芙 | `npc/eve-sprite-sheet.png` | 临时图 |
| 维恩 | `npc/vayne.png` | 等提示词 |
| 瑟恩 | `npc/theron.png` | 等提示词 |
| 看井的人 | `npc/well-keeper.png` | 等提示词 |
| 换货的人 | `npc/trader.png` | 等提示词 |
| 居民（两种） | `npc/resident-1.png`、`npc/resident-2.png` | 等提示词 |
| 取水的人 | `npc/water-fetcher.png` | 等提示词 |
| 照看节点的人 | `npc/node-keeper.png` | 等提示词 |
| 等水的人 | `npc/waiting-villager.png` | 等提示词 |
| 修复团体的人 | `npc/repairer.png` | 等提示词 |
| 石湾来的人 | `npc/stone-bay-visitor.png` | 等提示词 |

## 5. 敌人 `game/asset/characters/enemies/`

| 敌人 | 文件名 | 状态 |
|---|---|---|
| 林间袭击者 | `forest-raider.webp` | 临时图 |
| 投石装置 | `thrower.png` | 等提示词 |
| 持盾守卫 | `warden.png` | 等提示词 |
| 奔角兽 | `charger.png` | 等提示词 |
| 第一章 Boss 守护者 | `guardian.png` | 等提示词 |
| 第二章 Boss 闸口守卫 | `gatekeeper.png` | 等提示词 |
| 第三章 Boss 失衡守护体 | `overflow.png` | 等提示词 |
| 第四章 Boss 核心守卫 | `core-guardian.png` | 等提示词 |

## 6. 声音 `game/asset/audio/`

现在的声音都由程序合成，没有声音文件。完整清单和触发时机见[声音设计](../../design/05-ui-audio/music-and-sound-design-v0.1.md)第 5.7 节。

### 6.1 音效 `effects/`

下面 32 个都**可以做**：点文件名打开提示词，生成后放进 `effects/`，就能在预览里听到。

其中 14 个已经放了候选（2026-12-27，用 Kenney 的免费声音制作，任务 0214），等制作人试听；表里写着“候选”。不满意就直接覆盖。

| 种类 | 声音 | 文件名 |
|---|---|---|
| 战斗 | 挥动武器 | [`swing.mp3`](audio/effects/swing.md)（候选） |
| 战斗 | 打中敌人 | [`hit-enemy.mp3`](audio/effects/hit-enemy.md)（候选） |
| 战斗 | 主角受击 | [`hit-player.mp3`](audio/effects/hit-player.md)（候选） |
| 战斗 | 攻击被挡住 | [`blocked.mp3`](audio/effects/blocked.md)（候选） |
| 战斗 | 敌人准备攻击 | [`warning.mp3`](audio/effects/warning.md) |
| 战斗 | 使用武器技能 | [`skill.mp3`](audio/effects/skill.md) |
| 战斗 | Boss 改变招式 | [`rumble.mp3`](audio/effects/rumble.md) |
| 战斗 | 放水冲敌人 | [`flood.mp3`](audio/effects/flood.md) |
| 战斗 | 战斗失败 | [`fail.mp3`](audio/effects/fail.md) |
| 行动和物品 | 泥土上的脚步 | [`step-earth.mp3`](audio/effects/step-earth.md)（候选） |
| 行动和物品 | 石地上的脚步 | [`step-stone.mp3`](audio/effects/step-stone.md)（候选） |
| 行动和物品 | 使用草药 | [`heal.mp3`](audio/effects/heal.md) |
| 行动和物品 | 获得物品 | [`gain.mp3`](audio/effects/gain.md)（候选） |
| 行动和物品 | 更换装备 | [`equip.mp3`](audio/effects/equip.md)（候选） |
| 行动和物品 | 升级 | [`level-up.mp3`](audio/effects/level-up.md) |
| 行动和物品 | 使用感知 | [`perceive.mp3`](audio/effects/perceive.md) |
| 界面和提示 | 打开窗口 | [`window-open.mp3`](audio/effects/window-open.md)（候选） |
| 界面和提示 | 关闭窗口 | [`window-close.mp3`](audio/effects/window-close.md)（候选） |
| 界面和提示 | 目标更新 | [`objective.mp3`](audio/effects/objective.md) |
| 界面和提示 | 存档成功 | [`saved.mp3`](audio/effects/saved.md) |
| 界面和提示 | 操作不成功 | [`refused.mp3`](audio/effects/refused.md)（候选） |
| 机关和水 | 操作机关 | [`mechanism.mp3`](audio/effects/mechanism.md)（候选） |
| 机关和水 | 水流改道 | [`water-turned.mp3`](audio/effects/water-turned.md) |
| 机关和水 | 沉重的闸门 | [`heavy-gate.mp3`](audio/effects/heavy-gate.md)（候选） |
| 机关和水 | 敲三下管子 | [`pipe-knock.mp3`](audio/effects/pipe-knock.md)（候选） |
| 机关和水 | 分站启动 | [`station-start.mp3`](audio/effects/station-start.md) |
| 节点 | 第一处节点恢复 | [`node-restored.mp3`](audio/effects/node-restored.md) |
| 节点 | 旧节点恢复 | [`small-node.mp3`](audio/effects/small-node.md) |
| 节点 | 第二处节点能转了 | [`weak-node.mp3`](audio/effects/weak-node.md) |
| 节点 | 两处节点连接 | [`link-joined.mp3`](audio/effects/link-joined.md) |
| 节点 | 暂停连接 | [`link-paused.mp3`](audio/effects/link-paused.md) |
| 节点 | 恢复连接 | [`link-resumed.mp3`](audio/effects/link-resumed.md) |

### 6.2 其他

| 种类 | 文件夹和文件名 | 状态 |
|---|---|---|
| 环境声（8 种） | `ambience/`，用 [sounds.js](../data/sounds.js) 里的名称，去掉 `sound.` | 等提示词 |
| 音乐 | `music/` | 游戏还不能播放场景音乐，要先开发 |
