# 《沉寂之境》独立仓库路径提升清单与迁移状态记录 V0.1

- 日期：2026-12-19
- 历史来源：`ouyangxinwei/BeyondOasis` 仓库中的 `original-game/`
- 原定目标：把原创项目目录提升为独立仓库根目录，并复核文档链接、任务路径、AI 指令和原型入口。
- 当前结论：**项目目录提升至独立仓库 `ouyangxinwei/ooooGame99` 已完成；本文件保留迁移前的路径规则与检查快照。后续只执行尚未有证据的独立仓库链接/锚点复核、原型实际操作验收及历史风险审查。**
- 本文只管理《沉寂之境》原创项目的迁移准备，不负责维护或迁移第三方研究资料。

## 1. 迁移范围

未来新仓库的内容来源仅为当前 `original-game/` 目录中的 61 个受 Git 跟踪文件。

迁移时将 `original-game/` 内部内容整体提升到新仓库根目录，保留内部目录结构：

```text
新仓库根目录/
├── README.md
├── AGENTS.md
├── design/
├── production/
│   └── work-orders/
├── prototype/
└── research/
```

不复制当前混合仓库根目录的 README、AGENTS、其他研究目录、模拟代码、攻略、原作资料或 Git 历史。新仓库应使用独立初始化的 Git 历史。

## 2. 根目录提升规则

| 当前混合仓库路径 | 新仓库路径 |
|---|---|
| `original-game/README.md` | `README.md` |
| `original-game/AGENTS.md` | `AGENTS.md` |
| `original-game/design/` | `design/` |
| `original-game/production/` | `production/` |
| `original-game/production/work-orders/` | `production/work-orders/` |
| `original-game/prototype/` | `prototype/` |
| `original-game/research/` | `research/` |
| 未来如创建 `original-game/tools/` | `tools/` |
| 未来如创建 `original-game/production/workflows/` | `production/workflows/` |

目录提升时保持每个文件相对于项目根目录的内部位置不变。Markdown 中本来就是相对于所在文件的链接（例如 `../design/...`、`work-orders/README.md`），在完整保留目录结构的前提下通常无需改写，但必须在新仓库重新验证。

## 3. 必须执行的文件级路径改写

以下路径是当前混合仓库中为 `original-game/` 子目录写的；迁移后应去掉最前面的 `original-game/` 前缀。

| 文件 | 当前路径写法 | 新仓库写法 |
|---|---|---|
| `production/work-orders/0001-scene-interaction-prompt.md` | `original-game/prototype/README.md` | `prototype/README.md` |
| 同上 | `original-game/production/...` | `production/...` |
| 同上 | `original-game/design/...` | `design/...` |
| `production/developer-a-first-component-validation-task-v0.1.md` | `original-game/prototype/...` | `prototype/...` |
| 同上 | `original-game/production/...` | `production/...` |
| 同上 | `original-game/design/...` | `design/...` |
| `production/minimum-greybox-prototype-plan-v0.1.md` | `original-game/prototype/`、目录树中的 `original-game/` | `prototype/`、新仓库根目录 |
| `production/parallel-preparation-work-packages-v0.1.md` | `original-game/research/` | `research/` |
| 同上 | `original-game/tools/` | `tools/` |
| 同上 | `original-game/production/workflows/` | `production/workflows/` |
| `production/designer-ai-collaboration-workflow-v0.1.md` | `original-game/README.md` | `README.md` |
| `production/designer-ai-collaboration-workflow-v0.2.md` | `original-game/README.md` | `README.md` |
| `production/software-engineering-learning-track-v0.1.md` | `original-game/ 内的项目文档` | `项目根目录内的项目文档` |
| `production/next-phase-priorities-v0.1.md` | `original-game/prototype/` | `prototype/` |

### 不应机械全局替换的内容

- `production/standalone-migration-readiness-audit-v0.1.md` 是迁移审计历史记录，其中的 `original-game/` 和旧仓库路径用于说明当时的来源结构及排除范围。迁移后保留其历史语境，不做无差别全局替换。
- `AGENTS.md` 当前会明确禁止把混合仓库中其他历史研究目录当成本项目输入。迁移时将该段改为一般性表述，例如“不得把原混合仓库中本项目以外的第三方研究资料、模拟实现、攻略或提取资源作为本项目输入”，避免把不存在的旧目录写成新仓库依赖。
- 代码块中的目录树、任务说明、示例命令和自然语言路径同样需要检查，不能只替换 Markdown 链接。

## 4. README 与相对链接检查

- 当前项目 README 有 59 个本地文件链接，已逐项核对目标存在。
- 当前 60 个 Markdown 文件的本地文件链接已逐份扫描；发现并修复了 `next-phase-priorities-v0.1.md` 中指向设计目录的 2 处错误相对路径。当前文件目标检查无未解决的断链；标题锚点仍需在新仓库最终复核。
- 当前 README 的链接使用项目内部相对路径；保留目录结构并提升根目录后，链接目标不应改变。
- 新仓库创建后必须重新执行链接检查，至少检查 README、设计索引、生产索引、任务索引、原型说明和全部 Markdown 文档中的本地链接。
- 对链接锚点（`#section`）也要检查目标标题仍存在；文件存在不代表标题锚点一定有效。
- 检查 Markdown 之外的路径引用：HTML 的 `src`/`href`、脚本加载、图片/音频路径、配置文件、工作流、命令行示例和任务单文件范围。

