# Sound

Pick a sound for something the viewer should notice. A dry click can mark a button press. For a closing door, the latch from the original recording may fit the room better than a studio hit. Leave space around dialogue.

## Voice

Give the narrator someone to talk to. For the puzzle reveal, picture a storyteller beside one listener, sharing a secret. For the museum board, picture a colleague explaining a surprising result. Let the choice of speaker and the wording carry most of the emotion.

ElevenLabs v3 (`eleven_v3`) can interpret a cue at the moment the delivery changes. Try “You press in the last piece. [softly] Then you switch off the lamp. [long pause] That's when the second picture wakes up.” Generate connected lines together so the thought carries across sentences. If the blackout needs a precise hold, adjust the silence in the edit. For a local voice such as Kokoro, send just the spoken words and shape the pause in the edit. Caption the words you hear and time them to the finished take. [ElevenLabs prompting guide](https://elevenlabs.io/docs/overview/capabilities/text-to-speech/best-practices)

## Effects and music

**Find a sound.** The checkout includes 111 FLAC effects and 48 instrumental MP3s. From the repository root, search either catalog for just the files that fit. These queries select a shutter by action and a music bed by mood.

```sh
jq -r '.effects[] | select(.use | test("shutter"; "i")) | [.file, .hit, .gain] | @tsv' sfx/manifest.json
jq -r '.tracks[] | select(.mood | contains("reflective")) | [.file, .seconds, .gain] | @tsv' music/manifest.json
```

Paths are relative to each catalog. An effect’s `hit` is the accent time in seconds. The suggested `gain` is a linear multiplier for mixing under speech. The effects include 52 CC0 recordings and 59 ElevenLabs-generated sounds. Music comes from Google Lyria and ElevenLabs. Generated assets follow their providers’ terms. [Effect sources and licenses](../sfx/manifest.json) · [Music credits and metadata](../music/manifest.json)

For a location recording, search by material and action, such as “wooden latch closing,” and check the individual recording’s license and credit. [Freesound](https://freesound.org/) · [Kenney](https://kenney.nl/assets/interface-sounds)

**Build a score from a reference.** [Sound design](../.agents/skills/sound-design/SKILL.md) includes optional Python instruments to separate sustained tones from attacks, measure pitch and energy, and synthesize new layers. With NumPy available, try `python3 .agents/skills/sound-design/synth.py "$(./workspace)/cue.wav"` for a four-second whistle, plucked strings and a rope crack.

**Make a sound.** Two tones with a short attack and a decaying tail make a soft chime. Change the frequencies to tune it and the decay to shorten the ring.

```sh
work=$(./workspace)
ffmpeg -v error -f lavfi \
  -i 'aevalsrc=0.16*(sin(2*PI*880*t)+0.3*sin(2*PI*1760*t))*exp(-6*t):s=48000:d=0.9' \
  -af 'afade=t=in:d=0.008,afade=t=out:st=0.82:d=0.08' "$work/chime.wav"
```

**Place it.** In the included eclipse, sunlight first reappears at frame 62. At 24 fps and 48 kHz, that is sample 124,000. From the repository root, add the cue to the silent film while copying the encoded picture:

```sh
work=$(./workspace)
ffmpeg -v error -i examples/eclipse.mp4 -i "$work/chime.wav" \
  -af 'aresample=48000,adelay=124000S:all=1,apad' \
  -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -t 5 "$work/eclipse-chime.mp4"
```

Substitute `sound/glass.flac` for `chime.wav` to audition the sourced cue. For an effect with a lead-in, start it earlier so its audible hit lands on the action. If the film already has dialogue or music, mix the delayed cue into that track with `amix` and listen to the result in context.
