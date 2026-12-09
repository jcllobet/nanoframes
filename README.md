# Nanoframes

Open this directory in a coding agent and ask for a video. A brief, a clip, or “make me something” is enough to start. With an open request, the agent picks a premise from what’s here or creates one from scratch. [Agent prompt](AGENTS.md)

Try “Make the eclipse last eight seconds. Hold totality for one second, add a soft chime as the sun reappears, and save it as `film.mp4`.”

The [sound notes](sound/README.md) include a local glass tap, sources for recorded effects, and a recipe for making and placing an original chime.

## Render the example

From the checkout, run this with Bash, Python 3, and FFmpeg with libx264 on your path:

```sh
./render 24 eclipse.mp4 python3 examples/eclipse.py
```

[Watch the five-second film](examples/eclipse.mp4) · [Edit its source](examples/eclipse.py)

## Bring your own frames

`render [-a soundtrack] FPS OUTPUT.mp4 COMMAND [ARG ...]` runs your frame producer and streams its stdout straight into one encoder. Emit a sequence of complete PNG, JPEG, or binary PPM images of the same format and dimensions. Frame order is playback order. FPS may be a fraction such as `30000/1001`.

The output is H.264. With `-a`, the helper uses ffprobe to measure the finished picture, then pads or trims the audio to match and copies the encoded video into the MP4. The destination is replaced only after a successful export. For a footage edit, the agent can work directly with the source in any editor.

[Earlier renderer, examples, and media library](https://github.com/jcllobet/nanoframes/tree/4514514)
