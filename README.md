# Nanoframes

Give [the prompt](AGENTS.md) and your brief to a coding agent with a shell. It can cut footage, draw graphics, synthesize sound, or write a tool for the shot. The deliverables are the editable source and a playable film. The prompt works on its own.

For example, try “Push into the mint 4 on this board over 1.5 seconds, then hold. Give me a 3.5-second MP4 with sound.” This version uses one FFmpeg command:

```sh
sh example/push.sh docs/launch-proof/board.png example/assets/beat.wav /tmp/push.mp4
```

## When you want a timeline

The optional local renderer composites HTML and footage at integer frames and mixes audio. Install Node 22+, Chrome, FFmpeg with libx264, and ffprobe. From this checkout:

```sh
npm ci
node cli.mjs init /tmp/my-film
node cli.mjs render /tmp/my-film/film.mjs --out /tmp/film.mp4
```

Edit the timing in `film.mjs` and the picture in `title.html`. CSS gets the scene-local frame as `--frame`. For a footage-only shot, import a clip directly:

```js
{ id: 'push', duration: 84, footage: { src: 'push.mp4' } }
```

For that clip's soundtrack, add `{ src: 'push.mp4', scene: 'push', duration: 84 }` to the timeline's `audio` array. Use the same frame rate as the source to retain its timing frame for frame.

[Watch the example film](film.mp4) · [Read its timeline](example/film.mjs) · [Authoring](docs/authoring.md) · [CLI recipes](docs/workflow.md)

## Tools on hand

[Voice and captions](docs/voice.md) · [Music](docs/music.md) · [Sound effects](docs/sound.md) · [iOS](docs/ios-kit.md) and [macOS](docs/macos-kit.md) graphics · [Storyboards and motion](docs/html-scenes.md) · [Compare two cuts](docs/worked-edit/README.md)

`node cli.mjs` prints the prompt. `node cli.mjs help all` lists the tools. Film modules execute trusted local JavaScript.

## Working on the renderer

Run `npm test` for the Chromium and FFmpeg integration check. For capture, mixing, or timing changes, render [the example](example/film.mjs), inspect frame 231, and verify both streams with `ffprobe -v error -show_streams`. Exercise starter changes in a temporary directory with `init`, `rough`, `review`, `render`, and `audit`. Keep private films, media caches, intermediate frames, and vendor bundles out of commits.
