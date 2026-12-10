# Base Board - Electron App

A standalone Electron application for the Base Board Kanban system, running outside Obsidian. The board UI, drag-and-drop, and markdown file I/O are reimplemented on top of `board-core`; Obsidian-specific features (note previews, the native icon library) are not available.

## Features

- **Folder-based boards**: Select a folder containing `.base` files and `tasks/` directories
- **Identical UI**: Same look and feel as the Obsidian plugin (same CSS classes, same layout)
- **Real-time updates**: File watcher detects external changes and refreshes the UI
- **Drag-and-drop**: Full card and column reordering with midpoint positioning
- **Tag filtering**: Filter cards by tags with color-coded pills
- **Chip properties**: Display configured properties as chips on cards
- **WIP limits**: Visual indicators for column work-in-progress limits
- **Settings modal**: Configure columns, colors, chips, and board behavior

## Architecture

```
apps/electron-app/
├── src/
│   ├── main/                    # Main process (Node.js)
│   │   ├── index.ts             # App lifecycle, window creation, folder dialog
│   │   ├── ipc/
│   │   │   ├── channels.ts      # IPC channel definitions
│   │   │   └── handlers.ts      # All IPC handlers
│   │   └── services/
│   │       ├── file-adapter.ts  # fs operations, gray-matter parsing, .base I/O
│   │       └── file-watcher.ts  # chokidar file watcher
│   ├── preload/
│   │   └── index.ts             # contextBridge exposure
│   └── renderer/
│       ├── index.html
│       ├── main.ts              # UI entry point
│       ├── components/          # Board, column, card, filter bar, and the
│       │                        # settings / chip-config / icon-picker / tag-edit modals
│       ├── services/
│       │   ├── board-state.ts   # In-memory board model
│       │   └── drag-drop.ts     # Drag-and-drop engine
│       ├── utils/               # colors.ts, logger.ts
│       ├── styles/main.css
│       └── types.d.ts
├── example-board/               # Sample board for testing
├── esbuild.config.js            # Builds src/ → dist/ (the real app)
├── esbuild.config.mjs           # Builds the placeholder scaffold below
├── start-dev.ps1                # Dev runner: esbuild serve + Electron
├── main.ts + renderer/          # Unused placeholder scaffold (early scaffold, superseded by src/)
├── package.json
└── tsconfig*.json
```

## Data Model

### Board Config (.base file)
```yaml
filters:
  - type: function
    query: "inFolder('my-board')"
views:
  - name: "My Board"
    type: kanban
    config:
      columns:
        - id: "col-1"
          name: "Todo"
          color: "#ff0000"
          wipLimit: 0
          order: 0
      coverProperty: "cover"
      cardTitleProperty: "title"
      firstEmbed: true
      chipProperties:
        - property: "status"
          style: "pill"
          colorMap:
            todo: "#ff0000"
            done: "#00ff00"
      openBehavior: "split"
```

### Card (Markdown file in tasks/)
```markdown
---
kanban_order: 0.5
title: "My Task"
status: todo
tags:
  - urgent
cover: "./assets/image.png"
---

## Body content here

Some task description.
```

## Development

### Prerequisites
- Node.js 18+
- npm
- `board-core` is consumed through a `file:` dependency (`node_modules/@base-board/board-core`);
  `npm install` in this directory sets it up automatically. If board-core's `dist/` is
  missing, build it first: `cd ../../packages/board-core && npm run build`.

### Installation

```bash
cd apps/electron-app
npm install
```

### Build

```bash
node esbuild.config.js
# Compiles src/main → dist/main (tsc), bundles preload and renderer → dist/ (esbuild)
```

### Run

```bash
npm run dev                      # Build, then dev loop: esbuild serve on :3000 + Electron
# Or without the dev server:
npx electron dist/main/index.js  # Loads dist/renderer/index.html
```

`npm run dev` builds first, so `dist/` is always fresh. Running `./start-dev.ps1`
directly requires a prior build. Dev logs go to the repo-root `logs/` directory.

### Note on the npm scripts

`build`, `dev`, and `typecheck` all operate on the `src/` stack: `build` runs
`esbuild.config.js`, `dev` builds then starts `start-dev.ps1`, `typecheck` runs
`tsc -noEmit` (clean). The root-level `main.ts` / `renderer/` scaffold and
`esbuild.config.mjs` are unused leftovers from the initial scaffold.

## Security

- **contextIsolation**: Enabled - renderer cannot access Node.js APIs directly
- **nodeIntegration**: Disabled - no direct access to Electron APIs from renderer
- **IPC via contextBridge**: Only exposed APIs are available to the renderer

## File I/O Pattern

All file operations happen in the main process and are exposed to the renderer via IPC:

1. User selects folder → Main process shows dialog
2. Read `.base` file → Main process reads with `fs/promises`, parses with gray-matter
3. Parse board state → Extract columns, cards, properties from frontmatter
4. Render UI → Renderer builds DOM from parsed data via `window.electronAPI`
5. User moves card → Renderer calls `window.electronAPI.updateCard()`
6. Write to disk → Main process updates frontmatter, writes file
7. External edit detected → chokidar fires event, main process re-reads and broadcasts to renderer

## Remaining work

- [ ] Card detail modal (edit the note body in-app)
- [ ] Real icon set for the icon picker (currently placeholder SVGs)
- [ ] Production packaging with electron-builder

## Troubleshooting

### Module not found: 'electron'
Make sure you've run `npm install` in the `apps/electron-app` directory.

### TypeScript errors
Run `npm run typecheck` to see all type errors without compiling.

### CSS not loading
Re-run `node esbuild.config.js` (or `start-dev.ps1`) so `dist/renderer/main.css` is regenerated from `src/renderer/styles/main.css`.

## License

MIT
