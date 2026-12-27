import {
  App,
  PluginSettingTab,
  Setting,
  type SettingDefinitionItem,
} from "obsidian";
import { THEME_LIST } from "./themes/presets";
import { SimpleMindSettings } from "./types";
import type SimpleMindPlugin from "./main";

export const DEFAULT_SETTINGS: SimpleMindSettings = {
  defaultTheme: "mubu-classic",
  defaultLayout: "logic-right",
  autoOpenFromFrontmatter: true,
  exportPngScale: 2,
  tabSize: 4,
  enableMubuMarkdownStyle: true,
};

const THEME_OPTIONS: Record<string, string> = Object.fromEntries(
  THEME_LIST.map((theme) => [theme.id, theme.name])
);

export class SimpleMindSettingTab extends PluginSettingTab {
  plugin: SimpleMindPlugin;

  constructor(app: App, plugin: SimpleMindPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  /**
   * 声明式设置定义：供 Obsidian 1.13+ 渲染设置面板并接入全局设置搜索。
   * 低于 1.13.0 的客户端会回退调用下方的 display()。
   */
  override getSettingDefinitions(): SettingDefinitionItem[] {
    return [
      {
        name: "默认主题",
        desc: "打开脑图视图时默认使用的配色与样式主题。",
        control: {
          type: "dropdown",
          key: "defaultTheme",
          options: THEME_OPTIONS,
          defaultValue: DEFAULT_SETTINGS.defaultTheme,
        },
      },
      {
        name: "默认布局",
        desc: "打开脑图视图时默认使用的展开方向。",
        control: {
          type: "dropdown",
          key: "defaultLayout",
          options: {
            "logic-right": "逻辑图（向右展开）",
            "mindmap-balanced": "思维导图（左右分布）",
          },
          defaultValue: DEFAULT_SETTINGS.defaultLayout,
        },
      },
      {
        name: "Frontmatter 自动打开为脑图",
        desc: "当 Markdown 顶部 YAML frontmatter 包含 mindmap: true 时，点击文件直接以脑图视图打开。",
        control: {
          type: "toggle",
          key: "autoOpenFromFrontmatter",
          defaultValue: DEFAULT_SETTINGS.autoOpenFromFrontmatter,
        },
      },
      {
        name: "PNG 导出清晰度",
        desc: "导出 PNG 图片时的像素倍率（越高越清晰，文件也越大）。",
        control: {
          type: "dropdown",
          key: "exportPngScale",
          options: {
            "1": "1x（标准）",
            "2": "2x（高清推荐）",
            "3": "3x（超清）",
          },
          defaultValue: "2",
        },
      },
      {
        name: "Tab 缩进等效空格数",
        desc: "解析列表缩进层级时，一个 Tab 字符按多少个空格计算。",
        control: {
          type: "dropdown",
          key: "tabSize",
          options: {
            "2": "2 个空格",
            "4": "4 个空格",
          },
          defaultValue: "4",
        },
      },
      {
        name: "幕布风格 Markdown 列表排版",
        desc: "收紧列表缩进宽度、优化圆点悬停光晕与竖向引导线，使 Markdown 编辑体验更贴近幕布（实时生效）。",
        control: {
          type: "toggle",
          key: "enableMubuMarkdownStyle",
          defaultValue: DEFAULT_SETTINGS.enableMubuMarkdownStyle,
        },
      },
    ];
  }

  override getControlValue(key: string): unknown {
    const value = this.plugin.settings[key as keyof SimpleMindSettings];
    // 下拉框控件的值为字符串，数值型配置在此转为字符串以便回显选中项
    if (key === "exportPngScale" || key === "tabSize") {
      return String(value);
    }
    return value;
  }

  override async setControlValue(key: string, value: unknown): Promise<void> {
    if (!(key in this.plugin.settings)) return;
    const target = this.plugin.settings as unknown as Record<string, unknown>;
    if (key === "exportPngScale") {
      target[key] = Number(value) || DEFAULT_SETTINGS.exportPngScale;
    } else if (key === "tabSize") {
      target[key] = Number(value) || DEFAULT_SETTINGS.tabSize;
    } else {
      target[key] = value;
    }
    if (key === "enableMubuMarkdownStyle") {
      this.plugin.applyMarkdownStyleClass();
    }
    await this.plugin.saveSettings();
  }

  /**
   * 兼容 Obsidian 1.12 及更早版本的传统渲染方式。
   */
  override display(): void {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl)
      .setName("Markdown Mind Map 设置")
      .setHeading();

    new Setting(containerEl)
      .setName("默认主题")
      .setDesc("打开脑图视图时默认使用的配色与样式主题。")
      .addDropdown((dropdown) => {
        for (const [id, label] of Object.entries(THEME_OPTIONS)) {
          dropdown.addOption(id, label);
        }
        dropdown
          .setValue(this.plugin.settings.defaultTheme)
          .onChange(async (value) => {
            await this.setControlValue("defaultTheme", value);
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
            await this.setControlValue("defaultLayout", value);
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
            await this.setControlValue("autoOpenFromFrontmatter", value);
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
            await this.setControlValue("exportPngScale", value);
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
            await this.setControlValue("tabSize", value);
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
            await this.setControlValue("enableMubuMarkdownStyle", value);
          });
      });
  }
}
