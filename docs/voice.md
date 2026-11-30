# Voices and emotional speech

Nanoframes defaults to **ElevenLabs (`eleven_v3`)** for expressive narration with emotional context, natural pauses, and built-in word timestamps. **Kokoro** runs locally as an offline fallback when `ELEVENLABS_API_KEY` / `ELEVENLABS_BASE_URL` is unset (or when `--engine kokoro` is passed).

```sh
# List the curated voice roster
node cli.mjs narrate --voices

# Generate expressive narration + clean word timings in one call
node cli.mjs narrate spoken-lines.txt --out media/narration/take-01.wav --voice sarah --words media/narration/take-01.words.json

# Import the word timings directly into edit/speech.json (no Whisper pass needed)
node cli.mjs speech media/narration/take-01.wav --dir . --words media/narration/take-01.words.json
```

Pass `--model eleven_v4` to use Eleven v4, `--stability creative|natural|robust` (`0.0` / `0.5` / `1.0`, default `natural`), or any raw ElevenLabs voice ID via `--voice`.

## Direct emotional performance with Eleven v3 audio tags

Write spoken lines the way a real speaker delivers them—not like a teleprompter reading bullet points. Eleven v3 interprets inline bracketed **audio tags** to shift tone, pace, and human reaction moment to moment:

| Intent | Tags |
|---|---|
| Tone & emotion | `[warmly]`, `[curious]`, `[excited]`, `[thoughtful]`, `[calmly]`, `[dryly]`, `[reassuring]`, `[amazed]`, `[reflective]`, `[confident]` |
| Pauses & pacing | `[short pause]`, `[pauses]`, `[hesitates]`, `[slows down]`, ellipses (`...`), em-dashes (`—`) |
| Subtle human reactions | `[sighs softly]`, `[whispers]`, `[chuckles softly]`, `[exhales]` |

Example (`spoken-lines.txt`):

```text
[warmly] Three friends promised hummus. [short pause] [dryly] Nobody brought dessert.
[reassuring] Potluck fixes that—one shared link, zero sign-ups.
[whispers] When the lights go out... [amazed] a second coastline glows.
```

### Directing rules
- **Use restraint**: 1–2 tags per beat is enough. Tagging every clause sounds theatrical instead of human.
- **Put pauses on visual beats**: place `[short pause]` or `...` right before a punchline, a UI state change, or a key number landing on screen.
- **Match stability to the performance**: `natural` (`0.5`) fits most product and editorial narration; use `creative` (`0.0`) for whispers, soft laughs, or dramatic shifts; use `robust` (`1.0`) for crisp technical readouts.
- **Captions stay clean automatically**: Nanoframes strips every `[...]` audio tag when building `--words` timings for captions, and strips them automatically when falling back to Kokoro or macOS `say` so bracketed tags are never spoken aloud.

## Curated voice cast

| Name | Profile | Best fit |
|---|---|---|
| `sarah` *(default)* | American female — mature, reassuring, confident | Product walkthroughs, general narration |
| `jessica` | American female — playful, bright, warm | Consumer apps, lively lifestyle demos |
| `bella` | American female — professional, bright, warm | SaaS explainers, onboarding |
| `matilda` | American female — knowledgeable, professional | Executive updates, B2B walkthroughs |
| `alice` | British female — clear, engaging educator | Explainers, tutorials |
| `lily` | British female — velvety actress | Atmospheric launches, storybook reveals |
| `george` | British male — warm, captivating storyteller | Editorial stories, museum & board narratives |
| `daniel` | British male — steady broadcaster | Formal updates, analytical reports |
| `roger` | American male — laid-back, casual, resonant | Friendly founder demos |
| `will` | American male — relaxed optimist | Consumer launches, warm walkthroughs |
| `chris` | American male — charming, down-to-earth | Everyday product stories |
| `eric` | American male — smooth, trustworthy | Fintech, enterprise, brand films |
| `brian` | American male — deep, resonant, comforting | Cinematic launches, trailers |
| `river` | American neutral — relaxed, informative | Clean technical explainers |

You can also pass any custom ElevenLabs voice ID to `--voice`.

## Offline fallback: Kokoro

When no ElevenLabs credentials are present (or with `--engine kokoro`), Nanoframes falls back to free local Kokoro (`bash scripts/setup-kokoro.sh`, default `--voice af_heart`; try `bm_george` for British). On macOS, `--engine say` uses local system voices.
