# 第二章 A05 调节分站：背景图

- **生成后放在：** `game/asset/backgrounds/ch02-a05-regulating-station.png`
- **尺寸：** 16:9，最好 1920×1080。
- **参考图（一起附上）：**
  1. [位置参考图](../../../production/05-assets-and-tools/preview/ch02-a05-layout.png)：东西的位置要和它一样。
  2. [村庄图](../a_detailed_top_down_isometric_ish_pixel_art_rpg.png)：画风要和它一样。

## 提示词

```text
Use the first attached image ONLY as the exact layout plan, and the second attached image ONLY as the art style.

Refined high-resolution pixel art for an original 2D top-down fantasy adventure RPG.
A cohesive natural fantasy world, carefully clustered pixels, crisp readable silhouettes,
rich but controlled natural colors, consistent pixel density, soft daylight from the upper left.
Top-down game view with slightly visible front faces.

A complete top-down map, 16:9: an ancient water regulating station, one large old stone hall standing on open land.
Keep every object at exactly the same place and size as in the layout plan.
The hall fills 19-81% across and 14-91% down: a floor of old stone slabs with weathered stone walls around it,
and three heavy square stone pillars in the upper left, lower left and lower right corners.
Dry grass and earth outside the hall.
In the middle, 44-56% across and 42-59% down: a heavy regulating machine of stone and dark metal
with one great copper wheel.
An EMPTY, DRY stone channel comes from the top edge at 50% across down to the machine.
Another EMPTY, DRY stone channel leaves the right side of the machine at 50% down, turns down at 58% across
and runs to the bottom edge.
On the upper wall, 62-79% across and 17-33% down: a metal frame with four EMPTY upright glass tubes and measuring marks.
In the upper wall, 29-42% across: a row of window openings. Beyond the wall, 20-46% across and 0-14% down:
the silhouette of an old city far away.
A dirt road leaves the hall at the bottom edge, 62-67% across.
The floor where people walk stays clear and calm.

Original design. No water anywhere, no people, no creatures, no text, no letters, no arrows, no logo, no UI,
no frame, no watermark.
```

## 为什么不画水

水道里的水和玻璃管里的水位会随剧情变化，由游戏画在图上面。图里画了水，就看不出分站有没有启动。

## 怎样看效果

1. 按[素材说明](../README.md)第 1 节打开 `?art=1` 的预览。
2. 选“读取存档”，导入[这个存档](../../../production/05-assets-and-tools/preview/ch02-a05-save.json)，再继续游戏。人物就站在分站里。
3. 和瑟恩谈完，分站启动。这时检查：
   - 水是不是正好在水道里；
   - 水位是不是正好在四根玻璃管里；
   - 人物会不会走进机器或墙里；
   - 人物和路看得清不清楚。
4. 位置差一点很正常。告诉 AI“哪里偏了多少”，可以改提示词重做，也可以由 AI 微调游戏里的位置。

## 做完后填写

- 生成工具和日期：
- 用了哪些参考图：
- 能不能商用、修改和放进游戏：
