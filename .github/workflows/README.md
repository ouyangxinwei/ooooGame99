# GitHub Actions 工作流说明

本目录用于存放 GitHub Actions 自动化工作流配置文件（YAML）。GitHub 会根据这些文件中定义的触发条件，自动或手动执行相应任务。

## 当前文件

### `deploy-prototype.yml`

**用途：先运行测试，测试通过后把游戏站点部署到 GitHub Pages。**（文件名沿用旧名称，以免影响已有引用。）

主要执行过程：
1. `main` 分支中的 `game/`、`tests/`、`prototype/`、`package.json` 或本工作流文件发生变更时自动触发；也可以在 GitHub Actions 页面手动启动（`workflow_dispatch`）。
2. 检出仓库代码，按 `package.json` 中 `engines.node` 指定的版本安装 Node.js（当前为 Node 26）。
3. 运行测试（测试门禁，规则见下）。
4. 选择部署目录：`game/index.html` 存在时部署 `game/`，否则暂时部署 `prototype/`。
5. 上传选定目录并部署到 GitHub Pages。

**测试门禁：**
- `tests/` 中有 `*.test.js` 文件时，执行 `npm test`（与本地相同的入口），必须全部通过。
- `game/index.html` 尚不存在且没有测试文件时，跳过测试，并在运行日志中输出“已跳过测试”提示。
- `game/index.html` 已存在却没有测试文件时，视为失败。
- 任何一步失败，整个工作流立即终止，不上传、不部署，也不会改为部署旧原型。

## 注意事项

- 规则依据：[工程规范](../../production/06-engineering/software-development-standard-v0.1.md)第 14 节，以及[决策记录](../../production/06-engineering/README.md) D-002、D-004。
- 修改本工作流属于工程规范第 13.2 节所列的变更，需先提出方案并经制作人确认。
- Pages 有约 10 分钟缓存；在手机上确认新版本的方法见工程规范第 14 节。
- 并发设置为不取消正在进行的部署（`cancel-in-progress: false`）。GitHub 仍可能用更新的运行替换排队中的运行，因此不保证每次推送都会单独部署一次。
