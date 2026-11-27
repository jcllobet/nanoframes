# Music beds

[`music/`](../music/) holds 40 instrumental tracks for narrated films: 20 styles from 60 to 172 BPM, each about 30 seconds and about 1 minute long. Google Lyria 3 generated them through OpenRouter: the 30 s tracks with `google/lyria-3-clip-preview`, the 1 min tracks with `google/lyria-3-pro-preview`. Google's terms for Lyria output apply; check them before publishing a film commercially.

[`music/manifest.json`](../music/manifest.json) lists, for each track, the style, tempo, key, mood, instruments, measured length, integrated loudness, suggested `gain`, and the exact prompt. Lengths are measured, not requested: the 30 s tracks run 25–31 s and the 1 min tracks 57–67 s. Five 30 s tracks stopped at the model's length limit and have a 1.2 s fade added; the manifest marks them.

## Use a track

Copy the track into the film project and add it as one clip. The suggested gain puts the music near −32 LUFS, about 12 dB under narration:

```js
audio: [
  {src: 'assets/music/lofi-hiphop-60s.mp3', gain: 0.1, duration: 900},
  {src: 'assets/voice/narration.wav'},
]
```

- Choose by purpose: product walkthroughs suit steady, uncluttered styles (lo-fi, ambient tech, minimal piano); launches suit lift (future bass, cinematic build, funk); board updates suit restraint (minimal piano, jazz lounge, ambient drone).
- Set `duration` to the film length when the track is longer, and end on a scene change rather than mid-phrase.
- Lower the gain under dense speech. Effects from [`sfx/`](../sfx/) sit on top; keep both under the voice.
- Listen to the rough with sound before accepting a mix.

## Regenerate or add styles

`make.py` holds every prompt and calls OpenRouter. It never regenerates an existing file, so adding a style costs only the new tracks ($0.04 per 30 s clip, $0.08 per 1 min track at generation time):

```sh
OPENROUTER_ENV_FILE=/path/to/.env MUSIC_BUDGET_USD=1 python3 -I music/make.py new-style-30s new-style-60s
```

Generation is not deterministic: deleting a file and regenerating it produces different music.
