import {
  FileView,
  Notice,
  TFile,
  ViewStateResult,
  WorkspaceLeaf,
  setIcon,
} from "obsidian";
import { t, themeLabel } from "../i18n";
import { exportMindMapPng, exportMindMapSvg } from "../export/exporter";
import { computeMindMapLayout } from "../layout/mindMapLayout";
import { CanvasTextMeasurer } from "../layout/textMeasure";
import { parseMarkdownToMindMap } from "../parser/markdownParser";
import { renderMindMapToSvgElement } from "../renderer/svgRenderer";
import { ViewportController } from "../renderer/viewportController";
import { THEME_LIST, getThemePreset } from "../themes/presets";
import {
  LayoutResult,
  LayoutType,
  MindNode,
  ThemeId,
} from "../types";
import type SimpleMindPlugin from "../main";

export const VIEW_TYPE_MINDMAP = "simple-mind-view";

interface MindMapViewState extends Record<string, unknown> {
  file?: string;
  themeId?: ThemeId;
  layoutType?: LayoutType;
}

export class MindMapView extends FileView {
  private plugin: SimpleMindPlugin;
  private themeId: ThemeId;
  private layoutType: LayoutType;
  private collapsedIds = new Set<string>();
  private measurer = new CanvasTextMeasurer();
  private viewportController = new ViewportController();

  private currentRoot: MindNode | null = null;
  private currentMarkdown = "";
  private lastLayout: LayoutResult | null = null;
  private hasFittedCurrentFile = false;
  private debounceTimer: number | null = null;

  private containerRootEl: HTMLElement | null = null;
  private canvasWrapEl: HTMLElement | null = null;
  private layoutBtnEl: HTMLButtonElement | null = null;
  private themeTriggerEl: HTMLButtonElement | null = null;
  private themeSwatchEl: HTMLSpanElement | null = null;
  private themeLabelEl: HTMLSpanElement | null = null;
  private themePopoverEl: HTMLDivElement | null = null;
  private themeMenuOpen = false;
  private zoomLabelEl: HTMLSpanElement | null = null;

  constructor(leaf: WorkspaceLeaf, plugin: SimpleMindPlugin) {
    super(leaf);
    this.plugin = plugin;
    this.themeId = plugin.settings.defaultTheme;
    this.layoutType = plugin.settings.defaultLayout;
  }

  getViewType(): string {
    return VIEW_TYPE_MINDMAP;
  }

  getDisplayText(): string {
    return this.file
      ? t("view.tabTitle", { name: this.file.basename })
      : "Markdown Mind Map";
  }

  getIcon(): string {
    return "git-fork";
  }

  canAcceptExtension(extension: string): boolean {
    return extension === "md";
  }

  getState(): Record<string, unknown> {
    const base = super.getState();
    return {
      ...base,
      themeId: this.themeId,
      layoutType: this.layoutType,
    };
  }

  async setState(
    state: MindMapViewState,
    result: ViewStateResult
  ): Promise<void> {
    if (state.themeId && THEME_LIST.some((t) => t.id === state.themeId)) {
      this.themeId = state.themeId;
    }
    if (
      state.layoutType === "logic-right" ||
      state.layoutType === "mindmap-balanced"
    ) {
      this.layoutType = state.layoutType;
    }
    this.syncToolbarControls();
    await super.setState(state, result);
  }

