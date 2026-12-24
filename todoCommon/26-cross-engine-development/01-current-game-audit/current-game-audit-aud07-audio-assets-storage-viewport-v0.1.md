# AUD-07｜音频、资源、文件存储与视口能力注入隔离审计 V0.1

- 审计对象：`ooooGame99` 当前 `main` 分支
- 审计类型：源码静态审阅、测试源码与素材目录清单检查
- 目标：识别音频、图片资源、文件导入导出、存档存储、设置持久化及视口能力的环境依赖和注入边界
- 结论状态：初步静态审计完成；未执行测试、未启动浏览器或真实引擎

## 1. 结论摘要

当前项目已把部分环境能力隔离在 `app/` 和 `render/` 的模块边界内，但尚未形成统一的跨引擎平台服务接口。

| 子系统 | 当前隔离程度 | 主要环境依赖 | 跨引擎判断 |
|---|---|---|---|
| 音效规则与声音数据 | 较好 | 规则事件、纯数据 | 语义与配置可复用 |
| 音频播放 | 部分隔离 | Web Audio API、fetch、页面可见性 | 播放后端需适配 |
| 图片资源定义 | 较好 | 稳定 ID、相对文件路径、帧数据 | 元数据可复用，导入/加载需适配 |
| 图片资源加载与绘制 | 较弱 | HTMLImageElement、Canvas 2D | 预计重写或适配 |
| 存档存储 | 较好 | 注入式 getItem/setItem 接口 | 存档文本契约可复用，存储后端需适配 |
| 存档文件导入/导出 | 较弱 | DOM file input、Blob、Object URL | UI 与文件 API 需适配 |
| 设置持久化 | 部分隔离 | 注入式 storage、localStorage | 设置数据可复用，持久化后端需适配 |
| 视口尺寸计算 | 较好 | 纯数值计算 | 16:9 适配规则可复用 |
| 视口与 Canvas 生命周期 | 较弱 | ResizeObserver、CSS、devicePixelRatio | 引擎视口/摄像机系统需适配 |

**核心结论：**当前代码有多个值得保留的窄接口，但尚不能称为统一的 Platform Services 层。跨引擎时应以现有窄接口为起点，不建议为此提前创建大型通用框架。

## 2. 音频系统

### 2.1 数据与业务判断

证据：
- `game/data/sounds.js`
- `game/core/sound-event.js`
- `game/app/sound-watcher.js`
- `game/app/page-sound.js`

声音数据以纯数据方式定义：
- `SOUNDS`：音效 ID 与音调序列，或可选文件引用。
- `SOUND_CUES`：规则事件及上下文匹配条件到音效 ID 的映射，按定义顺序优先匹配。
- `SOUND_LOOPS`：环境声的区域、剧情 flag、距离、音量及合成方式配置。
- `createSoundWatcher` 根据 GameState 快照、玩家位置、区域、窗口层级和运行状态，生成声音事件与环境音强度。

声音监听器的状态（上次位置、行走距离、静止帧、窗口深度）保存在 watcher 内，不写入 GameState 或存档。它属于表现侧观察器，不是游戏规则状态。

当前仓库中的声音条目以程序合成音调、噪声、脉冲和 chirps 为主；声音数据结构允许未来通过 `file` 引用音频文件，但本次读取的当前声音清单未发现实际使用的外部音频文件条目。

### 2.2 播放后端

证据：`game/app/sound-player.js`、`game/app/page-sound.js`。

- `createSoundPlayer` 注入 `createContext`、`loadFile` 和 logger，核心播放模块并不直接创建 Window 或执行 fetch。
- `page-sound.js` 提供浏览器实现：创建 `AudioContext`，用 `fetch` 加载音频文件，并通过 document visibilitychange 在页面隐藏时静音环境音。
- 浏览器自动播放限制通过用户首次 pointerdown/keydown 调用 `unlock()` 处理。
- 声音失败时记录警告并停止声音，不让音频故障中断游戏。
- 主音量、effects、ambience 三组增益由设置数据控制。
- watcher 根据运行状态、菜单窗口层级、区域和剧情状态控制环境音强度。

