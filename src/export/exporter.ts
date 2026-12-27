import { buildMindMapSvgMarkup } from "../renderer/svgRenderer";
import { LayoutResult, ThemeConfig } from "../types";

export function sanitizeFilename(name: string): string {
  const cleaned = name
    .replace(/[\\/:*?"<>|]+/g, "-")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned || "mindmap";
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = createEl("a", {
    attr: { href: url, download: filename },
  });
  a.setCssStyles({ display: "none" });
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Exports the current laid-out mind map as a standalone UTF-8 SVG file.
 */
export function exportMindMapSvg(
  layout: LayoutResult,
  theme: ThemeConfig,
  baseName: string
): void {
  const svgMarkup = buildMindMapSvgMarkup(layout, theme, {
    padding: 40,
    exportMode: true,
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n${svgMarkup}`;
  const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
  triggerDownload(blob, `${sanitizeFilename(baseName)}.svg`);
}

/**
 * Rasterizes the pure SVG markup onto an offscreen high-DPI canvas and downloads a PNG.
 * Uses UTF-8 encodeURIComponent data URL so CJK text never hits btoa errors.
 */
export async function exportMindMapPng(
  layout: LayoutResult,
  theme: ThemeConfig,
  baseName: string,
  scale = 2
): Promise<void> {
  const padding = 40;
  const svgMarkup = buildMindMapSvgMarkup(layout, theme, {
    padding,
    exportMode: true,
  });

  const svgW = Math.max(1, Math.ceil(layout.bounds.width + padding * 2));
  const svgH = Math.max(1, Math.ceil(layout.bounds.height + padding * 2));
  const maxDim = 12000;
  const effectiveScale = Math.max(
    0.5,
    Math.min(scale, maxDim / Math.max(svgW, svgH))
  );

  const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Failed to render mind map SVG"));
    image.src = dataUrl;
  });

  const canvas = createEl("canvas");
  canvas.width = Math.max(1, Math.round(svgW * effectiveScale));
  canvas.height = Math.max(1, Math.round(svgH * effectiveScale));

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Failed to create 2D canvas context");
  }

  ctx.fillStyle = theme.background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.scale(effectiveScale, effectiveScale);
  ctx.drawImage(img, 0, 0, svgW, svgH);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) {
        resolve(result);
      } else {
        reject(new Error("PNG encoding failed"));
      }
    }, "image/png");
  });

  triggerDownload(blob, `${sanitizeFilename(baseName)}.png`);
}
