import { TextSegment } from "../types";

function pushSegment(segments: TextSegment[], seg: TextSegment): void {
  if (!seg.text) return;
  const prev = segments[segments.length - 1];
  if (
    prev &&
    Boolean(prev.bold) === Boolean(seg.bold) &&
    Boolean(prev.italic) === Boolean(seg.italic) &&
    Boolean(prev.code) === Boolean(seg.code) &&
    Boolean(prev.strikethrough) === Boolean(seg.strikethrough) &&
    prev.link === seg.link &&
    Boolean(prev.isWikiLink) === Boolean(seg.isWikiLink)
  ) {
    prev.text += seg.text;
  } else {
    segments.push(seg);
  }
}

/**
 * Single-pass left-to-right inline Markdown tokenizer.
 * Supports: `code`, [[wiki|alias]], [label](url), **bold**, __bold__, ~~strike~~, *italic*.
 * Unclosed delimiters are preserved gracefully as plain text.
 */
export function parseInlineMarkdown(raw: string): {
  segments: TextSegment[];
  plainText: string;
} {
  const segments: TextSegment[] = [];
  let i = 0;
  const len = raw.length;
  let plainBuf = "";

  const flushPlain = () => {
    if (plainBuf) {
      pushSegment(segments, { text: plainBuf });
      plainBuf = "";
    }
  };

  while (i < len) {
    const ch = raw[i];

    // Inline code: `...`
    if (ch === "`") {
      const end = raw.indexOf("`", i + 1);
      if (end > i + 1) {
        flushPlain();
        pushSegment(segments, { text: raw.slice(i + 1, end), code: true });
        i = end + 1;
        continue;
      }
      plainBuf += ch;
      i += 1;
      continue;
    }

    // Wiki link: [[target|alias]] or [[target]]
    if (ch === "[" && raw[i + 1] === "[") {
      const end = raw.indexOf("]]", i + 2);
      if (end > i + 2) {
        const inner = raw.slice(i + 2, end);
        const pipeIdx = inner.indexOf("|");
        const target = (pipeIdx >= 0 ? inner.slice(0, pipeIdx) : inner).trim();
        const alias = (pipeIdx >= 0 ? inner.slice(pipeIdx + 1) : inner).trim();
        const display = alias || target;
        if (display) {
          flushPlain();
          pushSegment(segments, {
            text: display,
            link: target || display,
            isWikiLink: true,
          });
          i = end + 2;
          continue;
        }
      }
      plainBuf += ch;
      i += 1;
      continue;
    }

    // Markdown link: [label](url)
    if (ch === "[") {
      const closeBracket = raw.indexOf("]", i + 1);
      if (closeBracket > i + 1 && raw[closeBracket + 1] === "(") {
        const closeParen = raw.indexOf(")", closeBracket + 2);
        if (closeParen > closeBracket + 2) {
          const label = raw.slice(i + 1, closeBracket);
          const url = raw.slice(closeBracket + 2, closeParen).trim();
          flushPlain();
          const innerParsed = parseInlineMarkdown(label);
          for (const seg of innerParsed.segments) {
            pushSegment(segments, { ...seg, link: url });
          }
          i = closeParen + 1;
          continue;
        }
      }
      plainBuf += ch;
      i += 1;
      continue;
    }

    // Bold: **text** or __text__
    if (
      (ch === "*" && raw[i + 1] === "*") ||
      (ch === "_" && raw[i + 1] === "_")
    ) {
      const marker = ch + ch;
      const end = raw.indexOf(marker, i + 2);
      if (end > i + 2) {
        flushPlain();
        const innerParsed = parseInlineMarkdown(raw.slice(i + 2, end));
        for (const seg of innerParsed.segments) {
          pushSegment(segments, { ...seg, bold: true });
        }
        i = end + 2;
        continue;
      }
      plainBuf += marker;
      i += 2;
      continue;
    }

    // Strikethrough: ~~text~~
    if (ch === "~" && raw[i + 1] === "~") {
      const end = raw.indexOf("~~", i + 2);
      if (end > i + 2) {
        flushPlain();
        const innerParsed = parseInlineMarkdown(raw.slice(i + 2, end));
        for (const seg of innerParsed.segments) {
          pushSegment(segments, { ...seg, strikethrough: true });
        }
        i = end + 2;
        continue;
      }
      plainBuf += "~~";
      i += 2;
      continue;
    }

    // Italic: *text*
    if (ch === "*" && raw[i + 1] !== " ") {
      const end = findClosingSingleAsterisk(raw, i + 1);
      if (end > i + 1) {
        flushPlain();
        const innerParsed = parseInlineMarkdown(raw.slice(i + 1, end));
        for (const seg of innerParsed.segments) {
          pushSegment(segments, { ...seg, italic: true });
        }
        i = end + 1;
        continue;
      }
      plainBuf += ch;
      i += 1;
      continue;
    }

    plainBuf += ch;
    i += 1;
  }

  flushPlain();

  if (segments.length === 0) {
    return { segments: [{ text: "" }], plainText: "" };
  }

  const plainText = segments.map((s) => s.text).join("");
  return { segments, plainText };
}

function findClosingSingleAsterisk(raw: string, start: number): number {
  for (let i = start; i < raw.length; i++) {
    if (raw[i] === "*") {
      // Skip double asterisks (handled as bold)
      if (raw[i + 1] === "*") {
        i += 1;
        continue;
      }
      if (raw[i - 1] !== " ") {
        return i;
      }
    }
  }
  return -1;
}