已有测试源码 `tests/app/sound-player.test.js`、`tests/app/sound-watcher.test.js`，覆盖音效匹配、静音、音量、环境声、声音加载替换、音频上下文失败和 watcher 行为。

### 2.3 已发现边界与风险

1. `sound-player.js` 仍直接依赖 Web Audio API 的对象语义（AudioContext、GainNode、OscillatorNode、BufferSource、AudioParam 等）。注入工厂降低了测试难度，但不等于已有跨引擎音频接口。
2. 音频资源加载使用 Promise 缓存；没有统一的资源预加载进度、场景级加载队列或显式卸载协议。
3. 环境音强度降为 0 时通过增益渐隐，但当前实现没有看到对循环 Source 的统一 stop/dispose 生命周期管理；静音/离开区域不等于释放音频节点。
4. 页面隐藏时 watcher 的环境音会被 quiet；音频上下文恢复、页面重新可见和真实设备切换仍需在浏览器及未来引擎实测。
5. `setMuted` 本身只更新状态；声音音量的最终变化依赖后续调用 `setLevels` 或相关更新流程。
6. 本轮没有测量长时间运行后的音频节点数量、内存占用、声音延迟或多次场景切换行为。

判断：
- 声音事件语义、声音 ID、Cue 匹配、环境声区域/剧情条件：**可复用候选（高）**。
- 音效合成参数与音量分组：**可复用规格**，需要映射目标引擎音频 API。
- Web Audio 播放后端、文件加载、页面可见性处理：**需要适配或重写**。
- 音频资源释放与长时间运行：**待补充生命周期审计/验证**。

## 3. 图片资源与动画帧

证据：
- `game/data/assets.js`
- `game/app/game-data.js`
- `game/render/asset-store.js`
- `game/render/canvas-renderer.js`
- `game/rules/data-check-assets.js`
- `tests/data/assets.test.js`
- `production/05-assets-and-tools/art-asset-catalog-v0.1.md`

### 3.1 当前数据契约

图片资源清单使用稳定 ID，记录类型、相对文件路径、像素尺寸、质量状态；Sprite 还记录 cell 尺寸、逻辑绘制尺寸、feetBelow、动作 clips、帧序列、帧时长、procedural 动作、镜像方向、阴影和碎片颜色等。

当前清单包含场景图和 Sprite Sheet/角色/敌人/道具资源。素材目录的自动测试会检查：
- 清单中的图片文件存在且尺寸符合声明；
- `game/asset/` 下没有未登记图片；
- 每个资源 ID 都在素材目录中有对应说明，包含文件、提示词、来源和许可字段。

资源定义由 `buildGameData` 组装并深度冻结。区域和实体通过资源 ID 引用，而不是在规则状态中持有图片对象。

### 3.2 加载与绘制实现

`createAssetStore(canvas, assets)` 在创建时为清单中的图片创建 HTML image 元素；图片加载成功且尺寸足够后，调用方才取得可用 picture。

`canvas-renderer.js` 使用 Canvas 2D 的 `drawImage` 绘制场景和 Sprite Sheet 帧。图片未加载或加载失败时，使用灰盒/程序绘制回退。源码注释明确指出：图片只属于表现层，碰撞和游戏规则不依赖图片是否加载成功。

当前资源加载特点：
- 图片对象在 AssetStore 创建时集中创建，不是按区域按需加载。
- 没有显式的加载进度屏障；图片尚未 ready 时绘制回退画面。
- 未看到统一的场景卸载、引用计数、资源缓存清理或重试策略。
- 资源文件路径按当前 Web 目录结构解析。
- 帧选择和动画时间由当前 renderer 的逻辑实现，不是引擎原生 Animation Clip。

### 3.3 资产治理风险

