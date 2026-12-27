import type { LanguagePreference, ThemeId } from "./types";

const en = {
  "theme.classic": "Classic Blue",
  "theme.businessBlue": "Business Blue",
  "theme.warmPaper": "Warm Paper",
  "theme.minimalMono": "Minimal Mono",
  "theme.darkNight": "Dark Night",

  "edge.bezier": "Curves",
  "edge.polyline": "Polyline",
  "edge.dark": " · Dark",

  "cmd.toggle": "Toggle mind map preview / back to Markdown",
  "cmd.openSplit": "Open mind map preview in split",
  "cmd.exportSvg": "Export current mind map as SVG",
  "cmd.exportPng": "Export current mind map as PNG",

  "menu.preview": "Preview as mind map",
  "menu.splitPreview": "Preview mind map in split",
  "header.preview": "Preview mind map in split",
  "header.previewTip":
    "Split preview mind map (hold Cmd/Ctrl for same-tab toggle)",
  "notice.openMdFirst": "Please open a Markdown file first",

  "view.tabTitle": "{name} (mind map)",
  "view.editMarkdown": "Edit Markdown document",
  "view.editDocument": "Edit",
  "view.splitEdit": "Split edit",
  "view.layoutTitle": "Switch layout: logic chart / mind map",
  "view.layoutLogic": "Logic chart",
  "view.layoutMindMap": "Mind map",
  "view.themeTitle": "Choose a theme",
  "view.themesHeading": "Themes",
  "view.exportSvgTip": "Export as standalone SVG",
  "view.exportPngTip": "Export as high-resolution PNG",
  "view.fit": "Fit to view",
  "view.zoomOut": "Zoom out",
  "view.zoomLabelTip": "Click to fit to view",
  "view.zoomIn": "Zoom in",
  "view.expandAll": "Expand all",
  "view.collapseL1": "Collapse to level 1",

  "notice.noContent": "No mind map content to export",
  "notice.exportedSvg": "Exported SVG: {name}",
  "notice.exportedPng": "Exported PNG: {name}",
  "notice.exportSvgFailed":
    "SVG export failed. Check the developer console for details.",
  "notice.exportPngFailed":
    "PNG export failed. Check the developer console for details.",

  "settings.heading": "Markdown Mind Map Settings",
  "settings.language.name": "Language",
  "settings.language.desc":
    'Interface language of the plugin. "Auto" follows Obsidian\'s interface language. Command palette names update after reloading the plugin.',
  "settings.langAuto": "Auto (follow Obsidian)",
  "settings.defaultTheme.name": "Default theme",
  "settings.defaultTheme.desc":
    "Color and style theme used when opening a mind map view.",
  "settings.defaultLayout.name": "Default layout",
  "settings.defaultLayout.desc":
    "Initial expansion direction when opening a mind map view.",
  "settings.layoutLogic": "Logic chart (expands right)",
  "settings.layoutMindMap": "Mind map (left and right)",
  "settings.autoOpen.name": "Auto-open via frontmatter",
  "settings.autoOpen.desc":
    "Open a Markdown file directly in mind map view when its YAML frontmatter contains mindmap: true.",
  "settings.pngScale.name": "PNG export scale",
  "settings.pngScale.desc":
    "Pixel multiplier when exporting PNG images (higher is sharper but produces larger files).",
  "settings.scaleStandard": "1x (Standard)",
  "settings.scaleHd": "2x (HD, recommended)",
  "settings.scaleUltra": "3x (Ultra)",
  "settings.tabSize.name": "Tab indent width",
  "settings.tabSize.desc":
    "How many spaces one Tab character counts for when parsing list indentation levels.",
  "settings.spaces": "{n} spaces",
  "settings.compactLists.name": "Compact outline list styling",
  "settings.compactLists.desc":
    "Tighten list indentation, refine bullet hover halo and vertical guide lines for a cleaner outline editing experience (applies immediately).",
} as const;

export type TranslationKey = keyof typeof en;
export type LanguageCode = "en" | "zh";