  async onOpen(): Promise<void> {
    this.contentEl.empty();
    this.contentEl.addClass("sm-view-content");

    // Quick header action to switch back to Markdown editing
    this.addAction("pencil", t("view.editMarkdown"), () => {
      if (this.file) {
        void this.plugin.switchMindMapLeafToMarkdown(this.leaf, this.file);
      }
    });

    this.containerRootEl = this.contentEl.createDiv({
      cls: "sm-mindmap-container",
    });

    this.buildToolbar(this.containerRootEl);

    this.canvasWrapEl = this.containerRootEl.createDiv({
      cls: "sm-canvas-wrap",
    });

    // Event delegation for collapse badges & node double-click jump
    this.registerDomEvent(this.canvasWrapEl, "click", (e: MouseEvent) => {
      const target = e.target as Element | null;
      const badge = target?.closest(".sm-collapse-btn");
      if (badge) {
        e.stopPropagation();
        const nodeId = badge.getAttribute("data-node-id");
        if (nodeId) {
          this.toggleCollapse(nodeId);
        }
      }
    });

    this.registerDomEvent(this.canvasWrapEl, "dblclick", (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (target?.closest(".sm-collapse-btn")) return;
      const nodeEl = target?.closest(".sm-node");
      if (nodeEl && this.file) {
        e.stopPropagation();
        const lineAttr = nodeEl.getAttribute("data-line");
        const line = lineAttr ? parseInt(lineAttr, 10) : 0;
        void this.plugin.jumpToMarkdownLine(
          this.leaf,
          this.file,
          Number.isNaN(line) ? 0 : line
        );
      }
    });

    // Real-time sync when editing Markdown in a split pane
    this.registerEvent(
      this.app.workspace.on("editor-change", (editor, info) => {
        if (!this.file || info.file?.path !== this.file.path) return;
        const content = editor.getValue();
        this.scheduleRender(content);
      })
    );

    // Sync when file is modified externally or saved on disk
    this.registerEvent(
      this.app.vault.on("modify", (file) => {
        if (!(file instanceof TFile) || !this.file) return;
        if (file.path !== this.file.path) return;
        this.scheduleReadFromVault(file);
      })
    );

    // Dismiss custom theme popover on outside click or Escape
    this.registerDomEvent(document, "pointerdown", (e: PointerEvent) => {
      if (!this.themeMenuOpen) return;
      const target = e.target as Node | null;
      if (
        target &&
        (this.themePopoverEl?.contains(target) ||
          this.themeTriggerEl?.contains(target))
      ) {
        return;
      }
      this.closeThemePopover();
    });

    this.registerDomEvent(document, "keydown", (e: KeyboardEvent) => {
      if (e.key === "Escape" && this.themeMenuOpen) {
        this.closeThemePopover();
      }
    });

    this.syncToolbarControls();
    this.applyThemeBackground();
  }

  async onLoadFile(file: TFile): Promise<void> {
    this.collapsedIds.clear();
    this.hasFittedCurrentFile = false;
    const content = await this.app.vault.cachedRead(file);
    this.renderMarkdown(content, file.basename, true);
  }

  async onUnloadFile(_file: TFile): Promise<void> {
    this.closeThemePopover();
    this.clearDebounce();
    this.viewportController.detach();
    this.currentRoot = null;
    this.lastLayout = null;
    this.currentMarkdown = "";
  }

  async onClose(): Promise<void> {
    this.closeThemePopover();
    this.clearDebounce();
    this.viewportController.detach();
  }

