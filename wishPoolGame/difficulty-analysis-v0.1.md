# 许愿池事项难度分析报告（初步评估） V0.1

- 日期：2026-12-23
- 状态：初步分析参考（**非**制作人决定、**非**正式排期、**非**开发依据）
- 依据范围：截至 2026-12-23 对 `main` 分支 `wishPoolGame/` 下 事项目录与编号文件夹（01–12），以及跨目录通用事项（todoCommon/04、todoCommon/29）、`11-teleport-points/draft-v0.1.md` 及主题目录 `01`–`11` 各 `README.md` 的核对。
- 说明：本报告基于当前项目基线（固定 `960×540` 单屏、纯前端本地存档、已有固定逻辑步进 / 种子随机数 / 自动模拟）评估工程复杂度、耦合范围与维护风险，不改变当前制作优先级，也不替代正式 Design 或代码审计。

## 1. 难度总览（按综合难度从低到高）

| 梯队 | 项目 | 对应文件 | 综合难度 | 核心瓶颈 |
|---|---|---|---|---|
| **1. 低～中低** | `todoCommon/29` Claude Code 工作量统计工具完善 | [todoCommon/29](../todoCommon/已完成/29-claude-code-workload-tracking/README.md) | 低～中 | 仅工具层改动，需覆盖 Esc 中断与会话自动关联 |
| **1. 低～中低** | `02` 无障碍与个性化 | [02-accessibility-personalization/README.md](暂时不做/02-accessibility-personalization/README.md) | 低～中 | 已有音量/字号，扩展 UI 不难，难在完整测试覆盖 |
| **1. 低～中低** | `04` 成就、统计与挑战 | [04-achievements-player-statistics/README.md](优先做/04-achievements-player-statistics/README.md) | 中低 | 可复用任务/事件数据，重点是统一触发钩子 |
| **1. 低～中低** | `10` 拍照、录像与分享 | [10-photo-video-sharing/README.md](暂时不做/10-photo-video-sharing/README.md) | 低～中 | 截图简单；稳定录视频导出跨浏览器兼容性坑多 |
| **2. 中等** | `05` 过程记录、回放与幽灵 | [05-gameplay-recording-replay/README.md](已完成/05-gameplay-recording-replay/README.md) | 中 | **已有固定步进+种子随机**；难点在跨版本兼容与体积 |
| **2. 中等** | `todoCommon/04` AI-First 与提示词体系 | [todoCommon/04](../todoCommon/优先做/04-ai-first-development/README.md) | 工程低 / 治理中高 | 写文档不难，难在长期版本化、实证验证与不流于形式 |
| **2. 中等** | `11` 传送点（跨章节返回） | [11-teleport-points/draft-v0.1.md](暂时不做/11-teleport-points/draft-v0.1.md) | 中高 | 需改设计规则 4.4、拆分存档“进度/位置”、改 `withPuzzleFlags` |
| **3. 中高** | `01` 大型世界与滚动摄像机 | [01-large-world-camera/README.md](暂时不做/01-large-world-camera/README.md) | 中高 | 需突破固定 `960×540` 单屏，牵动渲染/地图/加载体系 |
| **3. 中高** | `12` 解谜研究与多引擎积累 | [12-puzzle-mechanics-cross-engine-study](已完成/12-puzzle-mechanics-cross-engine-study/README.md) | 单点低 / 全量高 | 难点在 Godot/Unity/UE 三套真实可运行代码的持续维护 |
| **3. 中高** | `07` 程序化地图与随机内容 | [07-procedural-generation/README.md](优先做/07-procedural-generation/README.md) | 高 | 算法不难，难在规则约束与**可通关性自动验证** |
| **4. 高（重耦合/重运维）** | `08` 动态环境与世界模拟 | [08-dynamic-world-simulation/README.md](优先做/08-dynamic-world-simulation/README.md) | 高 | 跨移动/战斗/NPC/解谜/存档，状态组合与剧情穿帮风险大 |
| **4. 高（重耦合/重运维）** | `09` NPC 行为与关系模拟 | [09-npc-behavior-relationship/README.md](暂时不做/09-npc-behavior-relationship/README.md) | 高 | 从对话/委托跳到持续日程+关系演化，调试和测试成本极高 |
| **4. 高（重耦合/重运维）** | `03` 在线账号与云同步 | [03-online-account-cloud-sync/README.md](暂时不做/03-online-account-cloud-sync/README.md) | 高 | 需引入后端、冲突合并、离线重连、隐私合规与持续运维 |
| **4. 高（重耦合/重运维）** | `06` Mod 与第三方扩展 | [06-mod-content-extension/README.md](暂时不做/06-mod-content-extension/README.md) | 极高 | 包规范、版本兼容、校验与**安全隔离**，架构门槛最高 |

## 2. 关键判断与建议（仅供参考）

1. **最容易“低估但越拖越贵”：`11-teleport-points`**
   - 它是目前唯一有具体草案（`draft-v0.1.md`）的项目。真正难点不在传送动画，而在于**存档把“主线进度”和“当前位置”绑死了**，且 `withPuzzleFlags` 与地图选择按当前章节计算，加上第一章 A01–A06 为单向出口。
   - 如草案第 8 节所述，越早在第三章前决定 P1–P7，后续存档改造成本越低。

2. **性价比最高、已有底座：`05`、`04` 及通用工具类 `todoCommon/29`**
   - `05`（回放/幽灵）可直接利用已有的固定逻辑步进、种子随机与自动模拟能力；先做**单版本失败现场复现或路线回放**，难度比从零做低很多。
   - `04`（成就/统计）可复用现有等级、任务、奖励与事件数据。
   - `todoCommon/29` 不碰游戏本体与存档，风险最低。

3. **容易“范围失控”：`12` 与 `todoCommon/04`**
   - `12` 当前 `C01` 参考模型已跑通 18 项测试；但若过早同时铺开 Godot + Unity + Unreal 三引擎工程，维护工作量会随机制数成倍增长。
   - `todoCommon/04` 的难度不在技术，而在克制——避免沉淀出一堆未实证验证、无人使用的提示词。

4. **现阶段不建议轻易启动：`03` / `06` / `08` / `09`**
   - 这些主题会显著增加项目维度（引入服务端运维、安全沙箱或复杂的跨系统世界状态），在第一章/主线尚未定型前投入产出比最低。

## 3. 建议切入顺序（不代表排期）

- 需趁早拍板边界：`11-teleport-points`（第三章前先确认 P1–P7）。
- 顺着现有底座低风险推进：`todoCommon/29`、`02`、`04`、`05`（单版本复现/回放）。

## 4. 关联

- [许愿池总览](README.md)
- [许愿池收集、整理与转化流程](workflow-v0.1.md)
