import {
  App,
  PluginSettingTab,
  moment,
  type SettingDefinitionItem,
} from "obsidian";
import { setLanguage, t, themeLabel } from "./i18n";
import { THEME_LIST } from "./themes/presets";
import { SimpleMindSettings } from "./types";
import type SimpleMindPlugin from "./main";

export const DEFAULT_SETTINGS: SimpleMindSettings = {
  language: "auto",
  defaultTheme: "mubu-classic",
  defaultLayout: "logic-right",
  autoOpenFromFrontmatter: true,
  exportPngScale: 2,
  tabSize: 4,
  enableMubuMarkdownStyle: true,
};

function getThemeOptions(): Record<string, string> {
  return Object.fromEntries(
    THEME_LIST.map((theme) => [theme.id, themeLabel(theme.id)])
  );
}

function getLayoutOptions(): Record<string, string> {
  return {
    "logic-right": t("settings.layoutLogic"),
    "mindmap-balanced": t("settings.layoutMindMap"),
  };
}

export class SimpleMindSettingTab extends PluginSettingTab {
  plugin: SimpleMindPlugin;

  constructor(app: App, plugin: SimpleMindPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  /**
   * 声明式设置定义：供 Obsidian 1.13+ 渲染设置面板并接入全局设置搜索。
     */
  override getSettingDefinitions(): SettingDefinitionItem[] {
    return [
      {
        name: t("settings.language.name"),
        desc: t("settings.language.desc"),
        control: {
          type: "dropdown",
          key: "language",
          options: {
            auto: t("settings.langAuto"),
            en: "English",
            zh: "简体中文",
          },
          defaultValue: DEFAULT_SETTINGS.language,
        },
      },
      {
        name: t("settings.defaultTheme.name"),
        desc: t("settings.defaultTheme.desc"),
        control: {
          type: "dropdown",
          key: "defaultTheme",
          options: getThemeOptions(),
          defaultValue: DEFAULT_SETTINGS.defaultTheme,
        },
      },
      {
        name: t("settings.defaultLayout.name"),
        desc: t("settings.defaultLayout.desc"),
        control: {
          type: "dropdown",
          key: "defaultLayout",
          options: getLayoutOptions(),
          defaultValue: DEFAULT_SETTINGS.defaultLayout,
        },
      },
      {
        name: t("settings.autoOpen.name"),
        desc: t("settings.autoOpen.desc"),
        control: {
          type: "toggle",
          key: "autoOpenFromFrontmatter",
          defaultValue: DEFAULT_SETTINGS.autoOpenFromFrontmatter,
        },
      },
      {
        name: t("settings.pngScale.name"),
        desc: t("settings.pngScale.desc"),
        control: {
          type: "dropdown",
          key: "exportPngScale",
          options: {
            "1": t("settings.scaleStandard"),
            "2": t("settings.scaleHd"),
            "3": t("settings.scaleUltra"),
          },
          defaultValue: "2",
        },
      },
      {
        name: t("settings.tabSize.name"),
        desc: t("settings.tabSize.desc"),
        control: {
          type: "dropdown",
          key: "tabSize",
          options: {
            "2": t("settings.spaces", { n: "2" }),
            "4": t("settings.spaces", { n: "4" }),
          },
          defaultValue: "4",
        },
      },
      {
        name: t("settings.compactLists.name"),
        desc: t("settings.compactLists.desc"),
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
    if (key === "language") {
      setLanguage(this.plugin.settings.language, moment.locale());
      // 语言切换后立即重绘声明式设置面板（minAppVersion 1.13.0+ 原生支持）
      this.update();
    }
    await this.plugin.saveSettings();
  }
}
