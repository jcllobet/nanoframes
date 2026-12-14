# Study a launch film

Start with a question about the audience. If the viewer needs to understand two versions of the same code, search for both the subject and the technique. Compare a code diff with a split screen, for example.

```sh
node launch.mjs search 'code diff'
node launch.mjs search 'split screen' code
node launch.mjs study 'decision' code
node launch.mjs recipe product-demo/linear-31e1ee33
```

Search is offline, case insensitive and matches all terms. A result includes a unique slug, duration, title, publisher and tags. `recipe` gives the original link and a study prompt for that film. [Full catalog](../examples/launches.json).

## Search by creative problem

`study` searches the same metadata plus the [observation library](../examples/observations.json). Try `study 'audience'`, `study 'complexity'` or `study 'scale' 'phone'`. A recipe includes the corresponding study. These are literal searches, not semantic rankings.

Each of the 485 notes separates **what was visible** from **a technique to try**. Five frames per film were inspected: one second in, then near 18%, 45%, 72% and 94% of picture duration. `frames` lists the two sampling targets in seconds for the observation. They establish sequence, not a cut, its exact timing or everything in between. The studies do not claim a full viewing, listening pass or transcription. Check the original before drawing conclusions.

Two measurements help find other moments worth investigating. `changePeak` is the largest mean absolute luma change at 10 fps and 160 pixels wide; `rmsPeak` is the loudest 100 ms RMS audio window in dBFS, or `null` if there was no finite level. `at` is in seconds. Neither score measures quality. The peaks need not coincide with each other or the visual observation. A flash may outrank the most interesting movement.

Notes are keyed by slug and pinned to the MP4's SHA-256. To improve one, inspect the cited times, choose clearer evidence and update `frames`, `observation` and `principle`. If footage changes, remeasure and review it before changing the hash. The [public observations](https://videos.cleantake.dev/observations.json) match the local copy. Look up a film by its catalog `slug` and check that both `sha256` values match. No reference footage is bundled.

## Fetch only your shortlist

CleanTake hosts the [public catalog](https://videos.cleantake.dev/catalog.json) and all 485 MP4s. Use `https://videos.cleantake.dev/{path}/video.mp4` with a catalog entry's `path`, not its `slug`. No login or API key is required. The CLI downloads directly from CleanTake and verifies the file before saving it.

```sh
work=$(mktemp -d)
node launch.mjs fetch product-demo/linear-31e1ee33 "$work"
film="$work/31e1ee33.mp4"
study=.agents/skills/video-teardown/teardown.py
python3 "$study" "$film" "$work/study"
python3 "$study" "$film" "$work/opening" 0 3
```

The catalog CLI uses Node 22.18+ and curl. Downloads are verified against SHA-256 and never replace an existing file. The [video teardown](../.agents/skills/video-teardown/SKILL.md) uses Python 3.9+ (standard library only), FFmpeg and ffprobe. It works offline with any local film. Open the sheets and the original; don't treat detected cuts as a storyboard. Use an existing local transcription tool if needed. Report what you actually checked and which specific moments inspired your cut. Leave the reference footage, soundtrack and branding out of your film.

## Example: How does Linear make a tiny control legible?

In [Introducing Linear Diffs](https://videos.cleantake.dev/product-demo/linear/31e1ee33/video.mp4), look at the change in scale. To inspect the decision point, run `python3 "$study" "$film" "$work/detail" 25 28`.

- **0–6s:** the sidebar locates Reviews before the list fills the frame.
- **14–24s:** the Guide control leads into an explanation next to the code. The viewer can relate the explanation to the highlighted lines.
- **25.5–27.5s:** the view cuts in tight on Submit review. The purple button holds for about two seconds before the code returns. That close-up shows where to act, not proof that anything was sent.
- **32–44s:** text builds in the review field. The submission control returns beside the code. A short end line precedes the logo.

The [optional Python instruments](../.agents/skills/video-teardown/SKILL.md#investigate-a-moment) can isolate a region, compare a draft to a reference or plot a shared picture and sound timeline. For example, Linear's loudest 100 ms window starts at 26.9s and the largest sampled picture change is at 27.7s. That's a reason to inspect the button close-up, not evidence that the audio caused the cut.

Transfer the change in scale, not the UI. For a different workflow, establish where the viewer is, isolate the decision, then show its actual consequence. This is a visual study from timed samples, not a transcription or an assessment of the music. The default scene detector reported no cuts. Check the pictures even when the numbers suggest one continuous shot.

## Where the tags come from

The catalog preserves the o11 `launch-videos/library.json` fields at revision `40dabec`. `source` is the publisher's original link, not the download location. No reference MP4 belongs in this repository. [o11 license](../.agents/skills/video-teardown/LICENSE) covers the adapted code and instructions, not third-party footage.

Visual tags describe samples near 5%, 33% and 72% of each film. They help you shortlist candidates, not judge the whole edit. Additional tags describe brightness and frame-to-frame change measured at 3 samples per second on a 160×90 downscale. On a 0–255 scale, a light or dark palette means more than 60% of sampled frames averaged above 185 or below 85 respectively. High and low visual change mean the average absolute pixel change exceeded 22 or fell below 7. A moving camera can create as much change as a cut. Search by visible features such as `phone in hand`, `floating cards`, `picture-in-picture`, `type card` or `overhead shot`. An absent tag doesn't rule out a technique.
