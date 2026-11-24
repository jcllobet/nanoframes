function requireValue(condition, message) {
  if (!condition) throw new Error(message);
}

function frames(value, name, min = 0) {
  requireValue(Number.isSafeInteger(value) && value >= min, `${name} must be an integer >= ${min}`);
  return value;
}

function placed(item, positions, fallback) {
  requireValue(item.at === undefined || item.after === undefined, `${item.id}: choose at or after`);
  const after = positions.get(item.after);
  requireValue(item.after === undefined || after, `${item.id}: unknown or forward after reference ${item.after}`);
  const overlap = frames(item.overlap ?? 0, `${item.id}.overlap`);
  requireValue(!overlap || (after && overlap <= Math.min(after.duration, item.duration)), `${item.id}: invalid overlap`);
  return frames(item.at ?? (after ? after.end - overlap : fallback), `${item.id}.at`);
}

/** Resolve relative placement once. All ranges are half-open and all source offsets use the film's frame rate. */
export function compile(film) {
  const { size, scenes } = film;
  requireValue(Array.isArray(size) && size.length === 2 && size.every(n => Number.isSafeInteger(n) && n >= 2 && !(n % 2)), 'size must contain two positive even pixel dimensions');
  const rate = Array.isArray(film.fps) ? film.fps : [film.fps, 1];
  requireValue(rate.length === 2 && rate.every(n => Number.isSafeInteger(n) && n > 0), 'fps must be a positive integer or [numerator, denominator]');
  requireValue(Array.isArray(scenes) && scenes.length, 'at least one scene is required');
  const positions = new Map();
  const resolved = scenes.map(scene => {
    requireValue(typeof scene.id === 'string' && /^[a-zA-Z][\w-]*$/.test(scene.id) && !positions.has(scene.id), `invalid or duplicate scene id: ${scene.id}`);
    requireValue(typeof scene.src === 'string' && scene.src.endsWith('.html'), `${scene.id}: scene src must be a local .html document; put optional seekable JavaScript in motion`);
    const duration = frames(scene.duration, `${scene.id}.duration`, 1);
    const start = placed(scene, positions, [...positions.values()].at(-1)?.end ?? 0);
    const footage = scene.footage ? { src: scene.footage.src, trim: frames(scene.footage.trim ?? 0, `${scene.id}.trim`) } : null;
    if (footage) requireValue(typeof footage.src === 'string' && footage.src.length, `${scene.id}: missing footage src`);
    const row = { id: scene.id, src: scene.src, props: scene.props ?? {}, start, duration, end: start + duration, footage };
    if (scene.motion !== undefined) {
      requireValue(typeof scene.motion === 'string' && /\.m?js$/.test(scene.motion), `${scene.id}: motion must be a local .js or .mjs module`);
      row.motion = scene.motion;
    }
    if (scene.poses !== undefined) {
      requireValue(scene.poses && typeof scene.poses === 'object' && !Array.isArray(scene.poses), `${scene.id}: poses must map names to local frames`);
      const entries = Object.entries(scene.poses).sort((a,b) => a[1]-b[1]);
      for (const [i,[name,frame]] of entries.entries()) {
        requireValue(/^[A-Za-z][\w-]*$/.test(name) && Number.isSafeInteger(frame) && frame >= 0 && frame < duration, `${scene.id}/${name}: expected a named pose inside frames 0..${duration-1}`);
        requireValue(i ? entries[i-1][1] !== frame : frame === 0, `${scene.id}/${name}: poses must start at 0 and use distinct frames`);
      }
      row.poses = Object.fromEntries(entries);
    }
    positions.set(row.id, row);
    return row;
  });
  const length = Math.max(...resolved.map(s => s.end));
  const audio = (film.audio ?? []).map((clip, i) => {
    const name = `audio[${i}]`;
    const owner = positions.get(clip.scene);
    requireValue(clip.scene === undefined || owner, `${name}: unknown scene ${clip.scene}`);
    const start = (owner?.start ?? 0) + frames(clip.at ?? 0, `${name}.at`);
    const duration = frames(clip.duration ?? (length - start), `${name}.duration`, 1);
    requireValue(start + duration <= length, `${name}: track exceeds film length`);
    const gain = clip.gain ?? 1;
    requireValue(Number.isFinite(gain) && gain >= 0, `${name}: invalid gain`);
    requireValue(typeof clip.src === 'string' && clip.src.length, `${name}: missing audio src`);
    return { src: clip.src, start, duration, trim: frames(clip.trim ?? 0, `${name}.trim`), gain };
  });
  return { size, rate, length, scenes: resolved, audio, css: film.css ?? null };
}

/** Return visible scenes in paint order. local is relative to the scene; source is relative to the original footage. */
export function at(plan, frame) {
  frames(frame, 'output frame');
  requireValue(frame < plan.length, `frame ${frame} outside 0..${plan.length - 1}`);
  return plan.scenes.filter(s => s.start <= frame && frame < s.end).map(s => ({ id: s.id, local: frame - s.start, source: s.footage ? s.footage.trim + frame - s.start : null }));
}
