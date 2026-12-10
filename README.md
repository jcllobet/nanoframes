# Nanoframes

Open this directory in a coding agent and say “Read AGENTS.md and make me something.” You can also bring footage or ask for a specific edit. The agent chooses what to make, how to make it, and how to check the finished cut. [Agent prompt](AGENTS.md)

Try “Make the eclipse last eight seconds. Hold totality for one second and let me hear the sunlight return.” The checkout includes the [editable eclipse](examples/eclipse.py), its [five-second film](examples/eclipse.mp4), and [sound effects, music, and synthesis notes](sound/README.md).

## Export generated frames

If you can write images to stdout, you can make a film. This example needs Bash, FFmpeg with libx264, and Python 3.

```sh
./render 24 eclipse.mp4 python3 examples/eclipse.py
```

`render [-a soundtrack] FPS OUTPUT.mp4 COMMAND [ARG ...]` streams the producer into one video encode. Emit complete PNG, JPEG, or binary PPM images of the same format and dimensions. Frame order is playback order. FPS can be a fraction such as `30000/1001`. The optional soundtrack is padded or trimmed to the picture duration using ffprobe and FFmpeg. A successful export replaces the destination and reports its frame count and elapsed time.

## Draw a browser scene

An HTML file can draw any frame directly. The optional helper sets the CSS property `--frame` on the root and awaits `window.draw(frame)` if present. Drive motion from that absolute frame number so a still and the same frame in an export agree. This helper needs Node 22+ and installed Google Chrome. You can point `CHROME_PATH` to a Chromium executable.

```sh
npm ci --prefix browser
node browser/frames.mjs examples/beats.html 960x540 6 > still.png
```

Use `START:END` to stream frames up to the exclusive end. This four-second film pairs the moving amplitude curve with the two tones that produce it. [HTML source](examples/beats.html) · [Watch with sound](examples/beats.mp4)

```sh
ffmpeg -v error -f lavfi \
  -i 'aevalsrc=0.15*(sin(2*PI*220*t)+sin(2*PI*222*t)):s=48000:d=4' \
  -af 'afade=t=in:d=0.01,afade=t=out:st=3.99:d=0.01' tones.wav
./render -a tones.wav 24 beats.mp4 node browser/frames.mjs examples/beats.html 960x540 0:96
```

Append a scale, as in `960x540@2`, to film the same layout at twice the detail. A close-up cropped from those frames stays sharp. A page can import scripts and read data from files beside it, and a local file that fails to load stops the capture with its path.

## Borrow a move or a frame

`kits/motion.js` holds motion written as functions of time, so any frame can be drawn on its own: a damped spring, a camera path between keyframes, a curved pointer path, a tap ripple, a masked text reveal, and helpers that aim the camera at a measured element. `kits/effects.css` adds a wipe, an iris, a push and a focus pull driven by CSS variables. `kits/macos` and `kits/ios` draw familiar window, terminal, phone and system chrome as HTML strings.

The update example uses a terminal window, a camera move and a before-and-after wipe to show one change in twenty seconds. Its before and after are real captures of [one small label](examples/update/detail.html) at each scale. The scenes and captions follow the timing of the recorded narration, an ElevenLabs v3 voice. [HTML source](examples/update.html) · [Watch with sound](examples/update.mp4)

```sh
./render -a examples/update/narration.flac 24 update.mp4 node browser/frames.mjs examples/update.html 960x540@2 0:468
```

### Show a command and its result

[`kits/terminal.js`](kits/terminal.js) draws typed input and recorded output from a clock. It does not execute the displayed command. `codeLines` preserves literal source lines and their numbers; `cueAt` selects the active caption, source line or callout. Seek directly to any frame, including a frame before the command starts.

[Watch **Ask the file**](examples/terminal.mp4) · [Edit the example](examples/terminal.html). The same cue that says “Ninety-six frames” lights up the `nb_frames` output that proves it. From the repository root:

```sh
ffprobe -v error -select_streams v:0 -show_entries stream=width,height,nb_frames,r_frame_rate -of default=nw=1 examples/beats.mp4 > examples/terminal/probe.txt
./render -a examples/terminal/narration.flac 24 examples/terminal.mp4 node browser/frames.mjs examples/terminal.html 960x540 0:255
```

### Keep subtitles near the bottom

Link `kits/subtitles.css` and put `<p class="nf-subtitle"><span></span></p>` inside the positioned video stage. Set the span's `textContent` from the active cue; empty cues have no background. The last line stays 4% above the bottom as earlier lines wrap upward. Use `--nf-subtitle-bottom` to clear important UI, or `<strong>` for a spoken emphasis. The terminal example uses this kit.

### Record a real interaction

For a visible product change, choose whether the action, its result, or matched before and after takes explain it best. Prepare a Playwright page on an authorized preview with safe sample data. `kits/record-ui.js` works with the pinned Playwright in `browser/` (install its recorder once with `cd browser && npx playwright-core install ffmpeg`). It records the actual viewport, not a reconstruction:

```js
await recordUI(page, 'after.webm', async page => {
  await page.getByRole('button', { name: 'Apply' }).click();
  await page.getByText('Changes saved').waitFor();
  await page.waitForTimeout(1000);
});
```

Start from the same viewport and state on both revisions for a comparison. Never record private accounts or unrelated tabs.

## Look at the cut

`sheet [-w WORDS.txt] FILM [SHEET.png]` lays twelve evenly spaced frames, the first and last included, into one picture. It reports the film's size, frame rate, duration, loudness and true peak. Give it the narration text to get the speaking rate.

```sh
./sheet update.mp4
```

## Edit existing footage

The included movies are ordinary media files. For example, take two seconds from the middle of the scored film, keeping its sound, then inspect a frame a quarter-second into the cut.

```sh
ffmpeg -v error -ss 1 -i examples/beats.mp4 -t 2 -c:v libx264 -c:a aac cut.mp4
ffmpeg -v error -ss 0.25 -i cut.mp4 -frames:v 1 cut-frame.png
```

The host agent manages its shell, memory, and execution limits. If you already use Freehand, try `freehand -p "Read AGENTS.md and make me a video about interference."` [Paper](https://arxiv.org/abs/2612.02442) · [Freehand source](https://github.com/microsoft/FreeHand)
