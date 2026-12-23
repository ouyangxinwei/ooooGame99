# 素材放在哪里

游戏用的图片和声音都放在这个文件夹。每个素材有固定的文件名，提示词放在旁边，名字相同，结尾是 `.md`。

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

## 2. 状态

| 状态 | 意思 |
|---|---|
| **可以做** | 提示词写好了，游戏也接好了，放进去就能看 |
| 等提示词 | 位置定了，提示词和游戏里的连接还没有做。先放文件也不会显示；图片还会让测试报“没有登记” |
| 临时图 | 游戏里已经有图，以后重做。提示词在[图片素材目录](../../production/05-assets-and-tools/art-asset-catalog-v0.1.md) |

## 3. 场景 `game/asset/backgrounds/`

| 区域 | 文件名 | 状态 |
|---|---|---|
| 第一章 A01、A06，第四章 A07 边境村庄 | `../a_detailed_top_down_isometric_ish_pixel_art_rpg.png` | 临时图 |
| 第一章 A02 枯溪小径 | `ch01-a02-dry-creek-trail.webp` | 临时图 |
| 第一章 A03 枯溪森林 | `ch01-a03-dry-creek-forest.webp` | 临时图 |
| 第一章 A04 旧水道遗迹 | `ch01-a04-old-waterway-ruins.png` | 等提示词 |
| 第一章 A05 源流节点 | `ch01-a05-sourceflow-node.png` | 等提示词 |
| 第二章 A01 旧商路 | `ch02-a01-old-trade-road.png` | 等提示词 |
| 第二章 A02 驿站峡谷 | `ch02-a02-post-canyon.png` | 等提示词 |
| 第二章 A03 城市外围 | `ch02-a03-city-outskirts.png` | 等提示词 |
| 第二章 A04 生活区 | `ch02-a04-living-quarter.png` | 等提示词 |
| 第二章 A05 调节分站 | [`ch02-a05-regulating-station.png`](backgrounds/ch02-a05-regulating-station.md) | **可以做** |
| 第二章 A06 输水廊道 | `ch02-a06-water-corridor.png` | 等提示词 |
| 第二章 A07 蓄水室 | `ch02-a07-water-chamber.png` | 等提示词 |
| 第二章 A08 守卫大厅 | `ch02-a08-guard-hall.png` | 等提示词 |
| 第三章 A01 输水主廊 | `ch03-a01-main-gallery.png` | 等提示词 |
| 第三章 A02 分流维护站 | `ch03-a02-divide-station.png` | 等提示词 |
| 第三章 A03 失衡边缘 | `ch03-a03-dry-edge.png` | 等提示词 |
| 第三章 A04 旧节点聚落 | `ch03-a04-old-node-settlement.png` | 等提示词 |
| 第三章 A05 维护者记录区 | `ch03-a05-keepers-records.png` | 等提示词 |
| 第三章 A06 双节点试验场 | `ch03-a06-proving-ground.png` | 等提示词 |
| 第三章 A07 第二处节点 | `ch03-a07-second-node.png` | 等提示词 |
| 第四章 A01 中央核心外围 | `ch04-a01-core-outskirts.png` | 等提示词 |
| 第四章 A02 修复团体营地 | `ch04-a02-repairers-camp.png` | 等提示词 |
| 第四章 A03 外围维护区 | `ch04-a03-outer-works.png` | 等提示词 |
| 第四章 A04 核心控制室 | `ch04-a04-control-room.png` | 等提示词 |
| 第四章 A05 守护室 | `ch04-a05-guard-hall.png` | 等提示词 |
| 第四章 A06 源流汇合之地 | `ch04-a06-confluence.png` | 等提示词 |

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

| 种类 | 文件夹和文件名 | 状态 |
|---|---|---|
| 音效：分站启动 | [`effects/station-start.mp3`](audio/effects/station-start.md) | **可以做** |
| 其他音效（31 种） | `effects/`，用 [sounds.js](../data/sounds.js) 里的名称，去掉 `sound.` | 等提示词 |
| 环境声（8 种） | `ambience/`，命名方法相同 | 等提示词 |
| 音乐 | `music/` | 游戏还不能播放场景音乐，要先开发 |
