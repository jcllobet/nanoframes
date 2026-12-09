# Framework CLI recipes

Use any command independently. Film modules execute trusted local code. Run `node cli.mjs help COMMAND` for its options.

## Start a runnable film

From the Nanoframes repository:

```sh
nf() { node "$NF/cli.mjs" "$@"; }
NF="$PWD"
nf init /tmp/my-film
cd /tmp/my-film
```

`init` creates a new directory containing `film.mjs` and `title.html`. The optional `--brief`, `--script` and `--brand` flags copy the supplied files alongside them.

## Check and sample an edit

From the starter directory:

```sh
nf check film.mjs --json
nf inspect film.mjs > before.json
nf sample film.mjs --frames title,title:6,title:12 --out out/fade
nf rough film.mjs --from title --to title:18 --out out/opening.mp4
```

After changing the duration in `film.mjs`, `nf inspect film.mjs --against before.json` shows which placements moved. For a sound edit, play the affected range with its mix. For a change to a picture, inspect that frame or crop a decoded frame with FFmpeg:

```sh
ffmpeg -v error -i out/opening.mp4 -vf "select=eq(n\,12),crop=240:120:120:72" -frames:v 1 out/detail.png
```

`still`, `sample`, `boards`, `rough`, and `render` accept `--timeout SECONDS`. The default is 30 seconds for stage navigation, setup, and each draw. Zero disables these deadlines. A full export can run as long as needed. The export prints its frame count and elapsed time.

- `check` exits nonzero on diagnostics. Its JSON contains `ok`, `film`, and `diagnostics` with `path`, `code`, and `message`. It checks reserved film, scene, footage and audio keys, compiles placements, loads configured speech cues, and checks declared asset paths. Scene `props` remain open. It does not run scene code, discover assets referenced dynamically by JS/CSS, or verify media decodes. Every command that compiles a film rejects unknown reserved keys. Only `check` preflights all declared scene assets; `boards` still skips motion modules.
- `inspect --against` compares a saved **resolved plan** with the current one, without drawing. Changed start/duration, placement of audio, scene order and props are visible. Unchanged paths do not prove that source, media, voice or pixels are unchanged. For edited pixels use `sample`, then compare recorded exports when needed.
- Selectors are absolute frame numbers, scene IDs or `scene/pose`. An optional `:signedOffset` counts from the scene's resolved start. Offsets may cross scene boundaries but not film bounds. Only exclusive range ends may equal the film length. These work in `inspect --frame`, `still`, `sample`, and rough/master ranges and witnesses.
- `sample` takes 1–48 selectors in request order, uses one Chromium session, and refuses to overwrite its output directory. `index.json` lists each requested film frame, its PNG, and the active scene IDs with local and source frames. `sheet.png` and `sheet.html` label those pictures. Repeated frames share a PNG. Out-of-order sampling requires seekable scene code just like the scrubber.
- Scene hosts retain paint order. Each module mounts on first visibility; picture preparation only needs scene modules and source footage for the requested frames. Active overlapping scenes still render together. An inactive broken scene body does not block the shot. The film entry, plan, shared CSS and configured speech alignment still need to be valid. A successful excerpt is not a full-film check.

## Optional: study a reference

```sh
nf study /path/to/reference.mp4 --id editorial
nf teardown sheet --id editorial --from 0 --to 2 --fps 4
nf teardown frame --id editorial --at 1 --grid
```

A direct HTTP(S) **MP4** also works. The downloader limits the transfer to 512 MiB and two minutes. It records the URL without its query string and the source hash; local study copies are ignored by Git. Publisher pages and private platform integrations are not downloaders. Ask for a local copy if a link fails. An existing ID is never replaced by `study`. Each reference is independent of the film and of other references.

`study` measures shots, audio and an overview; it does **not** guess the style. Use `teardown write` and `teardown check` to validate caller-supplied beat and style observations. Use FFmpeg built with `drawtext` and a bold font for burned-in time labels; `FFMPEG=/path/to/ffmpeg` selects the evidence tool binary. Without labels, `teardown.json` and the review report record each page's first sample and interval. No reference means no `references/` directory.

## Optional: produce or import speech

Nanoframes defaults to **ElevenLabs (`eleven_v3`)** for expressive narration with emotional audio tags (`[warmly]`, `[short pause]`, `[whispers]`, `[thoughtful]`) and built-in word timestamps—see [Voices and emotional speech](voice.md). When `ELEVENLABS_API_KEY` / `ELEVENLABS_BASE_URL` is unset (or with `--engine kokoro`), it falls back to free local Kokoro (`bash scripts/setup-kokoro.sh`, cached in `~/.cache/nanoframes/kokoro` or `~/.cache/kokoro`). Pass `--engine say` on macOS for system voices.

```sh
nf narrate --voices
nf narrate spoken-lines.txt --out media/narration/take-01.wav --voice sarah --words media/narration/take-01.words.json
nf speech media/narration/take-01.wav --dir . --words media/narration/take-01.words.json
```

