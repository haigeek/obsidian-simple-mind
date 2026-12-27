import { TextSegment, WrappedLine, WrappedSegment } from "../types";

export interface TextMeasurer {
  measureText(text: string, font: string): number;
}

const CJK_FULLWIDTH_RE =
  /[\u1100-\u115F\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE10-\uFE19\uFE30-\uFE6F\uFF00-\uFF60\uFFE0-\uFFE6\u3000-\u303F]/;

export class FallbackTextMeasurer implements TextMeasurer {
  measureText(text: string, font: string): number {
    if (!text) return 0;
    const sizeMatch = font.match(/(\d+(?:\.\d+)?)px/);
    const fontSize = sizeMatch ? parseFloat(sizeMatch[1]) : 14;
    const isBold = /\b(600|700|800|bold)\b/.test(font);
    const weightFactor = isBold ? 1.06 : 1.0;

    let width = 0;
    for (const ch of text) {
      if (CJK_FULLWIDTH_RE.test(ch)) {
        width += fontSize * 1.0;
      } else if (ch === " ") {
        width += fontSize * 0.3;
      } else if (ch === "i" || ch === "l" || ch === "I" || ch === "." || ch === "," || ch === ":" || ch === ";") {
        width += fontSize * 0.32;
      } else if (ch === "m" || ch === "M" || ch === "w" || ch === "W") {
        width += fontSize * 0.85;
      } else if (ch >= "A" && ch <= "Z") {
        width += fontSize * 0.68;
      } else {
        width += fontSize * 0.56;
      }
    }
    return width * weightFactor;
  }
}

export class CanvasTextMeasurer implements TextMeasurer {
  private ctx: CanvasRenderingContext2D | null = null;
  private cache = new Map<string, number>();
  private fallback = new FallbackTextMeasurer();
  private lastFont = "";

  constructor() {
    if (typeof document !== "undefined") {
      try {
        const canvas = document.createElement("canvas");
        this.ctx = canvas.getContext("2d");
      } catch {
        this.ctx = null;
      }
    }
  }

  measureText(text: string, font: string): number {
    if (!text) return 0;
    if (!this.ctx) {
      return this.fallback.measureText(text, font);
    }

    const key = `${font}\0${text}`;
    const cached = this.cache.get(key);
    if (cached !== undefined) {
      return cached;
    }

    if (this.lastFont !== font) {
      this.ctx.font = font;
      this.lastFont = font;
    }
    const width = this.ctx.measureText(text).width;

    if (this.cache.size > 5000) {
      this.cache.clear();
    }
    this.cache.set(key, width);
    return width;
  }
}

export const MONO_FONT_FAMILY =
  'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace';

export function buildCssFont(
  segment: TextSegment,
  fontSize: number,
  fontFamily: string,
  baseFontWeight: number
): string {
  const weight = segment.bold ? 700 : baseFontWeight;
  const style = segment.italic ? "italic" : "normal";
  const family = segment.code ? MONO_FONT_FAMILY : fontFamily;
  const size = segment.code ? Math.max(10, fontSize - 1) : fontSize;
  return `${style} ${weight} ${size}px ${family}`;
}

interface Token {
  text: string;
  segment: TextSegment;
  font: string;
  width: number;
  isSpace: boolean;
}

function tokenizeSegment(
  segment: TextSegment,
  fontSize: number,
  fontFamily: string,
  baseFontWeight: number,
  measurer: TextMeasurer
): Token[] {
  const font = buildCssFont(segment, fontSize, fontFamily, baseFontWeight);
  const tokens: Token[] = [];
  const text = segment.text;
  let i = 0;

  while (i < text.length) {
    const ch = text[i];

    // Whitespace run
    if (/\s/.test(ch)) {
      let j = i + 1;
      while (j < text.length && /\s/.test(text[j])) j++;
      const t = text.slice(i, j).replace(/[\t\r\n]+/g, " ");
      tokens.push({
        text: t,
        segment,
        font,
        width: measurer.measureText(t, font),
        isSpace: true,
      });
      i = j;
      continue;
    }

    // CJK / fullwidth single character (natural wrap boundary)
    if (CJK_FULLWIDTH_RE.test(ch)) {
      tokens.push({
        text: ch,
        segment,
        font,
        width: measurer.measureText(ch, font),
        isSpace: false,
      });
      i += 1;
      continue;
    }

    // Non-CJK, non-whitespace word
    let j = i + 1;
    while (
      j < text.length &&
      !/\s/.test(text[j]) &&
      !CJK_FULLWIDTH_RE.test(text[j])
    ) {
      j++;
    }
    const word = text.slice(i, j);
    tokens.push({
      text: word,
      segment,
      font,
      width: measurer.measureText(word, font),
      isSpace: false,
    });
    i = j;
  }

  return tokens;
}

