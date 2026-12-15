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

Nanoframes has two separate catalogs. Both searches work offline with Node.js 22.18+.

| Catalog | What to use it for | Search |
| --- | --- | --- |
| [Launch videos](examples/launches.json) | Study the pacing, story and composition of 485 films. | `node launch.mjs search "code diff"` |
| [Components](kits/components.json) | Find a technique for a shot among 104 selections. Use `--native` for the eight that run directly. | `node kits/component-catalog.mjs --native zoom` |

The [launch video guide](docs/launches.md) covers [time-coded notes](examples/observations.json) and downloads. The videos are hosted separately. The [component kit](#animate-text-and-comparisons) needs no video downloads.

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

The [component catalog](kits/components.json) covers 12 categories. [Search](kits/component-catalog.mjs) for a shot by name or purpose. Results with `data-nf` describe the native behavior. Reference-only results are design ideas, not install commands. The source links and original preview notes document the review of 448 Hyperframes items.

```sh
node kits/component-catalog.mjs zoom
node kits/component-catalog.mjs --native
```

[Text and comparison](examples/motion.html) shows word rise, typing and a wipe. [Product motion](examples/product-motion.html) shows focus blur, a cursor, anchored zoom, count-up and a camera push. Both run with just the Nanoframes kit. No external runtime, catalog or network access is needed to render.

```sh
work=$(./workspace motion-demo)
./render 30 "$work/motion.mp4" node browser/frames.mjs examples/motion.html 1280x720 0:150
./render 30 "$work/product.mp4" node browser/frames.mjs examples/product-motion.html 1280x720 0:120
```

In your HTML, put `data-nf="per-word-rise"` or `data-nf="typed-prompt"` on a plain text element. For `data-nf="before-after-wipe"`, give the container a size and two aligned children, before then after. Mount once and let the frame producer call `window.draw(frame)`:

```js
import { mountComponents } from './kits/components.js';
window.draw = mountComponents(document, { fps: 30, frames: 150 });
```

Use the same frame rate as `render`. For a multi-shot film, pass the frame relative to the start of the shot. Use `data-nf-start="30" data-nf-end="90"` to run a component on frames 30 through 89. Outside that interval it holds its first or last state. A one-frame interval shows the completed state.

Copy [components.js](kits/components.js), [motion.js](kits/motion.js) and the [source license](kits/HYPERFRAMES-LICENSE) together. Run `bash browser/test.sh` to verify frame capture and all native components.

## Export and inspect

`render` accepts PNG, JPEG, or binary PPM frames from any command. In the [demo](#render-the-example-yourself), `0:509` draws frames 0 through 508. `-a` trims or pads the soundtrack to match. The destination changes only on success.

```sh
work=$(./workspace hindsight-demo)
./sheet "$work/demo.mp4"
```

Open `demo.sheet.png` beside the video to check 12 frames at a glance. The command also reports duration, frame count, and loudness.

[Sound and voice](sound/README.md) · [UI and motion kits](kits/) · [Python example](examples/eclipse.py) · [Video teardown](.agents/skills/video-teardown/SKILL.md) · [Blind comparison](benchmark/README.md)
