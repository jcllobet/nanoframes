# macOS UI & Capture Guide (`kits/macos/`)

Pick the macOS capture pathway that matches the app you are filming:

| App state | Pathway | Why |
|---|---|---|
| **Built / installed locally** | **Live Retina/4K macOS capture** (`nanoframes record --out assets/demo.mp4 --seconds 8 [--window ID]`) → `<img data-footage>` with `"native": true` | Captures native Retina/4K resolution (`3024×1964` / `3456×2234` / `3840×2160`) with genuine AppKit/SwiftUI animations and zero downscaling on zoom-ins. |
| **SwiftUI / AppKit / Electron repo** | **Codebase → FigCraft Storyboard** (`nanoframes storyboard push\|pull`) + **`kits/macos/`** | Maps real menus, settings panels, and workflows into a native `.figcraft` storyboard and deterministic HTML scenes. |
| **Pre-launch concept or outside-the-app chrome** | **Reusable macOS Liquid Glass Kit (`kits/macos/`)** | Zero-dependency macOS desktop, menu bar + dropdowns, frosted Dock, native windows, System Settings sheets, Notifications, and Terminal windows. |

## What's included in `kits/macos/`

- **`kits/macos/macos.css` & `kits/macos/macos.js`**: Reusable `1280×720` macOS Liquid Glass desktop shell (`macDesktop`, `menuBar`, `menuDropdown`, `macDock`, `macWindow`, `macNotification`, `terminalWindow`, `macIcon`) with built-in vector SVG fallbacks.
- **`kits/extract-icons.mjs`**: On-demand macOS helper that extracts real Apple Liquid Glass PNG icons (`finder`, `safari`, `messages`, `mail`, `notes`, `calendar`, `photos`, `terminal`, `settings`) — plus any local `.app` icon via `--app`:

```sh
node /path/to/nanoframes/kits/extract-icons.mjs macos --out assets/macos-icons --app "/path/to/MyApp.app" --name myapp
```

Apple's binary icons are never committed to the Nanoframes repo; extract them locally into your film project's `assets/macos-icons/` and pass `{ iconBase: 'assets/macos-icons' }`.

## FigCraft storyboard round-trip

Install pinned `figcraft-cli 0.19.0` once via `npm run setup:figcraft`. Set `"device": { "kind": "mac", "width": 1280, "height": 720, "cornerRadius": 14 }` in your app storyboard's `screens.json`, then run:

```sh
node cli.mjs storyboard push /path/to/mac-storyboard-dir --out /path/to/mac-storyboard-dir/storyboard.figcraft --page "My App Storyboard"
node cli.mjs storyboard pull /path/to/mac-storyboard-dir/storyboard.json --out assets/screens
node cli.mjs storyboard kit macos --query dock
```

Render crisp 4K masters (`3840×2160` from a `1280×720` layout) with `node cli.mjs render film.mjs --scale 3 --out film-4k.mp4`.

## Recording Retina / 4K Mac footage (`nanoframes record`)

Capture a live macOS window or full Retina display directly into a high-bitrate CFR MP4 (no downscaling):

```sh
# List visible macOS windows and their CGWindowID
node cli.mjs record --windows

# Record a specific window or full display at full native Retina/4K resolution
node cli.mjs record --out assets/app-demo.mp4 --window 12345 --seconds 8 --fps 60
```

Mount the clip with `"footage": { "src": "assets/app-demo.mp4", "trim": 0, "native": true }` in `edit/shot-plan.json` (or render with `--scale 3`) so Nanoframes preserves full 4K/Retina pixels during zoom-ins.

Pre-built starter kit: [`kits/macos/macos-ui-kit.figcraft`](../kits/macos/macos-ui-kit.figcraft) (rebuildable via `node kits/macos/build-figcraft.mjs`).
