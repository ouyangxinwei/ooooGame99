# 0028｜工程规范落地与开发基础设施校准

> **已归档（2026-12-22）。** 最终结果见[归档索引](README.md)；游戏规则以 `design/` 为准。文中的状态和“待实施”是当时的记录。

## 0. 任务元数据
- 任务编号：0028
- 状态：已完成（代码/文档，部署已实际验证；规范 v0.1 已批准生效）
- 路线：A线（MPG 正式开发前置）
- 所属阶段/章节/功能：MPG 第一阶段开发前的工程规范落地
- 专业领域/部门：工程/技术治理、文档、CI 配置
- 优先级：高（阻塞 0029 MPG 首个开发任务）
- 创建日期 / 最近更新：2026-12-20 / 2026-12-20
- 执行责任人（唯一）：AI 执行者（Claude Code）
- 参与角色/协作者：参谋（索引维护、初审）
- 审查者：制作人
- 集成责任人（如适用）：不适用
- 制作人审批：已批准执行（2026-12-20）；规范 v0.1 已于 2026-12-20 批准生效
- 依据工程规范版本：不适用（本任务负责建立 v0.1）

## 1. 背景与目标
- 为什么需要这项工作：0027 审查结论是，项目的工程原则已有基础，但缺少可执行的统一约定；技术形态、测试运行方式、外部规范定位、部署方式等前置决定也尚未写入仓库。在这种状态下派发 MPG 开发，代码结构会由第一个执行者临时决定。
- 期望解决的问题：
  - 把制作人已作出的决定写入仓库；
  - 建立工程规范 v0.1；
  - 补齐 MPG 方案中的调试面板要求；
  - 消除规范来源优先级冲突；
  - 让任务模板能引用规范版本；
  - 让部署流程能在测试不通过时阻止部署。
- 成功结果：0029 可以直接引用“工程规范 v0.1”派发；后续开发者不需要再从聊天记录中寻找决定。

## 2. 任务关系（协作网络）
- 父目标/拆分来源：0027 审查报告第 G 节步骤 1–6，以及第 4 步“部署”决定。
- 前置依赖：0027 审查报告（INPUT_FROM，已完成）；第 4 节列出的制作人决定（已作出）。
- 可并行任务：无。本任务修改多份共享规则文件，应由一个执行者顺序完成。
- 输入来源：0027 审查报告 D、E、F 节；本文件第 4 节“制作人决定”。
- 本任务交付给：0029 MPG 首个开发任务。
- 后续任务：
  - 0029：MPG 首个开发任务，按 0027 报告 F.1 起草；
  - 文档维护任务（另行编号）：Learning Track 定位调整、引擎路线补充与 MPG 的关系、组织规范措辞调整、修复 0027 勘误附录中的失效链接。
- 关联任务：0027。
- 关系类型：INPUT_FROM（0027）、BLOCKS（0029）
- 关系说明：0029 依赖本任务交付的工程规范 v0.1、调试面板要求和带测试门禁的部署流程。

## 3. 执行者开始前必须阅读
- 权威设计/规则：
  - `AGENTS.md`
  - `production/work-orders/0027-engineering-standard-audit-and-development-system-calibration.md`：重点读第 6 节审查报告的 B、D、E、F、H 节
  - `production/06-engineering/software-engineering-learning-track-v0.1.md`：§6、§9、§10 是规范迁入内容的来源
  - `production/01-roadmap/minimum-playable-game-implementation-plan-v0.1.md`
  - `production/01-roadmap/development-approach-and-maturity-standard-v0.1.md`
  - `production/production-document-index-v0.1.md`、`production/README.md`
  - `production/work-orders/README.md`、`production/work-orders/TASK-TEMPLATE.md`
- 相关代码/资源：`.github/workflows/deploy-prototype.yml`、`.github/workflows/README.md`、`prototype/README.md`
- 前置任务交付：0027 审查报告。
- 其他上下文：本文件第 4 节的“制作人决定”就是本任务的依据，不需要再查找聊天记录。

## 4. 执行指令（可直接复制给 AI/开发者）

### 目标

