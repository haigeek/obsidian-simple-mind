# Markdown Mind Map

[![Version](https://img.shields.io/badge/version-0.1.0-blue.svg)](manifest.json)
[![Obsidian](https://img.shields.io/badge/Obsidian-1.13.0%2B-7C3AED.svg)](https://obsidian.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

<p align="right">
  <a href="README.md"><img src="https://img.shields.io/badge/lang-English-2563EB" alt="English"></a>
  <a href="README.zh-CN.md"><img src="https://img.shields.io/badge/lang-简体中文-94A3B8" alt="简体中文"></a>
</p>

A free, open-source mind map plugin for Obsidian. Write plain Markdown headings and lists, then switch to a live, interactive mind map with preset themes, split-view sync, and SVG/PNG export. Supports English and Simplified Chinese interfaces.

![Mind map preview](./docs/images/overview.png)

| Split-view live sync | 5 preset themes |
| --- | --- |
| ![Split view](./docs/images/split-view.png) | ![Theme picker](./docs/images/themes.png) |

## Features

- **Markdown-native**: Supports `#`–`######` headings, unordered/ordered lists, space/Tab indentation, and task lists (`- [ ]` / `- [x]`). Renders bold, italic, code, strikethrough, links, and wiki-link aliases while ignoring YAML frontmatter and fenced code blocks.
- **Flexible preview**: Toggle in the current tab, open a live-synced split pane (200ms debounce), or add `mindmap: true` to frontmatter to auto-open as a mind map.
- **2 layouts × 5 themes**: Logic chart (right-expanding) or balanced mind map, with Classic Blue, Business Blue, Warm Paper, Minimal Mono, and Dark Night.
- **Interactive pure SVG**: No `<foreignObject>`; CJK-aware line wrapping, branch collapse/expand, pan/zoom, fit-to-view, and double-click a node to jump to its Markdown line.
- **High-quality export**: Export standalone `.svg` or high-resolution `.png` at `1x` / `2x` / `3x`.

> The plugin UI supports **English** and **简体中文**. It follows Obsidian's interface language by default and can be overridden in **Settings → Markdown Mind Map Settings → Language**.

## A Free, Open-Source Alternative to Legacy Mindmap Plugins

Many Obsidian users look for alternatives to classic mind map plugins that have stopped receiving updates or put full features behind a paid membership. **Markdown Mind Map** is a free, open-source (MIT), actively maintained mindmap plugin built around plain Markdown—no account required, no paywall, no vendor lock-in.

- **Looking for a `Mind Map` (Markmap-based) alternative?** Several Markmap-style viewers have gone years without a release. Here you just write standard Markdown headings and lists and preview them instantly.
- **Looking for alternatives to `Enhancing Mindmap` or `Simple mind map`?** Get Markdown-outline editing, real-time split-pane sync, collapsible branches, 5 themes, and standalone SVG / high-DPI PNG export completely free.

*Disclaimer: This is an independent open-source project and is not affiliated with, sponsored by, or endorsed by the authors of Mind Map (lynchjames), Enhancing Mindmap (MarkMind), or Simple mind map (wanglin2). All plugin names and trademarks belong to their respective owners.*

## Markdown Example

````markdown
---
mindmap: true
---

# Product Roadmap

## Goals
- **Fast & light**: Plain Markdown in, clear maps out
- [x] Parser and layout engine
- [ ] Try more themes

## Links
- [[Workflow Notes|Workflow]]
- [Obsidian](https://obsidian.md)
````

## Installation

Requires **Obsidian 1.13.0+**. Once listed on the Obsidian Community Plugins directory, you can install **Markdown Mind Map** directly from **Settings → Community plugins**.

### Manual installation

1. Download `main.js`, `manifest.json`, and `styles.css` from a [GitHub Release](https://github.com/haigeek/obsidian-simple-mind/releases) (or build from source below).
2. Put them into `<YourVault>/.obsidian/plugins/md-mind-map/`.
3. Reload plugins in Obsidian and enable **Markdown Mind Map**.

### Build from source

```bash
git clone https://github.com/haigeek/obsidian-simple-mind.git
cd obsidian-simple-mind
npm install && npm run build
ln -s "$PWD" "<YourVault>/.obsidian/plugins/md-mind-map"
```

## Usage

| Action | How to do it |
| --- | --- |
| Toggle map ↔ Markdown in current tab | Command Palette: `Toggle mind map preview / back to Markdown`, or `Cmd`/`Ctrl` + click the header mind map icon |
| Open live split preview | Click the header mind map icon, or right-click a `.md` file → `Preview mind map in split` |
| Edit source beside the map | Toolbar `Edit` (same tab) or `Split edit` (new split) |
| Auto-open as mind map | Set `mindmap: true` in YAML frontmatter (toggleable in settings) |
| Navigate & collapse | Scroll to zoom, drag canvas to pan, click branch badges to collapse, double-click a node to jump to its line |
| Switch layout / theme | Center buttons in the map toolbar |
| Export | Toolbar `SVG` / `PNG`, or Command Palette export commands |

**Settings** (`Settings → Markdown Mind Map Settings`): language (`Auto` / `English` / `简体中文`), default theme, default layout, frontmatter auto-open, PNG scale (`1x`/`2x`/`3x`), Tab width (`2`/`4` spaces), and compact outline list styling.

## Development

```bash
npm run dev     # Watch build with inline sourcemap
npm test        # Run Vitest unit tests
npm run build   # Type check + production bundle
```

Publishing to the Obsidian Community Plugins directory: see [docs/PUBLISHING.md](./docs/PUBLISHING.md) (中文).

## License

[MIT](LICENSE)
