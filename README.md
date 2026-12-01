# Nanoframes

Nanoframes turns an editable JavaScript timeline into a local MP4. It’s for developers and technical designers who want to keep a film’s copy, data, timing, and visual changes in code review. Use it for product demos, data explainers, or repeatable cuts. If you want to arrange clips by dragging them around or generate a finished film from a sentence, this is not that editor.

[![Three frames from the example film](docs/film-strip.jpg)](film.mp4)

**Watch:** [Signal Studies, 10 seconds](film.mp4) · **Read its source:** [three scenes, one edit](example/film.mjs).

## See your first frame

Install Node 22+ and Google Chrome. For footage or MP4 exports, including the example below, also put `ffmpeg` (with `libx264`) and `ffprobe` on `PATH`. Boards and stills with no footage in the selected frames do not need either executable. Run these commands from this checkout; `CHROME_PATH` can point to a different Chromium executable.

```sh
npm ci
node cli.mjs inspect example/film.mjs --frame 231
node cli.mjs still example/film.mjs --frame 231 --out /tmp/frame-231.png
```

Why frame **231**? Two scenes are visible. The scope is at its local frame 141, reading source footage frame 171 after its trim. The end card is on local frame 6 of its 15-frame fade. `inspect` tells you **what** should be visible; `still` shows you the picture. `preview` gives you a silent scrubber. Play an exported MP4 to judge sound.

## Inspect an edit without rendering the whole film

```sh
node cli.mjs check example/film.mjs --json
node cli.mjs sample example/film.mjs --frames end:-1,end,end:6 --out /tmp/end-evidence
node cli.mjs rough example/film.mjs --from end:-6 --to end:12 --out /tmp/end-cut.mp4
```

`end` is a scene ID. Offsets are relative to its start; `end:-1` is the film frame before the scene begins. The sample directory must be new. Open `sheet.png` for the pictures or `index.json` for film, local and footage frames. The rough is a playable excerpt with audio; `--to` is exclusive. Overlaps show **all** visible scenes, not a solo layer. See [edit-loop recipes](docs/workflow.md#check-and-sample-an-edit) for plan diffs and verification limits.

## Make and revise a film

[Watch the worked edit: before and after](docs/worked-edit/README.md). Shorten the opening and reveal the count without moving the symbol; the example includes both movies, the boards, and the exact patch.

```sh
node cli.mjs init /tmp/my-film
node cli.mjs rough /tmp/my-film/film.mjs --out /tmp/v1.mp4
```

`init` makes a runnable two-shot HTML film. Edit pictures in `scenes/*.html` and the linked CSS. Run `node cli.mjs boards /tmp/my-film/film.mjs --out /tmp/boards-v1` to review the named poses before writing motion. See [HTML pictures first; motion second](docs/html-scenes.md). Edit the first scene’s `duration` in `/tmp/my-film/edit/shot-plan.json` from **48 to 36**. The second scene starts `after` the first. At 24 fps it should now start half a second earlier, without changing its own drawing code.

```sh
node cli.mjs rough /tmp/my-film/film.mjs --out /tmp/v2.mp4
node cli.mjs compare /tmp/v1.mp4 /tmp/v2.mp4
node cli.mjs render /tmp/my-film/film.mjs --out /tmp/master.mp4
node cli.mjs audit /tmp/master.mp4
```

The comparison matches scenes by ID and local frame, not by absolute timestamp. To protect one named pose exactly, render both versions with `--witness scene/pose`, then run `compare BEFORE.mp4 AFTER.mp4 --protect scene/pose`. [Watch a cut become an anchored push without changing the ending](docs/launch-proof/README.md). Each render writes a `.mp4.record/` directory next to the MP4; keep them together. The audit checks the encoded streams and compares **selected** delivered frames with pre-encode pictures. It doesn’t decide whether the film is clear or the narration sounds right.

## How it works

1. **Author.** No brief, agency or editor is required. The starter’s `film.mjs` loads the shot plan; a custom film can export its own timeline. Every scene starts with a local `.html` picture. An optional external motion module can animate its elements. Standalone JS scene entries are not supported.
2. **Resolve and draw.** The [timeline](src/timeline.js) converts durations, trims, and overlaps into exact frames. FFmpeg prepares the needed footage; Chromium draws each frame using the scene’s HTML, CSS, SVG, or canvas. Both stills and the export use the same drawing code.
3. **Encode and check.** FFmpeg mixes the explicitly placed audio and encodes H.264/AAC. Review the rough cut for story and pacing; audit the master for delivery. `--from` and `--to` render a range; `--to` is exclusive.

## Go further

- [Authoring contract](docs/authoring.md): HTML pictures, the three clocks, exact footage frames, and audio.
- [Voices and emotional speech](docs/voice.md): ElevenLabs `eleven_v3` default narration with emotional audio tags, curated voice cast, built-in word timestamps, and Kokoro offline fallback.
- [Music beds](docs/music.md): 48 instrumental tracks in 24 styles (including warm editorial, nocturnal, chamber, and modern tech beds) with energy, visual-fit, and bar metadata.
- [Sound effects](docs/sound.md): 111 mastered 48 kHz lossless FLACs (59 ElevenLabs v3 + 52 verified CC0 1.0) in one `sfx/manifest.json` hashmap, plus `nanoframes sfx` search and fetch.
- [iOS system UI kit](docs/ios-kit.md): Zero-VM Liquid Glass iOS system screens (`kits/ios/`, native `.figcraft` kit), local macOS Apple-icon extractor, and `nanoframes storyboard` (powered by pinned FigCraft CLI `0.19.0`).
- [macOS system UI kit](docs/macos-kit.md): Zero-VM Liquid Glass macOS desktop, menu bar + dropdowns, frosted Dock, native windows, notifications, Terminal (`kits/macos/`, native `.figcraft` kit), and local macOS icon extractor.
- Seekable motion helpers (`kits/motion.js`): closed-form `spring`, 4K `cameraTransform` push-in/pan, curved `pointerArc`, `tapPulse`, and `maskReveal`.
- [CLI recipes](docs/workflow.md): measure a reference, sync a cutaway to speech, inspect a rough, or compare two cuts. Customer intake, direction, storyboards and revision guidance live in the separate `nano-video-agency` repo.
- `npm test` exercises real footage, seek order, fractional frame rate, and audio placement. `node cli.mjs --help` lists the commands.

Use trusted film modules: `film.mjs` executes with your Node permissions. No account or model is required. Rendering is local and single-worker. Scenes must draw the same picture regardless of seek order; fonts and browsers can differ across machines. Prepared footage is cached under the film’s `.nanoframes/`; remove it to reclaim space.
