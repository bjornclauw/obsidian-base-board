# Quick Start Guide

## Prerequisites

- Node.js 18+ installed
- npm or yarn package manager

## Installation

```bash
# Navigate to the electron-app directory
cd apps/electron-app

# Install dependencies
npm install
```

`npm install` also links `board-core` into `node_modules/@base-board/board-core`
(declared as a `file:` dependency). If board-core's `dist/` is missing, build it:
`cd ../../packages/board-core && npm run build`.

## Build and Run

Build the app (compiles `src/main` → `dist/main`, bundles preload + renderer → `dist/`):

```bash
node esbuild.config.js
```

Then start the dev loop (esbuild serve on port 3000 + Electron):

```powershell
./start-dev.ps1
```

Or run the built app directly: `npx electron dist/main/index.js`.

## Testing with Example Board

1. Run the app in development mode (see above)
2. Click the **"Open Folder"** button in the header
3. Navigate to and select: `apps/electron-app/example-board`
4. The board should load with:
   - 3 columns: Todo, In Progress, Done
   - 3 example cards distributed across columns
   - Filter bar at the top (currently empty)

## Project Structure

```
apps/electron-app/
├── src/
│   ├── main/              # Main process (Node.js)
│   │   ├── index.ts       # App entry point
│   │   ├── ipc/           # IPC handlers
│   │   └── services/      # File adapter, file watcher
│   ├── preload/           # Security bridge
│   └── renderer/          # UI (vanilla DOM)
│       ├── components/    # Kanban board, columns, cards
│       ├── services/      # Board state, drag-drop
│       └── styles/        # CSS (replicates Obsidian plugin)
├── example-board/         # Example board for testing
│   ├── example-board.base
│   └── tasks/             # Card markdown files
└── package.json
```

## Key Features Implemented

### ✅ Core Functionality
- Folder selection via native dialog
- Board config loading from `.base` files
- Column rendering with colors and WIP limits
- Card rendering with titles, covers, chips
- Drag-and-drop for cards and columns
- File watcher for real-time updates

### ✅ UI Components
- Kanban board container
- Column headers with context menu buttons
- Card action menus (rename, delete, open)
- Filter bar with tag pills
- Settings modal (multi-tab)
- Icon picker modal
- Tag edit modal

### ✅ Security
- contextIsolation enabled
- nodeIntegration disabled
- IPC via contextBridge only

## Troubleshooting

### Module not found errors
```bash
cd apps/electron-app
npm install
```

### TypeScript errors
```bash
cd apps/electron-app
npm run typecheck
```

### CSS not loading
Re-run `node esbuild.config.js` (or `start-dev.ps1`) to regenerate `dist/renderer/main.css`.

### App won't launch
Check that Electron is installed:
```bash
cd apps/electron-app
npx electron --version
```

## Next Steps

1. **Test the current implementation** with the example board
2. **Create your own board**:
   - Create a new folder
   - Add a `.base` file with column configuration
   - Add markdown files in a `tasks/` subfolder
3. **Extend the app** by implementing remaining features (see STATUS.md)

## Documentation

- [IMPLEMENTATION-PLAN.md](./IMPLEMENTATION-PLAN.md) - Detailed plan with all chunks
- [STATUS.md](./STATUS.md) - Current implementation status and next steps
- [README.md](./README.md) - Architecture, data model, and dev flow

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review STATUS.md for known limitations
3. Check the Obsidian plugin source for reference implementations
