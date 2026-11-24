# Working on Nanoframes

Start with [README.md](README.md) for installation and CLI use, [docs/authoring.md](docs/authoring.md) for timeline units and [docs/porting.md](docs/porting.md) for the importer boundary. Keep the renderer independent of either example and of HyperFrames. Use trusted local film modules only.

Use `npm test` for the real Chromium + FFmpeg check. After changes to capture, mixing or timing, render `example/film.mjs`, inspect frame 231, and check `ffprobe -v error -show_streams film.mp4`. Do not commit local customer films, GSAP bundles, footage caches or intermediate frames. The committed `film.mp4` is built from this repository's own `example/` project.
