# Editing the examples

Render from the repo root after the [browser setup](../README.md#try-one-frame). Bare export names go to the [local workspace](../README.md#local-projects). The [launch catalog](../docs/launches.md) is for creative references. The examples below show how to implement individual techniques.

## Replication: Claude Code

[Agent View](claude-code/README.md) follows the same character from a small terminal icon to a lasso swing and back. The local reconstruction includes layered SVG art, a simulated terminal, six synthesized sound layers and a frame-by-frame comparison.

## Many to one

[Introducing agent view in Claude Code](https://videos.cleantake.dev/product-demo/claude/e2a31e2f/video.mp4#t=7.5,24) makes a feature visible before it explains the controls. From 7.5–14s, scattered terminals get pulled into one window. At 16s the window is centered. Around 18–23s the view moves close enough to see a task ask for input and get a reply. The camera stops gathering things just when the viewer needs to read. These are observations from sampled frames, not Anthropic’s production files.

**Try the edit:** Can twelve samples of a five-second eclipse tell you whether the sun ever disappeared? The [scene](between/index.html) gathers scattered prints into the actual `sheet` layout. It holds on frames 54 and 64, then reveals frame 60 from the original clip. Frame numbers start at zero.

```sh
python3 examples/between/render.py between.mp4
```

The [build script](between/render.py) extracts the images, synthesizes the score and renders 14 seconds. No reference assets or downloads are needed. In the scene, change `snap` to start all twelve slides at once. Compare that with the staggered version: can you still follow the order? The notes in `score()` land as each slide settles. Change their spacing too if you want to keep them in sync.

## Product capture

**[Hindsight](hindsight.mp4).** The [Changes](hindsight/commit-changes.jpg) and [Conversation](hindsight/commit-conversation.jpg) captures are from the same sample commit in `hindsight` at `73cc4c63`, under `docs/assets/screenshots`. The film cuts between them. The yellow emphasis is editorial. Read the prompt and the scanner change before editing [the narration cues](hindsight/hindsight.js).

The FLAC contains the Kokoro narration and synthesized score. The mark and screenshots belong to Hindsight.

```sh
./render -a examples/hindsight/hindsight.flac 24 hindsight.mp4 node browser/frames.mjs examples/hindsight/index.html 1280x720 0:509
```

**When login blocks capture.** For Intro Desk, we mounted the real Svelte components with the app’s CSS and fonts, a fictional contact and in-memory actions. Capture the row, the open form and the saved state at 3×. Label the simulation. Show what changed: saving a flag asks the team to check the record; it does not correct the contact details.

## Explainers

**Ask the file.** The [terminal](terminal.html) displays recorded output. Compare it with the real clip before changing any numbers. `96 ÷ 24 = 4` describes the clip, not the explainer.

```sh
ffprobe -v error -select_streams v:0 -show_entries stream=width,height,nb_frames,r_frame_rate -of default=nw=1 examples/beats.mp4 | diff - examples/terminal/probe.txt
./render -a examples/terminal/narration.flac 24 terminal.mp4 node browser/frames.mjs examples/terminal.html 960x540 0:255
```

For motion and framing, see [the close-up](update.html) and [the exported wipe](update.mp4). For [the two tones](beats.html) or [the eclipse](eclipse.py), no device frame is needed.