function mergeWrappedSegment(
  line: WrappedLine,
  seg: TextSegment,
  text: string,
  width: number
): void {
  if (!text) return;
  const prev = line.segments[line.segments.length - 1];
  if (
    prev &&
    Boolean(prev.bold) === Boolean(seg.bold) &&
    Boolean(prev.italic) === Boolean(seg.italic) &&
    Boolean(prev.code) === Boolean(seg.code) &&
    Boolean(prev.strikethrough) === Boolean(seg.strikethrough) &&
    prev.link === seg.link &&
    Boolean(prev.isWikiLink) === Boolean(seg.isWikiLink)
  ) {
    prev.text += text;
    prev.width += width;
  } else {
    const wrapped: WrappedSegment = { ...seg, text, width };
    line.segments.push(wrapped);
  }
  line.width += width;
}

function trimTrailingSpace(line: WrappedLine): void {
  while (line.segments.length > 0) {
    const last = line.segments[line.segments.length - 1];
    if (!last.text) {
      line.segments.pop();
      continue;
    }
    if (/^\s+$/.test(last.text)) {
      line.width = Math.max(0, line.width - last.width);
      line.segments.pop();
      continue;
    }
    break;
  }
}

/**
 * Wraps inline Markdown segments into lines constrained by maxTextWidth.
 * - Chinese/CJK breaks cleanly at character boundaries.
 * - English words prefer breaking at spaces; overly long words/URLs break char-by-char.
 */
export function wrapSegments(
  segments: TextSegment[],
  maxTextWidth: number,
  fontSize: number,
  fontFamily: string,
  baseFontWeight: number,
  measurer: TextMeasurer
): WrappedLine[] {
  const safeMax = Math.max(fontSize * 2, maxTextWidth);
  const allTokens: Token[] = [];
  for (const seg of segments) {
    allTokens.push(
      ...tokenizeSegment(seg, fontSize, fontFamily, baseFontWeight, measurer)
    );
  }

  const lines: WrappedLine[] = [{ segments: [], width: 0 }];

  const startNewLine = () => {
    const prev = lines[lines.length - 1];
    trimTrailingSpace(prev);
    lines.push({ segments: [], width: 0 });
  };

  for (const token of allTokens) {
    let currentLine = lines[lines.length - 1];

    // Drop leading whitespace on a wrapped continuation line
    if (token.isSpace && currentLine.segments.length === 0) {
      continue;
    }

    if (currentLine.width + token.width <= safeMax) {
      mergeWrappedSegment(currentLine, token.segment, token.text, token.width);
      continue;
    }

    // Wrap to a new line if current line already has content
    if (currentLine.segments.length > 0) {
      if (token.isSpace) {
        startNewLine();
        continue;
      }
      startNewLine();
      currentLine = lines[lines.length - 1];
    }

    // If single token fits on fresh line, place it directly
    if (token.width <= safeMax || token.text.length <= 1) {
      mergeWrappedSegment(currentLine, token.segment, token.text, token.width);
      continue;
    }

    // Otherwise split oversized word / URL character-by-character
    for (const ch of token.text) {
      const chW = measurer.measureText(ch, token.font);
      currentLine = lines[lines.length - 1];
      if (currentLine.segments.length > 0 && currentLine.width + chW > safeMax) {
        startNewLine();
        currentLine = lines[lines.length - 1];
      }
      mergeWrappedSegment(currentLine, token.segment, ch, chW);
    }
  }

  // Trim trailing whitespace on final line
  trimTrailingSpace(lines[lines.length - 1]);

  // Remove empty trailing line if earlier lines exist
  while (lines.length > 1 && lines[lines.length - 1].segments.length === 0) {
    lines.pop();
  }

  return lines;
}
