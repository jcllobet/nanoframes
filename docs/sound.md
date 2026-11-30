# Sound effects

Nanoframes includes **111 mastered 48 kHz stereo WAV sound effects** indexed in a single hashmap, [`sfx/manifest.json`](../sfx/manifest.json):

1. **Studio library (`sfx/*.wav`, 59 WAVs)**: Generated with ElevenLabs Sound Effects v3 (`eleven_text_to_sound_v3`) via [`sfx/make.mjs`](../sfx/make.mjs), covering Mac, iPhone, messaging, UI, transitions, and cinematic accents. ElevenLabs' commercial terms for generated audio apply.
2. **Public Domain CC0 library (`sfx/cc0/*.wav`, 52 WAVs)**: Verified **CC0 1.0** recordings and UI packs from **Kenney**, **Freesound (via Openverse)**, **OpenGameArt**, and **Wikimedia Commons**. Every CC0 entry in `sfx/manifest.json` also carries its direct destination `url` (and `archiveEntry` for ZIP packs) for one-command download.

All 111 files are mastered through one shared helper (`masterWav` in `workflow/sfx.mjs`): DC removal, silence trim, −1 dBFS peak normalization, measured `seconds`, `hit`, and narration-relative `gain`.

## Studio library (`sfx/*.wav`)

| Group | Effects |
|---|---|
| iPhone | `imessage-sent`, `imessage-received`, `iphone-notification`, `iphone-tap`, `ios-pop`, `iphone-key-tap`, `iphone-typing`, `iphone-lock`, `iphone-unlock`, `faceid-success`, `pay-success`, `pull-refresh`, `picker-tick`, `switch-on`, `switch-off` |
| Mac | `mac-click`, `mac-double-click`, `mac-hover`, `window-open`, `window-hide`, `window-close`, `app-switch`, `drag-pickup`, `drag-drop`, `trash-empty`, `mac-alert`, `airdrop-chime`, `slack-knock`, `volume-pop`, `key-press`, `typing` |
| Interface | `click`, `click-soft`, `tap`, `toggle`, `pop`, `pop-soft`, `shutter` |
| Data | `tick` |
| Feedback | `chime`, `ping`, `notification`, `error` |
| Transition | `whoosh`, `whoosh-short`, `whoosh-deep`, `whip`, `swipe`, `reverse-cymbal` |
| Motion | `slide`, `page-flip`, `thud` |
| Accent | `sparkle`, `reveal`, `impact`, `sub-drop`, `glitch` |
| Build | `riser`, `riser-long` |

## Curated CC0 1.0 hashmap (`sfx/cc0/*.wav`)

| Source | Effects |
|---|---|
| Kenney (21) | `kenney-click`, `kenney-click-soft`, `kenney-mouse-click`, `kenney-mouse-release`, `kenney-hover`, `kenney-select`, `kenney-switch`, `kenney-toggle-on`, `kenney-toggle-off`, `kenney-window-open`, `kenney-window-hide`, `kenney-open`, `kenney-close`, `kenney-back`, `kenney-drop`, `kenney-confirmation`, `kenney-glass`, `kenney-scroll`, `kenney-tick`, `kenney-error`, `kenney-glitch` |
| Freesound / Openverse (20) | `freesound-whoosh`, `freesound-whoosh-deep`, `freesound-swipe`, `freesound-pop`, `freesound-ui-click`, `freesound-notification`, `freesound-loading-chime`, `freesound-ding`, `freesound-elevator-ding`, `freesound-glass-ping`, `freesound-shutter`, `freesound-key-press`, `freesound-paper-crumple`, `freesound-page-flip`, `freesound-error`, `freesound-impact`, `freesound-thud`, `freesound-riser`, `freesound-riser-hit`, `freesound-glitch` |
| OpenGameArt (6) | `oga-bell`, `oga-glass`, `oga-hit`, `oga-air-whoosh`, `oga-lock-open`, `oga-item-pickup` |
| Wikimedia Commons (5) | `wikimedia-mouse-click`, `wikimedia-mouse-double-click`, `wikimedia-typewriter-ding`, `wikimedia-keyboard-typing`, `wikimedia-slr-shutter` |

## Search & fetch CLI (`nanoframes sfx`)

```sh
# List local + hashmap entries
node cli.mjs sfx list --source cc0
node cli.mjs sfx list --query window

# Search the curated CC0 hashmap + live Openverse CC0 API (Freesound & Wikimedia)
node cli.mjs sfx search "camera shutter" --source all --limit 3
node cli.mjs sfx search "mouse click" --source freesound --limit 5 --json

# Copy a local/hashmap slug, download a direct URL, or pull the top live CC0 match
node cli.mjs sfx get kenney-window-hide --out assets/sfx/window-hide.wav
node cli.mjs sfx get imessage-received --out assets/sfx/imessage-received.wav
node cli.mjs sfx get "https://upload.wikimedia.org/wikipedia/commons/a/ac/Computer_Mouse_Click.wav" --out assets/sfx/mouse.wav
node cli.mjs sfx get "paper crumple" --source openverse --out assets/sfx/crumple.wav
```

`freesound` search uses Openverse (`source=freesound&license=cc0`) automatically with no key, or queries Freesound API v2 directly when `FREESOUND_API_KEY` is set.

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

- **Stay in one sonic world per film**: match SFX timbre to the visual world (`iPhone` / `Mac` cues for modern app UIs, dry acoustic foley for physical products, subtle editorial cues for board decks). Do not mix crisp Apple-style taps with gamey synth plucks.
- **Spot SFX after the picture rough and music bed are locked**: adjust cuts, pose holds, and SFX hits together so visual transitions and cues land cleanly in the pockets between words and musical phrasing.
- **Check repeated staggered cues**: when 4–6 list items or chips enter rapidly, use a velvety short cue (`ios-pop`, `pop-soft`, `picker-tick`) at lowered gain so it feels tactile instead of machine-gunning or clashing with the music's key.
- The suggested gain puts the loudest 100 ms about 8 dB under narration near −20 dBFS. Start there and lower it when an effect competes with a word.
- Tie each effect to something the viewer sees: a cut, a tap, a click, a window hiding, a message landing. Silence between events is part of the design.
- At most one transition sound per cut. Use Mac and iPhone interface sounds only for on-screen app actions. Use one heavy accent (`impact`, `sub-drop`, `reveal`, `whoosh-deep`) per film.
- `tick`, `picker-tick`, and `kenney-tick` are for counters and dials; keep them quiet and stop them when the value settles.
- For a music bed under the effects, see [Music beds](music.md).
- Listen to the rough with sound. Captions, frames and the audit do not show whether an effect masks speech or clashes with the music.

## Regenerate or refresh

```sh
# Pull any missing CC0 WAVs defined in sfx/manifest.json (pass --force to re-download)
npm run sfx:cc0

# Regenerate specific ElevenLabs v3 studio effects
ELEVENLABS_API_KEY=... node sfx/make.mjs --force imessage-sent mac-click
```
