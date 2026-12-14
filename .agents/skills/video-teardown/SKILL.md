---
name: video-teardown
description: Study a launch film or reverse engineer a video into a close, editable copy. Use for shot-by-shot replication, 1:1 reconstruction, matching artwork, motion and sound, or comparing a rebuild to the original. Skip routine export validation.
compatibility: Python 3.9+, ffmpeg and ffprobe. The catalog CLI uses Node 22.18+ and curl.
license: MIT
---

# Study a reference film

**Reverse engineer a video into a close copy, match 1:1 or fix drift?** Follow [Replicate a reference](replicate.md). Skip the search for other films, not the search for missing artwork. An analysis-only request stops at the study.

**Making a new film?** Start with a creative question. How does the film explain a workflow without a voiceover? When does the viewer see the payoff? How does the camera keep a small detail legible?

These are instruments, not a workflow. Choose your own criteria. Inspect the source, combine functions or write your own analysis. Study your own draft the same way. If the numbers contradict the pictures, investigate.

From the repository root, `node launch.mjs search TERMS` finds subjects and visual tags. `node launch.mjs study TERMS` also searches the [observation library](../../../examples/observations.json) for a creative problem, e.g. `study 'before' 'detail'`. Read `node launch.mjs recipe SLUG`. Treat each observation as a lead from sampled frames, not a conclusion. Fetch only what you need when network access is allowed. [Storage and access](../../../docs/launches.md). Don't upload, publish or spend without permission.

## Questions to borrow or discard

- **Story:** What question does the opening leave unanswered? When can the viewer predict the result? What could we withhold longer?
- **Attention:** Where do your eyes land before and after the cut? What stays still? What detail would you miss at phone size?
- **Rhythm:** Which event earns a hold? Does motion stop before the viewer needs to read? What breaks if you remove a shot?
- **Sound:** Mute it. What disappears? Listen without picture. Does sound anticipate the action or confirm it? Where would quiet help?
- **Transfer:** What problem does the technique solve? Where would it feel forced? What can our material do that this film cannot?

## Quick survey

Run these from this skill directory. Use an absolute film path and new output directories outside the repo. The second command takes a time range in seconds.

```sh
python3 teardown.py "$film" "$work/study"
python3 teardown.py "$film" "$work/opening" 0 3
```

The full pass saves `measured.json`, sheets at two-second intervals and, if present, mono `audio.wav` for local transcription. Range mode saves just the sheets and sampling times, four frames per second. Read each sheet left to right, then down. Each holds 24 tiles; ignore unused black cells on the last page. For example, page 2 starts at 48s in the full pass. Times are sampling targets, not frame-accurate edit points.

Watch the whole film with sound when you can. Open the sheets. Inspect the first and last three seconds and any ambiguous change at higher density. `sceneCandidates` estimates cuts; flashes and fast motion can fool it, and dissolves can be missed. Check `near` for weaker changes. For text and position, inspect a full-size still:

```sh
ffmpeg -ss 1.5 -i "$film" -frames:v 1 -vf 'drawgrid=w=iw/10:h=ih/10:t=1:c=yellow@0.6' "$work/grid.jpg"
```

Check speech against a timed transcript if available. A quiet interval is not necessarily a pause in speech. Loudness does not tell you what music played. If media or sound isn't available, record the gap. Never describe a clip from its title or tags alone.

## Investigate a moment

Use Python from this directory, or add it to `PYTHONPATH`. All times are source seconds. Use new file paths. These examples assume a clip longer than six seconds.

```python
from instruments import frame, strip, compare, motion, levels
from timeline import timeline
from teardown import probe, shots

film = 'reference.mp4'
frame(film, 2, 'still.png')
frame(film, 2, 'crop.png', region=(80, 60, 320, 160))
strip(film, 2, 3, 'transition.jpg', fps=12, columns=6)
compare((film, 2), ('draft.mp4', 4.5), 'pair.jpg')
changes = motion(film, start=1, end=6, fps=12)
volume = levels(film, window=0.1)
cuts = shots(film, probe(film)['seconds'])['cuts']
timeline(film, 'rhythm.svg', start=1, end=6, cuts=[c['time'] for c in cuts])
```

`frame`, `strip` and `motion` accept `(x, y, width, height)` in source pixels from top left. `motion` returns `(time, mean absolute luma change)` at 160 pixels wide. Changes include flashes, cuts and exposure, not just camera movement. `levels` returns `(window start, RMS dBFS)`; `None` means digital silence, `[]` means no samples. These are levels, not perceived loudness or musical beats.

The SVG aligns eight stills with 100 ms measurements and any supplied cut markers. Luma scales to the selected range; compare numeric samples, not chart heights, between films. For a closer look try a narrow range or write your own experiment: mask the subtitles, blur to test visual hierarchy, or slow a transition. Keep experiments local and preserve the original.

## Transfer techniques to a new film

Use only the notes you need. For a detailed handoff, two optional files are:

- `reference.json`: source link, hook, transcript if available, `beats` and `unseen`. Cover the duration without gaps. For each beat, give start and end seconds, its job, action, framing, camera movement, timed on-screen text and sound. Separate what the viewer sees from what they hear. A beat can cross several cuts.
- `style.json`: describe the reusable edit. Include type size and placement, overlays, transitions, palette, rhythm and sound cues. Cite the times you checked. Note any uncertain or unmeasured details.

For a quick study, a few time-coded observations are enough. State what to try in the new film and why. Use your own footage, voice, words, music, colors and brand. Keep reference media and transcripts out of Git. A reference is not permission to reuse its assets.

Adapted from o11's `ostack-video-teardown` skill and measurement code, revision `40dabec`. See [license](LICENSE).