把制作人已作出的工程决定写入仓库，建立《沉寂之境》工程规范 v0.1，并完成相关文档、模板和部署流程的最小修改，使 0029 可以直接引用规范派发。

### 制作人决定（2026-12-20，本任务的执行依据）

| 编号 | 决定 |
|---|---|
| D-001 技术形态 | MPG 使用原生 JavaScript 与浏览器原生 ES 模块，不使用任何构建、打包或转译工具。代码放在仓库根目录新建的 `game/`；`prototype/` 保留为只读参考，不再追加功能。数据（地图、NPC、事件、文本等）写成只导出纯数据的 `.js` 模块，不通过 `fetch` 读取 JSON。本地运行使用静态服务器（例如 Python 自带的 `http.server`）；制作人通过 GitHub Pages 在手机上确认。 |
| D-002 测试 | 使用 Node 自带的测试运行器（`node --test`），不引入任何 npm 依赖。允许在仓库根目录添加最小 `package.json`（只声明 `"type": "module"`、Node 版本和测试脚本；不含 dependencies，不含构建脚本）。本地和 GitHub Actions 统一使用 Node 26（LTS）主版本，版本号只在一处维护。测试文件统一放在仓库根目录的 `tests/`，不进入 Pages 部署内容。规则层不得依赖 DOM，以便单元测试和自动跑通流程都能在 Node 中运行。暂不引入浏览器测试页和浏览器自动化工具。 |
| D-003 外部规范定位 | PersonalSkills 等仓库外资料在本项目中统一定位为“通用参考”。项目强制条款必须在本仓库内有明确依据。 |
| D-004 部署 | 保持推送到 main 时自动部署 GitHub Pages。`game/` 有可运行入口后，Pages 只部署 `game/`，旧原型不再部署。部署前必须运行测试；任何一步失败，整个 workflow 立即终止，不得改为部署旧原型来绕过失败。只有 `game/index.html` 尚不存在时，才允许在没有测试文件的情况下跳过测试，并且必须在运行日志中明确输出“已跳过测试”；`game/index.html` 存在时，至少要有一个测试文件，否则视为失败。 |
| D-005 Learning Track | 保留为学习路线；其中可检查的条款迁入工程规范。原文件的修改不在本任务范围，另建文档维护任务处理。 |
| D-006 规范版本管理 | 按 0027 报告 D.4 执行。 |
| D-007 编号 | 本任务占用 0028；MPG 首个开发任务使用 0029。 |
| D-008 附件 A | 不再审查原 MPG 开发提示词；0029 按 0027 报告 F.1 重新起草。 |
| D-009 调试面板 | 制作人已确认在游戏画面下方增加实时调试面板。默认显示，只提供一个“显示/隐藏”开关，不做设置系统；显示时游戏视口按剩余空间等比缩小，隐藏后恢复全尺寸；开关状态不写入游戏存档。显示内容与验收标准写入 MPG 实施方案；工程规范只规定它与日志的技术关系。 |
| D-010 暂不做 | `.editorconfig` / `.gitattributes` 随 0029 加入；独立决策记录文件不建，改为 `06-engineering/README.md` 中的一节。 |

### 具体工作

1. **新建 `production/06-engineering/README.md`**
   - 列出本目录各文件的职责和定位（强制规范 / 学习路线 / 预留路线）。
   - 写一行“当前生效的工程规范：`software-development-standard-v0.1.md`”。
   - 设“决策记录”一节，按 D-001 至 D-010 登记。每条写明：决定内容、理由、日期、何时需要重新评估。之后的决定一律追加，不改写旧条目。
   - 写明规范版本管理规则（0027 报告 D.4）。

