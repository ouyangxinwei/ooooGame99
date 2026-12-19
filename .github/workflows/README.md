# GitHub Actions 工作流说明

本目录用于存放 GitHub Actions 自动化工作流配置文件（YAML）。GitHub 会根据这些文件中定义的触发条件，自动或手动执行相应任务。

## 当前文件

### `deploy-prototype.yml`

**用途：将游戏原型网站部署到 GitHub Pages。**

主要执行过程：
1. 当 `main` 分支中的 `prototype/` 目录发生变更时，自动触发；工作流文件自身发生变更时也会触发。
2. 也可以在 GitHub Actions 页面手动启动（`workflow_dispatch`）。
3. 检出仓库代码并配置 GitHub Pages。
4. 将 `prototype/` 目录作为网站构建产物上传。
5. 将上传的内容部署到 GitHub Pages。

**简单理解：**`prototype/` 是待发布的游戏原型网站内容；本工作流负责把它发布到线上，方便通过浏览器访问和测试。

## 注意事项

- 这个工作流只负责 `prototype/` 原型站点，不代表正式游戏版本的构建或发布流程。
- 修改其他目录中的文件通常不会自动触发这个工作流；如需手动部署，可以使用 GitHub Actions 页面中的手动运行入口。
- 工作流配置文件本身也是项目自动化配置的一部分。修改触发条件、权限或部署步骤前，应先确认对现有部署行为的影响。
