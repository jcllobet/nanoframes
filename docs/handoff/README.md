# A spanner relay and a docking pass

Compare [before.mp4](before.mp4) and [after.mp4](after.mp4). These are original, silent 640 × 360 films, 120 frames each at 24 fps. The only A/B change is how the object switches carriers. The baseline is the naïve alternative: apply the same local grip to the second carrier. It is **not** a claim that previous versions couldn't draw the correct move with custom motion code.

- **Spanner:** an opaque SVG passes between two rotating grips. The object rests for contact; the receiver then turns 28° as it carries the spanner away.
- **Pass:** an HTML card changes from 45% opacity, through 80% at contact, to 100%. Its receiving slot wipes on. The receiving motion turns the card −30° and scales it to 115%. The films cut between the two studies; they do not simulate a 3D hand or infer when to hide an object.

The giver's contact pose fixes the grip on the receiver. In shared scene coordinates, the new grip is `inverse(receiverAtContact) × objectAtContact`. Keeping that grip fixed prevents a snap when the receiver's origin or angle differs. Both parents must be evaluated from frame numbers, not previous calls. A singular receiver (for example scale zero) has no inverse at contact. Use separate nodes for opacity and masks when they need independent control.

## Reproduce and check

From the repository root, with an empty output directory:

```sh
mkdir -p /tmp/handoff-demo
for arm in before after; do
  node cli.mjs render docs/handoff/$arm.mjs --out /tmp/handoff-demo/$arm.mp4
  node cli.mjs audit /tmp/handoff-demo/$arm.mp4 --out /tmp/handoff-demo/audit-$arm
done
node docs/handoff/check.mjs /tmp/handoff-demo
```

`check.mjs` decodes both finished MP4s with FFmpeg. It identifies the two subjects by color in the picture, not by reading the helper’s matrix. It measures center displacement across contact and checks the carried center and principal-axis angle against the authored receiver movement. The thresholds are <2 px of center error and <2° of angular error. The checker is specific to these two films, not a general object tracker.

| Decoded picture measurement | Spanner | Pass |
|---|---:|---:|
| Baseline contact step | 89.47 px | 85.46 px |
| Handoff contact step | 0.81 px | 1.04 px |
| Carried center error | 0.54 px | 0.91 px |
| Carried angle error | 0.29° | 0.83° |

All six storyboard poses matched final lossless pictures, as did ten samples requested out of order. This shows geometric continuity for these motions; only a viewer can judge how convincing the transfer feels.

## Designing the next blind review

Keep treatment labels hidden, vary their order by pair, and allow a tie and a defect report. Write the question in visible terms (e.g. “does the tool jump at contact?”). Vary the **foreground and edit**, not just the background: include different silhouettes and grip points, solid and fractional opacity, a cut and a reveal or fade. Include a case where the existing edit already works: preserving it is a success, not an expected preference win. For each comparison change only the feature under test. Measure approach, contact and release, and keep human votes separate from decoded pixel checks.
