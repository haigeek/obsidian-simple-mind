import { afterEach, describe, expect, it } from "vitest";
import {
  getLanguage,
  resolveLanguage,
  setLanguage,
  t,
  themeLabel,
} from "../src/i18n";
import type { ThemeId } from "../src/types";

const THEME_IDS: ThemeId[] = [
  "mubu-classic",
  "business-blue",
  "warm-paper",
  "minimal-mono",
  "dark-night",
];

afterEach(() => {
  setLanguage("en", "en-US");
});

describe("i18n", () => {
  it("resolves auto language from Obsidian locale with manual override", () => {
    expect(resolveLanguage("auto", "zh-CN")).toBe("zh");
    expect(resolveLanguage("auto", "zh-TW")).toBe("zh");
    expect(resolveLanguage("auto", "en-US")).toBe("en");
    expect(resolveLanguage("auto", "ja")).toBe("en");
    expect(resolveLanguage("en", "zh-CN")).toBe("en");
    expect(resolveLanguage("zh", "en-US")).toBe("zh");
  });

  it("switches translations and interpolates variables", () => {
    setLanguage("en", "zh-CN");
    expect(getLanguage()).toBe("en");
    expect(t("cmd.toggle")).toBe("Toggle mind map preview / back to Markdown");
    expect(t("notice.exportedSvg", { name: "plan.svg" })).toBe(
      "Exported SVG: plan.svg"
    );

    setLanguage("zh", "en-US");
    expect(getLanguage()).toBe("zh");
    expect(t("cmd.toggle")).toBe("切换脑图预览 / 返回 Markdown");
  });

  it("provides localized theme labels without legacy brand words", () => {
    setLanguage("en");
    for (const id of THEME_IDS) {
      const label = themeLabel(id);
      expect(label).not.toMatch(/幕布|Mubu/i);
      expect(label).not.toMatch(/[\u4e00-\u9fff]/);
    }
    expect(themeLabel("mubu-classic")).toBe("Classic Blue");

    setLanguage("zh");
    expect(themeLabel("mubu-classic")).toBe("经典蓝");
    for (const id of THEME_IDS) {
      expect(themeLabel(id)).not.toMatch(/幕布/);
    }
  });
});
