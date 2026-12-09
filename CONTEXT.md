# Timeline terms

A **film** places scenes and sound on an integer frame clock. A **scene** draws an HTML picture or a frame of footage. Trimming footage changes the source frame independently of the scene's placement in the film.

A **pose** names a scene-local frame. A **rough** exports the same edit at lower resolution. A **render record** stores the resolved timeline, output range, export hash, and sampled pictures. An **audit** decodes the MP4 and checks it against that record.

[Timeline fields](docs/authoring.md) · [Commands](docs/workflow.md)
