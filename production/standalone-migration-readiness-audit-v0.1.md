# 《沉寂之境》独立迁移就绪度审计 V0.1

- 审计日期：2026-12-19
- 审计对象：当前混合仓库中的 `original-game/`
- 目标：确认本目录能否脱离原仓库，作为独立原创游戏仓库的完整项目包。
- 审计时结论（迁移前）：**资料主体基本自包含；可进入迁移包整理阶段，但尚未达到“可直接迁移并完成独立开发验证”的最终状态。**
- 本次审计记录的是迁移前的 `original-game/` 子目录状态；当时未创建新仓库、未移动/删除旧资料、未修改仓库可见性或 Git 历史。

> **当前状态更新（2026-12-19）：** 本审计是迁移前历史快照，不再代表当前仓库结构。项目现位于独立仓库 `ouyangxinwei/ooooGame99`，原 `original-game/` 内容已提升到仓库根目录；当前根目录已核实包含 `README.md`、`AGENTS.md`、`design/`、`production/`、`prototype/` 与 `research/`。本文件中的 61 文件盘点、旧路径和“尚需迁移”的描述均保留为当时证据，不应作为当前操作指引。独立仓库中的完整链接/锚点复核、真实浏览器试玩与制作人体验验收、旧仓库历史公开风险审查仍须分别以实际证据确认。

## 1. 文件盘点

本次审计时，`original-game/` 共包含 61 个受 Git 跟踪文件，分布于：

- 根目录：项目 README 与项目级 AI 开发指令；
- `design/`：故事、角色、玩法、关卡、视听和表现设计；
- `production/`：路线图、任务协作、开发规范、素材与合规流程；
- `production/work-orders/`：任务索引、模板和首个组件验证任务；
- `prototype/`：独立浏览器灰盒原型及运行说明；
- `research/`：本项目工具链初步调查记录。

当前原型是单文件 HTML/CSS/JavaScript/Canvas 2D。审计未发现其通过 `src` 或 `href` 引入外部脚本、样式表或素材文件；当前打开和操作原型不要求安装游戏引擎、构建工具或运行时依赖。

## 2. 外部依赖与路径检查

### 已发现并处理

1. `production/software-engineering-learning-track-v0.1.md` 原先引用混合仓库根目录的 `../../AGENTS.md`。该文件描述的是历史研究/模拟项目，不能随原创项目迁移。现已改为引用本目录的 `../AGENTS.md`。
2. 混合仓库根目录的旧 `AGENTS.md` 明确把 `beyond-oasis/` 设为活动实现项目，并把 `legend-of-oasis/` 设为研究项目，与原创游戏的独立开发目标冲突。现已新增本目录专用 `AGENTS.md`，明确本目录的指令优先级、项目边界和迁移方式。
3. `design/chapter1-scene-and-map-overall-design-v0.1.md` 曾把仓库代号 `BeyondOasis` 拼接在项目名称后，现已改为仅使用《沉寂之境》。

### 仍存在的可选外部参考

- `production/software-engineering-learning-track-v0.1.md` 链接到 PersonalSkills 的通用工程方法文档。这是可选知识参考，不是代码、构建或运行依赖；迁移后可保留为外部链接，也可在未来把真正需要的原则抽象纳入本项目。
- 文档中提及的官方工具网站、GitHub 仓库和许可证页面属于外部研究来源，不构成项目运行依赖。正式采用软件或素材时，仍须按素材登记表重新核验版本与许可。

### README 索引检查

审计时，项目 README 当前含 59 个本地文件链接（包含 Markdown 文档和原型入口），全部能在当前 `original-game/` 文件清单中找到目标。另对当前 60 个 Markdown 文件的本地链接逐份扫描，发现并修复 `next-phase-priorities-v0.1.md` 中 2 处指向设计目录的错误相对路径；当前文件目标检查无未解决的断链。标题锚点仍须在新仓库迁移后复核。README 原先存在少量误写成字面量 `\\n` 的换行标记，已在本轮索引维护时统一修正。

## 3. 第三方研究隔离检查

- 本目录没有纳入 `beyond-oasis/` 或 `legend-of-oasis/` 的代码目录、区域数据或原型实现。
- 没有把 `docs/research/` 中的攻略、速通、手册索引作为本项目的开发依赖。
- `design/independent-design-principles-v0.1.md` 只保留高层次、可独立应用的设计原则。
- `production/third-party-reference-isolation-policy-v0.1.md` 已定义允许纳入、禁止纳入、独立创作与来源记录要求。
- 本次对项目设计和制作文档进行了逐文件内容检查，未发现直接引用上述两款研究作品名称作为设计依据的情况。此项属于文档层检查，不是法律鉴定，也不能证明所有设计表达均不存在相似性风险。