2. **新建 `production/06-engineering/software-development-standard-v0.1.md`**
   - 按 0027 报告 E 节的大纲编写。原大纲中标注“待 H.5 决定”的章节（§2 技术形态、§10.1 测试运行方式、§14 部署），按 D-001、D-002、D-004 写成确定条款。
   - 每一条都要能检查：写成“必须 / 禁止 / 可以”，不写成“建议考虑”。
   - 必须写入以下约定：
     - 文件和目录名一律小写 kebab-case（Pages 区分大小写，Windows 本地不区分）；
     - 模块之间只用相对路径 `import`，禁止以 `/` 开头的绝对路径（Pages 部署在子路径下）；
     - 入口文件的缓存处理方式（例如在入口引用上加版本参数），并在规范中说明在手机上确认新版本的方法；
     - 规则层禁止访问 `window`、`document`、Canvas 和输入设备；
     - 渲染和调试面板只读取状态，不修改状态；
     - 五个独立 TODO 标签和遗留规则；
     - 日志接口、单条日志字段、内存环形缓冲、禁止每帧日志；
     - 错误分级，禁止空 catch。
   - 只写本项目的执行条款，不复制通用理论；原则性解释用引用指向 learning-track。
   - 篇幅以可执行、易理解为准，不为凑篇幅增加内容。
   - 源码目录树只规定到 `game/` 下的一级目录（例如规则、数据、渲染、输入的分工），以及根目录 `tests/` 的用途和测试文件命名；不预设更深层结构。
   - 写明 Node 版本要求，以及本地运行测试的命令。
   - 末尾附“开发前与交付检查清单”，与 TASK-TEMPLATE 新增的勾选项一一对应。

3. **修改 MPG 实施方案（`minimum-playable-game-implementation-plan-v0.1.md`）**
   - 新增“实时调试面板”一节，内容包括：
     - 显示内容：当前区域、角色坐标、当前行为、当前目标、触发事件、任务状态、自动模式状态、系统状态；
     - 位置：游戏画面下方，不遮挡游戏视口；
     - 开关方式：默认显示，提供一个“显示/隐藏”开关；显示时游戏视口按剩余空间等比缩小，隐藏后恢复全尺寸；开关状态不写入游戏存档；
     - 显示面板不得改变游戏状态。
   - 在第 7 节验收清单中增加对应条目。
   - 其余章节不改。
   - 在文件开头的状态说明后追加修订日期和修订说明。

4. **修改 `AGENTS.md`**（只做以下最小修改）
   - 新增一小节“工程规范”（不超过 10 行）：
     - 正式开发必须遵守 `production/06-engineering/README.md` 中列出的当前工程规范；
     - 仓库外资料只作参考，不作为执行依据；
     - Work Order 必须写明所依据的规范版本。
   - 把 §3 中“当前旧原型……不擅自引入框架、构建工具或游戏引擎”一条更新为：
     - 旧原型只读，MPG 代码放在 `game/`；
     - 已批准使用原生 ES 模块和 Node 自带测试运行器；
     - 仍禁止未经批准引入框架、构建工具、npm 依赖或游戏引擎。
   - 不改动其他章节。

5. **统一规范来源优先级**
   - `production/production-document-index-v0.1.md`：
     - §1 使用规则中“通用协作规范以上游 PersonalSkills 为准”一条，改为“仓库外通用资料（如 PersonalSkills）仅作参考”；
     - §10 冲突判断顺序中的“通用协作方法：PersonalSkills”一项删除，或改为“仅作参考，不参与冲突判断”，使顺序与 AGENTS §2 一致；
     - 登记两个新文件。
   - `production/README.md`：
     - §3 权威来源原则中“跨项目通用的软件工程与 AI 协作方法以 PersonalSkills 为准”一句，同样改为参考定位；
     - 文档分类表中 06-engineering 一行的说明改为“工程规范、决策记录与学习路线”。
   - `production/00-governance/ai-development-team-organization-v0.1.md`：开头“通用规范来源”说明中的“为权威来源”改为“为通用参考来源”。只改这一处措辞，不修该文件中的失效链接（属于后续文档维护任务）。

6. **修改任务模板与任务中心**
   - `TASK-TEMPLATE.md`：按 0027 报告 F.2 修改。
   - `work-orders/README.md`：按 0027 报告 F.3 修改。
   - 在 `work-orders/README.md` 第 10 节，把 0028 的状态更新为实际结果。

