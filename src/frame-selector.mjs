/** Resolve an absolute frame or a signed offset from a scene start or named pose. Range ends may equal film length. */
export function resolveFrame(plan, selector, exclusive = false) {
  const text = String(selector).trim();
  const match = /^([a-zA-Z][\w-]*)(?:\/([a-zA-Z][\w-]*))?(?::([+-]?\d+))?$/.exec(text);
  let frame;
  if (match) {
    const scene = plan.scenes.find(s => s.id === match[1]);
    if (!scene) throw new Error(`Unknown scene ${match[1]}; inspect the film for scene IDs.`);
    const pose = match[2];
    if (pose && !Object.hasOwn(scene.poses ?? {},pose)) throw new Error(`Unknown pose ${scene.id}/${pose}; inspect the film for pose names.`);
    frame = scene.start + (pose ? scene.poses[pose] : 0) + Number(match[3] ?? 0);
  } else if (/^\d+$/.test(text)) frame = Number(text);
  else throw new Error(`Invalid frame selector '${text}'; use an integer, scene ID or scene/pose, optionally followed by :offset.`);
  const last = plan.length - (exclusive ? 0 : 1);
  if (!Number.isSafeInteger(frame) || frame < 0 || frame > last) throw new Error(`${text} resolves to ${frame}, outside 0..${last}`);
  return frame;
}
