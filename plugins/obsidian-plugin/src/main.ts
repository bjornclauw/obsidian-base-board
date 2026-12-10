import {
  Plugin,
  Notice,
  QueryController,
  TFile,
  TFolder,
  TAbstractFile,
} from "obsidian";
import { KanbanView } from "./kanban-view";
import { sanitizeFilename, VIEW_TYPE } from "./constants";
import { CreateBoardModal, BoardConfig } from "./modals";
import { updateBaseFolderReferences } from "@base-board/board-core";
import { runLegacyViewMigration } from "./migrate";

// ---------------------------------------------------------------------------
//  Plugin
// ---------------------------------------------------------------------------

export default class BaseBoardPlugin extends Plugin {
  /** Folder rename mappings collected during one rename burst, pending flush. */
  private pendingPathRenames: Array<{ oldPath: string; newPath: string }> = [];
  /** Debounce timer that flushes pendingPathRenames once the burst settles. */
  private pathRenameFlushTimer: number | null = null;

  async onload() {
    // -- Styles are auto-loaded by Obsidian from the plugin root:
    //    board.css, column.css, card.css, filter-bar.css, modals.css,
    //    chip-properties.css, chip-config.css, icon-picker.css, settings.css
    // Registered under the plugin-namespaced VIEW_TYPE ("base-board") rather
    // than "kanban": Obsidian 1.14 ships a native Bases Kanban under the
    // "kanban" id, and a `.base` selects its view implementation by `type`, so
    // sharing the id made the two mutually exclusive. See upstream #62.
    // `name` is the human label shown in the view picker.
    this.registerBasesView(VIEW_TYPE, {
      name: "Base Board",
      icon: "lucide-kanban",
      factory: (controller: QueryController, containerEl: HTMLElement) =>
        new KanbanView(controller, containerEl, this),
      options: () => KanbanView.getViewOptions(),
    });

    // -- Command: Create new board --------------------------------------------
    this.addCommand({
      id: "create-board",
      name: "Create new board",
      callback: () => {
        new CreateBoardModal(this.app, (config) => {
          void this.createBoard(config);
        }).open();
      },
    });

    // -- Command: Migrate legacy boards ---------------------------------------
    // Boards created before the #62 rename serialize `type: kanban`, which now
    // resolves to Obsidian's native Kanban instead of Base Board. This scans
    // for them and, on confirmation, rewrites them to `type: base-board`.
    // Confirmation is required because a `type: kanban` view can legitimately
    // be a NATIVE Kanban post-1.14 — a blind rewrite would hijack those.
    this.addCommand({
      id: "migrate-legacy-boards",
      name: "Migrate legacy views (type: kanban → base-board)",
      callback: () => {
        void runLegacyViewMigration(this.app);
      },
    });

    // -- Keep board filters in sync when their folder is renamed/moved --------
    this.registerEvent(
      this.app.vault.on("rename", (file, oldPath) => {
        this.handlePathRename(file, oldPath);
      }),
    );
  }

  onunload() {
    if (this.pathRenameFlushTimer !== null) {
      window.clearTimeout(this.pathRenameFlushTimer);
    }
  }

  // -- Folder rename sync -----------------------------------------------------

  /**
   * When a folder or file is renamed/moved, rewrite any .base reference that
   * pointed at the old path so boards keep working without a manual edit.
   *
   * To avoid race condition, burst of renaming events are collected, and once
   * a timeout is reached we flush and modify the path mappings in .base
   */
  private handlePathRename(file: TAbstractFile, oldPath: string): void {
    const timeOut = 250;

    // Folder moves change which folder a filter targets; file renames/moves
    // can change paths referenced by file-level filters (linksTo,
    // path.startsWith). folder-rename.ts only rewrites quoted path arguments
    // that match exactly or as a descendant segment, so unrelated content is
    // left alone.
    if (!(file instanceof TFolder || file instanceof TFile)) return;

    const newPath = file.path;
    if (newPath === oldPath) return;

    this.pendingPathRenames.push({ oldPath, newPath });

    // Debounce: reset the timer on every event so the flush runs only after
    // the rename burst has settled and Obsidian has finished moving files.
    if (this.pathRenameFlushTimer !== null) {
      window.clearTimeout(this.pathRenameFlushTimer);
    }
    this.pathRenameFlushTimer = window.setTimeout(() => {
      this.pathRenameFlushTimer = null;
      void this.flushPathRenames();
    }, timeOut);
  }

