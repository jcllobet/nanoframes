# Claude Code · Introducing agent view

[Watch the reference](https://videos.cleantake.dev/product-demo/claude/e2a31e2f/video.mp4) · [Reconstruction method](../../.agents/skills/video-teardown/replicate.md) · [Try the window choreography with an eclipse](../README.md#many-to-one)

The viewer sees the problem before the feature: one terminal becomes too many to follow. Clawd lassos the windows into a single list. The camera moves close enough to read a request, then holds while the user replies.

## What to compare

| Frame at 24 fps | What to inspect |
| --- | --- |
| 124 | Compare the eyes against the hat brim. The body, eyes, arms, legs and hat move as separate SVG groups. |
| 185–224 | Step through the swing and cast. Follow the rope from the hand to the moving window. Check when the whip cracks, not when its sound file starts. |
| 364–378 | The character becomes the icon in the combined terminal. Check the scale change and where the feet land. |
| 472–505 | Read the selected task and the typed reply. A small text error has little effect on a full-frame measurement. |
| 782–798 | The hat comes off. Check the silhouette underneath and listen for the end of the score. |

The local cut reconstructs the terminal, not a live session. It adapts user-supplied character art. The six 48 kHz stereo stems are synthesized whistle, strings, bass, hooves, rope and keys. They are not extracted studio recordings. The reference is used only for comparison.

## Local edition

Only this guide ships in Git. The reconstruction, its source, reference and output stay local. In a workspace with the local edition, open `cut/Agent-View.mp4` or `cut/compare.html` in this directory. The player starts with the rebuilt soundtrack. Switch to the original or silence, pause and use the arrow keys to step. `cut/frames.csv` lists every frame. Import the six files in `cut/stems/` at time zero; exclude `mix.wav`, their combined master.

Edit `source/clawd.svg` and `source/clawd.js` for poses, `source/sequence.js` for motion, `source/terminal.js` for the interface and `source/score.py` for sound. The score uses the [sound-design instruments](../../.agents/skills/sound-design/SKILL.md). After [browser setup](../../README.md#try-one-frame), use Python with NumPy, FFmpeg and ffprobe. The reference render used Georgia and JetBrains Mono NL Nerd Font on macOS.

From the repo root, choose a **new** directory. Set `PYTHON` if needed. The build renders without reference footage. When `reference.mp4` is present beside `build.sh`, it also creates the comparison player and measurements.

```sh
bash examples/claude-code/build.sh examples/claude-code/take-02
```

All 931 picture timestamps matched at 1920×1080. Mean frame RGB error was 15.02 RMSE on a 0–255 scale, not a percentage match. The largest difference was at frame 162 (6.75 s), during the jump. Window positions, type, rope motion and instrument tone still differ.
