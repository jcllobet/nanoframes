# Nanoframes

Open this folder in a coding agent and ask for a film. Give it a product repo, a question or footage to edit. [The prompt](AGENTS.md) leaves the tools and the cut up to the agent.

**Try:** “Show me why I shouldn't delete these three lines.”

**Replication example: [Claude Code’s Agent View](examples/claude-code/README.md).** See how a cowboy hat, a lasso and six sound layers bring scattered terminals into one view. The study is public; the editable reconstruction stays local. [Try the same edit](examples/README.md#many-to-one) with different material.

## Local projects

Keep a film and its editable files together, outside the repositories you work on. From the Nanoframes checkout:

```sh
work=$(./workspace road-survey)
```

This creates `~/Movies/Nanoframes/road-survey/` or reopens it. Use `"$work"` for scenes, media, scripts, captions, previews and exports. When working from another repo, call the helper by its full path. The same project name opens the same folder from any repo. Run `./workspace --root` to find the library.

Set `NANOFRAMES_HOME` to an absolute directory in your shell profile to change the library for all repos. This selects a location, not a migration or a sync service.

`render` and `sheet` put bare output filenames in the folder printed by `./workspace` without arguments. Set `NANOFRAMES_PROJECT=road-survey` in your environment to select that project. Otherwise the helper uses the current library project, or the calling repo’s name and a checksum of its path. Outside Git it uses the working directory. Two checkouts with the same name get separate defaults.

An output path with a slash is explicit, including `./film.mp4`. For a bare input name, `sheet` checks the workspace before the current directory. It saves sheets beside films already in the library and puts sheets for other inputs in the workspace. Frame generators write to stdout, so redirect stills into your project.

## Find the material

Check the product README, docs and landing page for captures that match the revision. No login? Try an existing demo or mount the relevant component with sample data. [How Hindsight uses real screenshots](examples/README.md#product-capture).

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
work=$(./workspace terminal-demo)
node browser/frames.mjs examples/terminal.html 960x540@2 180 > "$work/still.png"
```

`@2` doubles each pixel dimension without changing layout. Check a recording's actual resolution before cropping it.

## Export and inspect

`render` pipes PNG, JPEG or binary PPM frames from any command into FFmpeg. Use Bash, FFmpeg with libx264 and ffprobe. `-a` trims or pads sound to the picture. The destination changes only on success.

```sh
work=$(./workspace terminal-demo)
./render -a examples/terminal/narration.flac 24 "$work/film.mp4" node browser/frames.mjs examples/terminal.html 960x540 0:255
./sheet "$work/film.mp4"
```

`0:255` draws frames 0 through 254. `sheet` samples the export and reports timing and loudness. If something looks wrong, compare that moment with a single rendered frame.

[Sound and voice](sound/README.md) · [Optional kits](kits/) · [Python example](examples/eclipse.py) · [Blind comparison](benchmark/README.md)
