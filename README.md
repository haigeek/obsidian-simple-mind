# Obsidian Simple Mind

[![Version](https://img.shields.io/badge/version-0.1.0-blue.svg)](manifest.json)
[![Obsidian](https://img.shields.io/badge/Obsidian-1.5.0%2B-7C3AED.svg)](https://obsidian.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

[简体中文](#简体中文) · [English](#english)

一款轻量、类似「幕布」交互的 Obsidian 思维导图插件。以 Markdown 为唯一数据源，用标题和列表缩进组织脑图，支持单页切换、分栏实时联动、多种主题与布局，以及独立 SVG / 高清 PNG 导出。

A lightweight, Mubu-inspired mind map plugin for Obsidian. Markdown stays your single source of truth—organize maps with headings and list indentation, switch between editing and previewing, and export standalone SVG or high-resolution PNG images.

---

## 简体中文

### 核心特性

- **Markdown 为主，无需额外格式**：直接复用普通 `.md` 笔记，支持标题（`#`–`######`）、无序列表（`-` / `*` / `+`）、有序列表（`1.` / `1)`）、空格或 Tab 缩进以及任务列表（`- [ ]` / `- [x]`）。
- **行内富文本渲染**：支持加粗、斜体、行内代码、删除线、外部链接和 Obsidian 双链别名；自动忽略 YAML Frontmatter 与围栏代码块（` ``` ` 或 `~~~`）。当文档只有一个一级标题时，自动将其作为根节点，否则使用文件名作为根节点。
- **三种打开 / 预览方式**：
  1. **单页切换**：通过命令面板执行「切换脑图预览 / 返回 Markdown」，或在 Markdown 右上角点击脑图图标时按住 `Cmd`（macOS）/ `Ctrl`（Windows / Linux），在当前标签页切换视图。
  2. **分栏实时联动**：点击 Markdown 右上角的脑图图标（默认分栏）、文件右键菜单「在分栏中预览脑图」，或命令面板「在分栏中打开脑图预览」。左侧编辑、右侧脑图实时更新（200ms 防抖），并保留缩放与折叠状态。
  3. **Frontmatter 自动打开（可选）**：在文档顶部 YAML 中添加 `mindmap: true`，打开笔记时自动进入脑图。点击工具栏「编辑文档」或右上角铅笔图标可返回编辑，且不会在同一个标签页中自动弹回脑图。
- **2 种布局 × 5 套预设主题**：
  - 布局：**逻辑图**（向右展开）与**思维导图**（左右均衡分布），可在工具栏一键切换。
  - 主题：**幕布经典**、**商务蓝**、**暖纸**、**极简黑白**、**暗夜**，包含曲线/折线连线与明暗配色组合。
- **纯 SVG 渲染引擎**：
  - 不使用 `<foreignObject>`，支持中英文自动测宽与换行，跨设备导出表现一致。
  - 支持节点折叠/展开（角标点击）、一键全部展开、折叠至一级、拖拽平移、滚轮缩放、自适应居中。
  - 双击节点可跳转至对应的 Markdown 源码行（若已存在 Markdown 分栏则直接定位过去）。
- **稳定导出**：支持导出无外部依赖的独立 `.svg` 矢量图，以及 `1x` / `2x` / `3x` 清晰度的高清 `.png` 图片（默认 `2x`）。导出文件通过浏览器下载机制保存，文件名自动清理非法字符。

### Markdown 示例

````markdown
---
mindmap: true
---

# 项目规划

## 核心目标
- **第一版**：轻量可用、导出清晰
  - 支持标题和 `- ` 缩进
  - 内置 5 套预设主题
- [x] 完成解析器与布局引擎
- [ ] 在 Obsidian 中体验

## 参考资料
- [[工作流笔记|工作流]]
- [Obsidian 官网](https://obsidian.md)
````

### 安装

要求 Obsidian **1.5.0 或更高版本**。

#### 方式一：手动安装（Release）

1. 从 GitHub Release 下载 `main.js`、`manifest.json` 和 `styles.css`（或从源码构建，见下文）。
2. 在你的仓库中创建插件目录：`<你的仓库>/.obsidian/plugins/obsidian-simple-mind/`。
3. 将上述 3 个文件放入该目录。
4. 重启 Obsidian（或重新加载第三方插件），在 **设置 → 第三方插件** 中启用 **Simple Mind**。

#### 方式二：从源码安装 / 本地联调

```bash
git clone https://github.com/haigeek/obsidian-simple-mind.git
cd obsidian-simple-mind
npm install
npm run build
```

构建完成后，将 `main.js`、`manifest.json`、`styles.css` 复制到插件目录，或将项目根目录直接软链接到 Obsidian 插件目录：

```bash
ln -s /path/to/obsidian-simple-mind "/path/to/YourVault/.obsidian/plugins/obsidian-simple-mind"
```

> 提示：`npm run build` 会生成 `main.js`（该文件已被 `.gitignore` 忽略），软链接方式可确保重新构建后立即生效。

### 使用指南

| 操作 | 入口 / 方法 |
| --- | --- |
| 切换脑图 ↔ Markdown（单页） | 命令面板：`切换脑图预览 / 返回 Markdown`；或点击右上角脑图图标时按住 `Cmd` / `Ctrl` |
| 在右侧分栏预览 | 点击 Markdown 右上角脑图图标（不按修饰键）；或右键文件 →「在分栏中预览脑图」 |
| 返回文档编辑 | 脑图工具栏「编辑文档」或视图右上角铅笔图标 |
| 在脑图旁打开源码分栏 | 脑图工具栏「分栏编辑」 |
| 切换布局 / 主题 | 脑图顶部工具栏中间的布局按钮与主题下拉面板 |
| 缩放与视图控制 | 滚轮缩放、拖拽画布平移；右下角浮动条支持缩放、`+` / `-`、点击百分比自适应居中、全部展开、折叠至一级 |
| 编辑定位 | 双击任意节点，跳转到 Markdown 中对应的标题或列表行 |
| 导出图片 | 工具栏右侧 `SVG` / `PNG` 按钮，或命令面板「导出当前脑图为 SVG / PNG」 |

### 插件设置项

在 **设置 → Simple Mind** 中可配置：

| 设置项 | 说明 | 默认值 |
| --- | --- | --- |
| 默认主题 | 新打开脑图视图时使用的主题 | 幕布经典 |
| 默认布局 | 新打开脑图视图时的展开方向 | 逻辑图（向右展开） |
| Frontmatter 自动打开为脑图 | 含 `mindmap: true` 的笔记是否自动以脑图打开 | 开启 |
| PNG 导出清晰度 | PNG 像素倍率（`1x` / `2x` / `3x`） | `2x`（高清推荐） |
| Tab 缩进等效空格数 | 解析列表层级时 1 个 Tab 折算的空格数（`2` 或 `4`） | `4` |
| 幕布风格 Markdown 列表排版 | 收紧编辑器列表缩进、优化圆点悬停与竖向引导线 | 开启 |

### 开发

```bash
npm install          # 安装依赖
npm run dev          # esbuild 监听编译（开发模式，生成内联 sourcemap）
npm test             # 运行 Vitest 单元测试（解析器、布局、SVG 导出）
npm run test:watch   # 监听模式运行测试
npm run build        # TypeScript 类型检查 + esbuild 生产构建（压缩 main.js）
```

项目结构：

```text
src/
├── main.ts               # 插件入口、命令、右键菜单、视图切换与自动打开逻辑
├── settings.ts           # 设置页与默认配置
├── types.ts              # 共享类型定义
├── parser/               # Markdown 块级与行内解析
├── layout/               # 树形布局与中英文文本测宽换行
├── renderer/             # 纯 SVG 渲染与视口（平移/缩放）控制
├── themes/               # 预设主题配置
├── export/               # SVG 与 Canvas 高清 PNG 导出
└── views/                # Obsidian 脑图视图与工具栏交互
```

### 许可证

[MIT](LICENSE)

---

## English

### Features

- **Markdown-first, zero lock-in**: Works directly on ordinary `.md` notes. Supports headings (`#`–`######`), unordered lists (`-`, `*`, `+`), ordered lists (`1.`, `1)`), space or Tab indentation, and task lists (`- [ ]` / `- [x]`).
- **Rich inline rendering**: Renders bold, italic, inline code, strikethrough, external links, and wiki-link aliases. Automatically skips YAML frontmatter and fenced code blocks (` ``` ` or `~~~`). A single top-level H1 is promoted to the root node; otherwise the file basename is used as the root.
- **Three ways to open and preview**:
  1. **Same-tab toggle**: Run `Toggle mind map preview / back to Markdown` from the Command Palette (command name in Chinese: `切换脑图预览 / 返回 Markdown`), or click the mind map icon in the Markdown view header while holding `Cmd` (macOS) / `Ctrl` (Windows / Linux).
  2. **Live split-pane sync**: Click the header mind map icon (opens a split by default), choose `在分栏中预览脑图` from the file context menu, or run `在分栏中打开脑图预览` from the Command Palette. Edits on the left update the map on the right with a 200ms debounce while preserving zoom and collapse state.
  3. **Frontmatter auto-open (optional)**: Add `mindmap: true` to a note's YAML frontmatter to open it directly in the mind map view. Clicking **编辑文档** (Edit document) or the header pencil icon returns to Markdown editing without bouncing back in the same leaf.
- **2 layouts × 5 built-in themes**:
  - Layouts: **Logic chart** (expands right) and **Balanced mind map** (expands left and right), switchable from the toolbar.
  - Themes: **Mubu Classic** (幕布经典), **Business Blue** (商务蓝), **Warm Paper** (暖纸), **Minimal Mono** (极简黑白), and **Dark Night** (暗夜), with bezier/polyline edges and light/dark palettes.
- **Pure SVG engine**:
  - No `<foreignObject>`; CJK-aware text measurement and line wrapping ensure consistent rendering and export across devices.
  - Click badges to collapse/expand branches, expand all, or collapse to level 1. Pan by dragging, zoom with the mouse wheel, and fit to view from the floating bottom-right bar.
  - Double-click any node to jump to its source line in Markdown (focuses an existing Markdown split if one is open).
- **Reliable export**: Export standalone, self-contained `.svg` vector files or crisp `.png` images at `1x`, `2x` (default), or `3x` scale. Files are saved via the browser download dialog with sanitized filenames.

### Markdown Example

````markdown
---
mindmap: true
---

# Product Roadmap

## Goals
- **MVP**: Fast, focused, clean exports
  - Headings and indented list items
  - Five preset themes
- [x] Parser and layout engine
- [ ] Try it in Obsidian

## References
- [[Workflow Notes|My Workflow]]
- [Obsidian](https://obsidian.md)
````

### Installation

Requires Obsidian **1.5.0 or later**.

#### Option 1: Manual installation (release assets)

1. Download `main.js`, `manifest.json`, and `styles.css` from a GitHub Release (or build them from source below).
2. Create the plugin folder in your vault: `<YourVault>/.obsidian/plugins/obsidian-simple-mind/`.
3. Copy the three files into that folder.
4. Restart Obsidian (or reload community plugins), then enable **Simple Mind** under **Settings → Community plugins**.

#### Option 2: Build from source / local development

```bash
git clone https://github.com/haigeek/obsidian-simple-mind.git
cd obsidian-simple-mind
npm install
npm run build
```

After building, copy `main.js`, `manifest.json`, and `styles.css` into the plugin folder, or symlink the project root directly:

```bash
ln -s /path/to/obsidian-simple-mind "<YourVault>/.obsidian/plugins/obsidian-simple-mind"
```

> Note: `npm run build` generates `main.js` (ignored by `.gitignore`). Symlinking lets Obsidian pick up rebuilds immediately.

### Usage

> The plugin UI is currently in Chinese; English labels are provided below for reference.

| Action | How to do it |
| --- | --- |
| Toggle map ↔ Markdown in the same tab | Command Palette `切换脑图预览 / 返回 Markdown`, or `Cmd`/`Ctrl` + click the header mind map icon |
| Preview in a vertical split | Click the header mind map icon (no modifier), or right-click a file → `在分栏中预览脑图` |
| Return to Markdown editing | Toolbar `编辑文档` or the pencil icon in the view header |
| Open source beside the map | Toolbar `分栏编辑` |
| Switch layout / theme | Center group of the map toolbar (layout toggle and theme popover) |
| Zoom and navigation | Mouse wheel to zoom, drag canvas to pan; bottom-right bar offers fit-to-view, zoom out/in, click percentage to fit, expand all, and collapse to level 1 |
| Jump to source | Double-click a node to jump to its heading or list line in Markdown |
| Export images | Toolbar `SVG` / `PNG` buttons, or Command Palette export commands |

### Settings

Available under **Settings → Simple Mind**:

| Setting | Description | Default |
| --- | --- | --- |
| 默认主题 (Default theme) | Theme used when opening new mind map views | 幕布经典 (Mubu Classic) |
| 默认布局 (Default layout) | Initial layout direction | 逻辑图（向右展开） (Logic right) |
| Frontmatter 自动打开为脑图 (Auto-open via frontmatter) | Open notes containing `mindmap: true` directly as a mind map | On |
| PNG 导出清晰度 (PNG export scale) | Pixel multiplier for PNG export (`1x` / `2x` / `3x`) | `2x` |
| Tab 缩进等效空格数 (Tab width) | Spaces represented by one Tab when parsing list indentation (`2` or `4`) | `4` |
| 幕布风格 Markdown 列表排版 (Mubu-style list typography) | Tighten list indentation and enhance bullet hover glow and guide lines | On |

### Development

```bash
npm install          # Install dependencies
npm run dev          # Watch mode with esbuild (inline sourcemap)
npm test             # Run Vitest unit tests (parser, layout, SVG export)
npm run test:watch   # Run tests in watch mode
npm run build        # Type-check with tsc + production bundle with esbuild
```

Project structure:

```text
src/
├── main.ts               # Plugin entry, commands, context menu, leaf switching & auto-open
├── settings.ts           # Settings tab and defaults
├── types.ts              # Shared TypeScript types
├── parser/               # Block-level and inline Markdown parsing
├── layout/               # Tree layout and CJK-aware text measurement/wrapping
├── renderer/             # Pure SVG rendering and viewport controller
├── themes/               # Preset theme definitions
├── export/               # Standalone SVG and Canvas-based high-DPI PNG export
└── views/                # Obsidian FileView and toolbar interactions
```

### License

[MIT](LICENSE)
