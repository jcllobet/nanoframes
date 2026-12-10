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

## Edit existing footage

The included movies are ordinary media files. For example, take two seconds from the middle of the scored film, keeping its sound, then inspect a frame a quarter-second into the cut.

```sh
ffmpeg -v error -ss 1 -i examples/beats.mp4 -t 2 -c:v libx264 -c:a aac cut.mp4
ffmpeg -v error -ss 0.25 -i cut.mp4 -frames:v 1 cut-frame.png
```

The host agent manages its shell, memory, and execution limits. If you already use Freehand, try `freehand -p "Read AGENTS.md and make me a video about interference."` [Paper](https://arxiv.org/abs/2612.02442) · [Freehand source](https://github.com/microsoft/FreeHand)
