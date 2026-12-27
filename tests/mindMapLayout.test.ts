import { describe, expect, it } from "vitest";
import { computeMindMapLayout } from "../src/layout/mindMapLayout";
import { FallbackTextMeasurer, wrapSegments } from "../src/layout/textMeasure";
import { parseMarkdownToMindMap } from "../src/parser/markdownParser";
import { getThemePreset } from "../src/themes/presets";

const measurer = new FallbackTextMeasurer();

describe("wrapSegments", () => {
  it("wraps mixed CJK and English text within maxTextWidth", () => {
    const lines = wrapSegments(
      [
        {
          text: "这是一段比较长的中文测试内容并且包含 EnglishWords 和一些补充说明文字",
        },
      ],
      160,
      14,
      "sans-serif",
      400,
      measurer
    );

    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines) {
      expect(line.width).toBeLessThanOrEqual(162);
    }
  });
});

describe("computeMindMapLayout", () => {
  const sampleMd = [
    "# 中心主题",
    "## 分支一",
    "- 子项 1.1",
    "- 子项 1.2",
    "## 分支二",
    "- 子项 2.1",
    "## 分支三",
    "- 子项 3.1",
    "- 子项 3.2",
    "## 分支四",
    "- 子项 4.1",
  ].join("\n");

  it("places all children to the right without vertical overlaps in logic-right layout", () => {
    const root = parseMarkdownToMindMap(sampleMd, "Test");
    const theme = getThemePreset("mubu-classic");
    const layout = computeMindMapLayout(
      root,
      theme,
      "logic-right",
      new Set(),
      measurer
    );

    const rootNode = layout.nodes.find((n) => n.id === "root")!;
    expect(rootNode).toBeDefined();

    for (const n of layout.nodes) {
      if (n.id === "root") continue;
      expect(n.direction).toBe("right");
      expect(n.x).toBeGreaterThan(rootNode.x + rootNode.width);
    }

    // Check pairwise non-overlap across all layout nodes
    for (let i = 0; i < layout.nodes.length; i++) {
      for (let j = i + 1; j < layout.nodes.length; j++) {
        const a = layout.nodes[i];
        const b = layout.nodes[j];
        const overlapX = a.x < b.x + b.width && a.x + a.width > b.x;
        const overlapY = a.y < b.y + b.height && a.y + a.height > b.y;
        expect(overlapX && overlapY).toBe(false);
      }
    }
  });

  it("splits level-1 branches across right and left in mindmap-balanced layout", () => {
    const root = parseMarkdownToMindMap(sampleMd, "Test");
    const theme = getThemePreset("business-blue");
    const layout = computeMindMapLayout(
      root,
      theme,
      "mindmap-balanced",
      new Set(),
      measurer
    );

    const rootNode = layout.nodes.find((n) => n.id === "root")!;
    const l1Nodes = layout.nodes.filter((n) => n.node.depth === 1);
    const rightL1 = l1Nodes.filter((n) => n.direction === "right");
    const leftL1 = l1Nodes.filter((n) => n.direction === "left");

    expect(rightL1.length).toBe(2);
    expect(leftL1.length).toBe(2);
    for (const r of rightL1) {
      expect(r.x).toBeGreaterThan(rootNode.x + rootNode.width);
    }
    for (const l of leftL1) {
      expect(l.x + l.width).toBeLessThan(rootNode.x);
    }
  });

  it("hides descendants and reports accurate hiddenDescendantCount when collapsed", () => {
    const root = parseMarkdownToMindMap(sampleMd, "Test");
    const theme = getThemePreset("mubu-classic");
    const collapsed = new Set<string>(["0"]);
    const layout = computeMindMapLayout(
      root,
      theme,
      "logic-right",
      collapsed,
      measurer
    );

    const branch0 = layout.nodes.find((n) => n.id === "0")!;
    expect(branch0.isCollapsed).toBe(true);
    expect(branch0.hiddenDescendantCount).toBe(2);
    expect(layout.nodes.find((n) => n.id === "0.0")).toBeUndefined();
    expect(layout.nodes.find((n) => n.id === "0.1")).toBeUndefined();
  });
});
