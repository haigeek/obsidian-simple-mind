# Markdown Mind Map

[![Version](https://img.shields.io/badge/version-0.1.0-blue.svg)](manifest.json)
[![Obsidian](https://img.shields.io/badge/Obsidian-1.13.0%2B-7C3AED.svg)](https://obsidian.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

<p align="right">
  <a href="README.md"><img src="https://img.shields.io/badge/lang-English-94A3B8" alt="English"></a>
  <a href="README.zh-CN.md"><img src="https://img.shields.io/badge/lang-简体中文-2563EB" alt="简体中文"></a>
</p>

一款免费开源的大纲式 Obsidian 思维导图插件。直接编写普通 Markdown 标题与列表，一键切换为可交互的思维导图，支持分栏实时联动、预设主题、中英双语界面与 SVG/PNG 导出。

![脑图预览](./docs/images/overview.png)

| 分栏实时联动 | 5 套预设主题 |
| --- | --- |
| ![分栏联动](./docs/images/split-view.png) | ![主题选择](./docs/images/themes.png) |

## 核心特性

- **Markdown 原生**：支持 `#`–`######` 标题、无序/有序列表、空格或 Tab 缩进与任务列表（`- [ ]` / `- [x]`）；渲染加粗、斜体、代码、删除线、链接和双链别名，自动忽略 Frontmatter 与代码块。
- **三种预览方式**：当前标签页一键切换、分栏实时联动（200ms 防抖），或添加 `mindmap: true` 自动以脑图打开。
- **2 种布局 × 5 套主题**：逻辑图（向右）/ 思维导图（左右均衡），内置经典蓝、商务蓝、暖纸、极简黑白、暗夜。
- **中英双语界面**：默认跟随 Obsidian 软件界面语言自动切换英文或简体中文，也可在设置中手动指定。
- **纯 SVG 交互引擎**：无 `<foreignObject>`，中英文自动换行，支持分支折叠/展开、平移缩放、自适应居中，双击节点跳转对应 Markdown 行。
- **高清导出**：导出独立 `.svg` 矢量图，或 `1x` / `2x` / `3x` 高清 `.png` 图片。

## 免费开源平替：替代停更或收费的思维导图插件

不少经典的 Obsidian 思维导图插件后来逐渐停止维护，或将完整功能转为会员/付费订阅。**Markdown Mind Map** 是一个免费、开源（MIT）、持续维护的 `mindmap` 插件，直接用普通 Markdown 大纲生成脑图——无需登录账号、没有付费墙、数据不被专有格式绑定。

- **想找 `Mind Map`（基于 Markmap 的老牌插件）的替代品？** 不少基于 Markmap 预览的老插件已经多年没有正式版更新；在这里直接写 Markdown 标题和列表就能实时渲染脑图。
- **在找 `Enhancing Mindmap` 或 `Simple mind map`（思绪思维导图）的免费平替？** Markdown 大纲编辑、分栏实时联动、节点折叠、5 套预设主题和高清 SVG/PNG 导出全部免费开放。

*免责声明：本项目为独立开源插件，与上述插件作者（lynchjames、MarkMind、wanglin2）不存在任何隶属、赞助或官方合作关系，相关插件名称与商标归各自所有者所有。*

## Markdown 示例

````markdown
---
mindmap: true
---

# 项目规划

## 核心目标
- **轻量易用**：直接写 Markdown，随时看脑图
- [x] 解析器与布局引擎
- [ ] 体验更多主题

## 参考链接
- [[工作流笔记|工作流]]
- [Obsidian 官网](https://obsidian.md)
````

## 安装

要求 **Obsidian 1.13.0+**。上架 Obsidian 官方社区插件市场后，可在 **设置 → 第三方插件** 中直接搜索 **Markdown Mind Map** 安装。

### 手动安装

1. 从 [GitHub Releases](https://github.com/haigeek/obsidian-simple-mind/releases) 下载 `main.js`、`manifest.json` 和 `styles.css`（或按下方命令自行构建）。
2. 放入 `<你的仓库>/.obsidian/plugins/md-mind-map/` 目录。
3. 在 Obsidian 中重新加载第三方插件并启用 **Markdown Mind Map**。

### 源码构建

```bash
git clone https://github.com/haigeek/obsidian-simple-mind.git
cd obsidian-simple-mind
npm install && npm run build
ln -s "$PWD" "<你的仓库>/.obsidian/plugins/md-mind-map"
```

## 使用说明

| 操作 | 方法 |
| --- | --- |
| 当前标签页切换 脑图 ↔ Markdown | 命令面板执行 `切换脑图预览 / 返回 Markdown`；或按住 `Cmd` / `Ctrl` 点击右上角脑图图标 |
| 打开分栏实时预览 | 点击 Markdown 右上角脑图图标，或右键 `.md` 文件 →「在分栏中预览脑图」 |
| 返回 / 并排编辑文档 | 工具栏「编辑文档」（当前页）或「分栏编辑」（新分栏） |
| 打开笔记自动进入脑图 | 在 YAML Frontmatter 中添加 `mindmap: true`（可在设置中关闭） |
| 缩放、折叠与定位 | 滚轮缩放、拖拽平移；点击节点角标折叠；双击节点跳转到对应源码行 |
| 切换布局 / 主题 | 脑图顶部工具栏中间按钮 |
| 导出图片 | 工具栏 `SVG` / `PNG` 按钮，或命令面板导出命令 |

**设置项**（设置 → Markdown Mind Map 设置）：界面语言（跟随 Obsidian / English / 简体中文）、默认主题、默认布局、Frontmatter 自动打开、PNG 导出清晰度（`1x`/`2x`/`3x`）、Tab 等效空格数（`2`/`4`）、紧凑大纲列表排版。

## 开发

```bash
npm run dev     # 监听编译（内联 sourcemap）
npm test        # 运行 Vitest 单元测试
npm run build   # TypeScript 类型检查 + 生产构建
```

上架到 Obsidian 官方社区插件市场：参见 [docs/PUBLISHING.md](./docs/PUBLISHING.md)。

## 许可证

[MIT](LICENSE)
