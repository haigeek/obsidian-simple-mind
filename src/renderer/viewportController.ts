import { LayoutBounds } from "../types";

export interface ViewportTransform {
  tx: number;
  ty: number;
  scale: number;
}

const MIN_SCALE = 0.15;
const MAX_SCALE = 3.0;

/**
 * Manages pan, cursor-centered zoom, fit-to-view, and double-click recenter
 * for an SVG `<g class="sm-viewport">` layer.
 */
export class ViewportController {
  private svgEl: SVGSVGElement | null = null;
  private viewportEl: SVGGElement | null = null;
  private bounds: LayoutBounds | null = null;
  private onScaleChange: ((scale: number) => void) | null = null;

  private transform: ViewportTransform = { tx: 0, ty: 0, scale: 1 };
  private isDragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragStartTx = 0;
  private dragStartTy = 0;

  private readonly handlePointerDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    const target = e.target as Element | null;
    if (target?.closest(".sm-collapse-btn")) return;

    this.isDragging = true;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.dragStartTx = this.transform.tx;
    this.dragStartTy = this.transform.ty;
    this.svgEl?.classList.add("is-dragging");
    this.svgEl?.setPointerCapture(e.pointerId);
  };

  private readonly handlePointerMove = (e: PointerEvent) => {
    if (!this.isDragging) return;
    const dx = e.clientX - this.dragStartX;
    const dy = e.clientY - this.dragStartY;
    this.transform.tx = this.dragStartTx + dx;
    this.transform.ty = this.dragStartTy + dy;
    this.applyTransform();
  };

  private readonly handlePointerUp = (e: PointerEvent) => {
    if (!this.isDragging) return;
    this.isDragging = false;
    this.svgEl?.classList.remove("is-dragging");
    try {
      this.svgEl?.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture was already released
    }
  };

  private readonly handleWheel = (e: WheelEvent) => {
    if (!this.svgEl) return;
    e.preventDefault();

    // Smooth zoom factor supporting both mouse wheel and trackpad pinch/scroll
    const zoomIntensity = e.ctrlKey ? 0.01 : 0.0018;
    const factor = Math.exp(-e.deltaY * zoomIntensity);
    this.zoomBy(factor, e.clientX, e.clientY);
  };

  private readonly handleDoubleClick = (e: MouseEvent) => {
    const target = e.target as Element | null;
    if (target?.closest(".sm-node") || target?.closest(".sm-collapse-btn")) {
      return;
    }
    this.fitToView();
  };

  attach(
    svgEl: SVGSVGElement,
    viewportEl: SVGGElement,
    bounds: LayoutBounds,
    onScaleChange?: (scale: number) => void
  ): void {
    this.detach();
    this.svgEl = svgEl;
    this.viewportEl = viewportEl;
    this.bounds = bounds;
    this.onScaleChange = onScaleChange ?? null;

    svgEl.addEventListener("pointerdown", this.handlePointerDown);
    svgEl.addEventListener("pointermove", this.handlePointerMove);
    svgEl.addEventListener("pointerup", this.handlePointerUp);
    svgEl.addEventListener("pointercancel", this.handlePointerUp);
    svgEl.addEventListener("wheel", this.handleWheel, { passive: false });
    svgEl.addEventListener("dblclick", this.handleDoubleClick);

    this.applyTransform();
  }

  detach(): void {
    if (this.svgEl) {
      this.svgEl.removeEventListener("pointerdown", this.handlePointerDown);
      this.svgEl.removeEventListener("pointermove", this.handlePointerMove);
      this.svgEl.removeEventListener("pointerup", this.handlePointerUp);
      this.svgEl.removeEventListener("pointercancel", this.handlePointerUp);
      this.svgEl.removeEventListener("wheel", this.handleWheel);
      this.svgEl.removeEventListener("dblclick", this.handleDoubleClick);
      this.svgEl.classList.remove("is-dragging");
    }
    this.svgEl = null;
    this.viewportEl = null;
    this.isDragging = false;
  }

  updateBounds(bounds: LayoutBounds): void {
    this.bounds = bounds;
  }

  getTransform(): ViewportTransform {
    return { ...this.transform };
  }

  setTransform(next: ViewportTransform): void {
    this.transform = {
      tx: next.tx,
      ty: next.ty,
      scale: Math.max(MIN_SCALE, Math.min(MAX_SCALE, next.scale)),
    };
    this.applyTransform();
    this.onScaleChange?.(this.transform.scale);
  }

  fitToView(padding = 48): void {
    if (!this.svgEl || !this.bounds) return;
    const rect = this.svgEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const availW = Math.max(40, rect.width - padding * 2);
    const availH = Math.max(40, rect.height - padding * 2);

    const rawScale = Math.min(
      availW / Math.max(1, this.bounds.width),
      availH / Math.max(1, this.bounds.height),
      1.0
    );
    const scale = Math.max(0.2, Math.min(MAX_SCALE, rawScale));

    const centerX = (this.bounds.minX + this.bounds.maxX) / 2;
    const centerY = (this.bounds.minY + this.bounds.maxY) / 2;

    this.transform = {
      scale,
      tx: rect.width / 2 - centerX * scale,
      ty: rect.height / 2 - centerY * scale,
    };
    this.applyTransform();
    this.onScaleChange?.(this.transform.scale);
  }

  zoomBy(factor: number, clientX?: number, clientY?: number): void {
    if (!this.svgEl) return;
    const rect = this.svgEl.getBoundingClientRect();
    const px = clientX !== undefined ? clientX - rect.left : rect.width / 2;
    const py = clientY !== undefined ? clientY - rect.top : rect.height / 2;

    const prevScale = this.transform.scale;
    const nextScale = Math.max(
      MIN_SCALE,
      Math.min(MAX_SCALE, prevScale * factor)
    );
    if (nextScale === prevScale) return;

    // Keep point under cursor stationary
    const ratio = nextScale / prevScale;
    this.transform = {
      scale: nextScale,
      tx: px - (px - this.transform.tx) * ratio,
      ty: py - (py - this.transform.ty) * ratio,
    };
    this.applyTransform();
    this.onScaleChange?.(this.transform.scale);
  }

  private applyTransform(): void {
    if (!this.viewportEl) return;
    const { tx, ty, scale } = this.transform;
    this.viewportEl.setAttribute(
      "transform",
      `translate(${tx.toFixed(2)}, ${ty.toFixed(2)}) scale(${scale.toFixed(4)})`
    );
  }
}
