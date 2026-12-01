# HTML pictures first; motion second

Every scene entry must be a local `.html` document. A JS file may supply motion, not the scene picture. The shot plan owns the edit, audio, duration and overlap. No GSAP, React or template compiler is needed.

1. Author a local `.html` document. Give it normal text, images, CSS and persistent DOM or SVG objects. Each HTML scene gets its own document, sized to the film viewport. Link CSS and media relative to **that HTML file**. The outer stage's CSS does not cascade into it. An optional `<link rel="stylesheet" href="/engine/effects.css">` provides the native treatments below.
2. Declare a picture worth reviewing with a name and local frame. Example: `"poses":{"offered":0,"taken":18,"landed":30}` on a 48-frame scene `tool`. Names start with a letter; frame numbers must be distinct, in range, and include zero. Style the pictured state with `body[data-pose="taken"] .driver { ... }`. Before there is motion, the scene holds each state until the next pose.
3. Run `nf boards film.mjs --out out/boards-a`. It draws all named poses in film order, or the first visible frame of each scene without poses. For another direction, use an alternate film entry pointing to different HTML or CSS and a new output directory. Open `sheet.html` or `sheet.png`; `index.json` records labels and frame mappings. `--frames tool/offered,tool/taken` selects a subset (48 pictures max per sheet). These pictures use the **full composition**, including any overlap. Put the proposed movement and viewer takeaway in the review note, not a second motion timeline. Don't treat silence as approval.
4. For an accepted continuous move, add `"motion":"scenes/tool.js"` to the HTML scene. The body remains the same object tree from start to finish. A static title or hard cut doesn't need a motion module. A rough film made before motion exists is a timed storyboard with the real shot plan and audio.

```js
export function mount(body, {poses, connectPoses}) {
  return connectPoses(body, poses, {
    '.driver': ['transform'],
    '.caption': ['clipPath', 'opacity']
  }, 'ease-in-out');
}
```

`connectPoses` captures the computed CSS endpoints, interpolates through them in frame order using paused native Web Animations, and holds the final pose. At an exact endpoint the original CSS owns the pixels, not a floating-point approximation. Supported properties: `transform`, `opacity`, `clipPath`, `filter`, `color`, `backgroundColor`. Choose compatible CSS functions for smooth interpolation (e.g. inset → inset); a display or text change is a cut. Put effects with different transform ownership on nested elements. For a custom path, stagger or procedural motion, return your own `draw({local,time,...})` from `mount`; derive state from the requested frame, not the last call. Props, rate, size, duration and the project-root `asset()` helper are supplied to `mount`. `boards` deliberately skips HTML motion modules. A custom module that changes endpoint content can diverge: compare the board and the final sample.

```sh
nf sample film.mjs --frames tool/offered,tool/taken:-1,tool/taken,tool/landed --out out/motion-check
nf rough film.mjs --from tool/offered --to tool/landed:1 --out out/move.mp4
```

### Pass one object between two moving 2D anchors

Use `handoff2D` in a motion module when a tool, card or other persistent object changes who carries it. Supply functions that return the giver’s and receiver’s local-to-scene `DOMMatrix` for any frame. Keep the object in the same shared scene space with `transform-origin: 0 0`. `offset` is the object’s initial grip relative to the giver; it defaults to identity.

```js
const carried = handoff2D({at: poses.contact, from: hand, to: holder, offset: grip});
return ({local}) => { tool.style.transform = carried(local); };
```

At contact the helper preserves the object’s full planar transform. Afterward it carries that pose with the receiver, even if the receiver rotates or scales. It does not line up distant hands, match velocity, change the paint order or recover hidden fingers. Author the approach, release, and any foreground mask yourself. [See the two rendered examples and decoded-frame check](handoff/README.md).

### Four reusable treatments

These are original CSS recipes, not imported HyperFrames blocks. The choices draw on CleanTake's curated before/after, directional wipe, iris, and attention-guiding camera vocabulary. No catalog installation or vendor bundle is required. Set variables in your pose CSS and pass the **computed property** to `connectPoses`.

| Treatment | CSS class and variables | Animate | Use for |
| --- | --- | --- | --- |
| Directional reveal | `.nf-wipe`, `--covered: 100%` → `0%` | `clipPath` | A registered before/after image or a title reveal. |
| Iris reveal | `.nf-iris`, `--radius: 0%` → `150%`, optional `--center` | `clipPath` | Reveal detail at an inspection point. |
| Push or track | `.nf-push`, `--x`, `--y`, `--scale`, `--origin` | `transform` | Keep the subject in view during a move or push into a real capture. |
| Focus and fade | `.nf-focus`, `--blur`, `--opacity` | `filter`, `opacity` | Transfer attention between layers; keep reading text sharp during its hold. |

A match cut can be cheaper than interpolation: compose the same edge, subject or gesture at the end of one shot and the start of the next. For unrelated views, cut; don't morph screenshots.

### Boundaries

Use trusted local film and motion modules. HTML documents are sandboxed without in-document scripts. Use the scene's external motion module, not inline scripts, CSS that plays against the wall clock, embedded iframes, or autonomous `<audio>` / `<video>` elements. A `<canvas>` does not paint inside a scene document, because scripting is off in its frame; draw procedural graphics with SVG or DOM elements from the motion module. For real or generated footage, put `footage: {src, trim}` on the scene and `<img data-footage alt="…">` in its HTML. The renderer sets the exact prepared frame on boards and in motion, without playing a video element. Use CSS for crop and position; put audio on the shot plan. Alpha-bearing footage is prepared as RGBA PNGs, so lower layers show through the moving plate. Keep opaque footage on the RGB path. QuickTime Animation (`qtrle/argb`) can carry straight alpha; a flattened H.264 export cannot recover it. Tagged VP8/VP9 WebM input requires the corresponding libvpx decoder. Apply a scene fade once, outside the plate's own transparency, rather than darkening its pixels. The standard H.264 master is still an opaque final composite. Keep fonts and stills local. No generative video model, audio editor, optical flow, or general-purpose shape matching is involved.
