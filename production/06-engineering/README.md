# 06-engineering 工程规范与决策记录

本目录维护《沉寂之境》的工程规范、技术决策和工程学习资料。

**当前工程规范：[software-development-standard-v0.1.md](software-development-standard-v0.1.md)**（当前生效，制作人于 2026-12-20 批准）

## 1. 文件与定位

| 文件 | 定位 | 说明 |
|---|---|---|
| [software-development-standard-v0.1.md](software-development-standard-v0.1.md) | **强制规范** | 目录、模块、状态、日志、错误、数据、存档实现、测试、TODO、依赖与部署的执行条款。 |
| 本文件 | 目录说明与决策记录 | 当前生效版本、版本管理规则、技术决策。 |
| [software-engineering-learning-track-v0.1.md](software-engineering-learning-track-v0.1.md) | 学习路线（非强制） | 工程学习目标、What/How 沉淀、原则背景。已写进工程规范的条款，以工程规范为准。 |
| [engine-independent-development-roadmap-v0.1.md](engine-independent-development-roadmap-v0.1.md) | 预留路线（非强制） | 正式引擎未定前的长期路线。当前 MPG 是轻量 Web 实现，不等于已选定正式引擎。 |
| [puzzle-mechanics-cross-engine-study-plan-v0.1.md](puzzle-mechanics-cross-engine-study-plan-v0.1.md) | 研究规划（非强制） | 解谜机制研究范围、S0–S4 阶段、三引擎对照和验证门槛；不决定正式引擎。 |
| [puzzle-study/README.md](puzzle-study/README.md) | 解谜机制研究资料库 | P01–P10 机制目录、统一研究卡模板和首批候选清单；当前只完成 S0 框架。 |
| [test-evidence-and-area-testing-v0.1.md](test-evidence-and-area-testing-v0.1.md) | 当前参考 | 验证证据等级、直接测试某个区域的方法。 |
| [extension-manual-v0.1.md](extension-manual-v0.1.md) | **扩展手册** | 想加内容时先看：改哪个文件、怎样检查、哪些事要先问制作人。 |
| [content-number-table.md](content-number-table.md) | 数值总表（自动生成） | 由 `npm run check -- --write` 从 `game/data/` 生成；`npm run check` 检查内容。 |
| [module-specs/](module-specs/) | 模块规格 | 已实现模块的接口、数据归属和替换方法。 |
| [foundation-proposals/](foundation-proposals/README.md) | 工程提案（非强制） | 底座、扩展和工具设想，大多未实现。 |
| [system-capability-index.md](system-capability-index.md) | **共用系统能力索引** | 查询已登记系统的能力、成熟度、代码/测试入口、验证范围、数据扩展点和已知缺口；作为地图开发前复用检查的首要入口。 |
| [reusable-system-registry-and-impact-analysis-v0.1.md](reusable-system-registry-and-impact-analysis-v0.1.md) | **当前生效的复用与影响分析规范** | 维护共用系统能力登记、地图差异边界、AI 按需读取、变更影响分析和分级回归测试；不要求全量遍历历史地图。 |
| [claude-code-workload-tracking-design-v0.2.md](claude-code-workload-tracking-design-v0.2.md) | **当前生效的工程工具设计**（2026-12-20 批准） | Claude Code 工作量自动统计工具设计：显式登记与会话关联、Transcript 事后解析（第一版不依赖 Hooks）、按 message.id 去重的 Token、三口径时间、Git 归属确认、测试人工补录、隐私和 0036 试点边界。v0.1 已被取代，仅作历史追溯。第一版工具：[tools/claude-workload-tracker/](../../tools/claude-workload-tracker/README.md)（2026-12-20 工具验收通过；0036 试点已启动）。 |

## 2. 与其他文档的关系

- 项目级强制规则：[AGENTS.md](../../AGENTS.md)。
- 玩家可见功能与验收：[MPG 实施方案](../01-roadmap/minimum-playable-game-implementation-plan-v0.1.md)。
- 地图/系统能力定位：[共用系统能力索引](system-capability-index.md)（首要入口）；复用规则与影响分析：[共用系统复用登记册与影响范围分析规范](reusable-system-registry-and-impact-analysis-v0.1.md)。
- 任务中的引用方式：[TASK-TEMPLATE](../work-orders/TASK-TEMPLATE.md) 第 1 节记录所依据的规范版本；交付检查直接使用工程规范第 15 节。
- PersonalSkills 等仓库外资料只作通用参考，不作为执行依据（D-003）。

## 3. 规范版本管理

1. 版本号沿用文件名惯例：`-v0.1`、`-v0.2`……
2. 只澄清措辞、不改变义务的修改，可以直接修改原文件，并在文件末尾“修订记录”中追加一行。
3. 增加、删除或改变义务的修改，必须新建版本文件。旧版本在开头状态行注明“已被 vX 取代（日期）”，并保留不删除。同一时间只有一个生效版本。
4. 本文件开头的“当前工程规范”一行是生效版本的唯一记录；`AGENTS.md` 只指向本文件，不写版本号。
5. 每个开发类 Work Order 在第 1 节记录依据的规范版本。新任务默认使用当前生效版本；已开始的任务不自动切换。规范发生重大变更时，由制作人决定是否调整进行中的任务。

## 4. 决策记录

只追加，不改写旧条目。需要推翻某项决定时，追加新条目并注明取代哪一条。

