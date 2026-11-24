import { mkdtemp, rename, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { ffmpeg, inside, probe } from './media.mjs';

/** Cut and place audio using differences between absolute sample positions, including for partial renders. Publish only a verified MP4. */
export async function encode(root, plan, framesDir, first, end, output) {
  const sample = f => Math.round(f * 48000 * plan.rate[1] / plan.rate[0]);
  const samples = sample(end) - sample(first), rate = plan.rate.join('/');
  const inputs = ['-framerate', rate, '-start_number', String(first), '-i', join(framesDir, '%08d.png')];
  const filters = [`anullsrc=r=48000:cl=stereo,atrim=end_sample=${samples}[silence]`], labels = ['[silence]'];
  for (const clip of plan.audio) {
    const a = Math.max(clip.start, first), b = Math.min(clip.start + clip.duration, end);
    if (a >= b) continue;
    const id = labels.length, file = await inside(root, clip.src);
    if (!(await probe(file)).some(s => s.codec_type === 'audio')) throw new Error(`No audio stream: ${clip.src}`);
    inputs.push('-i',file);
    const offset = sample(clip.trim) + sample(a) - sample(clip.start);
    filters.push(`[${id}:a:0]aresample=48000,atrim=start_sample=${offset}:end_sample=${offset + sample(b)-sample(a)},asetpts=PTS-STARTPTS,volume=${clip.gain},adelay=${sample(a)-sample(first)}S:all=1[a${id}]`);
    labels.push(`[a${id}]`);
  }
  filters.push(`${labels.join('')}amix=inputs=${labels.length}:normalize=0:duration=first[mix]`);
  const dir = await mkdtemp(join(dirname(output), '.nanoframes-')), temp = join(dir, 'film.mp4');
  try {
    await ffmpeg([...inputs, '-filter_complex', filters.join(';'), '-map','0:v:0','-map','[mix]', '-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',temp]);
    const streams = await probe(temp), video = streams.find(s => s.codec_type === 'video');
    if (Number(video?.nb_frames) !== end-first || !streams.some(s => s.codec_type === 'audio')) throw new Error('Export failed stream or frame-count verification');
    await rename(temp,output);
  } finally { await rm(dir,{ recursive:true, force:true }); }
}
