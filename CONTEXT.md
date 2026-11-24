# Nanoframes film framework

A film is a runnable edit. The framework can inspect, draw, mix and export it without a customer brief, an agency or an editor.

**Shot plan**: The editable scene, footage and audio placements in timeline frames. The starter loads its shot plan from `film.mjs`; a custom film can export its own timeline.

**Pose**: A named picture at a scene-local frame. For HTML scenes it selects a CSS state on the body. The board sheet shows these pictures without running the optional motion module.

**Scene**: A stable ID and a local HTML picture, with optional external motion, evaluated at a scene-local frame. A source clip can also have a distinct source frame after trimming.

**Rough cut**: A lower-resolution export made from the same resolved edit as the master.

**Render record**: The resolved edit, output range, artifact hash and pre-encode samples associated with an export. It is not a recoverable copy of all editable inputs.

**Export audit**: Technical checks on the encoded master, including comparison with sampled expected pictures when a render record exists. Passing is not editorial approval.

Reference measurements, voice synthesis and word alignment are reusable tools. Choice of reference, casting, story and customer decisions belong to consumers such as Nano Video Agency.