7. **修改部署流程（`.github/workflows/deploy-prototype.yml`）**
   - 触发路径：保留 `prototype/**` 和 workflow 文件本身，增加 `game/**`、`tests/**`、`package.json`。
   - Node 版本：使用 `actions/setup-node`，从 `package.json` 读取 Node 版本，与本地保持同一来源。如果 setup-node 无法读取该字段，改为在 workflow 中写明 `26`，并在工程规范中注明两处必须同步修改。
   - 测试步骤放在上传之前，规则如下：
     - `tests/` 中有测试文件时，执行 `node --test`，必须全部通过；
     - `game/index.html` 不存在且没有测试文件时，跳过测试，并在运行日志中输出明确的“已跳过测试”提示；
     - `game/index.html` 存在却没有任何测试文件时，视为失败；
     - 任何一步失败，整个 workflow 立即终止，不上传、不部署，也不改为部署旧原型；
     - 禁止使用 `continue-on-error` 或其他忽略失败的写法。
   - 上传路径规则（仅在测试步骤通过后执行）：`game/index.html` 存在时上传 `game/`；不存在时继续上传 `prototype/`，保持当前站点可用。
   - 同步更新 `.github/workflows/README.md` 的说明。
   - workflow 文件名可以保留不变；如需改名，必须同步更新所有引用。

8. **新建仓库根目录的 `package.json`**：只包含 `name`、`private: true`、`"type": "module"`、`"engines": { "node": "26.x" }`，以及运行 `tests/` 中测试的 `scripts.test`。不得包含 `dependencies` 或 `devDependencies`。

### 修改/制作范围
- 新增：
  - `production/06-engineering/README.md`
  - `production/06-engineering/software-development-standard-v0.1.md`
  - `package.json`
- 修改：
  - `AGENTS.md`
  - `production/01-roadmap/minimum-playable-game-implementation-plan-v0.1.md`
  - `production/production-document-index-v0.1.md`
  - `production/README.md`
  - `production/00-governance/ai-development-team-organization-v0.1.md`（仅“权威来源”一处措辞）
  - `production/work-orders/TASK-TEMPLATE.md`
  - `production/work-orders/README.md`
  - `.github/workflows/deploy-prototype.yml`
  - `.github/workflows/README.md`
  - 本任务文件第 6 节
- 不在范围内：`game/` 目录及任何游戏代码、`prototype/`、设计文档、learning-track、引擎路线、失效链接修复。

### 接口与协作约定
- 规范中的目录名、标签名、日志字段名一旦写入，就是 0029 的契约；改动需要按 D-006 升版。
- 规范中涉及第一章事件 ID 和状态键的部分，只规定“由首次实现的任务确定并回写设计登记表”的流程，不在本任务中确定具体键名。

### 禁止事项
- 编写任何游戏代码，或创建 `game/` 下的占位页面。
- 引入任何 npm 依赖、构建工具、框架或测试库。
- 修改 0027 审查报告和 0001–0026 历史任务。
- 修改设计文档。
- 在规范中复制 learning-track 或 PersonalSkills 的原则性正文（引用即可）。
- 为“将来可能需要”而增加制作人决定以外的工具、目录或流程。
- 创建分支、改写 Git 历史。

### 遇到新问题时如何处理
- 发现第 4 节决定之间互相矛盾，或决定在技术上不可行时：停止相关部分，在第 9 节写明证据和备选方案，交制作人决定，不自行改变决定。
- 发现范围外问题时，只记录到第 9 节。

### 移动端/工具环境限制（如适用）
- workflow 修改需要推送后才能在 GitHub Actions 中实际验证；推送后必须查看运行结果，并在第 6 节记录运行链接和结论。
- 无法查看 Actions 运行结果时，标记为“待实际测试”，不得写成已通过。

