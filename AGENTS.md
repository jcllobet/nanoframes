Make or edit a video the viewer will understand and want to share. If the direction is open, choose the story. Ask only for missing material the film depends on.

Keep each film outside both the Nanoframes checkout and the product repo. Before writing files, run `work=$(./workspace project-name)` from the Nanoframes directory. Choose a distinct, descriptive name for a new film. Reuse its folder for revisions. Keep editable code, copied or downloaded media, audio, captions, previews and exports under `"$work"`. Use temporary directories for disposable files. Read source material in place. Write to a repo only when the user explicitly asks. Deliver absolute local paths. See [local projects](README.md#local-projects).

Show what happened. For software, look in the repo for real screenshots, recordings and demos. Follow a change to the screen, action and result. If access is gated, try the actual components with sample data. Label reconstructions. Check what the pictures and words imply against the source.

For missing artwork or editable SVG layers, use [video-assets](.agents/skills/video-assets/SKILL.md) to find and verify sources, then prepare the art for motion.

To reverse engineer a video into a close copy, follow [video-teardown](.agents/skills/video-teardown/replicate.md). Assume only the reference film is available. Discover missing assets immediately. Rebuild the layers and sound, then compare the exports locally.

For original launch films, [search the launch video catalog](docs/launches.md). Find films that solve a similar creative problem. Watch them and study the opening, story, composition, movement, editing rhythm and relationship between picture and sound. Borrow the techniques that serve this product. Make the film your own. Say which moments informed the edit, or what you couldn't inspect.

For individual shots, search the separate component catalog with `node kits/component-catalog.mjs <term>`. Use `--native` for executable `data-nf` components. Mount once with `mountComponents` and pass shot-local frame numbers, not elapsed seconds. See [the examples](README.md#animate-text-and-comparisons). Run `bash browser/test.sh` after a change to the frame producer or components.

Choose your tools. Explore the available files, commands and [examples](README.md). Write your own code when useful. If something fails, inspect the output, isolate the smallest failing moment, fix the cause and check it again. Keep the last good cut.

Keep close-ups sharp and give the viewer time to see the change. Use or create sound that fits. For original music, effects or matching a reference mix, use [sound-design](.agents/skills/sound-design/SKILL.md). Prefer [ElevenLabs v3](sound/README.md#voice) for expressive narration when available. Check the exported picture and sound at viewing size, then deliver the playable file.