## 4. 通用仓库文件筛选结论

| 混合仓库原文件 | 处理结论 | 原因 |
|---|---|---|
| `docs/legal/asset-and-license-register.md` | 已改写为项目专用登记表，放入本目录 | 通用登记原则适用，但范围需收窄到《沉寂之境》 |
| `docs/development-method/ai-assisted-game-development.md` | 不直接迁移 | 内容偏向旧项目的攻略研究、地图/事件数据化和自动跑图；本项目已形成更适合自身的任务、验证与开发规范 |
| `docs/product-vision/studio-original-game-vision.md` | 不迁移 | 仍处于长期愿景/未正式立项叙述，且指向混合仓库旧目录，与当前已完成模块01–14并进入开发的状态不符 |
| `docs/production-studio/virtual-studio-organization.md` | 不直接迁移 | 含第一代/第二代试运行阶段描述；本目录已有项目专用的 AI 开发团队组织规范 |
| `docs/development-method/static-recompilation-md-beyond-oasis.md` | 明确不迁移 | 属于第三方原作专属技术研究 |
| `docs/legal/original-game-research-policy.md`、`original-ip-principles.md` | 不直接迁移 | 原创项目已有更聚焦的第三方参考隔离规范；如未来需要法律政策，应由专业审查后再决定 |

## 5. 当前仍需完成的迁移准备

1. **新仓库根目录整合**：迁移时把本目录内容提升为新仓库根目录；将本目录的 `AGENTS.md` 放到新仓库根目录，不复制当前混合仓库根目录的旧 `AGENTS.md`。
2. **索引与链接复核**：提升目录层级后，批量复核 Markdown 相对链接、代码示例中的路径和任务单路径；不能只复制文件而忽略路径深度变化。
3. **任务路径提升**：`production/work-orders/0001-scene-interaction-prompt.md` 中的 `original-game/prototype/...` 等路径是为当前混合仓库写的；目录提升为新仓库根目录时，需统一改为 `prototype/...`、`design/...`、`production/...` 等项目根目录相对路径，并复核模板中的路径示例。
4. **GitHub 配置检查**：确认是否需要为新仓库建立 Actions、Pages、Issue 模板、分支保护或其他配置。目前没有发现本项目必须依赖的构建工作流。
5. **独立运行验证**：迁移后从新仓库根目录打开原型，按 `prototype/README.md` 操作，并由制作人完成实际浏览器验收。
6. **资产与许可持续登记**：新增工具、字体、插件、素材或 AI 生成资产时，更新 `production/asset-and-license-register.md`。
7. **历史与公开风险审查**：新仓库只迁移当前原创项目文件，不导入旧混合仓库 Git 历史。旧仓库的历史公开内容及其风险需要单独评估；普通文件迁移不会清除旧仓库 Git 历史。

## 6. 路径提升清单与维护范围

已新增 `production/standalone-path-uplift-checklist-v0.1.md`，逐项列明目录提升规则、需要改写的任务/说明路径、应保留的历史审计路径，以及新仓库建立后的验证顺序。当前混合仓库中的路径没有提前改写，以免破坏现有任务路径。

项目级 `AGENTS.md` 已增加维护边界：新仓库建立前，只维护 `original-game/` 内的原创游戏内容，不主动维护其他目录中的第三方研究、模拟实现或攻略。

## 7. 迁移验收标准

- [ ] 新仓库只包含《沉寂之境》原创项目内容及其必要的通用规范。
- [ ] 新仓库根目录包含项目 README 和本项目专用 `AGENTS.md`。
- [ ] 所有相对链接、示例路径、任务单入口和原型入口有效。
- [ ] 没有对旧仓库 `beyond-oasis/`、`legend-of-oasis/` 或根目录 `docs/` 的硬依赖。
- [ ] 没有混入原作代码、攻略、地图、ROM、提取素材或来源不明内容。
- [ ] 原型在新仓库环境中可独立打开并完成实际操作验收。
- [ ] 所有自动化验证和人工验收状态分别记录。
- [ ] 制作人确认新仓库内容范围、名称和可见性。

**最终状态：** 本次完成的是依赖审计与迁移准备，不代表新仓库已经建立，也不代表法律风险或历史公开风险已经清除。
