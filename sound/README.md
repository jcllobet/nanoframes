# Sound effects

Pick a sound for something the viewer should notice. A dry click can mark a button press. For a closing door, the latch from the original recording may fit the room better than a studio hit. Leave space around dialogue.

**Source a sound.** This checkout includes a [glass tap](glass.flac) from Kenney’s Interface Sounds (`Audio/glass_001.ogg`, CC0). For other effects, the earlier Nanoframes library has auditionable files and a manifest with source, license, and hit time. For location recordings, search by material and action, such as “wooden latch closing,” and check the individual recording’s license and credit. [Kenney](https://kenney.nl/assets/interface-sounds) · [Nanoframes library](https://github.com/jcllobet/nanoframes/tree/4514514/sfx) · [Freesound](https://freesound.org/)

**Make a sound.** Two tones with a short attack and a decaying tail make a soft chime. Change the frequencies to tune it and the decay to shorten the ring.

```sh
ffmpeg -v error -f lavfi \
  -i 'aevalsrc=0.16*(sin(2*PI*880*t)+0.3*sin(2*PI*1760*t))*exp(-6*t):s=48000:d=0.9' \
  -af 'afade=t=in:d=0.008,afade=t=out:st=0.82:d=0.08' chime.wav
```

**Place it.** In the included eclipse, sunlight first reappears at frame 62. At 24 fps and 48 kHz, that is sample 124,000. From the repository root, add the cue to the silent film while copying the encoded picture:

```sh
ffmpeg -v error -i examples/eclipse.mp4 -i chime.wav \
  -af 'aresample=48000,adelay=124000S:all=1,apad' \
  -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -t 5 eclipse-chime.mp4
```

Substitute `sound/glass.flac` for `chime.wav` to audition the sourced cue. For an effect with a lead-in, start it earlier so its audible hit lands on the action. If the film already has dialogue or music, mix the delayed cue into that track with `amix` and listen to the result in context.