素材目录明确记录现有图片仍为临时素材，部分来源和许可待确认，且个别背景由项目脚本拼合。不能仅因图片文件已经入库，就推断其来源和许可已经完整登记。

判断：
- 资源 ID、尺寸、帧网格、动作名、帧序列、逻辑绘制尺寸：**可复用候选（高）**。
- 文件路径、PNG/WebP 解码、Sprite 导入设置、纹理压缩、过滤、图集与动画资源：**需要目标引擎适配**。
- Canvas 绘制顺序、drawImage、图片元素生命周期、当前灰盒绘制实现：**预计重写**。
- 来源/许可待确认的素材：在跨引擎正式打包前需要继续治理，不能把未确认素材视为可自由再分发。

## 4. 存档、设置与文件能力

证据：
- `game/app/save-store.js`
- `game/app/save-slots.js`
- `game/app/session-saves.js`
- `game/app/settings.js`
- `game/app/browser.js`
- `game/ui/file-picker.js`
- `game/app/bootstrap.js`
- `tests/app/save-store.test.js`

### 4.1 存档存储

`createSaveStore(storage, key)` 接收一个实现 `getItem/setItem` 的对象。存档读写模块不直接访问 localStorage；浏览器在 bootstrap 层通过 `localStorageOrNull` 注入 localStorage，Node 测试可注入 fake storage。

存档读写错误转换为可恢复错误。存储不可用时：
- session save 仍保留当前会话可用的存档；
- 本地写入失败时标记为 session-only；
- 不应把“存档已创建”误报成“已成功持久化”。

手动存档槽复用同一存储抽象，并使用独立 key。设置也通过 storage 对象读写，但当前 browser bootstrap 传入的是 localStorage。

### 4.2 文件导入/导出

- 导入：`ui/file-picker.js` 创建隐藏的 HTML file input，使用 `File.text()` 读取文本，再将文本交给应用层导入、迁移和校验。
- 导出：`app/browser.js` 使用 Blob、URL.createObjectURL、临时 a 元素点击下载，并在短暂延迟后 revoke Object URL。
- 文件选择 UI 和下载动作与存档 JSON 内容契约分离；存档解析、迁移、校验位于 save 模块。

因此，存档数据格式与校验规则具有较好的引擎无关性；本地持久化、系统文件选择器和导出到用户文件夹的能力需要由目标平台实现。

### 4.3 设置持久化

设置包括声音开关、主音量、音效音量、环境音音量、大字显示和谜题提醒。数据不属于 GameState，也不写入游戏存档；当前通过独立 localStorage key 保存。

判断：
- 存档 schema、导入校验、迁移和 session save 语义：**可复用候选（高）**。
- `createSaveStore` 的注入式 key-value 存储契约：**可复用候选**，目标端可改用引擎存档、文件、平台存储或数据库。
- 设置字段与默认值：**可复用候选**。
- File input、File.text、Blob 下载、Object URL、localStorage API：**需要适配/重写**。
- 当前 storage 抽象仅覆盖同步 key-value 字符串读写，不代表具备事务、加密、云同步、跨设备同步或大文件存储能力。

## 5. 视口、分辨率与显示生命周期

证据：
- `game/app/viewport.js`
- `game/app/page.js`
- `game/render/canvas-renderer.js`
- `tests/app/viewport.test.js`

### 5.1 可复用的数值规则

`fitViewport(availableWidth, availableHeight, aspectWidth, aspectHeight)` 是纯函数：
- 将可用尺寸限制为非负；
- 按宽高比例计算最大等比缩放；
- 返回向下取整的整数尺寸；
- 不拉伸画面。

现有测试源码覆盖宽屏受高度限制、手机横屏受宽或高限制并保持宽高比。

### 5.2 浏览器实现边界

页面层通过 stage 的 clientWidth/clientHeight 计算可用尺寸，使用 ResizeObserver 监听变化，再调用 renderer.resize。Canvas 根据 CSS 尺寸和 devicePixelRatio 设置实际像素尺寸，renderer 再按逻辑宽高计算绘制缩放。标签最小 CSS 像素尺寸也在 renderer 中单独补偿。

