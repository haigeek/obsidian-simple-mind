import { MindNode } from "../types";
import { parseInlineMarkdown } from "./inlineParser";

const FENCE_RE = /^(\s*)(`{3,}|~{3,})/;
const HEADING_RE = /^(#{1,6})\s+(.+?)(?:\s+#+\s*)?$/;
const LIST_ITEM_RE = /^([ \t]*)(?:[-*+]|\d+[.)])\s+(.*)$/;
const TASK_PREFIX_RE = /^\[([ xX])\]\s*(.*)$/;

function computeIndentWidth(indentStr: string, tabSize: number): number {
  let width = 0;
  for (const ch of indentStr) {
    if (ch === "\t") {
      width += tabSize;
    } else {
      width += 1;
    }
  }
  return width;
}

function findFrontmatterEndLine(lines: string[]): number {
  if (lines.length === 0 || lines[0].trim() !== "---") {
    return 0;
  }
  for (let i = 1; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (trimmed === "---" || trimmed === "...") {
      return i + 1;
    }
  }
  return 0;
}

function assignIdsAndDepth(node: MindNode, id: string, depth: number): void {
  node.id = id;
  node.depth = depth;
  for (let i = 0; i < node.children.length; i++) {
    const childId = depth === 0 ? `${i}` : `${id}.${i}`;
    assignIdsAndDepth(node.children[i], childId, depth + 1);
  }
}

/**
 * Parses a Markdown document into a MindNode tree.
 * - Extracts headings (# - ######) and list items (-, *, +, 1.).
 * - Skips YAML frontmatter and fenced code blocks.
 * - Promotes a single top-level H1 heading to root; otherwise uses fallbackTitle.
 */
export function parseMarkdownToMindMap(
  markdown: string,
  fallbackTitle: string,
  tabSize = 4
): MindNode {
  const lines = markdown.split(/\r?\n/);
  const startLine = findFrontmatterEndLine(lines);

  const virtualRoot: MindNode = {
    id: "root",
    text: fallbackTitle.trim() || "Untitled",
    segments: [{ text: fallbackTitle.trim() || "Untitled" }],
    depth: 0,
    sourceType: "root",
    line: 0,
    checked: null,
    children: [],
  };

  const headingStack: Array<{ level: number; node: MindNode }> = [
    { level: 0, node: virtualRoot },
  ];
  let listStack: Array<{ indent: number; node: MindNode }> = [];

  let inFence = false;
  let fenceChar = "";
  let fenceLen = 0;

  for (let lineIdx = startLine; lineIdx < lines.length; lineIdx++) {
    const line = lines[lineIdx];

    // Check fenced code block open/close
    const fenceMatch = line.match(FENCE_RE);
    if (fenceMatch) {
      const marker = fenceMatch[2];
      if (!inFence) {
        inFence = true;
        fenceChar = marker[0];
        fenceLen = marker.length;
        continue;
      } else if (
        marker[0] === fenceChar &&
        marker.length >= fenceLen &&
        line.trim() === marker
      ) {
        inFence = false;
        fenceChar = "";
        fenceLen = 0;
        continue;
      }
    }

    if (inFence) {
      continue;
    }

    // Match ATX heading
    const headingMatch = line.match(HEADING_RE);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const rawText = headingMatch[2].trim();
      const { segments, plainText } = parseInlineMarkdown(rawText);

      while (
        headingStack.length > 1 &&
        headingStack[headingStack.length - 1].level >= level
      ) {
        headingStack.pop();
      }

      const node: MindNode = {
        id: "",
        text: plainText,
        segments,
        depth: 0,
        sourceType: "heading",
        headingLevel: level,
        line: lineIdx,
        checked: null,
        children: [],
      };

      headingStack[headingStack.length - 1].node.children.push(node);
      headingStack.push({ level, node });
      listStack = [];
      continue;
    }

    // Match list item
    const listMatch = line.match(LIST_ITEM_RE);
    if (listMatch) {
      const indentWidth = computeIndentWidth(listMatch[1], tabSize);
      let content = listMatch[2].trim();
      let checked: boolean | null = null;

      const taskMatch = content.match(TASK_PREFIX_RE);
      if (taskMatch) {
        checked = taskMatch[1].toLowerCase() === "x";
        content = taskMatch[2].trim();
      }

      if (!content && checked === null) {
        continue;
      }

      const { segments, plainText } = parseInlineMarkdown(content);

      while (
        listStack.length > 0 &&
        listStack[listStack.length - 1].indent >= indentWidth
      ) {
        listStack.pop();
      }

      const parent =
        listStack.length > 0
          ? listStack[listStack.length - 1].node
          : headingStack[headingStack.length - 1].node;

      const node: MindNode = {
        id: "",
        text: plainText,
        segments,
        depth: 0,
        sourceType: "list",
        line: lineIdx,
        checked,
        children: [],
      };

      parent.children.push(node);
      listStack.push({ indent: indentWidth, node });
      continue;
    }
  }

  let root: MindNode;
  if (
    virtualRoot.children.length === 1 &&
    virtualRoot.children[0].sourceType === "heading" &&
    virtualRoot.children[0].headingLevel === 1
  ) {
    root = virtualRoot.children[0];
  } else {
    root = virtualRoot;
  }

  assignIdsAndDepth(root, "root", 0);
  return root;
}
