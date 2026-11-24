# Author a film

Start from `example/` for layered footage and sound, or `chart/` for a visual built from data. Copy the source outside the repository if you like. The CLI accepts an absolute film path. You do not need to install a package inside each film folder.

## Three clocks, one edit

- Set `size` to two even pixel dimensions and `fps` to an integer or `[numerator, denominator]`. Every placement and trim uses **integer frames at the output rate**, not original media frame numbers or rounded milliseconds.
- List scenes in paint order, bottom first. Each needs a unique `id`, scene module `src`, and positive `duration`. `props` is JSON-serializable scene data. Without explicit placement it starts at the end of the previous listed scene. Use `at` for an absolute start or `after` to name a previously declared scene. Add `overlap` to `after` to start that many frames before the named scene ends. The film ends at the last visible frame plus one; uncovered frames are black.
- A scene owns `[start, end)`. At `end`, it is no longer visible. Local frame zero is its first visible frame. To fade in over a 15-frame overlap, use `Math.min(1, local / 15)` for opacity. The outgoing scene stays fully opaque underneath.
- `footage: { src, trim }` selects a local video and an optional source offset. `prepare` samples the input at the output frame rate, fits it within the film dimensions without stretching, and indexes the resulting images. A scene can choose the final CSS size or crop. Asking for a frame past the footage end is an error.
- Audio is explicit: `{ src, at, trim, duration, gain }`. Times are frames, `gain` is a nonnegative linear multiplier, and tracks are mixed without automatic normalization. `scene: 'id'` makes `at` relative to that scene's start. Without it the track uses film time. Audio may cross a visual cut. Gaps are silent; short sources fall back to silence. Leave headroom when tracks overlap. Partial exports clip and rebase the soundtrack.

## Scene module

Export `mount(host, { props, asset, size, rate, duration })`. Build the elements inside `host` and return a draw function. Both may be async. The draw function receives `{ frame, local, source, time, footage }`. `time` is scene-local seconds, `source` is the normalized input frame number or null, and `footage` is the URL of the exact prepared image or null. Use `asset('assets/logo.svg')` for a project-relative URL. Imports between JavaScript modules stay relative to the importing module. Stylesheets use normal CSS URL resolution.

```js
export function mount(host, { props }) {
  const title = document.createElement('h1');
  title.textContent = props.headline;
  host.append(title);
  return ({ local }) => {
    title.style.opacity = Math.min(1, local / 12);
  };
}
```

Global frame decides *which* scene is active. Local frame decides *how* it looks. Do not increment position on each call, run a timer, or wait for a CSS animation; the scrubber may jump from 100 to 4. Await external data in `mount`, decode any custom canvas textures before returning, and derive motion from the requested frame. Bundle fonts and other assets locally. DOM images and requested font faces are checked by the page. Use `textContent` for user-supplied copy.

## A prompt for a coding agent

> Make an editable Nanoframes film from these local assets: **[paths]**. Audience: **[who]**. Point of the film: **[what they should understand]**. Duration and shape: **[seconds and orientation]**. First propose three scenes with a subject, payoff and cut point for each. Then create `film.mjs`, scene modules, visual styles and local assets in a new project folder. Use relative placement and scene-local cues; keep editable copy and data separate from rendering code. Do not invent quotes, performance data, or footage. No paid services, uploads or remote assets. Inspect a cut and an overlapping frame, render stills, then export `film.mp4` with the Nanoframes CLI and verify its frame count and audio. Return the sources and export, not just a prompt.

## Recreate the example media

The bundled files already work. From `example/assets/`, these commands reconstruct the two-tone audio and its measured waveform:

```sh
ffmpeg -f lavfi -i 'aevalsrc=0.16*(sin(2*PI*220*t)+sin(2*PI*222*t)):d=6:s=48000' -af 'afade=t=in:st=1:d=0.08,afade=t=out:st=5.88:d=0.12' -c:a pcm_s16le beat.wav
ffmpeg -i beat.wav -filter_complex 'showwaves=s=852x188:mode=line:rate=30:colors=0xd1ff75,format=yuv420p' -an -r 30 -t 6 -c:v libx264 -crf 15 scope.mp4
```