## 5. 交付物与 Definition of Done
- 必须交付：第 4 节“具体工作”第 1–8 项全部完成。
- 文件/代码/资源路径：见第 4 节“修改/制作范围”。
- 接口/格式/版本要求：工程规范文件名带 `-v0.1`；`06-engineering/README.md` 标明它是当前生效版本。
- 验收标准：
  - [ ] D-001 至 D-010 全部登记在 `06-engineering/README.md` 的决策记录中，并与规范条款一致。
  - [ ] 工程规范覆盖 0027 报告 E 节全部章节；每条可检查；没有“待定”条款，确实无法确定的写明原因和确定时机。
  - [ ] 规范包含：大小写、相对路径、缓存三条 Pages 部署约定；规则层禁止访问 DOM 和输入设备；调试面板只读。
  - [ ] MPG 方案新增调试面板章节（含默认显示、显示/隐藏开关、视口缩放、开关状态不进存档）和验收条目，其他章节未改。
  - [ ] AGENTS、索引、production/README、组织规范开头说明不再把仓库外资料作为执行依据；索引 §10 与 AGENTS §2 不再冲突。
  - [ ] TASK-TEMPLATE 有“依据工程规范版本”字段和工程检查勾选项，并与规范末尾清单一致。
  - [ ] `package.json` 无任何依赖，含 `"engines": { "node": "26.x" }`；workflow 使用的 Node 版本与之来自同一来源（或按第 7 项的备选方案注明同步要求）。
  - [ ] 本地确认：在临时目录中放一个必然失败的测试，执行测试命令返回非零退出码；确认后删除，不提交该测试。
  - [ ] workflow 结构检查：测试步骤位于上传步骤之前；没有 `continue-on-error` 或其他忽略失败的写法；“`game/index.html` 存在但没有测试文件”时会失败。
  - [ ] 推送后 Actions 运行成功，运行日志中出现“已跳过测试”提示，Pages 仍显示旧原型（因为 `game/index.html` 尚不存在），并记录运行链接。
  - [ ] 新增和修改的 Markdown 文件中，新写入的相对链接全部有效。
- 测试证据：
  - workflow 在 GitHub Actions 中的实际运行链接与结果（含“已跳过测试”日志）；
  - 本地 Node 版本，以及本地执行测试命令的输出；
  - 本地失败测试的退出码检查记录；
  - workflow 结构检查结果；
  - 新增链接的检查方式与结果。
- 留待后续验证（不属于 0028 的完成条件，但必须如实记录为“待实际触发”）：
  - 测试在 GitHub Actions 中真实失败时部署被拦下：不为验证而向 main 推送失败测试；第一次真实发生时，在当时的任务记录中补记运行链接。
  - 部署目录从 `prototype/` 切换到 `game/`：0028 中只做静态检查；实际切换在 0029 首次部署时验证，并写入 0029 的验收标准。
- 许可证/来源要求（如适用）：不适用（不引入第三方代码或资源）。
- 是否需要独立审查：建议由非本任务执行者复查规范是否可执行、是否与决定一致。
- 是否需要制作人实际体验：否；需要制作人审核规范 v0.1 并批准生效。

## 6. 执行记录（由执行者填写）
- 执行者/角色：AI 执行者（Claude Code），由制作人在对话中指示开始执行。
- 开始与结束日期：2026-12-20 / 2026-12-20
- 结果：完成。第 4 节第 1–8 项全部完成。首次推送时部署因仓库未启用 GitHub Pages 而失败（早就存在的问题）；制作人启用 Pages 后，手动重跑部署成功（见下方“实际执行的检查”）。
- 实际完成内容：
  - 新建 `production/06-engineering/README.md`：当前规范指针、版本管理规则、决策记录 D-001–D-010。
  - 新建 `production/06-engineering/software-development-standard-v0.1.md`：按 0027 报告 E 节大纲编写 15 节，状态为“待制作人审核”。
  - MPG 实施方案新增 §3.3 实时调试面板，第 7 节新增“调试面板”验收条目，开头追加修订说明；其余章节未改。
  - `AGENTS.md`：§3 旧原型条目改为只读、MPG 放在 `game/`、已批准原生 ES 模块与 Node 测试运行器；新增 §8 工程规范。没有改动其他章节，也没有调整原有章节编号。
  - 文档索引 §1 第 5 条、§7、§10，`production/README.md` §2、§3，组织规范开头说明：PersonalSkills 改为参考定位；索引 §10 改为以 AGENTS §2 为整体优先级。
  - `TASK-TEMPLATE.md`：第 0 节增加规范版本字段，第 3 节增加工程规范必读，第 4 节在“接口与协作约定”下增加填写提示，第 5 节增加“工程检查”6 项。`work-orders/README.md`：§6.5 增加一条，§11 增加工程规范链接。
  - workflow：Node 版本从 `package.json` 读取；测试门禁在上传之前；按 `game/index.html` 选择部署目录；触发路径加入 `game/**`、`tests/**`、`package.json`。workflow 显示名改为 “Deploy Game Site”，文件名不变。同步更新 `.github/workflows/README.md`。
  - 新建 `package.json`：无任何依赖；`engines.node` 为 `26.x`；`scripts.test` 运行 `tests/**/*.test.js`。