  /** Apply all pending path-rename mappings to every .base file. */
  private async flushPathRenames(): Promise<void> {
    const renames = this.pendingPathRenames;
    this.pendingPathRenames = [];
    if (renames.length === 0) return;

    const baseFiles = this.app.vault
      .getFiles()
      .filter((f) => f.extension === "base");

    for (const baseFile of baseFiles) {
      try {
        let content = await this.app.vault.read(baseFile);
        let changed = false;
        for (const { oldPath, newPath } of renames) {
          const updated = updateBaseFolderReferences(content, oldPath, newPath);
          if (updated !== null) {
            content = updated;
            changed = true;
          }
        }
        if (changed) {
          await this.app.vault.modify(baseFile, content);
        }
      } catch (err) {
        console.error(
          `Base Board: failed to update folder references in "${baseFile.path}"`,
          err,
        );
      }
    }
  }

  // -- Board scaffolding ------------------------------------------------------

  private async createBoard(config: BoardConfig): Promise<void> {
    const { name, folder, groupBy } = config;
    const vault = this.app.vault;

    // Sanitize folder path. Note: "/" is kept here — unlike sanitizeFilename(),
    // it separates path segments; stripping it would flatten the folder.
    const safeFolder = folder.replace(/[\\:*?"<>|]/g, "");
    const tasksFolder = `${safeFolder}/Tasks`;

    // 1. Create folder structure
    if (!vault.getAbstractFileByPath(safeFolder)) {
      await vault.createFolder(safeFolder);
    }
    if (!vault.getAbstractFileByPath(tasksFolder)) {
      await vault.createFolder(tasksFolder);
    }

    // 2. Create the .base file
    const basePath = `${safeFolder}/${name}.base`;
    if (vault.getAbstractFileByPath(basePath)) {
      new Notice(`A board already exists at "${basePath}".`);
      return;
    }

    const baseContent = [
      `filters:`,
      `  and:`,
      `    - file.inFolder("${tasksFolder}")`,
      `views:`,
      `  - type: ${VIEW_TYPE}`,
      `    name: ${name}`,
      `    groupBy:`,
      `      property: note.${groupBy}`,
      `      direction: DESC`,
      `    order:`,
      `      - file.name`,
      `      - note.${groupBy}`,
      ``,
    ].join("\n");

    await vault.create(basePath, baseContent);

    // 3. Create sample task files so the board isn't empty on first open
    const sampleTasks = [
      {
        title: "Plan project",
        value: "To Do",
        order: 0,
        tags: ["planning"],
      },
      {
        title: "Research and discovery",
        value: "To Do",
        order: 1,
        tags: ["research"],
      },
      {
        title: "Build first feature",
        value: "In Progress",
        order: 0,
        tags: ["feature"],
      },
      {
        title: "Fix onboarding bug",
        value: "In Progress",
        order: 1,
        tags: ["bug"],
      },
      {
        title: "Write documentation",
        value: "Done",
        order: 0,
        tags: ["docs"],
      },
    ];

    for (const task of sampleTasks) {
      const safeName = sanitizeFilename(task.title);
      const taskPath = `${tasksFolder}/${safeName}.md`;
      if (!vault.getAbstractFileByPath(taskPath)) {
        const tagsLine =
          task.tags.length > 0
            ? `tags:\n${task.tags.map((t) => `  - ${t}`).join("\n")}`
            : "";
        const content = [
          "---",
          `${groupBy}: ${task.value}`,
          `kanban_order: ${task.order}`,
          tagsLine,
          "---",
          "",
          `# ${task.title}`,
          "",
        ]
          .filter((line) => line !== "")
          .join("\n");
        await vault.create(taskPath, content);
      }
    }

    // 4. Open the board
    const file = vault.getAbstractFileByPath(basePath);
    if (file instanceof TFile) {
      void this.app.workspace.getLeaf(false).openFile(file);
      new Notice(`Board "${name}" created!`);
    }
  }

  // -- Persistence ------------------------------------------------------------

  // No plugin data needed — all board settings live in .base files via
  // BasesViewConfig. Legacy data.json is intentionally not migrated.
}
