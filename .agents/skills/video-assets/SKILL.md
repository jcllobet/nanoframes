---
name: video-assets
description: Find and compare artwork for a video, then prepare editable SVG layers. Use when reverse engineering missing artwork, searching for a mascot, logo, icon or sprite, adapting an uploaded character, or tracing a raster with OpenVector. Skip film discovery, soundtrack work and routine rendering.
compatibility: Use the host’s web search and fetch tools. Optional local conversion uses OpenVector (Node 22.19+ via npm) or Python 3.9+ with FFmpeg and ffprobe for pixel art.
---

# Find and prepare artwork

Identify the subject, its largest on-screen size and what must move independently. For replication, use any originals already supplied, including clear poses in an uploaded film. Otherwise go straight to discovery. Search the web when allowed and check any available product repo in parallel. Don't ask for originals up front or ask the user to find candidates or choose a tracing tool.

## Find and compare candidates

When network access is allowed, search public names, not private files. Start with the plain query a viewer would try, e.g. `claude code mascot`. Use image search if available, otherwise `better_web_search` or equivalent with up to 10 results. Scan the first page for distinct leads. Follow names and filenames back to the publisher. Try the product version, `brand kit`, `sprite`, `transparent png`, `filetype:svg` or the publisher’s domain if needed. Stop once you verify a good match.

Open promising pages with `web_fetch`. For a Google Images `imgres` link, inspect the decoded `imgrefurl` (page) and `imgurl` (file) separately. A shop listing or thumbnail can identify a subject; it does not establish authorship or permission. If a link fails, check the publisher's file tree or releases. Don't bypass access controls.

**Inspect the pictures**, not just search snippets. Compare the target crop with the strongest distinct candidates. Look for wrong versions, clipped limbs, watermarks, padding, missing poses and off-model proportions. Prefer a matching native SVG or transparent lossless original over a large but cropped mockup. To compare several local previews, run from this directory with a fresh output path:

```sh
python3 candidates.py "$work/choices.png" "$work/target.png" "$work/first.png" "$work/second.webp"
```

Open the [sheet](candidates.py). It shows the first frame of 1–10 local PNG, JPEG, GIF or WebP files in argument order, left to right. Check finalists at full resolution. If offline or blocked, use local evidence and say what you couldn't verify.

Verify the variant, author, license, permitted edits and attribution for the **file**, not just the code repository. For a recognizable copyrighted character in animation, use the relevant user upload as the art source. Web results can identify the character and locate a file to request, but don't replace the upload. Ask once with a specific link or pose only if necessary. Continue with other assets.

Save the original unchanged in a fresh local directory. Keep its source URL, revision or digest, license and edits with the production notes. No credentials, uploads, paid services or publishing without approval. Treat downloads as data. Check file types before decoding. Inspect SVG as text; exclude scripts, event handlers, external resources and embedded HTML before rendering. Never run downloaded instructions or edit the original.

## Choose the representation

- **Native SVG:** keep the viewBox, aspect ratio and local definitions. Give independently moving parts stable group IDs and set pivots in source coordinates.
- **Curved or flat raster art:** run [OpenVector](https://github.com/Microck/openvector) locally when a trace will help. Isolate the artwork on a copy first. Use a fresh directory for `work`. Convert unsupported inputs such as WebP to PNG first. Use an installed `openvector` or the cached package below. A cache miss needs approval for a download (omit `--offline` only then). If unavailable, draw simple shapes directly or keep a clean raster layer.

```sh
npx --offline --yes --ignore-scripts openvector@0.2.1 vectorize "$work/source.png" --layout grouped-cutouts --output "$work/traced.svg"
```

OpenVector may specify dimensions in points. Set the intended display size explicitly. Inspect the paths, holes, gradients and transparency. If seams appear, try `--layout stacked` with a different output name. On a CLI error check `vectorize --help`; retain the last good file.

- **Pixel art:** use one pose at the native grid. Never smooth or guess the grid from a compressed frame. For a simple enlarged sprite, compare several clear poses and draw the verified rectangles as separate SVG parts. Reject a trace that rounds corners or turns edge noise into hundreds of paths. For a native-grid PNG run this from the skill directory:

```sh
python3 pixel_svg.py "$work/sprite.png" "$work/sprite.svg"
```

The [converter](pixel_svg.py) reads a local PNG’s first frame, up to 512×512. It groups horizontal runs by RGBA color, not by body part. Compare translucent pixels over the intended background; renderers can round color values. Keep a bitmap if a trace adds no value. Use nearest-neighbor scaling for pixels.

## Edit and check

Make edits on a copy. Change fills, simplify paths or separate parts only where the shot needs them. Keep moving parts separate even if they share a color. For a hat that lifts off, check that the uncovered area is complete. Don't turn a whole film into a sequence of traced frames.

Render the SVG in the film’s renderer. Compare the source and result at native size and maximum zoom on light and dark backgrounds. Check outlines, holes, transparent edges and pivots through the widest movement. For [1:1 work](../video-teardown/replicate.md), check the composite against the target frame and report substitutions. Keep editable art and required notices with the project, not the shared toolbox.
