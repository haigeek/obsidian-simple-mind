# 上架到 Obsidian 官方社区插件市场指南

> 依据 2026 年核实的 Obsidian 官方开发者文档整理。最新提交流程通过 **[community.obsidian.md](https://community.obsidian.md)** 在线提交，不再通过向 `obsidianmd/obsidian-releases` 提 Pull Request 的方式提交。
>
> 官方参考：
> - [Submit your plugin](https://docs.obsidian.md/plugins/releasing/submit-plugin)
> - [Submission requirements for plugins](https://docs.obsidian.md/community-directory/submission-requirements-for-plugins)
> - [Manifest reference](https://docs.obsidian.md/Reference/Manifest)

## 一、上架前硬性检查项

本仓库已预先处理以下会导致自动审核失败的项：

| 检查项 | 官方要求 | 本仓库现状 |
| --- | --- | --- |
| `manifest.json` → `id` | 只能包含小写字母和连字符；**不能包含 `obsidian`**；不能以 `plugin` 结尾；全市场唯一；发布后不可修改 | 当前为 `md-mind-map`（注意：`obsidian-simple-mind` 含 `obsidian` 违规，`markdown-mind-map` 已被 `studio-komplex` 占用；本地插件目录名需同步用 `md-mind-map`） |
| `manifest.json` → `name` | 英文 Basic Latin 字符，简洁、**全市场唯一**；不能含 `Obsidian` 或 `Plugin` | 当前为 `Markdown Mind Map`（`Simple Mind` 和 `Markdown Mindmap` 均已被占用，故使用带空格的 `Markdown Mind Map`） |
| `manifest.json` → `description` | 不超过 250 字符，以句号 `.` 结尾，无 emoji，建议以动词开头 | `Turn Markdown outlines into interactive mind maps...`（同时覆盖 `mind maps` 与连写 `mindmap` 关键词） |
| `version` | 严格语义化版本 `x.y.z` | `0.1.0` |
| `versions.json` | 记录插件版本与 `minAppVersion` 的映射 | 已包含 `"0.1.0": "1.5.0"` |
| 仓库文件 | 根目录必须有英文 `README.md`、`LICENSE`、`manifest.json` | 已具备（`README.md` 默认英文） |
| 命令 ID | 不要在命令 ID 中重复拼接插件 ID（Obsidian 会自动加前缀） | 现有命令 ID（如 `toggle-mindmap-view`）未包含插件 ID，合规 |

### 仍需你手动确认的事项

1. **实测 Obsidian 桌面端与移动端**：
   - 当前 `manifest.json` 中 `isDesktopOnly: false`，代码未使用 Node/Electron API，理论上支持移动端；上架后移动端用户也能安装，建议先在手机/平板上实测交互和性能。若只支持桌面，将其改为 `true`。
   - 确认 `minAppVersion: "1.5.0"` 下所有 API 可用（若不确认兼容的最低版本，可改成你当前使用的最新稳定版号）。
2. **英文界面建议（非硬性，但强烈建议）**：目前插件菜单、按钮、设置项文案都是中文。面向全球用户提审时，英文界面能显著降低人工审核和用户使用门槛，可考虑接入 `i18n`（英文为默认，中文按 `moment.locale()` 切换）。
3. **仓库保持公开**：审核人员需要能访问 GitHub 源码。

## 二、发布第一个 GitHub Release

Obsidian 用户安装插件时，是从「`version` 对应的 GitHub Release」下载 `main.js`、`manifest.json`、`styles.css` 三个文件（**不是 zip，也不是源码包**）。

### 方式 A：使用仓库内置的 GitHub Actions（推荐）

仓库已添加 `.github/workflows/release.yml`：

- 推送 tag 时自动执行 `npm ci`、`npm test`、`npm run build`；
- 校验 **tag 必须与 `manifest.json` 的 `version` 完全一致**（因此 **不要加 `v` 前缀**，例如 tag 用 `0.1.0` 而不是 `v0.1.0`）；
- 自动创建 GitHub Release 并上传 `main.js`、`manifest.json`、`styles.css`。

发布 `0.1.0` 首次版本的命令：

```bash
git checkout main
git pull

# 方式 1：直接对当前 0.1.0 打 tag
git tag 0.1.0
git push origin main
git push origin 0.1.0

# 方式 2（以后每次发新版）：用 npm version 自动同步 package.json / manifest.json / versions.json
# 仓库根目录的 .npmrc 已配置 tag-version-prefix=（空），生成的 tag 不会带 v 前缀
# npm version patch   # 或 npm version 1.0.0（会自动 commit 并生成不带 v 的同名 tag）
# git push origin main --follow-tags
```

发布完成后，到 GitHub 仓库的 **Releases** 页面确认该 Release 处于已发布状态（非 Draft、非 Pre-release），且三个附件都能下载。

### 方式 B：手动发布 Release

1. 本地运行 `npm run build`，得到 `main.js`。
2. 在 GitHub 仓库点击 **Releases → Draft a new release**。
3. **Tag version** 填写与 `manifest.json` 中 `version` **完全一致**的值（如 `0.1.0`）。
4. 上传二进制附件：`main.js`、`manifest.json`、`styles.css`，然后点击 **Publish release**。

## 三、在 community.obsidian.md 提交审核

1. 确保最新代码（包括准确的 `manifest.json` 和英文 `README.md`）已推送到 GitHub 默认分支 `main`。
2. 打开 [community.obsidian.md](https://community.obsidian.md)，使用你的 **Obsidian 账号**登录（如果没有，先去 [obsidian.md](https://obsidian.md) 免费注册）。
3. 在个人资料中**绑定 GitHub 账号**，以便目录验证你是仓库所有者。
4. 按提示 **Add a plugin or theme**，填写仓库地址：`https://github.com/haigeek/obsidian-simple-mind`。
5. 目录会读取你默认分支 HEAD 的 `manifest.json` 进行检查。若提示修改 `README`、描述或元数据，可直接在目录中编辑描述；修好仓库内问题后重新提交检查。

## 四、审核与反馈处理

1. 提交后先进入**自动审核**，目录会列出具体的错误和修改建议。
2. **修改后必须重新发版本**：因为 Obsidian 客户端是按 `manifest.json` 的 `version` 去下载对应 Release 的资产，只改代码不重新发 Release 会导致用户下载不到新版本。每次修复请递增版本（如 `0.1.1`）并推送新 tag / Release。
3. 自动检查全部通过后，可以点击 **Publish**，随后等待官方团队复核；上架完成后会显示在 [community.obsidian.md/plugins](https://community.obsidian.md/plugins) 以及 Obsidian 应用内的「第三方插件市场」。

## 五、上架后的版本更新与推广

- **后续更新无需再次提交上架申请**：只要发布新的 GitHub Release，并让 tag、`manifest.json` 的 `version`、`versions.json` 的映射保持一致，Obsidian 用户就能在应用内收到更新提示并自动升级。
- **推广渠道**：
  - Obsidian 官方论坛的 [Share & showcase](https://forum.obsidian.md/c/share-showcase/9) 板块发帖介绍；
  - Obsidian Discord 的 `#updates` 频道（需要先在 Discord 领取 `developer` 身份组）。
