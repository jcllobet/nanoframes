# Change the move, keep the ending

[Before: cut to the detail](before.mp4) · [After: push into the detail](hero.mp4) · [After, decoded at 390 px wide](phone.png)

Both 3.5-second films use the same local [picture](board.png): a 2× Chromium capture of `boards` output for the [two-shot example](../worked-edit/before/film.mjs). The `pair/counted` frame is 62 in that film. We do not redraw the number or generate another board for the close-up. In [board.html](board.html), the image scales about a point inside the mint `4`. The surrounding crop changes; that point does not. The [revision](after.mjs) adds only a transform track. It lands on the same CSS pose as [the original](before.mjs).

## Protect one pose

From the repository root, render both versions in the same environment. `--witness` saves the lossless **full composition** at the named pose, including overlapping scenes. A protected comparison resolves the name independently in each recorded edit, even if its film frame changed.

```sh
JOB=$(mktemp -d)
node cli.mjs render docs/launch-proof/before.mjs --witness board/detail --out "$JOB/before.mp4"
node cli.mjs render docs/launch-proof/after.mjs --witness board/detail --out "$JOB/after.mp4"
node cli.mjs compare "$JOB/before.mp4" "$JOB/after.mp4" --protect board/detail --out "$JOB/review"
```

Exit zero means identical lossless pictures. `changed` means unequal pixels, not a perceptual threshold. `unchecked` means the comparison could not be made: for example, a pose was renamed, the cut excludes it, its witness is missing, or the render scales differ. Neither counts as a pass. Keep each production MP4 and its render record together. The checked-in movies are viewing copies; regenerate the pair above to obtain records. Plain `compare` still compares decoded scene samples. `audit` still checks delivery. A protected endpoint does not say anything about intervening motion, sound, or customer approval.

## What to look for

- Watch the `4` in `4A` during the push, then watch the crop: locating the subject is not enough if you crop away the context the viewer needs. Seek wide → halfway → landed and back again. In this 960×540 shot the anchor is at approximately (507, 240).
- Check the delivered file, not an enlarged browser screenshot. `phone.png` was taken at 2 s from `hero.mp4` and scaled to 390 px wide: `ffmpeg -ss 2 -i hero.mp4 -frames:v 1 -vf 'scale=390:-2:flags=lanczos' phone.png`. At that size `4A`, `pair/counted` and `FRAME 62` carry the message. The tiny text on the board is context, not copy the viewer must read. For a real launch, play the MP4 at its intended size and speed before approving the hold.
