# Worked edit: shorten the opening, keep the A still

[Watch both at once](comparison.mp4) · [Before: 4 seconds](before.mp4) · [After: 3.5 seconds](after.mp4) · [After boards](after-boards.png) · [Exact source changes](edit.patch)

Both films are intentionally silent. The stacked comparison starts them together. It holds the last frame of the shorter revision for the final half-second; neither individual film is slowed or padded.

## The requested change

Keep the transformation from `AAAA` to `4A`. Bring the second shot in half a second earlier. Let the `4` appear without making the viewer chase the `A`. Keep the original explanation and final picture.

| Decision | Edit | Cheapest useful check |
| --- | --- | --- |
| When to cut | In `edit/shot-plan.json`, shorten `run` from 48 frames to 36. Leave `pair` relative to `run` and keep its pose frames at 0, 14 and 28. | `inspect` film frame 36: `pair` is at local frame 0. The new cut is at 1.50 s, not 2.00 s. |
| Where to look | In `page/styles.css`, give the symbol row one character of room to its left in **both** scenes. Place the count in that space with `right:100%`. The shared font and color rules remain unchanged. | Open the board strip. The first `A` of the run and the remaining `A` share a left edge; all four input letters and the final `4A` fit. |
| What moves | In `scenes/pair.html`, make the `A` an ordinary span. Remove the symbol transform track from `scenes/pair-motion.js`. Keep the count wipe and the explanation's focus/fade. | Play the cut at normal speed. Check a middle frame, not just the endpoints. Seek backward and confirm it draws the same picture. |

## Reproduce the edit

Run from the framework checkout. The original two-shot project is preserved in [before/](before/film.mjs). The temporary directory keeps the original separate from the revision.

```sh
NF="$PWD/cli.mjs"
PATCH="$PWD/docs/worked-edit/edit.patch"
JOB=$(mktemp -d)
cp -R docs/worked-edit/before "$JOB/before"
cp -R "$JOB/before" "$JOB/after"
(cd "$JOB/after" && git apply "$PATCH")
node "$NF" render "$JOB/before/film.mjs" --out "$JOB/before.mp4"
node "$NF" inspect "$JOB/after/film.mjs" --frame 36
node "$NF" boards "$JOB/after/film.mjs" --out "$JOB/boards"
node "$NF" sample "$JOB/after/film.mjs" --frames pair/explained,pair:7,pair/symbol,pair/counted --out "$JOB/motion-samples"
node "$NF" render "$JOB/after/film.mjs" --out "$JOB/after.mp4"
```

## Quality check on the supplied cuts

- **Timing:** both exports are 960×540 at 24 fps. The before cut is 96 frames; the after cut is 84. Only the opening lost time. The second shot still has its full 48 frames.
- **Continuity:** in the decoded after MP4, the first visible column of mint ink in the tracked `A` stayed at x=150 px on film frames 35 through 50 inclusive: the frame before the cut, the cut, and every frame through the fully revealed count. In the before film the `A` began at x=76 px and landed at x=150 px. In the revised film the count was absent at local frame 0, partly visible at 7, and fully visible at 14. The source pictures at `pair/counted` and `pair/explained` were byte-identical across versions.
- **Seekability:** all four after boards matched the finished-motion PNGs at their named endpoints. Five distinct frames, including the partially revealed count, matched between forward and out-of-order captures. Each MP4 passed its delivery audit at nine sampled pictures.
- **Viewer decision:** watch the two cuts without pausing. Does the shorter opening still give you enough time to read `AAAA`? Is the revised `4` easier to notice? Pixel and timing checks cannot decide those questions.
