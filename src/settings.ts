import { App, PluginSettingTab, Setting } from "obsidian";
import { THEME_LIST } from "./themes/presets";
import { LayoutType, SimpleMindSettings, ThemeId } from "./types";
import type SimpleMindPlugin from "./main";

export const DEFAULT_SETTINGS: SimpleMindSettings = {
  defaultTheme: "mubu-classic",
  defaultLayout: "logic-right",
  autoOpenFromFrontmatter: true,
  exportPngScale: 2,
  tabSize: 4,
  enableMubuMarkdownStyle: true,
};

export class SimpleMindSettingTab extends PluginSettingTab {
  plugin: SimpleMindPlugin;

  constructor(app: App, plugin: SimpleMindPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl("h2", { text: "Markdown Mind Map 设置" });

    new Setting(containerEl)
      .setName("默认主题")
      .setDesc("打开脑图视图时默认使用的配色与样式主题。")
      .addDropdown((dropdown) => {
        for (const theme of THEME_LIST) {
          dropdown.addOption(theme.id, theme.name);
        }
        dropdown
          .setValue(this.plugin.settings.defaultTheme)
          .onChange(async (value) => {
            this.plugin.settings.defaultTheme = value as ThemeId;
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName("默认布局")
      .setDesc("打开脑图视图时默认使用的展开方向。")
      .addDropdown((dropdown) => {
        dropdown
          .addOption("logic-right", "逻辑图（向右展开）")
          .addOption("mindmap-balanced", "思维导图（左右分布）")
          .setValue(this.plugin.settings.defaultLayout)
          .onChange(async (value) => {
            this.plugin.settings.defaultLayout = value as LayoutType;
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName("Frontmatter 自动打开为脑图")
      .setDesc(
        "当 Markdown 顶部 YAML frontmatter 包含 mindmap: true 时，点击文件直接以脑图视图打开。"
      )
      .addToggle((toggle) => {
        toggle
          .setValue(this.plugin.settings.autoOpenFromFrontmatter)
          .onChange(async (value) => {
            this.plugin.settings.autoOpenFromFrontmatter = value;
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName("PNG 导出清晰度")
      .setDesc("导出 PNG 图片时的像素倍率（越高越清晰，文件也越大）。")
      .addDropdown((dropdown) => {
        dropdown
          .addOption("1", "1x（标准）")
          .addOption("2", "2x（高清推荐）")
          .addOption("3", "3x（超清）")
          .setValue(String(this.plugin.settings.exportPngScale))
          .onChange(async (value) => {
            this.plugin.settings.exportPngScale = Number(value) || 2;
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName("Tab 缩进等效空格数")
      .setDesc("解析列表缩进层级时，一个 Tab 字符按多少个空格计算。")
      .addDropdown((dropdown) => {
        dropdown
          .addOption("2", "2 个空格")
          .addOption("4", "4 个空格")
          .setValue(String(this.plugin.settings.tabSize))
          .onChange(async (value) => {
            this.plugin.settings.tabSize = Number(value) || 4;
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName("幕布风格 Markdown 列表排版")
      .setDesc(
        "收紧列表缩进宽度、优化圆点悬停光晕与竖向引导线，使 Markdown 编辑体验更贴近幕布（实时生效）。"
      )
      .addToggle((toggle) => {
        toggle
          .setValue(this.plugin.settings.enableMubuMarkdownStyle)
          .onChange(async (value) => {
            this.plugin.settings.enableMubuMarkdownStyle = value;
            await this.plugin.saveSettings();
            this.plugin.applyMarkdownStyleClass();
          });
      });
  }
}
