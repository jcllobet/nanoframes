# Sound effects

Nanoframes includes **111 mastered 48 kHz stereo WAV sound effects** across two libraries, plus a direct-URL CC0 hashmap and live CC0 search CLI:

1. **Studio library (`sfx/`, 58 WAVs)**: Generated with ElevenLabs Sound Effects v3 (`eleven_text_to_sound_v3`) via [`sfx/make.py`](../sfx/make.py), covering Mac, iPhone, messaging, UI, transitions, and cinematic accents. ElevenLabs' commercial terms for generated audio apply.
2. **Public Domain CC0 library (`sfx/cc0/`, 53 WAVs)**: Verified **CC0 1.0** recordings and UI packs pulled from **Kenney**, **Freesound (via Openverse)**, **OpenGameArt**, and **Wikimedia Commons** via [`sfx/cc0/pull.py`](../sfx/cc0/pull.py). [`sfx/cc0/catalog.json`](../sfx/cc0/catalog.json) is the direct-URL hashmap mapping every slug to its destination URL and license.

All files in both libraries are mastered with DC removal, silence trimming, and peak normalization to −1 dBFS, and indexed with measured `seconds`, `hit`, and suggested `gain` (`sfx/manifest.json` and `sfx/cc0/manifest.json`).

## Studio library (`sfx/`)

| Group | Effects |
|---|---|
| iPhone | `imessage-sent`, `imessage-received`, `iphone-notification`, `iphone-tap`, `iphone-key-tap`, `iphone-typing`, `iphone-lock`, `iphone-unlock`, `faceid-success`, `pay-success`, `pull-refresh`, `picker-tick`, `switch-on`, `switch-off` |
| Mac | `mac-click`, `mac-double-click`, `mac-hover`, `window-open`, `window-hide`, `window-close`, `app-switch`, `drag-pickup`, `drag-drop`, `trash-empty`, `mac-alert`, `airdrop-chime`, `slack-knock`, `volume-pop`, `key-press`, `typing` |
| Interface | `click`, `click-soft`, `tap`, `toggle`, `pop`, `pop-soft`, `shutter` |
| Data | `tick` |
| Feedback | `chime`, `ping`, `notification`, `error` |
| Transition | `whoosh`, `whoosh-short`, `whoosh-deep`, `whip`, `swipe`, `reverse-cymbal` |
| Motion | `slide`, `page-flip`, `thud` |
| Accent | `sparkle`, `reveal`, `impact`, `sub-drop`, `glitch` |
| Build | `riser`, `riser-long` |

## Curated CC0 1.0 library & direct-URL hashmap (`sfx/cc0/`)

| Source | Effects (`sfx/cc0/catalog.json`) |
|---|---|
| Kenney (22) | `kenney-click`, `kenney-click-soft`, `kenney-mouse-click`, `kenney-mouse-release`, `kenney-hover`, `kenney-select`, `kenney-switch`, `kenney-toggle-on`, `kenney-toggle-off`, `kenney-window-open`, `kenney-window-hide`, `kenney-open`, `kenney-close`, `kenney-back`, `kenney-drop`, `kenney-confirmation`, `kenney-glass`, `kenney-scroll`, `kenney-tick`, `kenney-error`, `kenney-glitch`, `kenney-pluck` |
| Freesound / Openverse (20) | `freesound-whoosh`, `freesound-whoosh-deep`, `freesound-swipe`, `freesound-pop`, `freesound-ui-click`, `freesound-notification`, `freesound-loading-chime`, `freesound-ding`, `freesound-elevator-ding`, `freesound-glass-ping`, `freesound-shutter`, `freesound-key-press`, `freesound-paper-crumple`, `freesound-page-flip`, `freesound-error`, `freesound-impact`, `freesound-thud`, `freesound-riser`, `freesound-riser-hit`, `freesound-glitch` |
| OpenGameArt (6) | `oga-bell`, `oga-glass`, `oga-hit`, `oga-air-whoosh`, `oga-lock-open`, `oga-item-pickup` |
| Wikimedia Commons (5) | `wikimedia-mouse-click`, `wikimedia-mouse-double-click`, `wikimedia-typewriter-ding`, `wikimedia-keyboard-typing`, `wikimedia-slr-shutter` |

## Search & fetch CLI (`nanoframes sfx`)

Browse local libraries and the CC0 hashmap, search all 5 CC0 websites live, or fetch and master any slug, direct URL, or query straight into a film project:

```sh
# List local + CC0 hashmap entries (filterable by source or keyword)
node cli.mjs sfx list --source cc0
node cli.mjs sfx list --query window

# Live CC0-only search across Openverse, Freesound, Kenney, OpenGameArt, and Wikimedia Commons
node cli.mjs sfx search "camera shutter" --source all --limit 3
node cli.mjs sfx search "mouse click" --source freesound --limit 5 --json

# Copy from local/hashmap slug, download a direct URL, or pull the top live CC0 search match
node cli.mjs sfx get kenney-window-hide --out assets/sfx/window-hide.wav
node cli.mjs sfx get imessage-received --out assets/sfx/imessage-received.wav
node cli.mjs sfx get "https://upload.wikimedia.org/wikipedia/commons/a/ac/Computer_Mouse_Click.wav" --out assets/sfx/mouse.wav
node cli.mjs sfx get "paper crumple" --source openverse --out assets/sfx/crumple.wav
```

`freesound` search uses Openverse (`source=freesound&license=cc0`) automatically with no API key, or queries Freesound API v2 directly when `FREESOUND_API_KEY` is set.

## Place an effect

Audio files must be inside the film project. Copy or fetch only the effects you use, then put the **hit** on the frame of the visible event:

```js
// whoosh: hit 0.286 s → round(0.286 × 30) = 9 frames before the cut at frame 90
audio: [
  {src: 'assets/sfx/whoosh.wav', scene: 'opening', at: 81, gain: 0.12},
  {src: 'assets/sfx/pop.wav', scene: 'scope', at: 29, gain: 0.23},
]
```

`at = event frame − round(hit × fps)`. The **hit** is the first moment the effect reaches half its peak energy, in seconds from the start of the file. If `at` is negative, place the clip in the previous scene. Omit `duration`; the clip ends with its file.

## Mix

- The suggested gain puts the loudest 100 ms about 8 dB under narration near −20 dBFS. Start there and lower it when an effect competes with a word.
- Tie each effect to something the viewer sees: a cut, a tap, a click, a window hiding, a message landing. Silence between events is part of the design.
- At most one transition sound per cut. Use Mac and iPhone interface sounds only for on-screen app actions. Use one heavy accent (`impact`, `sub-drop`, `reveal`, `whoosh-deep`) per film.
- `tick`, `picker-tick`, and `kenney-tick` are for counters and dials; keep them quiet and stop them when the value settles.
- For a music bed under the effects, see [Music beds](music.md).
- Listen to the rough with sound. Captions, frames and the audit do not show whether an effect masks speech.

## Regenerate or refresh

```sh
# Refresh or add CC0 effects from sfx/cc0/catalog.json
npm run sfx:cc0

# Regenerate specific ElevenLabs v3 studio effects
ELEVENLABS_API_KEY=... python3 sfx/make.py --force imessage-sent mac-click
```
