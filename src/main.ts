import {
  MarkdownView,
  Menu,
  Notice,
  Plugin,
  TAbstractFile,
  TFile,
  WorkspaceLeaf,
  moment,
  setIcon,
} from "obsidian";
import { setLanguage, t } from "./i18n";
import { DEFAULT_SETTINGS, SimpleMindSettingTab } from "./settings";
import { SimpleMindSettings } from "./types";
import { MindMapView, VIEW_TYPE_MINDMAP } from "./views/MindMapView";

const HEADER_ACTION_CLASS = "sm-open-mindmap-action";
const MUBU_MARKDOWN_CLASS = "sm-mubu-markdown";

export default class SimpleMindPlugin extends Plugin {
  settings: SimpleMindSettings = { ...DEFAULT_SETTINGS };
  private bypassAutoOpen = new WeakMap<WorkspaceLeaf, Set<string>>();

  async onload(): Promise<void> {
    await this.loadSettings();
    setLanguage(this.settings.language, moment.locale());
    this.applyMarkdownStyleClass();

    // Register custom mind map view (never hijack .md default extension)
    this.registerView(
      VIEW_TYPE_MINDMAP,
      (leaf) => new MindMapView(leaf, this)
    );

    this.addSettingTab(new SimpleMindSettingTab(this.app, this));

    // Register Command Palette commands
    this.addCommand({
      id: "toggle-mindmap-view",
      name: t("cmd.toggle"),
      checkCallback: (checking) => {
        const mmView = this.app.workspace.getActiveViewOfType(MindMapView);
        if (mmView && mmView.file) {
          if (!checking) {
            void this.switchMindMapLeafToMarkdown(mmView.leaf, mmView.file);
          }
          return true;
        }
        const mdView = this.app.workspace.getActiveViewOfType(MarkdownView);
        if (mdView && mdView.file) {
          if (!checking) {
            void this.openFileAsMindMap(mdView.file, "replace", mdView.leaf);
          }
          return true;
        }
        return false;
      },
    });

    this.addCommand({
      id: "open-mindmap-split",
      name: t("cmd.openSplit"),
      checkCallback: (checking) => {
        const file = this.getActiveMarkdownFile();
        if (!file) return false;
        if (!checking) {
          void this.openFileAsMindMap(file, "split");
        }
        return true;
      },
    });

    this.addCommand({
      id: "export-mindmap-svg",
      name: t("cmd.exportSvg"),
      checkCallback: (checking) => {
        const view = this.app.workspace.getActiveViewOfType(MindMapView);
        if (!view) return false;
        if (!checking) {
          view.exportSvg();
        }
        return true;
      },
    });

    this.addCommand({
      id: "export-mindmap-png",
      name: t("cmd.exportPng"),
      checkCallback: (checking) => {
        const view = this.app.workspace.getActiveViewOfType(MindMapView);
        if (!view) return false;
        if (!checking) {
          void view.exportPng();
        }
        return true;
      },
    });

    // Context menu on Markdown files in File Explorer
    this.registerEvent(
      this.app.workspace.on(
        "file-menu",
        (menu: Menu, file: TAbstractFile) => {
          if (!(file instanceof TFile) || file.extension !== "md") return;
          menu.addItem((item) => {
            item
              .setTitle(t("menu.preview"))
              .setIcon("git-fork")
              .onClick(() => {
                void this.openFileAsMindMap(file, "replace");
              });
          });
          menu.addItem((item) => {
            item
              .setTitle(t("menu.splitPreview"))
              .setIcon("columns-2")
              .onClick(() => {
                void this.openFileAsMindMap(file, "split");
              });
          });
        }
      )
    );

    // Inject header action button on MarkdownView leaves
    this.app.workspace.onLayoutReady(() => {
      this.injectHeaderActions();
    });
    this.registerEvent(
      this.app.workspace.on("layout-change", () => {
        this.injectHeaderActions();
      })
    );
    this.registerEvent(
      this.app.workspace.on("active-leaf-change", (leaf) => {
        this.injectHeaderActions();
        if (leaf) {
          this.maybeAutoOpenMindMap(leaf);
        }
      })
    );
    this.registerEvent(
      this.app.workspace.on("file-open", (file) => {
        const mdView = this.app.workspace.getActiveViewOfType(MarkdownView);
        if (mdView && file && mdView.file?.path === file.path) {
          this.maybeAutoOpenMindMap(mdView.leaf);
        }
      })
    );
  }