- 未完成内容与原因：无。
- 修改文件：见提交 `37a17da` 的文件清单（12 个文件）。
- 关键实现/设计决定：
  - workflow 中运行测试时，把找到的测试文件逐个传给 `node --test`，不依赖 glob 展开，以便准确判断“没有测试文件”的情况。
  - 规范第 5.3 节以文件名后缀 `-device.js` 区分 `input/` 中可以访问 DOM 的设备适配文件，从而保持只规定一级目录。
  - 规范第 14 节的版本确认方式：`game/core/version.js` 中的版本号、入口引用参数、调试面板显示三者一致。
- 实际执行的检查及结果：
  - 本地 Node 版本：v26.13.0。在仓库根目录执行 `npm test`（尚无测试文件）：退出码 0，结果为 pass 0 / fail 0。
  - 测试门禁本地模拟：把 workflow 中的测试脚本原样提取出来，在仓库外的临时目录中按四种情况运行：
    - a）没有 `game/`、没有测试：退出码 0，输出 “::notice::已跳过测试…”；
    - b）有 `game/index.html`、没有测试：退出码 1，输出 error；
    - c）有一个必然失败的测试：退出码 1（fail 1）；
    - d）有 `game/index.html` 和一个通过的测试：退出码 0（pass 1）。
    
    临时文件没有进入仓库。
  - workflow 结构检查：测试步骤位于 Configure/Upload/Deploy 之前；没有 `continue-on-error`；脚本使用 `set -euo pipefail`。
  - 链接检查：用同一个链接扫描脚本扫描本次新增和修改的 Markdown 文件，新写入的相对链接全部有效。扫描仍报出 learning-track 第 7、77 行两处原有失效链接，按范围留给后续文档维护任务。
  - GitHub Actions 实际运行：https://github.com/ouyangxinwei/ooooGame99/actions/runs/50568586344（提交 `37a17da`）。Checkout ✓；Set up Node.js ✓（“Resolved package.json as 26.x”，node v26.15.0）；Run tests ✓（日志中有 “已跳过测试” notice）；Select site directory ✓（prototype）；Configure GitHub Pages ✗（Get Pages site failed: Not Found）；Upload 和 Deploy 未执行。
  - 制作人于 2026-12-20 将 Pages Source 设为 “GitHub Actions”（API 确认 `build_type: workflow`）后，手动运行 workflow：https://github.com/ouyangxinwei/ooooGame99/actions/runs/50569047521 ，全部步骤成功，注释中有 “已跳过测试” notice，部署目录为 prototype。
  - 站点检查：`https://ouyangxinwei.github.io/ooooGame99/` 返回 HTTP 200，页面标题为“沉寂之境｜灰盒原型 V0.1”，内容为旧原型。
- 未执行的测试（明确写明）：
  - 测试在 Actions 中真实失败时部署被拦下：按任务单不为此推送失败测试，待第一次真实发生时补记。
  - 部署目录切换到 `game/`：移交 0029 验证。
  - workflow YAML 没有在本地解析（本机没有 YAML 库）；它已在 GitHub 上实际运行，前五个步骤按预期执行。
