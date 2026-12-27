import { MONO_FONT_FAMILY } from "../layout/textMeasure";
import { hexToRgba } from "../themes/presets";
import { LayoutNode, LayoutResult, ThemeConfig } from "../types";

export interface SvgRenderOptions {
  padding?: number;
  exportMode?: boolean;
  interactive?: boolean;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function num(n: number): string {
  return Number(n.toFixed(2)).toString();
}

function renderCheckbox(
  node: LayoutNode,
  theme: ThemeConfig
): string {
  const checked = node.node.checked;
  if (checked === null || checked === undefined) return "";

  const size = Math.max(11, Math.round(node.fontSize * 0.92));
  const x = node.x + node.style.paddingX;
  const firstLineCenterY = node.y + node.style.paddingY + node.lineHeight / 2;
  const y = firstLineCenterY - size / 2;

  const boxFill = checked
    ? theme.checkboxCheckedFill
    : theme.isDark
    ? "rgba(255,255,255,0.06)"
    : "#FFFFFF";
  const boxStroke = checked
    ? theme.checkboxCheckedFill
    : theme.checkboxStroke;

  const checkPath = checked
    ? `<path d="M ${num(x + size * 0.22)} ${num(y + size * 0.52)} L ${num(
        x + size * 0.42
      )} ${num(y + size * 0.72)} L ${num(x + size * 0.78)} ${num(
        y + size * 0.28
      )}" fill="none" stroke="${escapeXml(
        theme.checkboxCheckColor
      )}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`
    : "";

  return `<g class="sm-checkbox"><rect x="${num(x)}" y="${num(y)}" width="${num(
    size
  )}" height="${num(size)}" rx="3" ry="3" fill="${escapeXml(
    boxFill
  )}" stroke="${escapeXml(boxStroke)}" stroke-width="1.4"/>${checkPath}</g>`;
}

function renderNodeBox(node: LayoutNode, theme: ThemeConfig): string {
  if (node.shape === "underline") {
    const lineY = node.y + node.height;
    const hitRect = `<rect x="${num(node.x)}" y="${num(node.y)}" width="${num(
      node.width
    )}" height="${num(node.height)}" rx="4" ry="4" fill="transparent" class="sm-node-hit"/>`;
    const underline = `<line x1="${num(node.x)}" y1="${num(
      lineY
    )}" x2="${num(node.x + node.width)}" y2="${num(
      lineY
    )}" stroke="${escapeXml(node.branchColor)}" stroke-width="${num(
      theme.edgeWidth
    )}" stroke-linecap="round"/>`;
    return `${hitRect}${underline}`;
  }

  let fill = node.style.fill;
  let stroke = node.style.stroke;

  if (node.style.useBranchColor && node.node.depth === 1) {
    fill = hexToRgba(node.branchColor, theme.isDark ? 0.18 : 0.1);
    stroke = node.branchColor;
  }

  const strokeAttrs =
    node.style.strokeWidth > 0
      ? ` stroke="${escapeXml(stroke)}" stroke-width="${num(
          node.style.strokeWidth
        )}"`
      : "";

  return `<rect class="sm-node-box" x="${num(node.x)}" y="${num(
    node.y
  )}" width="${num(node.width)}" height="${num(node.height)}" rx="${num(
    node.style.borderRadius
  )}" ry="${num(node.style.borderRadius)}" fill="${escapeXml(
    fill
  )}"${strokeAttrs}/>`;
}

function renderNodeText(node: LayoutNode, theme: ThemeConfig): string {
  const checkboxWidth = node.node.checked != null ? node.fontSize + 6 : 0;
  const textX = node.x + node.style.paddingX + checkboxWidth;
  const textParts: string[] = [];

  for (let i = 0; i < node.lines.length; i++) {
    const line = node.lines[i];
    const cy = node.y + node.style.paddingY + (i + 0.5) * node.lineHeight;
    const tspanParts: string[] = [];

    for (const seg of line.segments) {
      if (!seg.text) continue;
      const attrs: string[] = [];
      if (seg.bold) attrs.push('font-weight="700"');
      if (seg.italic) attrs.push('font-style="italic"');
      if (seg.strikethrough) attrs.push('text-decoration="line-through"');
      if (seg.code) {
        attrs.push(`font-family="${escapeXml(MONO_FONT_FAMILY)}"`);
        attrs.push(`font-size="${num(Math.max(10, node.fontSize - 1))}"`);
        attrs.push(`fill="${escapeXml(theme.codeColor)}"`);
      } else if (seg.link) {
        const color =
          node.node.depth === 0 ? node.style.textColor : theme.linkColor;
        attrs.push(`fill="${escapeXml(color)}"`);
        if (!seg.strikethrough) {
          attrs.push('text-decoration="underline"');
        }
      }

      const attrStr = attrs.length > 0 ? ` ${attrs.join(" ")}` : "";
      tspanParts.push(
        `<tspan xml:space="preserve"${attrStr}>${escapeXml(seg.text)}</tspan>`
      );
    }

    textParts.push(
      `<text x="${num(textX)}" y="${num(cy)}" font-family="${escapeXml(
        theme.fontFamily
      )}" font-size="${num(node.fontSize)}" font-weight="${num(
        node.fontWeight
      )}" fill="${escapeXml(
        node.style.textColor
      )}" dominant-baseline="central">${tspanParts.join("")}</text>`
    );
  }

  return textParts.join("");
}

function renderCollapseBadge(
  node: LayoutNode,
  theme: ThemeConfig,
  exportMode: boolean
): string {
  if (!node.hasChildren || node.node.depth < 1) return "";
  if (!node.isCollapsed && exportMode) return "";

  const isLeft = node.direction === "left";
  const anchorY =
    node.shape === "underline"
      ? node.y + node.height
      : node.y + node.height / 2;

  if (node.isCollapsed) {
    const label = `+${node.hiddenDescendantCount}`;
    const pillW = Math.max(20, 8 + label.length * 6.5);
    const pillH = 16;
    const cx = isLeft
      ? node.x - 6 - pillW / 2
      : node.x + node.width + 6 + pillW / 2;

    return `<g class="sm-collapse-btn sm-collapse-collapsed" data-node-id="${escapeXml(
      node.id
    )}"><rect x="${num(cx - pillW / 2)}" y="${num(
      anchorY - pillH / 2
    )}" width="${num(pillW)}" height="${num(pillH)}" rx="8" ry="8" fill="${escapeXml(
      theme.collapseBadge.fill
    )}" stroke="${escapeXml(
      node.branchColor
    )}" stroke-width="1.3"/><text x="${num(cx)}" y="${num(
      anchorY
    )}" text-anchor="middle" dominant-baseline="central" font-family="${escapeXml(
      theme.fontFamily
    )}" font-size="10" font-weight="600" fill="${escapeXml(
      node.branchColor
    )}">${escapeXml(label)}</text></g>`;
  }

  const cx = isLeft ? node.x - 11 : node.x + node.width + 11;
  return `<g class="sm-collapse-btn sm-collapse-expanded" data-node-id="${escapeXml(
    node.id
  )}"><circle cx="${num(cx)}" cy="${num(
    anchorY
  )}" r="7" fill="${escapeXml(theme.collapseBadge.fill)}" stroke="${escapeXml(
    node.branchColor
  )}" stroke-width="1.2"/><text x="${num(cx)}" y="${num(
    anchorY
  )}" text-anchor="middle" dominant-baseline="central" font-family="${escapeXml(
    theme.fontFamily
  )}" font-size="11" font-weight="700" fill="${escapeXml(
    node.branchColor
  )}">−</text></g>`;
}

/**
 * Generates pure SVG markup with NO <foreignObject>, safe for Node tests,
 * direct SVG file export, and high-DPI PNG rasterization.
 */
export function buildMindMapSvgMarkup(
  layout: LayoutResult,
  theme: ThemeConfig,
  options: SvgRenderOptions = {}
): string {
  const padding = options.padding ?? 40;
  const exportMode = Boolean(options.exportMode);
  const interactive = Boolean(options.interactive);

  const edgesMarkup = layout.edges
    .map(
      (edge) =>
        `<path class="sm-edge" data-edge-id="${escapeXml(
          edge.id
        )}" d="${edge.path}" fill="none" stroke="${escapeXml(
          edge.color
        )}" stroke-width="${num(
          edge.strokeWidth
        )}" stroke-linecap="round" stroke-linejoin="round"/>`
    )
    .join("");

  const nodesMarkup = layout.nodes
    .map((node) => {
      const box = renderNodeBox(node, theme);
      const checkbox = renderCheckbox(node, theme);
      const text = renderNodeText(node, theme);
      const badge = renderCollapseBadge(node, theme, exportMode);
      return `<g class="sm-node sm-depth-${Math.min(
        node.node.depth,
        2
      )}" data-node-id="${escapeXml(node.id)}" data-line="${
        node.node.line
      }">${box}${checkbox}${text}${badge}</g>`;
    })
    .join("");

  if (interactive) {
    return `<svg xmlns="http://www.w3.org/2000/svg" class="sm-svg" width="100%" height="100%"><g class="sm-viewport"><g class="sm-edges">${edgesMarkup}</g><g class="sm-nodes">${nodesMarkup}</g></g></svg>`;
  }

  const vx = layout.bounds.minX - padding;
  const vy = layout.bounds.minY - padding;
  const vw = Math.ceil(layout.bounds.width + padding * 2);
  const vh = Math.ceil(layout.bounds.height + padding * 2);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${vw}" height="${vh}" viewBox="${num(
    vx
  )} ${num(vy)} ${vw} ${vh}"><rect x="${num(vx)}" y="${num(
    vy
  )}" width="${vw}" height="${vh}" fill="${escapeXml(
    theme.background
  )}"/><g class="sm-edges">${edgesMarkup}</g><g class="sm-nodes">${nodesMarkup}</g></svg>`;
}

/**
 * Renders the interactive SVG element for live Obsidian canvas viewing.
 * Uses the exact same geometry generator as exported SVG/PNG.
 */
export function renderMindMapToSvgElement(
  layout: LayoutResult,
  theme: ThemeConfig
): SVGSVGElement {
  const markup = buildMindMapSvgMarkup(layout, theme, {
    interactive: true,
    exportMode: false,
  });

  const parser = new DOMParser();
  const doc = parser.parseFromString(markup, "image/svg+xml");
  const parserError = doc.querySelector("parsererror");
  if (parserError) {
    throw new Error(`Failed to parse mind map SVG: ${parserError.textContent}`);
  }

  return document.importNode(doc.documentElement, true) as unknown as SVGSVGElement;
}
