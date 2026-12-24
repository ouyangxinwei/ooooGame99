# AUD-08｜测试与运行环境依赖边界审计 V0.1

- 审计对象：`ooooGame99` 当前 `main` 分支
- 基线提交：`e767f3542ebfd0d5e0f94dba0ba4d0c37dde8818`
- 审计方式：GitHub 仓库树、配置及测试源码静态审阅
- 测试执行：**本轮未执行 `npm test`，未启动浏览器或真实引擎**
- 结论等级：源码结构与配置事实；运行结果、跨平台通过情况及真实浏览器表现均未验证

## 1. 结论摘要

1. 当前测试基线是 Node.js 原生测试运行器 `node:test` 与 `node:assert/strict`，项目声明 Node 主版本为 26；`package.json` 未声明第三方运行时或测试依赖，也未发现 npm/yarn/pnpm 锁文件。
2. 仓库当前有 **80 个 `.test.js` 测试文件**，覆盖规则、数据、流程、输入、渲染、UI、存档、应用服务及设计同步；另有测试夹具和 17 个存档 JSON 样例。
3. 测试不是单一层次：纯规则/数据测试可作为较好的跨引擎行为验证候选；应用与 UI 测试大量使用人工构造的浏览器替身；流程测试则以 Node 中的 controller、规则步进和测试存储完成模拟流程。
4. `fake-dom.js`、`fake-window.js` 能帮助 Node 测试执行部分页面逻辑，但它们不是浏览器实现。尤其 Canvas context 是 Proxy 生成的宽松替身，测试调用绘图 API 不等于验证真实像素、合成、字体、设备像素比或浏览器事件语义。
5. 当前主测试 GitHub Actions 工作流仅配置 `ubuntu-latest` + Node 26，没有 Windows/macOS 矩阵；因此仓库配置本身不能证明三种桌面操作系统均通过。
6. 现有测试资产最有价值的跨引擎迁移对象是**输入/输出行为样例、存档 fixture、确定性随机数向量、关卡流程断言和数据契约**，而不是把 fake DOM 或 Node 测试框架直接搬进引擎工程。

## 2. 测试入口与依赖

### 2.1 package.json

当前配置：

- `type: module`：使用原生 ES Modules。
- `engines.node: 26.x`：声明 Node 26 主版本。
- `test: node --test "tests/**/*.test.js"`：使用 Node 内置测试运行器。
- 其他脚本：`check`、`links`、`save` 分别调用 `scripts/check-content.js`、`scripts/check-links.js`、`scripts/make-save.js`；它们不是 `npm test` 自动包含的步骤。
- 未看到 `dependencies` 或 `devDependencies` 声明；仓库树中也未发现 `package-lock.json`、`pnpm-lock.yaml` 或 `yarn.lock`。

`tests/env.test.js` 读取 `package.json` 的 `engines.node`，并比较当前 Node 主版本。这能防止测试在不符合声明主版本的 Node 上运行，但不能替代对具体 Node 26 小版本、npm 版本或操作系统的兼容验证。

### 2.2 GitHub Actions

`.github/workflows/test-game-node26.yml`：

- 在 push 到 main 且指定路径变化时运行，也支持手动触发。
- 使用 `ubuntu-latest`。
- 通过 `actions/setup-node@v4` 和 `node-version-file: package.json` 设置 Node 版本。
- 执行 `npm test`。
- 没有 Windows/macOS matrix，也没有浏览器安装或真实图形环境步骤。

因此，CI 配置表达的是 Linux/Ubuntu 上的 Node 26 测试路径，不是完整的平台兼容性矩阵。另一个 `c01-reference-model-node26.yml` 是独立的参考模型工作流，不应计入游戏 `tests/` 主套件的覆盖证明。

## 3. 测试类别与跨引擎价值

仓库树中共发现 80 个 `.test.js` 文件：