| 编号 | 日期 | 决定 | 理由 | 何时重新评估 |
|---|---|---|---|---|
| D-001 技术形态 | 2026-12-20 | MPG 使用原生 JavaScript 与浏览器原生 ES 模块，不使用构建、打包或转译工具。代码放在 `game/`；`prototype/` 只读，不再追加功能。数据写成只导出纯数据的 `.js` 模块，不用 `fetch` 读取 JSON。本地用静态服务器运行；制作人通过 GitHub Pages 在手机上确认。 | 模块之间依赖关系明确，适合多个 AI 开发者协作；不引入工具链；数据模块可以直接在 Node 测试中加载。 | 正式引擎决策时；或模块数量增长到需要打包优化时。 |
| D-002 测试 | 2026-12-20 | 使用 Node 自带测试运行器，不引入 npm 依赖。根目录 `package.json` 只声明模块类型、Node 版本和测试脚本。本地与 CI 统一使用 Node 26（LTS），版本号只在 `package.json` 维护。测试放在根目录 `tests/`，不部署。规则层不依赖 DOM。暂不引入浏览器测试页和浏览器自动化。 | 零依赖；自动跑通流程可以直接作为回归测试在 Node 中执行。 | 需要验证浏览器专有行为（视口、触屏）且人工检查成本过高时；Node 26 结束维护前。 |
| D-003 外部规范定位 | 2026-12-20 | PersonalSkills 等仓库外资料统一定位为“通用参考”；项目强制条款必须在本仓库内有明确依据。 | 外部文档变化会使 AI 执行结果不可复现、不可审查。 | 不预设。 |
| D-004 部署 | 2026-12-20 | 推送到 main 时自动部署 GitHub Pages。`game/index.html` 存在时只部署 `game/`，否则暂时部署 `prototype/`。部署前必须运行测试；任何一步失败都终止整个 workflow，不改为部署旧原型。只有 `game/index.html` 尚不存在时，才允许在没有测试文件的情况下跳过测试，并且必须在日志中输出“已跳过测试”；`game/index.html` 存在时至少要有一个测试文件。 | Pages 是制作人的手机验收环境，没有外部玩家；测试门禁保证不部署坏掉的版本。 | 出现外部试玩者或正式发布需求时。 |
| D-005 Learning Track | 2026-12-20 | 学习路线保留为非强制文档；可检查的条款以工程规范为准。学习路线本身的措辞调整另建文档维护任务。 | 学习目标和反哺机制有独立价值，混入强制规范会使规范难以检查。 | 文档维护任务执行时。 |
| D-006 规范版本管理 | 2026-12-20 | 按本文件第 3 节执行。 | 避免不同执行者依据不同版本开发。 | 不预设。 |
| D-007 编号 | 2026-12-20 | 规范落地任务占用 0028；MPG 首个开发任务使用 0029。 | 规范落地是独立、有交付物的工作。 | 不适用。 |
| D-008 原 MPG 提示词 | 2026-12-20 | 不审查原 MPG 开发提示词；0029 按 0027 报告 F.1 重新起草。 | 原提示词写于规范确定之前，重写比修订更快、更一致。 | 不适用。 |
| D-009 调试面板 | 2026-12-20 | 游戏画面下方增加实时调试面板；默认显示，提供一个“显示/隐藏”开关，不做设置系统；显示时游戏视口按剩余空间等比缩小，隐藏后恢复全尺寸；开关状态不写入存档。显示内容与验收见 MPG 方案；工程规范只规定它与日志的关系。 | 第一阶段以观察自动跑通为主；手机横屏高度有限，需要能隐藏。 | 进入真人操作体验验收时。 |
| D-010 暂不做 | 2026-12-20 | `.editorconfig` / `.gitattributes` 随 0029 加入；不建独立决策记录文件，改为本节。 | 0028 不产生代码文件；减少文件数量。 | 0029 执行时。 |
| D-011 运行控制层与状态写入路径 | 2026-12-20 | 新增一级目录 `game/app/`，负责主循环驱动、开始/暂停/继续/重开、存档读写协调和模块组装；`main.js` 只启动 `app/`。游戏状态只能由 `rules/` 纯函数或 `save/` 反序列化产生，只有 `app/` 持有并替换当前状态；其他模块只拿到深冻结快照。`render/`、`ui/`、`input/` 可只读导入 `data/`；`ui/` 通过 `app/` 注入的命令函数操作，不导入 `app/`。自动驾驶是纯函数，其状态经 `rules/` 写入游戏状态并随存档保存。 | 两轮独立审查指出：原依赖表下，暂停/重开/导入、地图读取和自动驾驶状态更新都没有合法实现路径。 | 0029 实现后，按实际代码复核一次。 |
| D-012 可重复运行 | 2026-12-20 | 逻辑使用固定步长 1/60 秒，与绘制分离；单帧最多补算 5 步；随机数由带种子的 `core/rng.js` 生成，其状态存入游戏状态和存档；规则层禁止读取系统时间和 `Math.random()`。 | MPG 方案 §3.2 要求同一初始状态下流程可重复，自动跑通还要作为回归测试。 | 出现需要可变步长的玩法时。 |
| D-013 缓存与版本 | 2026-12-20 | 不做构建时版本化。版本号只在 `game/core/version.js` 维护（`0.1.N`，每个交付任务加 1）；`app/` 启动时以不走缓存的方式读取服务器上的版本文件并与已加载版本比较，不一致时在调试面板提示；手机确认在部署约 10 分钟后强制刷新。 | ES 模块各文件独立缓存，入口加参数无法覆盖整棵模块树；在不引入构建工具的前提下，先保证混用能被发现。 | 0029 首次在真实 Pages 和手机上验证后；若混用问题无法接受，另提方案。 |
