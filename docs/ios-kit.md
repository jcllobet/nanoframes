# iOS UI & Capture Guide (`kits/ios/`)

Pick the iOS capture pathway that matches what already exists for the app:

| App state | Pathway | Why |
|---|---|---|
| **Already installed on an iPhone** | **Live recording via iPhone Mirroring** (`phone-harness` or screen capture) → Nanoframes `<img data-footage>` | Captures genuine native spring physics, animations, keyboard, and notifications with zero UI rebuilding. |
| **Builds locally in Xcode** | **Xcode iOS Simulator** (`xcrun simctl status_bar` + `push` + `recordVideo`) → `<img data-footage>` | Clean `9:41` status bar, scripted push notifications, and native animations without needing a physical phone or disabling SIP/AMFI. |
| **Codebase/FigCraft only, or pre-launch concept** | **Nanoframes iOS Liquid Glass Kit** (`kits/ios/` + `kits/ios/ios-ui-kit.figcraft`) | Zero-VM, deterministic frame-addressable iOS system screens (Lock Screen, Home Screen, Notifications, Dynamic Island, iMessage, Share Sheet, Safari, Keyboard, Alerts) for mocking outside-the-app flows and controlled HTML animations. |

> Do not install `vphone` or require disabling SIP/AMFI as a Nanoframes dependency.

## Pathway 1: Recording an existing iOS app (`phone-harness` / iPhone Mirroring)

When the app is already installed on a real iPhone, drive the interaction cleanly through macOS **iPhone Mirroring** (for example with [`phone-harness`](https://github.com/phone-harness/phone-harness)) while recording the mirrored window to MP4. Import the clip into the film project's `assets/` and mount it inside a Nanoframes phone shell via `<img data-footage>` and `footage: { src, trim }` in `edit/shot-plan.json` (see [Authoring contract](authoring.md)). You can still pair real app footage with `kits/ios/` for surrounding Lock Screen, iMessage, or notification beats.

## Pathway 2: Reusable iOS Liquid Glass Kit (`kits/ios/`)

## What's included

- **`kits/ios/ios.css`**: iPhone `393×852` device bezel & screen shell, Liquid Glass surfaces (`.ios-glass`, `.ios-glass-dark`, `.ios-card`), status bar, Dynamic Island (compact + expanded Live Activity), Lock Screen, Home Screen + Widget + Dock, notification banners, iMessage thread & composer, Share Sheet, Safari floating bar, light glass keyboard, system alert dialog, and toast pill.
- **`kits/ios/ios.js`**: Zero-dependency ES module builders (`phoneFrame`, `statusBar`, `lockScreen`, `homeScreen`, `notificationBanner`, `imessageScreen`, `shareSheetOverlay`, `safariBar`, `keyboard`, `alertDialog`, `icon`) with crisp vector SVG fallbacks for all 13 Apple system apps (`messages`, `mail`, `notes`, `safari`, `photos`, `calendar`, `facetime`, `maps`, `clock`, `reminders`, `appstore`, `settings`, `airdrop`).
- **`kits/extract-icons.mjs`**: Optional macOS helper that extracts the **real Apple Liquid Glass PNG icons** directly from `/System/Applications/` and `CoreTypes.bundle` into your film project's local `assets/ios-icons/` (Apple's binary icons are never committed to the framework repo):

```sh
node /path/to/nanoframes/kits/extract-icons.mjs ios --out assets/ios-icons
```

Then pass `{ iconBase: 'assets/ios-icons' }` to any `kits/ios/ios.js` helper to render genuine local Apple icons instead of the built-in vector fallbacks.

## Inspect the gallery

Open `kits/ios/gallery.html` via a local static server (or pass `?icons=...` to preview with extracted macOS icons).

## Syncing app screens with FigCraft (`nanoframes storyboard`)

Install the pinned **FigCraft CLI (`0.19.0`)** once (`npm run setup:figcraft`). Then push any mapped app directory (`screens.json` + `captures/*.png`) into a native offline `.figcraft` storyboard file, inspect/edit it in FigCraft, and pull `@2x` screens back into Nanoframes scenes:

```sh
# Build a native .figcraft storyboard (openable directly in FigCraft) and record node IDs in storyboard.json
node cli.mjs storyboard push /path/to/app-dir --out /path/to/app-dir/storyboard.figcraft

# Rebuild the clean-room iOS / macOS FigCraft starter kits
node kits/build-figcraft.mjs ios
node kits/build-figcraft.mjs all

# Export screen frames from .figcraft as crisp vector SVG (default) into your film project's assets/
node cli.mjs storyboard pull /path/to/app-dir/storyboard.json --out assets/screens

# Render a 1280×720 film at native 4K (3840×2160) so zoomed UI stays razor-sharp
node cli.mjs render film.mjs --scale 3 --out film-4k.mp4

# Search local full FigCraft UI kit component & variant maps (~/.cache/nanoframes/ui-kits/)
node cli.mjs storyboard kit ios --query notification
```

## Use in a Nanoframes film

Copy `kits/ios/ios.css` and `kits/ios/ios.js` into your film project (e.g. `page/ios/`), optionally extract real local icons with `extract-icons.mjs` into `assets/ios-icons/`, and compose outside-the-app scenes (like receiving an iMessage notification on the Lock Screen or opening the Share Sheet) right inside standard Nanoframes HTML scenes.