| 目录 | 文件数 | 主要验证内容 | 跨引擎迁移价值 |
|---|---:|---|---|
| `tests/rules` | 32 | 移动、战斗、状态、关卡、事件、谜题、奖励等规则 | 高：提炼成行为向量和状态转换契约 |
| `tests/data` | 9 | 数据构建、引用、资源清单和内容检查 | 高：转成数据 schema / 内容验证规则 |
| `tests/flows` | 9 | 主线、完整路线、存档恢复、自动驾驶和控制流程 | 高：提炼端到端逻辑场景与检查点 |
| `tests/app` | 8 | 启动、调度、存储、声音、视口、版本与诊断 | 中：规则可复用，平台服务需重写适配 |
| `tests/render` | 5 | Canvas 绘制调用、战斗精灵姿态和表现效果 | 低至中：状态/姿态选择可复用，像素结果不可由当前替身证明 |
| `tests/ui` | 5 | 对话、提示、屏幕和菜单 | 中：文本/状态/操作结果可转成契约，DOM 结构需重写 |
| `tests/input` | 4 | 键盘、触屏、自动驾驶输入规划 | 高：输入意图和边界条件可形成跨平台测试向量 |
| `tests/core` | 3 | 冻结、日志、随机数等基础能力 | 高：尤其适合固定输入输出向量 |
| `tests/save` | 3 | 存档构建、编码和迁移 | 高：适合跨语言序列化兼容样例 |
| `tests/design` | 1 | 第一章设计文档与游戏数据同步 | 中：内容一致性规则可复用，Node 文件读取脚本不直接复用 |
| `tests/env.test.js` | 1 | Node 主版本约束 | 低：属于当前 JS 工具链环境检查 |

目录计数来自当前 main 文件树；它表示测试文件数量，不代表测试用例总数、覆盖率或通过数量。

## 4. 运行环境依赖分层

### A. Node 原生运行时与纯逻辑测试

大量规则、状态、随机数、Intent、存档编码/迁移测试直接导入游戏模块，并使用 `node:test`、`node:assert/strict`。例如：

- `tests/rules/movement.test.js`、`tests/rules/step.test.js`：规则输入、状态变化与边界行为。
- `tests/core/rng.test.js`：固定 seed 的随机序列一致性。
- `tests/input/autopilot-plan.test.js`：自动驾驶规划和 Intent。
- `tests/save/save-codec.test.js`、`tests/save/save-migration.test.js`：存档编码与版本迁移。

这类测试依赖 Node 测试宿主，但被测规则本身更接近引擎无关逻辑。迁移时应保留用例语义和 fixture，不要求沿用 JavaScript 测试代码。

### B. 文件系统与仓库内容测试

部分测试使用 `node:fs` 和基于 `import.meta.url` 的 URL 读取项目内文件，例如：

- 存档 fixture JSON；
- `game/` 数据目录；
- 设计文档和素材目录；
- 版本源码文本。

这种写法避免了许多当前工作目录相关的相对路径问题，但仍依赖文件真实存在、目录名称和文件名大小写一致，以及仓库内容完整。Windows 通常不区分文件名大小写，而 Linux 区分；如果代码或引用大小写不一致，可能出现平台差异。当前没有证据表明已经发生此类错误。

### C. 浏览器替身测试

- `tests/fixtures/fake-dom.js`：只实现 UI 测试需要的部分元素能力，如 children、textContent、class、attributes 和事件监听。
- `tests/fixtures/fake-window.js`：提供 document、localStorage、navigator.getGamepads、ResizeObserver、fetch、requestAnimationFrame、事件派发及可控的 60Hz frame helper。
- fake Canvas context 通过 Proxy 对未知属性返回通用函数；注释明确说明不会检查实际绘制内容。

`tests/app/startup.test.js`、`tests/app/diagnostics.test.js`、`tests/ui/screens.test.js` 等会使用这些替身执行启动或页面交互路径。这证明相应模块可在当前替身契约下运行（测试是否通过仍需执行确认），不证明它们在 Chrome、Firefox、Safari 或移动浏览器中行为一致。

### D. 流程级模拟测试

`tests/fixtures/playthrough.js` 组装 controller、规则步进、存储、游戏数据和 logger；`tests/flows/` 中的主线、完整路线、存档恢复等测试可在 Node 中推进逻辑状态。它们对验证游戏规则流程、检查点和存档连续性很有价值，但不是实际用户操作的浏览器 E2E，也不包含真实渲染、声音设备或操作系统输入栈。

## 5. 跨平台与确定性风险

以下是从配置和源码结构推导出的**待验证风险**，不是已确认缺陷：

