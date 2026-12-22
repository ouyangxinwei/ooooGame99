# 0174：拆分过长的文件

- 大小：中
- 状态：已完成
- 执行者：Claude Code　　审核者：独立子代理（没有参与实现）
- 工程规范版本：v0.1（第 3.3 节，文件不超过 400 行）

## 做法
只搬代码，不改行为、规则和存档。

| 原文件 | 拆出 | 行数 |
|---|---|---|
| `app/controller.js` | `app/session-saves.js`（存档）、`app/player-notices.js`（提示条） | 481 → 307 |
| `app/bootstrap.js` | `app/page.js`（页面）、`app/page-sound.js`（声音）、`app/browser.js`（浏览器小工具） | 452 → 111 |
| `render/canvas-renderer.js` | `render/greybox-layer.js`（色块） | 471 → 368 |

`data/ch01-story.js`、`data/autopilot-routes.js` 是内容清单，前后互相引用，不拆，理由写在文件开头。

## 审核和结果
- 独立审核逐行对比新旧代码，没有发现行为差别。扩展手册有 4 处说得不完整，已补。
- 原有测试没有修改，全部通过。六个区域、有图和无图、事件前后共 24 种情形的绘制命令逐条相同（只有大小为 0、看不见的矩形颜色不同）。
