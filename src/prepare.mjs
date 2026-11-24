import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, mkdtemp, readdir, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { ffmpeg, inside, numbered, probe, run } from './media.mjs';

async function digest(file) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}

/** Cache only the requested source frames. Extract to a staging directory so an interrupted FFmpeg run cannot poison the cache. */
export async function prepare(root, plan, first, end, samples) {
  const folders = {}, identities = new Map();
  let extracted = 0, version;
  for (const scene of plan.scenes) {
    if (scene.end <= first || end <= scene.start) continue;
    const selected = samples?.filter(frame => frame >= scene.start && frame < scene.end);
    if (selected && !selected.length) continue;
    await inside(root, scene.src);
    if (!scene.footage) continue;
    version ??= (await run('ffmpeg', ['-version'])).split('\n')[0];
    const file = await inside(root, scene.footage.src);
    if (!identities.has(file)) {
      if (!(await probe(file)).some(s => s.codec_type === 'video')) throw new Error(`${scene.id}: no video stream in ${file}`);
      identities.set(file, await digest(file));
    }
    const filter = `fps=${plan.rate.join('/')},scale=${plan.size[0]}:${plan.size[1]}:force_original_aspect_ratio=decrease:flags=lanczos,setsar=1`;
    const key = createHash('sha256').update(JSON.stringify([identities.get(file), filter, version, 'png-rgb24-v1'])).digest('hex');
    const folder = join(root, '.nanoframes', key);
    await mkdir(folder, { recursive: true });
    folders[scene.id] = key;
    const existing = new Set(await readdir(folder));
    const start = Math.max(first - scene.start, 0) + scene.footage.trim;
    const stop = Math.min(end - scene.start, scene.duration) + scene.footage.trim;
    const ranges = [];
    const add = frame => {
      if (existing.has(numbered(frame))) return;
      if (ranges.at(-1)?.[1] === frame) ranges.at(-1)[1]++;
      else ranges.push([frame,frame+1]);
    };
    if (selected) for (const frame of [...new Set(selected)].sort((a,b) => a-b)) add(frame-scene.start+scene.footage.trim);
    else for (let frame=start; frame<stop; frame++) add(frame);
    for (const [lo,i] of ranges) {
      const tmp = await mkdtemp(join(folder, 'extract-'));
      try {
        await ffmpeg(['-i', file, '-map', '0:v:0', '-an', '-vf', `${filter},trim=start_frame=${lo}:end_frame=${i},setpts=PTS-STARTPTS`, '-fps_mode', 'passthrough', '-frames:v', String(i-lo), '-pix_fmt', 'rgb24', '-start_number', String(lo), join(tmp, '%08d.png')]);
        if ((await readdir(tmp)).length !== i-lo) throw new Error(`${scene.id}: ${scene.footage.src} ends before requested source frame ${i-1}`);
        for (let f = lo; f < i; f++) await rename(join(tmp, numbered(f)), join(folder, numbered(f)));
        extracted += i-lo;
      } finally { await rm(tmp, { recursive: true, force: true }); }
    }
  }
  return { folders, extracted };
}
