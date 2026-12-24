# asset/ 原始输入与实验素材

此目录不再承担游戏运行时素材目录的职责。游戏运行时素材统一存放在 `game/asset/`。

## 保留内容

- `create-a-high-quality-pixel-art-game-background-fo.webp`、`forest_monster_cutout.png`：地图背景合成脚本 `scripts/a02-background.js`、`scripts/a03-background.js` 的原始输入；同时供历史实验 0096 使用。
- `forest_lighting_overlay.png`、`adventurer_sprite_cutout.png`：历史实验 0096 的 P0 美术评审样张，实验通过相对路径只读引用本目录。
- `characters/player/player-sprite-sheet.png.jpg`、`characters/npc/eve-sprite-sheet.png.jpg`：角色透明化处理的原始输入，由 `scripts/prepare_character_sprites.py` 读取。

## 不再保留的重复产物

处理后的角色 PNG 只写入 `game/asset/characters/`，不再镜像复制到本目录。地图合成脚本读取 `game/asset/a_detailed_top_down_isometric_ish_pixel_art_rpg.png`，不再依赖本目录中的重复副本。

## 素材来源与许可

旧的 0096 提示词（P0-01 至 P0-04）已[归档](../production/90-archive/visual-design/0096-image-prompts.md)，不要再用来生成新图。保留素材的来源和许可仍待确认，发布前必须解决。重新制作图片时，使用[图片素材目录](../production/05-assets-and-tools/art-asset-catalog-v0.1.md)中的规格和提示词；画面要求见[视觉规范](../design/04-visual-art/game-visual-style-standard-v0.1.md)。
