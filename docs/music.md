# Music beds

[`music/`](../music/) holds **48 instrumental tracks** across **24 styles** (60–172 BPM), each about 30 seconds and 1 minute long. Forty tracks were generated with Google Lyria 3 (`google/lyria-3-clip-preview`, `google/lyria-3-pro-preview`) via OpenRouter, and eight modern editorial beds (`warm-indie-groove`, `nocturnal-wonder`, `chamber-pulse`, `modern-tech-pocket`) were generated with ElevenLabs Music v2.5 (`music_v2_5`). Check each provider's commercial terms before publishing a film commercially.

[`music/manifest.json`](../music/manifest.json) lists every track's `style`, `bpm`, `barSeconds`, `key`, `mood`, `instruments`, `energy` (`1–5`), `visualFit`, `avoidFor`, `voiceFit` (`high` / `medium` / `low`), measured `seconds`, integrated `lufs`, suggested `gain`, and generation `prompt`.

## Score to the actual picture (not the brief)

Never lock a music track before seeing the rendered frames and hearing the voice pace:

1. **Render a picture + voice rough first** (`rough-v1.mp4` with narration, no music yet). Inspect the contact sheet and key frames to read the film's real palette, typography, motion density, and emotional shift.
2. **Match on 4 axes using `music/manifest.json`**:
   - **Visual register**: match `visualFit` to what is actually on screen.
   - **Energy (`1–5`)**: keep energy aligned to visual pace (`1` = near-still, `2` = calm editorial, `3` = mid-tempo pocket, `4` = driving, `5` = high-octane).
   - **Voice density (`voiceFit`)**: dense or analytical narration needs `voiceFit: "high"` (open mid-range, no competing flute/lead synth).
   - **Exclusions (`avoidFor`)**: skip tracks flagged against your film type—do not put `bossa-nova` on a modern product app, heavy drums on quiet storybook illustration, or solo `minimal-piano` on a launch that needs lift.
3. **Shortlist 2–3 candidates**, compare them against the watched rough frames, and record why the winner fits (and why the runner-up did not) in `brand.md`.
4. **Stitch movement and SFX after locking the bed**: use `barSeconds` (`bar_frames = round(barSeconds × fps)`) to nudge major scene cuts or hero reveals by a few frames onto a musical bar or vocal breath, then layer SFX from [Sound effects](sound.md) inside the same sonic world.

### Quick selection matrix

| Visual register & voice pace | Energy | Best starting beds | Avoid |
|---|---:|---|---|
| Warm paper / friendly consumer app | 2–3 | `warm-indie-groove`, `neo-soul`, `lofi-hiphop` | `bossa-nova`, `funk-disco`, `corporate-pop` |
| Quiet dark illustration / atmospheric reveal | 1–2 | `nocturnal-wonder`, `ambient-drone`, `post-rock` | `funk-disco`, `trap-beat`, `future-bass` |
| Museum, board, or architectural data update | 2 | `chamber-pulse`, `ambient-tech`, `minimal-piano` | `bossa-nova`, `jazz-lounge` (busy drums), `corporate-pop` |
| Sleek SaaS, dev tool, or hardware walkthrough | 2–3 | `modern-tech-pocket`, `ambient-tech`, `lofi-hiphop` | `bossa-nova`, `pizzicato-whimsy`, `corporate-pop` |
| High-energy launch / bold reveal | 4–5 | `cinematic-build`, `post-rock`, `deep-house`, `funk-disco` | `minimal-piano`, `bossa-nova` |

## Use a track

Copy the track into the film project and add it as one clip. The suggested `gain` puts the music near −32 LUFS, about 12 dB under narration:

```js
audio: [
  {src: 'assets/music/warm-indie-groove-60s.mp3', gain: 0.16, duration: 900},
  {src: 'assets/voice/narration.wav'},
]
```

- Set `duration` to the film length when the track is longer, and fade out cleanly over the final 1–1.5 s (or end on a resolved phrase).
- Lower the gain under dense speech. Effects from [`sfx/`](../sfx/) sit on top; keep both under the voice.
- Listen to the scored rough with sound. If the bed pulls energy too upbeat or too sleepy for the frames, swap the bed and re-stitch rather than keeping a mismatch.

## Regenerate or add styles

`music/make.py` holds the Lyria 3 prompts and never overwrites existing files:

```sh
OPENROUTER_ENV_FILE=/path/to/.env MUSIC_BUDGET_USD=1 python3 -I music/make.py new-style-30s new-style-60s
```

Generation is not deterministic: deleting a file and regenerating it produces different music.
