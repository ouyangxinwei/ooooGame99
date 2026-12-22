# 0113｜A01 玩家与伊芙角色图集接入

> **已归档（2026-12-22）。** 最终结果见[归档索引](README.md)；游戏规则以 `design/` 为准。文中的状态和“待实施”是当时的记录。

- 状态：代码接入完成，等待 Pages 发布与人工画面验收
- 范围：仅 CH01-A01；不改变 A01/A06 共享碰撞数据、交互点、剧情、存档结构或正式版本号。

## 素材
- 来源：`asset/characters/player/player-sprite-sheet.png`、`asset/characters/npc/eve-sprite-sheet.png`
- 运行时副本：`game/asset/characters/player/player-sprite-sheet.png`、`game/asset/characters/npc/eve-sprite-sheet.png`
- 图集规格：1024×1024，4×4，每格 256×256。
- 运行时只读取 game/asset 下资源，兼容 Pages 当前仅发布 game/ 目录的方式。

## 接入规则
- A01 背景之上绘制伊芙与玩家；伊芙仍使用原 marker ID 和位置作为交互锚点。
- 玩家朝向行映射：south=0、west=1、east=2、north=3；移动时使用第 2 列静态帧。
- 角色脚底锚定现有逻辑坐标；玩家碰撞仍为 playerHalfSize=8。
- 任一图片未加载或加载失败时回退原 marker/玩家灰盒绘制。
- A06 不加载角色图集，继续使用原有灰盒；不修改共享 obstacles/decor。

## 验收
- 单元测试覆盖 A01 背景+角色绘制、方向帧选择、资源未加载回退、A06 隔离。
- GitHub Actions 成功仅证明自动化构建/测试通过；真实 Pages 视觉效果仍需浏览器人工验收。
- 当前素材轮廓可能存在少量绿色边缘残留，接入后需在实际背景上检查；如明显影响观感，再针对边缘去色，不误删服装本身的绿色区域。
