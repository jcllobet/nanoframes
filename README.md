# Nanoframes

Open this folder in a coding agent and ask for a film. Give it a product repo, a question or footage to edit. [The prompt](AGENTS.md) leaves the tools and the cut up to the agent.

**Try:** “Show me why I shouldn't delete these three lines.”

| Film | What to look for | Editable source |
| --- | --- | --- |
| [Hindsight](examples/hindsight.mp4) | A change makes sense when you see the original request. | [Two repo screenshots](examples/hindsight/index.html) |
| [Intro Desk](examples/intro.mp4) | Who actually sends the introduction? | [Launch](examples/intro-desk/index.html) |
| [Maya changed jobs](examples/flag.mp4) | Reporting an old title doesn't immediately correct it. | [Product update](examples/intro-desk/flag.html) |
| [Ask the file](examples/terminal.mp4) | A command proves the clip's duration. | [Explanation](examples/terminal.html) |

## Find the material

Check the product README, docs and landing page for captures that match the revision. No login? Try an existing demo or mount the relevant component with sample data. [How these films were made](examples/README.md).

For a launch, [study a reference](docs/launches.md). Search 485 films by visual detail or [time-coded observation](examples/observations.json). The [teardown skill](.agents/skills/video-teardown/SKILL.md) offers creative questions and optional Python tools to compare frames, inspect movement and plot sound against picture. Use them on references or your own draft.

```sh
node launch.mjs search "code diff"
node launch.mjs study decision code
node launch.mjs recipe product-demo/linear-31e1ee33
```

## Try one frame

For HTML, use Node 22+ and Chrome (`CHROME_PATH` can point to Chromium). Install the browser dependency once. The helper sets `--frame` and awaits `window.draw(frame)` when present.

```sh
npm ci --prefix browser
node browser/frames.mjs examples/hindsight/index.html 1280x720@2 180 > still.png
```

`@2` doubles each pixel dimension without changing layout. Check a recording's actual resolution before cropping it.

## Export and inspect

`render` pipes PNG, JPEG or binary PPM frames from any command into FFmpeg. Use Bash, FFmpeg with libx264 and ffprobe. `-a` trims or pads sound to the picture. The destination changes only on success.

```sh
./render -a examples/hindsight/hindsight.flac 24 film.mp4 node browser/frames.mjs examples/hindsight/index.html 1280x720 0:509
./sheet film.mp4
```

`0:509` draws frames 0 through 508. `sheet` samples the export and reports timing and loudness. If something looks wrong, compare that moment with a single rendered frame.

[Sound and voice](sound/README.md) · [Optional kits](kits/) · [Python example](examples/eclipse.py) · [Blind comparison](benchmark/README.md)
