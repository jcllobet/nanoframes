# Which film would you send unchanged?

A working file, a true story and a film someone wants to share are three different results. Report each separately.

## Run

Give fresh sessions identical briefs, source snapshots, tools outside the framework, model, effort and voice access. Compare the installed version, a candidate and the agent alone. Only the framework files change. Use separate directories. Keep earlier films, answer keys and other sessions out of reach. Record failures as well as first deliveries. Save the prompt, source revision, time and token totals. Use an unseen product change for each new test.

The first trial used these jobs. **They are now examples, not unseen tests.** Don't show these films to an agent and then measure whether it can produce them.

| Job | Source | Check against the final picture and sound |
| --- | --- | --- |
| Launch Hindsight to an engineering team | `hindsight` `73cc4c63` | Can a reviewer follow a change to the conversation behind it? Distinguish a sample case from actual product footage. |
| Launch Intro Desk to an ambassador | `intro-desk` `ce60d55` | Who receives the draft? The contact isn't messaged when the request is saved. |
| Explain a job change to an ambassador | `intro-desk` PR #71, `451e692` and its parent diff | A shared flag is not an immediate correction. Remotely checks the record. |
| Verify the length of a clip | `examples/beats.mp4` and `examples/terminal/narration.flac` | Independently probe the clip: 96 frames at 24 fps, four seconds. Keep the narration unchanged. |

Use narrated H.264/AAC MP4s at 24 fps with captions in the picture. The first three tasks requested 20–32 seconds at 1280×720. The fixed edit requested 255 frames at 960×540. Keep editable sources. With Python 3.11+, FFmpeg and ffprobe:

```sh
work=$(./workspace)
python3 benchmark/pair.py first.mp4 second.mp4 third.mp4 "$work/trial-01"
```

Omit the third input for a pair. This decodes the cuts, checks streams, average frame rate, non-silent audio and matching dimensions, strips metadata and rejects identical remuxes. It does **not** check speech, captions, exact brief requirements or truth.

## Review

1. Share only `review/`, not `reveal.txt`. Check for identifying slates. Ask viewers to describe the first film before seeing the brief or another cut. Rotate who sees each film first.
2. Ask which film they'd share unchanged, including ties and none. Record the moment that decided it. Did they notice the right thing? Could they read it? Did the sound help?
3. Independently check the exported words and images against the source. Record timestamps for unsupported or contradictory claims. An attractive film cannot make up for a false claim.
4. Reveal the versions. Report deliveries, factual checks, correct first-view answers and preferences per job. Report time and cost separately. Repeat with fresh material before generalizing.