  onunload(): void {
    document.body.removeClass(MUBU_MARKDOWN_CLASS);
    // Clean up injected header action buttons
    const actions = document.querySelectorAll(`.${HEADER_ACTION_CLASS}`);
    actions.forEach((el) => el.remove());
  }

  applyMarkdownStyleClass(): void {
    document.body.toggleClass(
      MUBU_MARKDOWN_CLASS,
      Boolean(this.settings.enableMubuMarkdownStyle)
    );
  }

  async loadSettings(): Promise<void> {
    const loaded: unknown = await this.loadData();
    this.settings =
      loaded && typeof loaded === "object"
        ? Object.assign({}, DEFAULT_SETTINGS, loaded)
        : { ...DEFAULT_SETTINGS };
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  private getActiveMarkdownFile(): TFile | null {
    const active = this.app.workspace.getActiveFile();
    if (active && active.extension === "md") {
      return active;
    }
    return null;
  }

  private markBypassAutoOpen(leaf: WorkspaceLeaf, filePath: string): void {
    let set = this.bypassAutoOpen.get(leaf);
    if (!set) {
      set = new Set<string>();
      this.bypassAutoOpen.set(leaf, set);
    }
    set.add(filePath);
  }

  private isBypassed(leaf: WorkspaceLeaf, filePath: string): boolean {
    const set = this.bypassAutoOpen.get(leaf);
    return Boolean(set?.has(filePath));
  }

  private shouldAutoOpenFrontmatter(file: TFile): boolean {
    if (!this.settings.autoOpenFromFrontmatter || file.extension !== "md") {
      return false;
    }
    const cache = this.app.metadataCache.getFileCache(file);
    const frontmatter: Record<string, unknown> | undefined = cache?.frontmatter;
    const val = frontmatter?.mindmap;
    return val === true || val === "true";
  }

  private maybeAutoOpenMindMap(leaf: WorkspaceLeaf): void {
    if (!(leaf.view instanceof MarkdownView)) return;
    const file = leaf.view.file;
    if (!file || !this.shouldAutoOpenFrontmatter(file)) return;
    if (this.isBypassed(leaf, file.path)) return;

    // Defer slightly so Obsidian finishes settling the leaf switch
    window.setTimeout(() => {
      if (!(leaf.view instanceof MarkdownView)) return;
      if (leaf.view.file?.path !== file.path) return;
      if (this.isBypassed(leaf, file.path)) return;
      void this.openFileAsMindMap(file, "replace", leaf);
    }, 50);
  }

  async openFileAsMindMap(
    file: TFile,
    mode: "replace" | "split",
    targetLeaf?: WorkspaceLeaf
  ): Promise<void> {
    if (mode === "split") {
      const existing = this.app.workspace
        .getLeavesOfType(VIEW_TYPE_MINDMAP)
        .find(
          (l) => l.view instanceof MindMapView && l.view.file?.path === file.path
        );
      if (existing) {
        this.app.workspace.setActiveLeaf(existing, { focus: true });
        return;
      }
      const splitLeaf = this.app.workspace.getLeaf("split", "vertical");
      await splitLeaf.setViewState({
        type: VIEW_TYPE_MINDMAP,
        active: true,
        state: { file: file.path },
      });
      this.app.workspace.setActiveLeaf(splitLeaf, { focus: true });
      return;
    }

    const leaf = targetLeaf ?? this.app.workspace.getLeaf(false);
    // Clear bypass flag when user explicitly enters mind map view
    this.bypassAutoOpen.get(leaf)?.delete(file.path);
    await leaf.setViewState({
      type: VIEW_TYPE_MINDMAP,
      active: true,
      state: { file: file.path },
    });
  }

  async switchMindMapLeafToMarkdown(
    leaf: WorkspaceLeaf,
    file: TFile,
    line?: number
  ): Promise<void> {
    this.markBypassAutoOpen(leaf, file.path);
    await leaf.setViewState({
      type: "markdown",
      active: true,
      state: { file: file.path, mode: "source" },
    });
    if (line !== undefined) {
      this.focusEditorLine(leaf, line);
    }
  }

  async openMarkdownSplitForFile(file: TFile): Promise<WorkspaceLeaf> {
    const existing = this.app.workspace
      .getLeavesOfType("markdown")
      .find(
        (l) => l.view instanceof MarkdownView && l.view.file?.path === file.path
      );
    if (existing) {
      this.markBypassAutoOpen(existing, file.path);
      this.app.workspace.setActiveLeaf(existing, { focus: true });
      return existing;
    }

    const splitLeaf = this.app.workspace.getLeaf("split", "vertical");
    this.markBypassAutoOpen(splitLeaf, file.path);
    await splitLeaf.setViewState({
      type: "markdown",
      active: true,
      state: { file: file.path, mode: "source" },
    });
    this.app.workspace.setActiveLeaf(splitLeaf, { focus: true });
    return splitLeaf;
  }

  async jumpToMarkdownLine(
    currentLeaf: WorkspaceLeaf,
    file: TFile,
    line: number
  ): Promise<void> {
    const existingMd = this.app.workspace
      .getLeavesOfType("markdown")
      .find(
        (l) => l.view instanceof MarkdownView && l.view.file?.path === file.path
      );
    if (existingMd) {
      this.app.workspace.setActiveLeaf(existingMd, { focus: true });
      this.focusEditorLine(existingMd, line);
      return;
    }

    await this.switchMindMapLeafToMarkdown(currentLeaf, file, line);
  }

  private focusEditorLine(leaf: WorkspaceLeaf, line: number): void {
    window.setTimeout(() => {
      if (!(leaf.view instanceof MarkdownView)) return;
      const editor = leaf.view.editor;
      const maxLine = Math.max(0, editor.lineCount() - 1);
      const targetLine = Math.max(0, Math.min(line, maxLine));
      editor.setCursor({ line: targetLine, ch: 0 });
      editor.scrollIntoView(
        {
          from: { line: targetLine, ch: 0 },
          to: { line: targetLine, ch: 0 },
        },
        true
      );
      editor.focus();
    }, 60);
  }

  private injectHeaderActions(): void {
    const mdLeaves = this.app.workspace.getLeavesOfType("markdown");
    for (const leaf of mdLeaves) {
      const view = leaf.view;
      if (!(view instanceof MarkdownView)) continue;

      const actionsEl = view.containerEl.querySelector(".view-actions");
      if (!actionsEl) continue;
      if (actionsEl.querySelector(`.${HEADER_ACTION_CLASS}`)) continue;

      const btn = createEl("button", {
        cls: `clickable-icon view-action ${HEADER_ACTION_CLASS}`,
        attr: {
          type: "button",
          "aria-label": t("header.preview"),
          title: t("header.previewTip"),
        },
      });
      setIcon(btn, "git-fork");

      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const file = view.file;
        if (!file) {
          new Notice(t("notice.openMdFirst"));
          return;
        }
        const mode = e.metaKey || e.ctrlKey ? "replace" : "split";
        void this.openFileAsMindMap(file, mode, leaf);
      });

      actionsEl.insertBefore(btn, actionsEl.firstChild);
    }
  }
}
