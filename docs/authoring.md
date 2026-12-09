# Author a film

A timeline is a local JavaScript module. The [starter timeline](../starter/film.mjs) and [its title](../starter/title.html) are a complete three-second film. Use `node cli.mjs init NEW_FOLDER` to copy them. A film can also consist entirely of imported footage.

## Three clocks, one edit

- Set `size` to two even pixel dimensions and `fps` to an integer or `[numerator, denominator]`. Every placement and trim uses **integer frames at the output rate**, not original media frame numbers or rounded milliseconds.
- List scenes in paint order, bottom first. Each needs a unique `id`, a positive `duration`, and a picture supplied by `src` (local HTML), `footage`, or both. `props` is JSON-serializable scene data. Without explicit placement it starts at the end of the previous listed scene. Use `at` for an absolute start or `after` to name a previously declared scene. Add `overlap` to `after` to start that many frames before the named scene ends. The film ends at the last visible frame plus one; uncovered frames are black.
- A scene owns `[start, end)`. At `end`, it is no longer visible. Local frame zero is its first visible frame. To fade in over a 15-frame overlap, use `Math.min(1, local / 15)` for opacity. The outgoing scene stays fully opaque underneath.
- `footage: { src, trim }` selects a local video and an optional source offset. `prepare` samples the input at the output frame rate, fits it within the film dimensions without stretching, and indexes the resulting images. With no HTML, the clip is centered and fitted to the viewport, preserving aspect ratio and alpha. With HTML, place an `<img data-footage>` where the clip belongs. Asking for a frame past the footage end is an error.
- Audio is explicit: `{ src, at, trim, duration, gain }`. Times are frames, `gain` is a nonnegative linear multiplier, and tracks are mixed without automatic normalization. `scene: 'id'` makes `at` relative to that scene's start. Without it the track uses film time. Audio may cross a visual cut. Gaps are silent; short sources fall back to silence. Leave headroom when tracks overlap. Partial exports clip and rebase the soundtrack.

## Optional motion module

HTML and CSS can draw directly from `var(--frame, 0)`, the unitless scene-local frame supplied on the body. For example, `opacity: clamp(0, calc(var(--frame, 0) / 12), 1)` fades in over 12 frames. Use `<img data-footage alt="…">` for the prepared input frame, including on boards. To animate existing elements, set `motion` on the scene. Export `mount(body, { props, asset, size, rate, duration })` and return a draw function. Both may be async. The draw function receives `{ frame, local, source, time, footage }`. `time` is scene-local seconds, `source` is the normalized input frame number or null, and `footage` is the URL of the exact prepared image or null. Use `asset('assets/logo.svg')` for a project-relative URL. Imports between JavaScript modules stay relative to the importing module. Stylesheets use normal CSS URL resolution.

```js
export function mount(body) {
  const title = body.querySelector('h1');
  return ({ local }) => {
    title.style.opacity = Math.min(1, local / 12);
  };
}
```

Global frame decides *which* scene is active. Local frame decides *how* it looks. Do not increment position on each call, run a timer, or wait for a CSS animation; the scrubber may jump from 100 to 4. Await external data in `mount`, decode any custom canvas textures before returning, and derive motion from the requested frame. Bundle fonts and other assets locally. DOM images and requested font faces are checked by the page. Use `textContent` for user-supplied copy.

For command examples from a runnable edit through export and comparison, see [CLI recipes](workflow.md).

## Recreate the example media

The bundled files already work. From `example/assets/`, these commands reconstruct the two-tone audio and its measured waveform:

```sh
ffmpeg -f lavfi -i 'aevalsrc=0.16*(sin(2*PI*220*t)+sin(2*PI*222*t)):d=6:s=48000' -af 'afade=t=in:st=1:d=0.08,afade=t=out:st=5.88:d=0.12' -c:a pcm_s16le beat.wav
ffmpeg -i beat.wav -filter_complex 'showwaves=s=852x188:mode=line:rate=30:colors=0xd1ff75,format=yuv420p' -an -r 30 -t 6 -c:v libx264 -crf 15 scope.mp4
```