## 5. 独立运行与工具依赖检查

当前灰盒原型：
- 入口：`prototype/index.html`；
- 运行方式：直接用浏览器打开；
- 技术：原生 HTML/CSS/JavaScript/Canvas 2D；
- 当前未发现外部脚本、样式表或素材文件导入；
- 当前无需安装游戏引擎、包管理器或构建工具。

迁移后仍须在新仓库中实际打开并操作原型，检查页面加载、角色移动、节点交互、状态变化和水道反馈。代码检查不能代替真实浏览器验收。

工程学习文档含一个指向 PersonalSkills 的外部通用工程方法参考链接；它是可选阅读材料，不是构建、运行或开发阻塞依赖。迁移后可保留该链接，或在未来需要时独立整理为项目内原则；不得复制与本项目无关的其他项目内容。

## 6. 新仓库建立顺序

1. 制作人确定新仓库名称和公开/私有可见性。
2. 创建空仓库；不要预先生成与项目文件冲突的 README 或许可证文件。
3. 仅复制本目录 61 个项目文件，提升到新仓库根目录。
4. 按第 3 节逐项改写路径，并处理 `AGENTS.md` 中的混合仓库说明。
5. 检查新仓库所有本地链接、路径引用、目录树和原型资源路径。
6. 从新仓库根目录阅读 `README.md` 与 `AGENTS.md`，确认 AI 开发者不会继承旧混合仓库指令。
7. 实际打开 `prototype/index.html` 并执行人工操作验收。
8. 检查新仓库文件清单，确认没有第三方原作研究、模拟代码、攻略、ROM、提取素材、来源不明素材或旧 Git 历史。
9. 制作人确认迁移结果后，再决定旧混合仓库的后续处理；不得把新仓库迁移视为旧仓库历史已被清除。

## 7. 迁移前检查快照（2026-12-19）

| 检查项 | 当前状态 | 说明 |
|---|---|---|
| 原创项目文件边界 | 已完成 | 迁移来源限定为 `original-game/` |
| 项目文件数量盘点 | 已完成 | 当前 61 个受 Git 跟踪文件 |
| 项目 README 链接 | 已完成 | 59 个本地目标均存在 |
| 项目级 AI 指令 | 已完成 | 独立 `AGENTS.md` 已建立，并明确新库建立前只维护原创项目 |
| 原型运行依赖初查 | 已完成 | 未发现外部脚本、样式或素材导入 |
| 旧项目内容引用清理 | 已完成 | 项目设计/计划文档不再以旧研究项目作为内容来源；隔离规范保留必要的禁止性说明 |
| 当前混合仓库路径改写 | 暂不执行 | 先保留现有任务可用路径 |
| 新仓库根目录路径提升 | 待新仓库创建 | 按第 2、3 节执行 |
| 新仓库全量链接复核 | 待新仓库创建 | 不能用当前仓库结果替代 |
| 新仓库浏览器实际验收 | 待新仓库创建/人工操作 | 当前不声称已通过 |
| 新仓库名称与可见性 | 待制作人决定 | 未擅自创建仓库 |
| 新仓库 Git 历史隔离 | 待新仓库创建 | 必须独立初始化，不导入旧历史 |

## 8. 迁移前维护范围承诺（历史记录）

迁移前的日常维护范围仅针对《沉寂之境》原创项目；第三方作品研究、模拟代码、攻略和其他旧目录不作为本项目的持续维护对象。本段保留当时的约束语境。

## 9. 独立仓库当前状态（2026-12-19）

| 检查项 | 当前状态 | 证据/边界 |
|---|---|---|
| 独立仓库与根目录结构 | 已完成（结构核对） | 当前仓库为 `ouyangxinwei/ooooGame99`；根目录已核实存在 `README.md`、`AGENTS.md`、`design/`、`production/`、`prototype/`、`research/`。 |
| 原 `original-game/` 内容提升 | 已完成（仓库结构） | 当前项目文件位于仓库根目录，不再以 `original-game/` 作为当前路径前缀。 |
| 旧路径与任务引用全面校准 | 部分完成/待持续核对 | 本清单第 3 节保留迁移时应检查的旧路径样例；早期 work-order 中的旧路径/提交链接属于历史上下文，不做机械全局替换。 |
| 当前仓库 Markdown 链接与标题锚点 | 待完整复核 | 迁移前的 59/60 文件检查不能替代当前仓库全量复核。 |
| 原型真实浏览器操作 | 待实际测试/待人工验收 | 代码或目录存在不代表角色移动、交互、状态变化和反馈已实际试玩通过。 |
| 独立 Git 历史与旧仓库历史风险 | 待单独核实 | 不从目录结构推断历史隔离或旧仓库公开内容已清除；需保留旧仓库历史风险审查。 |
| 新仓库名称 | 已确定 | `ooooGame99`。 |
| 仓库可见性与制作人最终验收 | 待确认 | 不以仓库可访问或结构完整替代制作人确认。 |

后续维护以当前仓库根目录为路径基准。本文第 1–8 节中的“未来新仓库”“新仓库创建后”等措辞属于迁移前操作说明；需要执行当前操作时，以本节状态和仓库实际结构为准。