  private buildToolbar(parent: HTMLElement): void {
    const topbar = parent.createDiv({ cls: "sm-topbar" });
    const editGroup = topbar.createDiv({
      cls: "sm-toolbar-group sm-toolbar-left",
    });
    const styleGroup = topbar.createDiv({
      cls: "sm-toolbar-group sm-toolbar-center",
    });
    const exportGroup = topbar.createDiv({
      cls: "sm-toolbar-group sm-toolbar-right",
    });

    // Edit in same tab
    const editBtn = this.createToolbarButton(editGroup, "pencil", t("view.editDocument"));
    editBtn.addEventListener("click", () => {
      if (this.file) {
        void this.plugin.switchMindMapLeafToMarkdown(this.leaf, this.file);
      }
    });

    // Split edit
    const splitBtn = this.createToolbarButton(
      editGroup,
      "columns-2",
      t("view.splitEdit")
    );
    splitBtn.addEventListener("click", () => {
      if (this.file) {
        void this.plugin.openMarkdownSplitForFile(this.file);
      }
    });

    // Layout toggle button
    const layoutBtn = styleGroup.createEl("button", {
      cls: "sm-toolbar-btn",
      attr: { type: "button", title: t("view.layoutTitle") },
    });
    const layoutIcon = layoutBtn.createSpan({ cls: "sm-btn-icon" });
    setIcon(layoutIcon, "layout-list");
    layoutBtn.createSpan({ cls: "sm-btn-label" });
    layoutBtn.addEventListener("click", () => {
      this.layoutType =
        this.layoutType === "logic-right"
          ? "mindmap-balanced"
          : "logic-right";
      this.syncToolbarControls();
      this.rerenderCurrent(true);
      this.app.workspace.requestSaveLayout();
    });
    this.layoutBtnEl = layoutBtn;

    // Custom theme picker trigger button
    const themeTrigger = styleGroup.createEl("button", {
      cls: "sm-toolbar-btn sm-theme-trigger",
      attr: { type: "button", title: t("view.themeTitle") },
    });
    this.themeSwatchEl = themeTrigger.createSpan({
      cls: "sm-theme-trigger-dot",
    });
    this.themeLabelEl = themeTrigger.createSpan({ cls: "sm-btn-label" });
    const chevronEl = themeTrigger.createSpan({ cls: "sm-theme-chevron" });
    setIcon(chevronEl, "chevron-down");
    themeTrigger.addEventListener("click", (e) => {
      e.stopPropagation();
      this.toggleThemePopover();
    });
    this.themeTriggerEl = themeTrigger;

    // Mount popover on container root so toolbar layout never clips it
    const popover = parent.createDiv({ cls: "sm-theme-popover" });
    popover.createDiv({ cls: "sm-theme-popover-title", text: t("view.themesHeading") });

    for (const theme of THEME_LIST) {
      const optionBtn = popover.createEl("button", {
        cls: "sm-theme-option",
        attr: { type: "button", "data-theme-id": theme.id },
      });

      const preview = optionBtn.createDiv({ cls: "sm-theme-preview" });
      preview.style.backgroundColor = theme.background;
      const previewRoot = preview.createDiv({ cls: "sm-theme-preview-root" });
      previewRoot.style.backgroundColor = theme.root.fill;
      const previewBranches = preview.createDiv({
        cls: "sm-theme-preview-branches",
      });
      for (const color of theme.branchColors.slice(0, 3)) {
        const dot = previewBranches.createDiv({ cls: "sm-theme-preview-dot" });
        dot.style.backgroundColor = color;
      }

      const info = optionBtn.createDiv({ cls: "sm-theme-option-info" });
      info.createDiv({ cls: "sm-theme-option-name", text: themeLabel(theme.id) });
      const meta =
        (theme.edgeStyle === "bezier" ? t("edge.bezier") : t("edge.polyline")) +
        (theme.isDark ? t("edge.dark") : "");
      info.createDiv({ cls: "sm-theme-option-meta", text: meta });

      const checkEl = optionBtn.createSpan({ cls: "sm-theme-check" });
      setIcon(checkEl, "check");

      optionBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.themeId = theme.id;
        this.syncToolbarControls();
        this.applyThemeBackground();
        this.rerenderCurrent(false);
        this.app.workspace.requestSaveLayout();
        this.closeThemePopover();
      });
    }
    this.themePopoverEl = popover;

    // Export SVG
    const svgBtn = this.createToolbarButton(
      exportGroup,
      "file-code",
      "SVG",
      t("view.exportSvgTip")
    );
    svgBtn.addEventListener("click", () => {
      this.exportSvg();
    });

    // Export PNG
    const pngBtn = this.createToolbarButton(
      exportGroup,
      "image",
      "PNG",
      t("view.exportPngTip")
    );
    pngBtn.addEventListener("click", () => {
      void this.exportPng();
    });

    // Bottom-right floating zoom & fold capsule
    const zoomBar = parent.createDiv({ cls: "sm-zoom-bar" });

    // Fit to view
    const fitBtn = this.createToolbarButton(
      zoomBar,
      "maximize-2",
      "",
      t("view.fit")
    );
    fitBtn.addEventListener("click", () => {
      this.viewportController.fitToView();
    });

    // Zoom out
    const zoomOutBtn = this.createToolbarButton(zoomBar, "minus", "", t("view.zoomOut"));
    zoomOutBtn.addEventListener("click", () => {
      this.viewportController.zoomBy(0.8);
    });

    // Zoom indicator (click to fit)
    const zoomLabel = zoomBar.createSpan({
      cls: "sm-zoom-label",
      text: "100%",
      attr: { title: t("view.zoomLabelTip") },
    });
    zoomLabel.addEventListener("click", () => {
      this.viewportController.fitToView();
    });
    this.zoomLabelEl = zoomLabel;

    // Zoom in
    const zoomInBtn = this.createToolbarButton(zoomBar, "plus", "", t("view.zoomIn"));
    zoomInBtn.addEventListener("click", () => {
      this.viewportController.zoomBy(1.25);
    });

    zoomBar.createDiv({ cls: "sm-toolbar-divider" });

    // Expand all
    const expandAllBtn = this.createToolbarButton(
      zoomBar,
      "unfold-vertical",
      "",
      t("view.expandAll")
    );
    expandAllBtn.addEventListener("click", () => {
      this.collapsedIds.clear();
      this.rerenderCurrent(false);
    });

    // Collapse to level 1
    const collapseL1Btn = this.createToolbarButton(
      zoomBar,
      "fold-vertical",
      "",
      t("view.collapseL1")
    );
    collapseL1Btn.addEventListener("click", () => {
      this.collapseToLevel1();
    });
  }

  private createToolbarButton(
    parent: HTMLElement,
    iconName: string,
    label: string,
    title?: string
  ): HTMLButtonElement {
    const btn = parent.createEl("button", {
      cls: "sm-toolbar-btn",
      attr: { type: "button", title: title ?? label },
    });
    const iconSpan = btn.createSpan({ cls: "sm-btn-icon" });
    setIcon(iconSpan, iconName);
    if (label) {
      btn.createSpan({ cls: "sm-btn-label", text: label });
    }
    return btn;
  }

  private toggleThemePopover(): void {
    if (this.themeMenuOpen) {
      this.closeThemePopover();
    } else {
      this.openThemePopover();
    }
  }

  private openThemePopover(): void {
    if (!this.themePopoverEl || !this.themeTriggerEl || !this.containerRootEl) {
      return;
    }
    this.themeMenuOpen = true;
    this.themePopoverEl.addClass("is-open");
    this.themeTriggerEl.addClass("is-open");

    const triggerRect = this.themeTriggerEl.getBoundingClientRect();
    const containerRect = this.containerRootEl.getBoundingClientRect();
    const popoverWidth = this.themePopoverEl.offsetWidth || 220;

    const top = Math.max(8, triggerRect.bottom - containerRect.top + 8);
    const rawLeft = triggerRect.left - containerRect.left;
    const maxLeft = Math.max(12, containerRect.width - popoverWidth - 12);
    const left = Math.max(12, Math.min(rawLeft, maxLeft));

    this.themePopoverEl.style.top = `${top}px`;
    this.themePopoverEl.style.left = `${left}px`;
  }

  private closeThemePopover(): void {
    this.themeMenuOpen = false;
    this.themePopoverEl?.removeClass("is-open");
    this.themeTriggerEl?.removeClass("is-open");
  }

  private syncToolbarControls(): void {
    if (this.layoutBtnEl) {
      const labelEl = this.layoutBtnEl.querySelector(".sm-btn-label");
      if (labelEl) {
        labelEl.textContent =
          this.layoutType === "logic-right"
            ? t("view.layoutLogic")
            : t("view.layoutMindMap");
      }
    }
    const activeTheme = getThemePreset(this.themeId);
    if (this.themeLabelEl) {
      this.themeLabelEl.textContent = themeLabel(this.themeId);
    }
    if (this.themeSwatchEl) {
      this.themeSwatchEl.style.backgroundColor = activeTheme.root.fill;
    }
    if (this.themePopoverEl) {
      const options = this.themePopoverEl.querySelectorAll(".sm-theme-option");
      options.forEach((opt) => {
        const isActive = opt.getAttribute("data-theme-id") === this.themeId;
        opt.classList.toggle("is-active", isActive);
      });
    }
  }

  private applyThemeBackground(): void {
    const theme = getThemePreset(this.themeId);
    if (this.containerRootEl) {
      this.containerRootEl.style.backgroundColor = theme.background;
      this.containerRootEl.toggleClass("sm-theme-dark", theme.isDark);
      this.containerRootEl.toggleClass("sm-theme-light", !theme.isDark);
    }
  }

  private toggleCollapse(nodeId: string): void {
    if (this.collapsedIds.has(nodeId)) {
      this.collapsedIds.delete(nodeId);
    } else {
      this.collapsedIds.add(nodeId);
    }
    this.rerenderCurrent(false);
  }

  private collapseToLevel1(): void {
    if (!this.currentRoot) return;
    this.collapsedIds.clear();
    for (const child of this.currentRoot.children) {
      if (child.children.length > 0) {
        this.collapsedIds.add(child.id);
      }
    }
    this.rerenderCurrent(false);
  }

  private scheduleRender(markdown: string): void {
    this.clearDebounce();
    this.debounceTimer = window.setTimeout(() => {
      this.debounceTimer = null;
      if (!this.file) return;
      this.renderMarkdown(markdown, this.file.basename, false);
    }, 200);
  }

  private scheduleReadFromVault(file: TFile): void {
    this.clearDebounce();
    this.debounceTimer = window.setTimeout(() => {
      this.debounceTimer = null;
      if (!this.file || this.file.path !== file.path) return;
      void this.app.vault.cachedRead(file).then((content) => {
        if (!this.file || this.file.path !== file.path) return;
        if (content === this.currentMarkdown) return;
        this.renderMarkdown(content, file.basename, false);
      });
    }, 200);
  }

  private clearDebounce(): void {
    if (this.debounceTimer !== null) {
      window.clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
  }

  private renderMarkdown(
    markdown: string,
    title: string,
    fitIfFirst: boolean
  ): void {
    this.currentMarkdown = markdown;
    this.currentRoot = parseMarkdownToMindMap(
      markdown,
      title,
      this.plugin.settings.tabSize
    );
    this.rerenderCurrent(fitIfFirst && !this.hasFittedCurrentFile);
  }

  private rerenderCurrent(shouldFit: boolean): void {
    if (!this.canvasWrapEl || !this.currentRoot) return;

    const theme = getThemePreset(this.themeId);
    this.applyThemeBackground();

    const prevTransform = this.viewportController.getTransform();
    const layout = computeMindMapLayout(
      this.currentRoot,
      theme,
      this.layoutType,
      this.collapsedIds,
      this.measurer
    );
    this.lastLayout = layout;

    this.viewportController.detach();
    this.canvasWrapEl.empty();

    const svgEl = renderMindMapToSvgElement(layout, theme);
    this.canvasWrapEl.appendChild(svgEl);

    const viewportEl = svgEl.querySelector<SVGGElement>(".sm-viewport");
    if (viewportEl) {
      this.viewportController.attach(
        svgEl,
        viewportEl,
        layout.bounds,
        (scale) => {
          if (this.zoomLabelEl) {
            this.zoomLabelEl.textContent = `${Math.round(scale * 100)}%`;
          }
        }
      );

      if (shouldFit || !this.hasFittedCurrentFile) {
        this.hasFittedCurrentFile = true;
        // Wait a frame so layout dimensions are guaranteed after view mount
        window.requestAnimationFrame(() => {
          this.viewportController.fitToView();
        });
      } else {
        this.viewportController.setTransform(prevTransform);
      }
    }
  }

  exportSvg(): void {
    if (!this.lastLayout) {
      new Notice(t("notice.noContent"));
      return;
    }
    const theme = getThemePreset(this.themeId);
    const name = this.file?.basename ?? "mindmap";
    try {
      exportMindMapSvg(this.lastLayout, theme, name);
      new Notice(t("notice.exportedSvg", { name: `${name}.svg` }));
    } catch (err) {
      console.error("[Markdown Mind Map] SVG export failed", err);
      new Notice(t("notice.exportSvgFailed"));
    }
  }

  async exportPng(): Promise<void> {
    if (!this.lastLayout) {
      new Notice(t("notice.noContent"));
      return;
    }
    const theme = getThemePreset(this.themeId);
    const name = this.file?.basename ?? "mindmap";
    try {
      await exportMindMapPng(
        this.lastLayout,
        theme,
        name,
        this.plugin.settings.exportPngScale
      );
      new Notice(t("notice.exportedPng", { name: `${name}.png` }));
    } catch (err) {
      console.error("[Markdown Mind Map] PNG export failed", err);
      new Notice(t("notice.exportPngFailed"));
    }
  }
}
