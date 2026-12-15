<h1 align="center">Nanoframes</h1>

<p align="center">
  <strong>Turn your last commit into a product video.</strong><br>
  Your coding agent renders the MP4 locally. You keep the editable project.
</p>

<p align="center">
  <a href="#quickstart">Quickstart</a> ·
  <a href="#examples">Examples</a> ·
  <a href="docs/launches.md">485 launch films</a> ·
  <a href="LICENSE">MIT</a>
</p>

<p align="center">
  <a href="https://github.com/jcllobet/nanoframes/raw/refs/heads/main/examples/hindsight.mp4">
    <img src="docs/hindsight-demo.gif" alt="Hindsight demo showing the three lines that keep a parser from dropping the last line of a file">
  </a>
</p>

<p align="center">
  <strong>Hindsight · 2 screenshots → 21s demo</strong><br>
  <a href="https://github.com/jcllobet/nanoframes/raw/refs/heads/main/examples/hindsight.mp4">Download MP4 with sound</a> ·
  <a href="examples/hindsight/">See the source</a>
</p>

## Quickstart

Nanoframes gives your agent [editing instructions](AGENTS.md), a local renderer, and a library of scenes, music, and sound effects.

### With a coding agent

Open your product repo in Codex, Claude Code, or another coding agent with shell access. Paste this prompt.

```text
Clone jcllobet/nanoframes from GitHub
next to my repo with --depth 1.
In nanoframes, read AGENTS.md and run
npm ci --prefix browser.

Make a 20-second demo of the latest
user-visible change in my repo.
Use real screenshots or footage to show
the problem, the action, and the result.
Add captions so it works on mute.
Give me the MP4 and editable project.
```

For a second cut, try **“Open on the result. Make an eight-second GIF that loops in my README.”**

### Render the example yourself

The Hindsight demo needs Bash, Node.js 22+ with npm, Chrome, and FFmpeg with libx264 and ffprobe. For Chromium, set `CHROME_PATH` to its executable. The narration and music are included. No agent or API key required.

```sh
git clone --depth 1 https://github.com/jcllobet/nanoframes.git
cd nanoframes
npm ci --prefix browser
work=$(./workspace hindsight-demo)
./render -a examples/hindsight/hindsight.flac 24 "$work/demo.mp4" \
  node browser/frames.mjs examples/hindsight/index.html 1280x720 0:509
```

Open `~/Movies/Nanoframes/hindsight-demo/demo.mp4`. You should see 21 seconds of captioned video at 1280×720.

## Examples

You can also start with a recording or a question. Open Nanoframes in your agent, point it at the material, and tell it what the viewer should understand.

