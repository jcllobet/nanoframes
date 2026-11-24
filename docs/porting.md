# Port one HTML/GSAP scene

The optional importer demonstrates a narrow migration path, not general HyperFrames compatibility. It reads a standalone HTML `<template>` containing one named composition and one inline classic script that registers a paused GSAP timeline under the same ID. It writes a new scene module; it does not change the original HTML. Use only trusted source, with permission to reuse the assets and GSAP distribution.

```sh
node scripts/import-template.mjs path/to/opening.html my-film/opening.mjs
```

Copy the scene's referenced images, CSS, fonts and a locally licensed GSAP browser bundle into `my-film/`. Preserve project-relative image paths and stylesheet-relative font paths. Add the new scene to `my-film/film.mjs`:

```js
export default {
  size: [1920, 1080], fps: 30, css: 'styles/brand.css',
  scenes: [{ id: 'opening', src: 'opening.mjs', duration: 90,
    props: { gsap: 'assets/vendor/gsap.min.js' } }],
};
```

The generated module mounts the template content, evaluates the original scene script and seeks its paused timeline using local seconds. Nanoframes does not depend on GSAP. IDs, selectors and CSS in the imported scene must be unique in the composed page. A full film entry, nested scenes, media elements and timed child clips are not supported by this importer. Scripts that depend on other HyperFrames APIs need manual changes. This is not a general static analyzer; rendering successfully is not proof of fidelity.

Verification on the development Mac: the actual `select-mage-launch` CleanTake `opening.html` was imported into a temporary film with its original GSAP, CSS, icon and fonts. The complete 90-frame opening rendered at 1920×1080 without starting HyperFrames. This was a scene-level smoke check, not a claim about full-project or pixel parity. No source or media from that project is distributed here.
