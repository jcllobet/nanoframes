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

async function alphaPixelFormats() {
  const json = await run('ffprobe',['-v','error','-show_pixel_formats','-show_entries','pixel_format=name:pixel_format_flags=alpha','-of','json']);
  return new Set(JSON.parse(json).pixel_formats.filter(format => format.flags.alpha).map(format => format.name));
}

/** Cache only the requested source frames. Extract to a staging directory so an interrupted FFmpeg run cannot poison the cache. */
export async function prepare(root, plan, first, end, samples, scale = 1) {
  const folders = {}, identities = new Map();
  let extracted = 0, version, alphaFormats;
  for (const scene of plan.scenes) {
    if (scene.end <= first || end <= scene.start) continue;
    const selected = samples?.filter(frame => frame >= scene.start && frame < scene.end);
    if (selected && !selected.length) continue;
    await inside(root, scene.src);
    if (!scene.footage) continue;
    version ??= (await run('ffmpeg', ['-version'])).split('\n')[0];
    const file = await inside(root, scene.footage.src);
    if (!identities.has(file)) {
      const stream = (await probe(file)).find(s => s.codec_type === 'video');
      if (!stream) throw new Error(`${scene.id}: no video stream in ${file}`);
      alphaFormats ??= await alphaPixelFormats();
      const tagged = Number(stream.tags?.alpha_mode ?? stream.tags?.ALPHA_MODE) === 1;
      const decoder = tagged && ({vp8:'libvpx',vp9:'libvpx-vp9'})[stream.codec_name];
      if (tagged && !decoder && !alphaFormats.has(stream.pix_fmt)) throw new Error(`${scene.id}: no supported alpha decoder for ${stream.codec_name}/${stream.pix_fmt}`);
      identities.set(file,{hash:await digest(file),format:tagged || alphaFormats.has(stream.pix_fmt) ? 'rgba' : 'rgb24',decoder});
    }
    const maxW = Math.round(plan.size[0] * Math.max(1, scale));
    const maxH = Math.round(plan.size[1] * Math.max(1, scale));
    const filter = scene.footage.native
      ? `fps=${plan.rate.join('/')},setsar=1`
      : `fps=${plan.rate.join('/')},scale='min(${maxW},iw)':'min(${maxH},ih)':force_original_aspect_ratio=decrease:flags=lanczos,setsar=1`;
    const {hash,format,decoder} = identities.get(file);
    const key = createHash('sha256').update(JSON.stringify([hash, filter, version, `png-${format}-v1`])).digest('hex');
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
        await ffmpeg([...(decoder ? ['-c:v',decoder] : []), '-i', file, '-map', '0:v:0', '-an', '-vf', `${filter},trim=start_frame=${lo}:end_frame=${i},setpts=PTS-STARTPTS`, '-fps_mode', 'passthrough', '-frames:v', String(i-lo), '-pix_fmt', format, '-start_number', String(lo), join(tmp, '%08d.png')]);
        if ((await readdir(tmp)).length !== i-lo) throw new Error(`${scene.id}: ${scene.footage.src} ends before requested source frame ${i-1}`);
        for (let f = lo; f < i; f++) await rename(join(tmp, numbered(f)), join(folder, numbered(f)));
        extracted += i-lo;
      } finally { await rm(tmp, { recursive: true, force: true }); }
    }
  }
  return { folders, extracted };
}