- 已知问题、风险和假设：
  - **GitHub Pages 未启用**：`gh api repos/ouyangxinwei/ooooGame99/pages` 返回 404。本仓库全部 5 次部署运行（2026-12-19 起，包括本任务之前的 4 次）都在 Configure GitHub Pages 步骤失败，说明这是独立仓库迁移后一直存在的问题，与本任务无关。**已解决**：制作人于 2026-12-20 启用 Pages，重跑部署成功（run 50569047521）。
  - Actions 提示 `actions/checkout@v4`、`configure-pages@v5`、`setup-node@v4` 基于即将停用的 Node 20 运行时，目前被强制在 Node 24 上运行，不影响结果。升级这些 action 属于修改 workflow，需另行确认。
  - 规范第 2 节第 6 条使用 `npm test` 只是调用 `package.json` 中的脚本，不安装任何包。
- 资源来源/许可证证据（如适用）：不适用。
- Commit SHA / PR / GitHub 链接：`37a17da`（交付物）；本执行记录在后续提交中写入。
- 执行者自检结论：第 4 节第 1–8 项已完成，并对照第 5 节验收标准逐项核对；部署在制作人启用 Pages 后已实际验证。没有修改范围外的文件。

## 7. 审查、测试与验收记录
- 参谋初审：通过 / 需修改 / 未执行；审查范围与发现：
- 独立审查：需修改 → 已修订。2026-12-20 进行两轮独立审查（会话内独立子代理一轮；制作人转交的另一位审查者意见一轮），结论均为“修改后批准”：5 项阻断问题（依赖表与运行控制、`core/` 使用浏览器 API、自动驾驶状态写入路径、可重复性机制、缓存版本方案）、7 项应修问题、5 项次要问题，另有 workflow 两处。已在规范 v0.1 上直接修订（规范尚未生效，不升版本号），追加决策 D-011–D-013，workflow 改为调用 `npm test`、不取消进行中的部署，并新增 `tests/env.test.js`。本地验证：`npm test` 通过 1/1；门禁脚本五种情况均符合预期。
- QA测试：workflow 实际运行结果：
- 制作人实际验收：通过 / 需修改 / 待验收 / 不适用；反馈：
- 最终状态：
- 验收日期：

## 8. 交接记录（每次人员/Agent/部门变更均追加，不覆盖历史）
- （暂无）

## 9. 问题与后续
- 新建的缺陷/调查/修复任务编号：
- 需要制作人决定的事项：
  - （已处理）在仓库 Settings → Pages 中把 Source 设为 “GitHub Actions”：制作人已于 2026-12-20 完成。
  - （已处理）审核工程规范 v0.1：经两轮独立审查修订（`0051c1c`）后，制作人于 2026-12-20 批准生效。
  - 是否另行升级 workflow 中基于 Node 20 运行时的 actions。
- 后续任务建议：
  - 0029：MPG 首个开发任务，按 0027 报告 F.1 起草，依据工程规范 v0.1；其验收标准必须包含部署目录首次从 `prototype/` 切换到 `game/` 的实际验证；
  - 文档维护任务（另行编号）：Learning Track 定位调整、引擎路线补充与 MPG 的关系、组织规范中“执行者可自主决定局部代码组织”的措辞调整、修复 0027 勘误附录中的失效链接。
- 可复用经验：
- 是否更新总索引：是（创建本任务时已登记 0028，并把下一个可用编号更新为 0029）

## 10. 人员/Agent替换时的接手包检查
- [ ] 任务目标、边界、优先级和验收标准已说明。
- [ ] 当前真实状态（完成/进行中/未开始/阻塞/待测试/待验收）已核对。
- [ ] 文件路径、Commit SHA、分支/PR、资源和版本可定位。
- [ ] 当前实现、接口、依赖、工具与版本已说明。
- [ ] 未完成清单、下一步第一项行动已明确。
- [ ] 已知缺陷、风险、失败尝试和技术债务已说明。
- [ ] 已批准决定与未验证假设已区分。
- [ ] 实际测试证据和未执行测试已说明。
- [ ] 其他部门/关联任务的等待和交付状态已说明。
- [ ] 未包含密码、Token、私钥等秘密。
- [ ] 接手者已确认理解并明确接受范围。
