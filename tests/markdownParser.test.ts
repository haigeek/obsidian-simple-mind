import { describe, expect, it } from "vitest";
import { parseInlineMarkdown } from "../src/parser/inlineParser";
import { parseMarkdownToMindMap } from "../src/parser/markdownParser";

describe("parseInlineMarkdown", () => {
  it("parses bold, italic, code, strikethrough, markdown links, and wiki links", () => {
    const input =
      "Hello **bold** *italic* `code` ~~del~~ [Site](https://example.com) [[Note|Alias]] [[PlainNote]]";
    const { segments, plainText } = parseInlineMarkdown(input);

    expect(plainText).toBe(
      "Hello bold italic code del Site Alias PlainNote"
    );
    expect(segments.some((s) => s.text === "bold" && s.bold)).toBe(true);
    expect(segments.some((s) => s.text === "italic" && s.italic)).toBe(true);
    expect(segments.some((s) => s.text === "code" && s.code)).toBe(true);
    expect(segments.some((s) => s.text === "del" && s.strikethrough)).toBe(
      true
    );
    expect(
      segments.some(
        (s) => s.text === "Site" && s.link === "https://example.com"
      )
    ).toBe(true);
    expect(
      segments.some(
        (s) => s.text === "Alias" && s.link === "Note" && s.isWikiLink
      )
    ).toBe(true);
    expect(
      segments.some(
        (s) => s.text === "PlainNote" && s.link === "PlainNote" && s.isWikiLink
      )
    ).toBe(true);
  });

  it("preserves unclosed delimiters gracefully", () => {
    const { plainText } = parseInlineMarkdown("A * B and `unclosed and [[open");
    expect(plainText).toBe("A * B and `unclosed and [[open");
  });
});

describe("parseMarkdownToMindMap", () => {
  it("promotes a single top-level H1 heading to root", () => {
    const md = [
      "# 产品规划",
      "## 第一阶段",
      "- 需求调研",
      "  - 用户访谈",
      "  - 竞品分析",
      "- 原型设计",
      "## 第二阶段",
      "- 开发联调",
    ].join("\n");

    const root = parseMarkdownToMindMap(md, "fallback-name");
    expect(root.id).toBe("root");
    expect(root.depth).toBe(0);
    expect(root.text).toBe("产品规划");
    expect(root.line).toBe(0);
    expect(root.children).toHaveLength(2);
    expect(root.children[0].id).toBe("0");
    expect(root.children[0].text).toBe("第一阶段");
    expect(root.children[0].children).toHaveLength(2);
    expect(root.children[0].children[0].id).toBe("0.0");
    expect(root.children[0].children[0].children.map((c) => c.text)).toEqual([
      "用户访谈",
      "竞品分析",
    ]);
    expect(root.children[1].id).toBe("1");
  });

  it("uses fallbackTitle when multiple H1 headings or only list items exist", () => {
    const multiH1 = "# A\n- x\n# B\n- y";
    const root1 = parseMarkdownToMindMap(multiH1, "MyNote");
    expect(root1.text).toBe("MyNote");
    expect(root1.sourceType).toBe("root");
    expect(root1.children.map((c) => c.text)).toEqual(["A", "B"]);

    const listOnly = "- One\n  - Two\n- Three";
    const root2 = parseMarkdownToMindMap(listOnly, "OutlineDoc");
    expect(root2.text).toBe("OutlineDoc");
    expect(root2.children).toHaveLength(2);
    expect(root2.children[0].children[0].text).toBe("Two");
  });

  it("handles tabs, spaces, mixed list markers, and task checkboxes", () => {
    const md = [
      "- [ ] 待办",
      "\t- [x] 已完成子项",
      "\t* [X] 大写完成项",
      "    1. 数字子项",
      "        + 深层项",
    ].join("\n");

    const root = parseMarkdownToMindMap(md, "Tasks", 4);
    const first = root.children[0];
    expect(first.checked).toBe(false);
    expect(first.text).toBe("待办");
    expect(first.children).toHaveLength(3);
    expect(first.children[0].checked).toBe(true);
    expect(first.children[1].checked).toBe(true);
    expect(first.children[2].text).toBe("数字子项");
    expect(first.children[2].children[0].text).toBe("深层项");
  });

  it("strips YAML frontmatter and skips fenced code blocks and paragraphs", () => {
    const md = [
      "---",
      "mindmap: true",
      "tags: [a, b]",
      "---",
      "# Root",
      "这里是普通段落正文，应该被忽略。",
      "```markdown",
      "# Fake Heading",
      "- Fake List Item",
      "```",
      "~~~",
      "- Another Fake",
      "~~~",
      "- Real Item",
    ].join("\n");

    const root = parseMarkdownToMindMap(md, "Fallback");
    expect(root.text).toBe("Root");
    expect(root.line).toBe(4);
    expect(root.children).toHaveLength(1);
    expect(root.children[0].text).toBe("Real Item");
    expect(root.children[0].line).toBe(13);
  });
});