1. **操作系统覆盖不足**：当前主游戏 CI 只显示 Ubuntu 路径。建议未来在资源允许时增加 Windows 与 macOS Node 26 matrix，至少验证测试发现与文件访问行为。
2. **文件名大小写**：Linux 对路径大小写敏感；Windows 常见文件系统默认不敏感。应确保 import 路径、测试 fixture 路径和磁盘实际名称完全一致。
3. **时间与时区**：存档样例和测试中存在时间字符串。需要区分固定 UTC fixture 与运行时本地时间；跨时区测试应明确使用 ISO UTC 或注入时钟，避免本地时区影响断言。
4. **随机数**：当前 RNG 有固定 seed 测试，是很好的契约起点；跨语言实现仍须明确 32 位无符号溢出、位运算和整数转换语义。
5. **全局环境污染**：部分 UI/诊断测试会替换全局 timer 行为以避免进程等待。应确认替换在测试结束后恢复，且并行测试不会共享产生干扰；仅凭静态抽样不能确认完整隔离情况。
6. **浏览器 API 语义**：fake DOM/window 对事件、焦点、ResizeObserver、Gamepad、RAF、Canvas、存储和 fetch 的模拟是有意简化的；真实浏览器仍需单独验证。
7. **Node 版本与依赖锁定**：声明 Node 26 主版本但未锁定具体补丁版本；当前没有包锁文件。由于 package.json 没有第三方依赖声明，这不构成当前测试依赖漂移的直接证据，但仍应在未来引入依赖时建立锁定策略。
8. **CI 触发范围**：主测试工作流的路径过滤需要与测试实际读取的文件保持同步；当前已显式包含 game、tests、design、production、scripts、package.json 和该 workflow。若未来测试读取其他目录，需同步调整触发路径。

## 6. 当前覆盖边界与空白

- 没有从本轮静态审计中取得实际测试运行结果或覆盖率报告。
- 没有看到当前主游戏测试工作流的 Windows/macOS 矩阵。
- 当前浏览器替身测试不能验证真实浏览器 DOM、CSS 布局、Canvas 像素、音频设备、浏览器存储配额、文件下载/上传或真实 Gamepad 设备。
- 触屏测试源码存在，但不能替代真实触摸设备和不同浏览器 Pointer Events 验证。
- 手柄输入的部分页面级替身能力存在，但仍需真实设备连接、断开、重连和不同映射布局验证。
- 渲染测试对调用和姿态逻辑有价值，但 Proxy Canvas 不提供视觉回归基线；没有证据表明已有截图对比或 GPU 渲染测试。
- 端到端流程主要是逻辑推进，不应标记为真实浏览器 E2E 或真实引擎 Playtest。
- 当前静态审计未逐一分析 80 个测试文件的每条断言；目录分类是按测试文件位置及代表性源码抽样归纳。

## 7. 跨引擎可迁移策略

建议按“行为资产迁移”而非“测试框架迁移”推进：

1. **规则层**：把关键规则测试整理为 JSON/表格形式的输入状态、Intent、数据、预期输出/状态差异。Unreal、Unity、Godot 各自实现测试驱动器。
2. **随机数**：建立跨语言 RNG 固定向量，包括 seed、每次输出和后续 RNG state；定义 32-bit 运算语义。
3. **存档**：复用现有版本 fixture 作为兼容性样例，分别验证三个引擎的解析、迁移、校验和重新编码结果。
4. **流程**：从 full-route、mainline、save-restore 中选取少量关键场景，固化初始 checkpoint、动作/Intent 序列、预期事件和最终状态。
5. **输入**：保留键盘/触屏/手柄采样到 Intent 的边界测试；引擎侧只需把设备事件映射到统一行为契约。
6. **数据**：将内容引用、资源 ID、关卡连通性和必需字段校验转成引擎无关的 schema/验证规则。
7. **平台层**：fake DOM/window 不迁移。未来每个引擎使用自身测试框架和真实平台服务适配；可共享的只是服务端口预期行为及测试案例。

## 8. 建议后续行动

- AUD-09：结合 AUD-01 至 AUD-08 的结论，审计主流程编排、生命周期与系统边界中尚未覆盖的跨引擎风险，明确哪些是规则层、应用层和平台层责任。
- AUD-10：形成跨引擎预适配的综合结论与优先级，列出最小行为契约候选、模拟样例范围和未来真实引擎验证门槛。
- 在 AUD-09/AUD-10 完成前，不建议启动大规模测试迁移或抽象重构。
- 后续如要执行测试，应在明确 Node 26 环境下单独执行并记录命令、环境、退出码和结果；不得用源码存在或 CI 配置代替通过证据。

## 9. 本轮未执行事项

本轮没有执行 `npm test`、`npm run check`、`npm run links`；没有运行浏览器、真实输入设备或 Unreal/Unity/Godot；没有修改游戏正式代码。本文是基于当前 main 文件树、package 配置、CI 工作流及代表性测试/夹具源码的静态审计。
