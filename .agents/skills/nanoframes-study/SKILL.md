---
name: nanoframes-study
description: Study a supplied reference video for Nanoframes. Use for breaking down a local MP4 or direct media URL into timestamped evidence, beats and edit style. Not for rendering a project or automatically copying a reference's style.
---

# Study a reference film

Run the [Nanoframes CLI](../../../cli.mjs) as `node /path/to/nanoframes/cli.mjs` in place of `nanoframes` below. Work from the trusted film project or pass `--dir PROJECT` to each command.

1. `nanoframes study INPUT --id short-name` acquires a local file or a direct HTTP(S) MP4, hashes it and measures it with FFmpeg. No wallet, platform login or publishing. If acquisition fails, request a file or direct media URL. Record the uninspected picture and audio in the direction notes. Do not infer the contents of a publisher page. Keep source copies and extracted audio private.
2. Open `references/short-name/sheet.jpg` and any following pages. The overview samples once per second. Make dense strips for the opening, ending, candidate cuts, near misses, and changes in text. E.g. `nanoframes teardown sheet --id short-name --from 0 --to 2 --fps 4`. For one full frame use `teardown frame --at 1.25 --grid`. Use measured source times, not the order of filenames. `teardown.json` records ranges if the FFmpeg build lacks drawtext. Never describe a frame you did not open.
3. Measurements do not label the narrative or distinguish speech from music. If supplied, import source word timings with `teardown words --file WORDS.json`. Otherwise record the limits. Validate candidate cuts on strips; animation can look like a cut and a dissolve may score low.
4. Draft `beats.json` following [the beat contract](references/beats.md) and `look.json` following [the style contract](references/style.md). Describe only observed features. Separate beat boundaries from cuts. Record unavailable evidence in `unseen`.
5. Run `nanoframes teardown write --id short-name --reference beats.json --style look.json`, then `nanoframes teardown check --id short-name`. On a schema failure, fix the specified field and rerun. Keep the validated `references/short-name/reference.json` and `style.json`; remove your intermediate drafts after validation.
6. Return one or more transferable moves with a source timestamp and an observable check for the new film. When the user selects a move, record the decision in the new film's `brand.md` or `script.md`. The two reference JSON files remain evidence, never renderer configuration.
