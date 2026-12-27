import { describe, expect, it } from "vitest";
import { computeMindMapLayout } from "../src/layout/mindMapLayout";
import { FallbackTextMeasurer } from "../src/layout/textMeasure";
import { parseMarkdownToMindMap } from "../src/parser/markdownParser";
import { buildMindMapSvgMarkup } from "../src/renderer/svgRenderer";
import { THEME_LIST } from "../src/themes/presets";

const measurer = new FallbackTextMeasurer();

describe("buildMindMapSvgMarkup", () => {
  it("produces pure SVG with no foreignObject and escapes XML characters", () => {
    const md = [
      '# Title <script>alert("xss")</script> & "Quote"',
      "- Item with <angle> & 'single'",
      "  - Nested child",
      "- [x] Done task",
    ].join("\n");

    const root = parseMarkdownToMindMap(md, "Fallback");
    const theme = THEME_LIST[0];
    const layout = computeMindMapLayout(
      root,
      theme,
      "logic-right",
      new Set(),
      measurer
    );
    const svg = buildMindMapSvgMarkup(layout, theme, {
      padding: 40,
      exportMode: true,
    });

    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
    expect(svg.endsWith("</svg>")).toBe(true);
    expect(svg).toContain('viewBox="');
    expect(svg).not.toContain("<foreignObject");
    expect(svg).not.toContain("<script>");
    expect(svg).toContain("&lt;script&gt;");
    expect(svg).toContain("&amp;");
    expect(svg).toContain("&quot;Quote&quot;");
    expect(svg).toContain("&#39;single&#39;");
  });

  it("renders cleanly across all 5 preset themes and both layouts", () => {
    const md = "# 脑图\n- 分支 A\n  - 子节点\n- 分支 B\n  - 子节点 2";
    const root = parseMarkdownToMindMap(md, "Test");

    for (const theme of THEME_LIST) {
      for (const layoutType of ["logic-right", "mindmap-balanced"] as const) {
        const layout = computeMindMapLayout(
          root,
          theme,
          layoutType,
          new Set(),
          measurer
        );
        const svg = buildMindMapSvgMarkup(layout, theme, {
          exportMode: true,
        });
        expect(svg).toContain(`fill="${theme.background}"`);
        expect(svg).toContain("分支 A");
        expect(svg).toContain("分支 B");
        expect(svg).not.toContain("NaN");
      }
    }
  });

  it("hides expanded minus buttons in exportMode while keeping collapsed +N badges", () => {
    const md = "# Root\n- Expanded Branch\n  - Child 1\n- Collapsed Branch\n  - Hidden 1\n  - Hidden 2";
    const root = parseMarkdownToMindMap(md, "Test");
    const theme = THEME_LIST[0];
    const layout = computeMindMapLayout(
      root,
      theme,
      "logic-right",
      new Set(["1"]),
      measurer
    );

    const exportSvg = buildMindMapSvgMarkup(layout, theme, {
      exportMode: true,
    });
    expect(exportSvg).not.toContain("sm-collapse-expanded");
    expect(exportSvg).toContain("sm-collapse-collapsed");
    expect(exportSvg).toContain("+2");

    const interactiveSvg = buildMindMapSvgMarkup(layout, theme, {
      interactive: true,
      exportMode: false,
    });
    expect(interactiveSvg).toContain("sm-viewport");
    expect(interactiveSvg).toContain("sm-collapse-expanded");
    expect(interactiveSvg).toContain("sm-collapse-collapsed");
  });
});