Local transcription requires a separately installed `whisper-cli` (whisper.cpp) and compatible model. Nothing downloads automatically. Alternatively use `--words /path/to/aligned.json` instead of `--model`: e.g. `{"words":[{"word":"Four","start":0.1,"end":0.4}]}`. For filmed speech run `speech` on the original local video with its audio. `edit/speech.json` keeps one track per project-relative source path, with its hash, text, words, and normalization counts. Word times are **source seconds**, not scene frames. Verify recognition and timing by listening; neither ASR nor import verifies the approved script was spoken.

Add the sound to the `audio` array in `film.mjs`, e.g. `{src:"media/narration/take-01.wav", scene:"title", duration:48}` for a 48-frame take. Set duration from the actual take. A palette edit needs no re-recording. A new take needs a new alignment.

### Keep captions and cutaways on the spoken word

After placing the voice, run `nf inspect film.mjs --words`. It prints the retained words in playback order: `word` is the zero-based output index, `sourceWord` is the original index within `src`, and `start`/`end` are output frames. It works before you author cues and even if an existing cue needs repair. Only explicitly mixed, non-muted aligned audio contributes words. Words whose midpoint lies outside a retained clip are dropped; retained intervals are clipped to that placement. Reusing a clip creates another placement of its words.

To show sentence/phrase captions grouped by punctuation, pauses, and line length, add `edit/speech-cues.json` with `{"captions":true}` (or `"captions":"word"` for single-word captions). To also show an image during a phrase:

```json
{
  "captions": true,
  "cutaways": [{
    "src": "media/checklist.png",
    "from": {"src":"media/narration/take-01.wav", "word":1, "text":"checklist"},
    "to":   {"src":"media/narration/take-01.wav", "word":2, "text":"ready"}
  }]
}
```

This image appears at the start of “checklist” and disappears at the start of “ready”. Use `"end"` for a cutaway that holds to the end of the film. Without `src` in an anchor, `word` counts across the **finished edit**. With `src`, it counts within the **original recording**, so cutting an earlier word does not renumber the cue. A source word used twice is ambiguous: choose its output index instead. Optional `text` guards against selecting the wrong word (case and surrounding punctuation are ignored). A missing word, a mismatch or a replaced recording with stale alignment stops the render. Correct the cue or re-align the audio; the renderer never searches for a guessed replacement.

Style `.nf-caption` and `.nf-cutaway` in `page/styles.css`. The same overlay is used in preview, stills and exports. This feature does not choose shots, generate footage or duck music. No cue file means no speech overlay and no change to the render path for existing films.

## Rough cut, evidence and master

```sh
nf still film.mjs --frame 12 --out out/style-frame.png
nf rough film.mjs --out out/rough-v1.mp4
nf review out/rough-v1.mp4 --film film.mjs
nf render film.mjs --out out/master-v1.mp4
nf audit out/master-v1.mp4
nf compare out/rough-v1.mp4 out/rough-v2.mp4
```

`rough` captures the same CSS viewport and timeline at half pixel density (padded to even encoded dimensions). Both MP4s include the complete audio mix. `review` and `audit` **decode the exported MP4**. Each run creates a new evidence folder beside it or under `--out DIR`, with a SHA-256 report, contact sheets, audio measurements, and decoded boundary PNGs. `report.json` identifies the artifact by name and SHA-256. A consumer can attach customer notes to this identity. The framework does not write customer feedback or grant approval.

Each `render` or `rough` writes `<cut>.mp4.record/render.json` and lossless sample PNGs beside the cut. The record contains the resolved timeline, exported frame range, scale, export hash and sample hashes. Samples include the first, middle and last frame of each interval between scene boundaries (including overlaps). Add `--witness 6,231` for specific absolute film frames inside the render range. Identical PNGs are stored once per cut. Keep the whole record directory with the versioned MP4; it contains film props and actual frames, not public metadata. Use versioned names to keep separate revisions.

`audit` compares the MP4 with its record without executing the film module. It checks the export hash, streams, size, duration, frame count and sampled picture fidelity. A structural-only audit of older exports still works with `--film film.mjs`. With a record, `--film` also checks that the current resolved plan matches the snapshot. To check a separately delivered MP4 against a known record, pass `--record path/to/master.mp4.record/render.json`. A mismatch exits nonzero. In the report, `expected` links to the original PNG, `actual` to the decoded PNG, and `difference` to a difference image on mismatch. RGB thumbnails (160×96) pass when mean absolute error is ≤3/255 overall and ≤12/255 in every 16×16 tile. This is a compression-tolerant spot check, not pixel equality, proof of creative intent, or validation of unsampled frames.

`compare` requires both MP4s and their matching records. It reports added/removed scenes, changed start/duration/props, scene order and audio placements. For retained scene IDs it compares the first, middle and last shared local frame in the actual exports, not the same absolute timestamp. An overlapping layer contributes to the picture too. Different rates, render scales or canvas sizes are reported rather than implicitly aligned. Unchanged samples do not prove the whole scene or soundtrack is unchanged. Open `report.json` and the paired frame files to review discrepancies. No upload is performed.

## Origin

Reference study and export review share the measurement functions under `workflow/media/`. No wallet or external model service is used.
