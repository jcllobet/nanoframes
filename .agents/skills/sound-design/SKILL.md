---
name: sound-design
description: Design music and sound effects from scratch for a video. Use to decompose a reference mix, match a cue, synthesize Foley, build an original score or export editable stems. Skip narration, simple library searches and routine export checks.
compatibility: Optional instruments use Python 3.9+, NumPy 1.20+ and FFmpeg. They run locally. No model or service required.
---

# Sound design

What should the viewer hear before, on and after the action? Find one revealing moment: the first note in the clear, the instant a rope snaps taut, or the tail after everything else stops. Work on that moment in context before scoring the whole film.

## Listen through the mix

Run from this directory. Use an existing Python environment with NumPy. Use fresh paths outside the checkout. The instruments work on audio or video. For `separate`, take excerpts of at most 15 seconds.

```python
import numpy as np
from listen import audio, scan, separate, write

start = 8.4
clip = audio('reference.mp4', start, 11.3)
for t, level, bands, peaks in scan(clip, window=.2, hop=.1):
    print(round(start+t, 3), round(level, 1), bands.round(1), peaks)

guides = separate(clip)
gain = .9 / max(1, abs(guides).max())
for name, guide in zip(('sustained', 'attacks', 'rest'), guides):
    write(name + '.wav', gain * guide)
```

[listen.py](listen.py) measures stereo energy at 48 kHz. Default band edges are 0, 100, 300, 1200, 4000, 12000 and 24000 Hz. Try a 10 ms window with a 2 ms hop to locate a hit, or 250 ms to distinguish low notes. A peak can be a harmonic. A repeated interval might be a subdivision, not the beat. Check several repeats against the picture.

`separate` compares persistent frequencies with sudden broadband energy. It produces listening guides, **not** isolated instruments. A pluck can appear in all three. Keep these reference-derived guides local and out of the new mix. Don't infer a particular instrument from one frequency or claim to have heard something from measurements alone.

## Make the ingredients

[synth.py](synth.py) is a small editable example. `python3 synth.py cue.wav` renders four seconds of strings and whistle with a rope crack at 2 s. Import only what helps or write your own instrument.

```python
import numpy as np
from synth import track, place, pluck, whip, write

rng = np.random.default_rng(42)
music, fx = track(3), track(3)
place(music, .1, pluck(82.41, 1.6, bend=.04), .24, -.25)
place(fx, 48/24 - .18, whip(rng), .16, .3)
write('strings.wav', music)
write('rope.wav', fx)
write('mix.wav', music + fx)
```

- **Effects:** separate the lead-in, impact, resonating material and room. Try filtered noise for air, a fast pitch drop for weight, a short noise burst for contact and a delayed quieter reflection. Sync the contact, not the start of the file.
- **Music:** map changes in pulse, bass, harmony, lead, space and silence. Test one bar with the picture. Change articulation, bends, timing and stereo placement before adding more notes. A quiet held note can do more than another drum.
- **Control:** keep independent layers on one sample clock. Seed randomness. Use one mix gain rather than normalizing each stem. Leave room for transients and check the sum. Deliver the synthesis code and separate, aligned tracks when further edits matter.

## Compare

Use the same interval on both exports. Compare hit times, note movement, the loudness contour, relative bass/treble and tail. Audition at matched loudness in stereo and mono. Solo or mute a layer to diagnose the difference. Similar energy is not a perceptual match. Check the final encode for clipping and lost tails. Keep the last good mix.

Use [existing sound options](../../../sound/README.md) when synthesis is not the best tool. Don't upload, spend, install or publish without authorization. Keep comparisons local. Distinguish borrowed audio from original synthesis.
