# 0217：剑客村庄演示

在第一张地图（A01 边境村庄）上，看代码生成的立体小人动起来、打怪物是什么效果。主角是剑客，穿巫女的衣服。

- 独立保留，不替换正式游戏。`game/` 不引用这里，这里也不读取 `game/`，地图图片和障碍都是 2026-12-29 的副本。
- 人物、怪物、数值和操作都只供演示，不是正式设计。
- 任务卡：[0217](../../production/work-orders/0217-swordsman-village-demo.md)

## 打开

双击 `index.html`，等几秒生成动作。打开后自动演示，按任意操作键就由你接手。

| 按键 | 动作 |
|---|---|
| WASD / 方向键 | 八个方向移动 |
| J | 挥砍，连按三连击 |
| K | 翻滚，途中不受伤 |
| L | 剑气弹 |
| I | 格挡，能把魔眼的光弹弹回去 |
| Z / P | 切换远近 / 暂停 |

网址后面加 `?outfit=white`，换成白衣红袴。

## 文件

| 文件 | 内容 |
|---|---|
| `src/figures.js` | 人物的造型、动作和出图；最后一段是本演示写的，其余取自 miko.html |
| `src/monsters.js` | 五种怪物的造型和出图，取自 miko.html |
| `src/map.js` | 村庄的障碍和遮挡；多加了一块，不让人走到大树后面 |
| `src/sim.js` | 移动、战斗、怪物行为和自动演示 |
| `src/view.js` | 画面、按键和主循环 |
| `tests/sim.test.js` | `node --test experiments/0217-swordsman-village-demo/tests/sim.test.js` |

## 来源

- 人物和怪物代码：制作人自己的改版 `miko.html`，它改自 Baylel-Games/susuki（提交 d68c1d9），MIT 许可，版权声明见 [LICENSE-susuki.txt](LICENSE-susuki.txt)。
- `assets/village.png`：与正式游戏的村庄背景相同，许可仍是 REVIEW_REQUIRED。

## 已知限制

- 怪物的攻击由移动、压扁和变色表现，没有单独画的攻击动作。
- 没有声音、触屏和手柄操作。
