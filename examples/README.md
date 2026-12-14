# Editing the examples

Each HTML file draws one frame at a time. Open the linked script to change captions and timing. The FLAC beside it is the finished audio mix. Render from the repo root after the [browser setup](../README.md#try-one-frame).

**Hindsight.** The [Changes](hindsight/commit-changes.jpg) and [Conversation](hindsight/commit-conversation.jpg) captures are from the same sample commit in `hindsight` at `73cc4c63`, under `docs/assets/screenshots`. The film cuts between them. The yellow emphasis is editorial. Read the prompt and the scanner change before editing [the narration cues](hindsight/hindsight.js).

**Intro Desk.** The repo had no product screenshots. The [launch](intro-desk/index.html) and [contact update](intro-desk/flag.html) use the actual Svelte components from `intro-desk` at `ce60d55`, not a logged-in session. The flag UI matches PR #71 (`451e692`). The company, contact and request are fictional. No message was sent.

To repeat the capture, mount `ContactRow`, `Dialog`, `IntroSheet` and `FlagSheet` with `src/app.css` and the local fonts. Replace the desk context with a sample contact and in-memory actions. Click **I can introduce** or **Details wrong?**. Capture the row, the sheet and the resulting row at 3×. A request isn't an introduction. A flag isn't a correction. The components show both distinctions. [Launch cues](intro-desk/intro.js) · [Update cues](intro-desk/flag.js)

These three films use local Kokoro voices and original synthesized scores. The marks and product captures belong to their respective products. These cuts predate [reference study](../docs/launches.md). The [launch catalog](launches.json) preserves o11's metadata and adds tags and file hashes. It does not grant permission to reuse the films.

```sh
./render -a examples/intro-desk/intro.flac 24 intro.mp4 node browser/frames.mjs examples/intro-desk/index.html 1280x720 0:481
./render -a examples/intro-desk/flag.flac 24 flag.mp4 node browser/frames.mjs examples/intro-desk/flag.html 1280x720 0:493
```

**Ask the file.** The [terminal](terminal.html) displays recorded output. Refresh it from the real clip before changing any numbers. `96 ÷ 24 = 4` describes the clip, not the explainer.

```sh
ffprobe -v error -select_streams v:0 -show_entries stream=width,height,nb_frames,r_frame_rate -of default=nw=1 examples/beats.mp4 > examples/terminal/probe.txt
./render -a examples/terminal/narration.flac 24 terminal.mp4 node browser/frames.mjs examples/terminal.html 960x540 0:255
```

For motion and framing, see [the close-up](update.html) and [the exported wipe](update.mp4). For [the two tones](beats.html) or [the eclipse](eclipse.py), no device frame is needed.
