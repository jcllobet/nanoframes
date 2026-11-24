import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { copyFile, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { numbered } from './media.mjs';

export async function fileHash(file) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}

export const recordPath = movie => join(`${movie}.record`, 'render.json');

export function witnessFrames(plan, first, end, extra = []) {
  if (extra.some(f => !Number.isSafeInteger(f) || f < first || f >= end)) throw new Error(`Witness frames must be integers in ${first}..${end-1}`);
  const edges = [...new Set([first,end,...plan.scenes.flatMap(s => [s.start,s.end]).filter(f => f > first && f < end)])].sort((a,b) => a-b);
  return [...new Set([...extra,...edges.slice(1).flatMap((b,i) => [edges[i],Math.floor((edges[i]+b-1)/2),b-1])])].sort((a,b) => a-b);
}

/** Store sampled encoder inputs by content hash. Publish the record last, so interrupted writes cannot expose partially written witnesses. */
export async function saveRecord(movie, plan, first, end, frames, framesDir, scale) {
  const path = recordPath(movie), folder = dirname(path);
  await mkdir(folder,{recursive:true});
  const staging = await mkdtemp(join(folder,'.write-'));
  try {
    const samples = [];
    for (const frame of frames) {
      const png = join(framesDir,numbered(frame)), hash = await fileHash(png), name = `${hash}.png`;
      await copyFile(png,join(staging,name)); await rename(join(staging,name),join(folder,name));
      samples.push({frame, hash});
    }
    const record = {version:1, movie:basename(movie), sha256:await fileHash(movie), plan, first, end, scale, samples};
    await writeFile(join(staging,'render.json'),JSON.stringify(record,null,2)+'\n');
    await rename(join(staging,'render.json'),path);
  } finally { await rm(staging,{recursive:true,force:true}); }
}

export async function loadRecord(movie, explicit) {
  const path = explicit ?? recordPath(movie);
  let text;
  try { text = await readFile(path,'utf8'); } catch (error) { if (error.code === 'ENOENT' && !explicit) return null; throw error; }
  const record = JSON.parse(text);
  if (record.version !== 1 || !Number.isSafeInteger(record.first) || !Number.isSafeInteger(record.end) || record.first < 0 || record.end <= record.first || record.end > record.plan?.length || !Array.isArray(record.samples) || !record.samples.length || record.samples.some(s => !Number.isSafeInteger(s.frame) || s.frame < record.first || s.frame >= record.end || !/^[a-f0-9]{64}$/.test(s.hash))) throw new Error(`Invalid render record: ${path}`);
  return { ...record, folder:dirname(path) };
}