这些能力与当前 DOM stage、Canvas、CSS 尺寸、ResizeObserver 和 devicePixelRatio 绑定。未来引擎需要映射到其 viewport、camera、render target、UI scale、safe area 和窗口尺寸变化机制。

当前 16:9 规则是已实现的固定策略，不是完整的响应式摄像机/多分辨率布局系统；本次未审查所有 UI 元素在超窄屏、竖屏、刘海安全区、全屏和高 DPI 环境中的真实表现。

判断：
- 16:9 最大适配的纯数值算法：**可复用候选**。
- 逻辑尺寸与物理像素分离、标签最小可读尺寸的行为规格：**可复用规格**。
- ResizeObserver、Canvas resize、CSS stage、devicePixelRatio 及 Canvas context transform：**需要适配或重写**。

## 6. 三引擎概念映射

| 当前职责 | Unreal Engine | Unity | Godot |
|---|---|---|---|
| 声音事件与配置 | 引擎无关声音 ID/Cue 数据，再映射 Audio Component/Sound Cue 等 | 声音事件数据，再映射 AudioSource/AudioMixer 等 | 声音事件数据，再映射 AudioStreamPlayer/Bus 等 |
| 图片资源 ID/帧数据 | Data Asset/表格或自定义数据，再导入 Texture/Sprite | ScriptableObject/数据资产，再导入 Texture/Sprite | Resource/数据文件，再导入 Texture2D/AtlasTexture |
| 资源加载生命周期 | Asset/Streamable 等引擎资源管理 | Addressables/Resources 等资源管理方案 | ResourceLoader/场景资源生命周期 |
| 存档与设置 | SaveGame/平台存储适配 | 持久化文件/平台存储适配 | FileAccess/ConfigFile 等平台适配 |
| 文件导入导出 | 平台文件选择/保存对话框或自定义 UI | 原生文件选择器/平台插件 | 原生文件对话框或平台插件 |
| 视口与缩放 | Viewport、Camera、UMG DPI/安全区 | Camera、Canvas Scaler、Safe Area | Viewport、Camera2D、Control anchors/stretch |

此表是职责层面的概念映射，不是已验证的具体 API、版本或项目实现方案。

## 7. 建议的跨引擎边界

在后续接口设计时，建议仅保留以下窄接口候选：

1. **AudioPort**：播放 cue、设置分类音量、更新环境循环强度、静音、释放资源；规则层只传稳定音效 ID 和参数。
2. **AssetCatalog**：稳定资源 ID、类型、尺寸、帧定义、动作名与逻辑绘制尺寸；不包含 HTML Image、Canvas Texture 或引擎对象。
3. **SaveStorage**：读写存档文本、设置文本和独立槽位；将持久化成功/失败明确返回。
4. **FileTransfer**：导入文本、导出文本；由平台层决定文件选择器与下载方式。
5. **ViewportAdapter**：接收可用显示区域，输出逻辑画面尺寸/缩放策略；具体摄像机、渲染目标和 UI safe area 由引擎侧处理。

以上只是审计建议，不代表现在批准抽取接口或重构主游戏。完成 AUD-08 至 AUD-10 后，再选择最小的一个或两个边界做模拟验证。

## 8. 本次审计限制

- 本次读取源码、素材目录和测试源码，没有运行 `npm test` 或其他测试命令。
- 没有在浏览器中实际运行游戏，没有检查浏览器控制台或网络请求。
- 没有连接音频设备、测量延迟、内存、音频节点生命周期或资源加载性能。
- 没有检查所有图片的视觉质量，也没有确认所有素材来源与授权。
- 没有在 Unreal Engine、Unity 或 Godot 中创建工程、导入资源、播放声音、读写存档或运行视口。
- 测试源码存在不代表本次测试通过；概念映射不代表真实引擎 API 验证。
- 结论仅对应本次读取的 `main` 分支文件版本。