| Ask your agent | See how it works |
| --- | --- |
| “Show me why I shouldn't delete these three lines.” | [Follow a diff back to the conversation behind it](examples/README.md#product-capture) |
| “Did the moon ever cover the whole sun?” | [Gather twelve stills into a grid, then reveal the missing moment](examples/README.md#many-to-one) |
| “Prove this clip lasts four seconds.” | [Animate real terminal output](examples/README.md#explainers) |
| “Why does this label go blurry when I zoom in?” | [Compare two captures with a wipe](examples/update.html) |

## Find the material

For product demos, look for screenshots or recordings that match the revision. If a login blocks capture, use the real component with sample data and label the reconstruction.

For sound, browse the [111 effects and 48 music tracks](sound/README.md#effects-and-music) in the checkout.

For inspiration, [search 485 launch films](docs/launches.md) by what happens on screen. The catalog and [time-coded notes](examples/observations.json) work offline with Node.js 22.18+. The videos are hosted separately.

```sh
node launch.mjs search "code diff"
node launch.mjs study decision code
node launch.mjs recipe product-demo/linear-31e1ee33
```

[Study Claude Code’s Agent View](examples/claude-code/README.md) to see how a lasso pulls scattered terminals into one window. The guide is public. The editable reconstruction stays local.

## Local projects

Nanoframes keeps scenes, media, and exports together outside your repo. From the Nanoframes directory, create or reopen a project by name.

```sh
work=$(./workspace road-survey)
```

`$work` now points to `~/Movies/Nanoframes/road-survey/`. Run `./workspace --root` to find your library. From another repo, call the helper by its full path with the same project name.

<details>
<summary>Change the library or set a default project</summary>

Set `NANOFRAMES_HOME` to an absolute directory in your shell profile. Existing files stay where they are.

For bare output names, `render` and `sheet` use the directory from `./workspace`. Set `NANOFRAMES_PROJECT=road-survey` to select a project. Otherwise the helper uses the current library project or derives a name from the Git root and a checksum of its path. Outside Git it uses the working directory. Two checkouts with the same name get separate defaults.

A slash makes an output path explicit, including `./film.mp4`. For a bare input name, `sheet` checks the workspace before the current directory. It saves sheets beside films already in the library and puts sheets for other inputs in the workspace.

</details>

## Try one frame

After [installing the browser dependency](#render-the-example-yourself), check a close-up before rendering the whole video.

```sh
work=$(./workspace hindsight-demo)
node browser/frames.mjs examples/hindsight/index.html 1280x720@2 288 > "$work/still.png"
```

This captures the highlighted fix at 12 seconds. `@2` doubles each pixel dimension without changing the layout. The browser sets the CSS property `--frame` and waits for `window.draw(frame)` when present.

## Animate text and comparisons

The [motion catalog](kits/catalog.json) keeps the 104 selections from the CleanTake review of 448 Hyperframes 0.9.23 items, in 12 categories. The original descriptions and preview notes describe Hyperframes, not the native adaptations. [Search offline](kits/catalog.mjs) with Node 22.18+. Only results with `data-nf` run in Nanoframes. Other results are references for designing your own shot, not install commands.

```sh
node kits/catalog.mjs zoom
node kits/catalog.mjs --native
```

[Text and comparison](examples/motion.html) shows word rise, typing and a wipe. [Product motion](examples/product-motion.html) shows focus blur, a cursor, anchored zoom, count-up and a camera push. These eight [Hyperframes](https://github.com/heygen-com/hyperframes/tree/12906e0bfba41b72d9aad83d6a98c0c8943e5682/registry) adaptations need no GSAP or network access.

```sh
work=$(./workspace motion-demo)
./render 30 "$work/motion.mp4" node browser/frames.mjs examples/motion.html 1280x720 0:150
./render 30 "$work/product.mp4" node browser/frames.mjs examples/product-motion.html 1280x720 0:120
```

In your HTML, put `data-nf="per-word-rise"` or `data-nf="typed-prompt"` on a plain text element. For `data-nf="before-after-wipe"`, give the container a size and two aligned children, before then after. Mount once on their parent and seek in seconds, including when you jump back to an earlier frame:

```js
import { mountMotion } from './kits/hyperframes.js';
const seek = mountMotion(document.querySelector('main'), 5);
window.draw = frame => seek(frame / 30);
```

Keep [hyperframes.js](kits/hyperframes.js), [motion.js](kits/motion.js) and the [Hyperframes license](kits/HYPERFRAMES-LICENSE) together when copying the kit.

## Export and inspect

`render` accepts PNG, JPEG, or binary PPM frames from any command. In the [demo](#render-the-example-yourself), `0:509` draws frames 0 through 508. `-a` trims or pads the soundtrack to match. The destination changes only on success.

```sh
work=$(./workspace hindsight-demo)
./sheet "$work/demo.mp4"
```

Open `demo.sheet.png` beside the video to check 12 frames at a glance. The command also reports duration, frame count, and loudness.

[Sound and voice](sound/README.md) · [UI and motion kits](kits/) · [Python example](examples/eclipse.py) · [Video teardown](.agents/skills/video-teardown/SKILL.md) · [Blind comparison](benchmark/README.md)
