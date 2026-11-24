# Nanoframes

**Describe the edit in scenes. Ask for a frame by number. Render the same picture with sound.** Nanoframes is a small local Chromium + FFmpeg film renderer. There is no HyperFrames or Remotion runtime, no account, and no model dependency.

[![Opening, oscilloscope and end card from Signal Studies](docs/film-strip.jpg)](film.mp4)

Start with [the finished MP4](film.mp4), then [the 3-scene edit that made it](example/film.mjs). *Signal Studies* is a 10-second film about acoustic beats. The middle scene plays locally generated footage and audio of the sum of two tones, 220 Hz and 222 Hz. The last scene overlaps it for 15 frames. The separate [CSV chart](chart/) shows how to make an original SVG visual without changing the engine.

## Make a new film

Start with `node cli.mjs init /tmp/my-film`. Review `brief.md`, `script.md`, and `brand.md`. Supply your own documents or use the project film skill to draft them. Study references and add narration only if needed. See **[the complete workflow](docs/workflow.md)** for acquisition, speech, shot planning, rough-cut feedback, and the encoded-master audit. Each cut now saves its resolved timeline and selected pre-encode pictures beside the MP4. `audit` checks sampled delivered pictures against that record; `compare BEFORE.mp4 AFTER.mp4` explains changes in timing and compares pictures by scene ID and local frame. The renderer still runs ordinary film modules without the Markdown authoring files.

## Run locally

Use Node 22+, npm, Google Chrome, FFmpeg with `libx264`, and FFprobe. `ffmpeg` and `ffprobe` must be on PATH. Playwright Core drives the installed Chrome; it does not download a browser. Set `CHROME_PATH` to use a different Chromium executable.

```sh
npm ci
node cli.mjs inspect example/film.mjs --frame 231
node cli.mjs still example/film.mjs --frame 231 --out /tmp/overlap.png
node cli.mjs preview example/film.mjs
```

Open the loopback URL printed by `preview`. Drag the frame slider; Ctrl-C stops the server. This is a **silent scrubber**, not an audio playback editor. Restart the command after changing source files. To export:

```sh
npm run film                                             # writes film.mp4
node cli.mjs render example/film.mjs --from 225 --to 240 --out /tmp/fade.mp4
node cli.mjs render chart/film.mjs --out /tmp/chart.mp4
npm test                                                 # renders a real fractional-rate proof film
```

`--to` is exclusive. `inspect` prints JSON without launching Chrome. `still` writes lossless PNG. `render` writes H.264/AAC MP4, verifying the stream and exact frame count before replacing the requested output. Render and preview serve local files on loopback only. Use **trusted projects**: `film.mjs` executes as Node code with your user permissions. This is not a sandbox for third-party films.

## What produces a frame?

| File | Responsibility |
| --- | --- |
| [film.mjs](example/film.mjs) | Authored order, relative placement, durations, footage and audio. Scene modules and assets sit beside it. |
| [timeline.js](src/timeline.js) | `compile()` resolves `at`, `after`, and `overlap`. `at(plan, f)` returns visible scenes in paint order, with local and source frame numbers. No browser or I/O. |
| [prepare.mjs](src/prepare.mjs) | Checks source footage and uses FFmpeg to extract needed frames. A single still requests one source frame, not a whole clip. |
| [frame.js](src/frame.js) | Mounts each scene once. Draws visible layers at the requested time, waits for images, fonts and paint. Both preview and export use this page. |
| [browser.mjs](src/browser.mjs) | Serves the film and prepared images, opens Chromium at the film dimensions and captures lossless PNGs. |
| [encode.mjs](src/encode.mjs) | Places and mixes local audio tracks at 48 kHz, then combines the mix and the numbered pictures with FFmpeg. |
| [render.mjs](src/render.mjs) | Connects those steps and cleans up intermediate capture files. |

At frame **231** the demo is on local frame **141** (source frame **171** after a 30-frame trim). The end card is on local frame **6**, painted above it at **40%** opacity. The timeline knows nothing about fonts, GSAP or charts. The encoder knows nothing about scene DOM.

## Edit or author a film

- Change `title` in [example/film.mjs](example/film.mjs) and rerun the still command on frame 48. Changing copy does not invalidate cached footage.
- Change `calloutAt` to move a cue on the demo's local clock. Change the opening `duration` and the later scenes move together; scene-bound audio follows.
- Change [chart/transit.csv](chart/transit.csv) to revise a completely different film. Its bar chart is [ordinary SVG scene code](chart/bars.js), not a built-in template type.
- See [the authoring contract and a prompt to create a film](docs/authoring.md) and [the optional single-scene HyperFrames importer](docs/porting.md).

## Limits and checks

For fixed local inputs and browser environment, scenes must return the same picture for the same frame regardless of seek order. This is an author contract, not a promise of byte-identical text or WebGL across operating systems. Capture is single-worker. At most one prepared footage source per scene is built in; overlapping scenes can each have one. Source audio is never implicitly mixed. There is no cloud service, editor integration, general HyperFrames project reader or automatic film generation from text.

Prepared lossless frames live under the film folder in `.nanoframes/`. The cache is keyed by source bytes, extraction settings, and FFmpeg version; each file is addressed by source frame. Revising the trim or selecting a partial range can reuse overlapping frames. Extraction prioritizes exactness over fast seeking in long sources. Remove the cache when disk space matters. Raw output frames live in an OS temp directory for the export and are removed afterward.

[`npm test`](scripts/verify.mjs) checks numbered source frames, shot boundaries, a fresh seek vs a sequential PNG, copy-edit cache reuse, 30000/1001 output rate, and the position of two audio clicks decoded from the exported AAC. The bundled film, illustrations, synthesized sound, and scope footage were created for this repo. No CleanTake project data is included.