const zh: Record<TranslationKey, string> = {
  "theme.classic": "经典蓝",
  "theme.businessBlue": "商务蓝",
  "theme.warmPaper": "暖纸",
  "theme.minimalMono": "极简黑白",
  "theme.darkNight": "暗夜",

  "edge.bezier": "曲线",
  "edge.polyline": "折线",
  "edge.dark": " · 暗色",

  "cmd.toggle": "切换脑图预览 / 返回 Markdown",
  "cmd.openSplit": "在分栏中打开脑图预览",
  "cmd.exportSvg": "导出当前脑图为 SVG",
  "cmd.exportPng": "导出当前脑图为 PNG",

  "menu.preview": "预览为脑图",
  "menu.splitPreview": "在分栏中预览脑图",
  "header.preview": "分栏预览脑图",
  "header.previewTip": "分栏预览脑图 (按住 Cmd/Ctrl 单页切换)",
  "notice.openMdFirst": "请先打开一个 Markdown 文件",

  "view.tabTitle": "{name} (脑图)",
  "view.editMarkdown": "编辑 Markdown 文档",
  "view.editDocument": "编辑文档",
  "view.splitEdit": "分栏编辑",
  "view.layoutTitle": "切换布局：逻辑图 / 思维导图",
  "view.layoutLogic": "逻辑图",
  "view.layoutMindMap": "思维导图",
  "view.themeTitle": "选择预设主题",
  "view.themesHeading": "预设主题",
  "view.exportSvgTip": "导出为 SVG 矢量图",
  "view.exportPngTip": "导出为高清 PNG 图片",
  "view.fit": "自适应居中",
  "view.zoomOut": "缩小",
  "view.zoomLabelTip": "点击自适应居中",
  "view.zoomIn": "放大",
  "view.expandAll": "全部展开",
  "view.collapseL1": "折叠至一级",

  "notice.noContent": "当前没有可导出的脑图内容",
  "notice.exportedSvg": "已导出 SVG：{name}",
  "notice.exportedPng": "已导出 PNG：{name}",
  "notice.exportSvgFailed": "导出 SVG 失败，请查看控制台日志",
  "notice.exportPngFailed": "导出 PNG 失败，请查看控制台日志",

  "settings.heading": "Markdown Mind Map 设置",
  "settings.language.name": "界面语言",
  "settings.language.desc":
    "插件界面语言。选择“跟随 Obsidian”时自动匹配软件界面语言；修改后命令面板名称会在重新加载插件后更新。",
  "settings.langAuto": "跟随 Obsidian",
  "settings.defaultTheme.name": "默认主题",
  "settings.defaultTheme.desc": "打开脑图视图时默认使用的配色与样式主题。",
  "settings.defaultLayout.name": "默认布局",
  "settings.defaultLayout.desc": "打开脑图视图时默认使用的展开方向。",
  "settings.layoutLogic": "逻辑图（向右展开）",
  "settings.layoutMindMap": "思维导图（左右分布）",
  "settings.autoOpen.name": "Frontmatter 自动打开为脑图",
  "settings.autoOpen.desc":
    "当 Markdown 顶部 YAML frontmatter 包含 mindmap: true 时，点击文件直接以脑图视图打开。",
  "settings.pngScale.name": "PNG 导出清晰度",
  "settings.pngScale.desc":
    "导出 PNG 图片时的像素倍率（越高越清晰，文件也越大）。",
  "settings.scaleStandard": "1x（标准）",
  "settings.scaleHd": "2x（高清推荐）",
  "settings.scaleUltra": "3x（超清）",
  "settings.tabSize.name": "Tab 缩进等效空格数",
  "settings.tabSize.desc":
    "解析列表缩进层级时，一个 Tab 字符按多少个空格计算。",
  "settings.spaces": "{n} 个空格",
  "settings.compactLists.name": "紧凑大纲列表排版",
  "settings.compactLists.desc":
    "收紧列表缩进宽度、优化圆点悬停光晕与竖向引导线，让 Markdown 大纲编辑更清爽紧凑（实时生效）。",
};

const DICTS: Record<LanguageCode, Record<TranslationKey, string>> = {
  en,
  zh,
};

const THEME_KEYS: Record<ThemeId, TranslationKey> = {
  "mubu-classic": "theme.classic",
  "business-blue": "theme.businessBlue",
  "warm-paper": "theme.warmPaper",
  "minimal-mono": "theme.minimalMono",
  "dark-night": "theme.darkNight",
};

let currentLanguage: LanguageCode = "en";

export function resolveLanguage(
  preference: LanguagePreference,
  obsidianLocale = "en"
): LanguageCode {
  if (preference === "zh" || preference === "en") {
    return preference;
  }
  return obsidianLocale.toLowerCase().startsWith("zh") ? "zh" : "en";
}

export function setLanguage(
  preference: LanguagePreference,
  obsidianLocale = "en"
): void {
  currentLanguage = resolveLanguage(preference, obsidianLocale);
}

export function getLanguage(): LanguageCode {
  return currentLanguage;
}

export function t(
  key: TranslationKey,
  vars?: Record<string, string>
): string {
  let text: string = DICTS[currentLanguage][key] ?? en[key];
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.split(`{${k}}`).join(v);
    }
  }
  return text;
}

export function themeLabel(id: ThemeId): string {
  return t(THEME_KEYS[id] ?? "theme.classic");
}
