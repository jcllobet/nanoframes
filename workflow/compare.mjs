import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { fileHash, loadRecord } from '../src/render-record.mjs';
import { comparePictures, extractFrames } from './media/pictures.mjs';

async function recorded(movie) {
  const record = await loadRecord(movie);
  if (!record) throw new Error(`Missing render record for ${movie}. Keep the .mp4.record directory with its cut.`);
  if (record.sha256 !== await fileHash(movie)) throw new Error(`Render record does not match ${movie}. Select the original cut.`);
  return record;
}

function alignScenes(left, right) {
  const a = new Map(left.plan.scenes.map(s => [s.id,s])), b = new Map(right.plan.scenes.map(s => [s.id,s]));
  const canCompare = left.plan.rate[0]*right.plan.rate[1] === right.plan.rate[0]*left.plan.rate[1] && left.scale === right.scale && isDeepStrictEqual(left.plan.size,right.plan.size);
  return [...new Set([...a.keys(),...b.keys()])].map(id => {
    const old = a.get(id), next = b.get(id);
    if (!old || !next) return {id,status:old ? 'removed' : 'added',samples:[]};
    const changes = Object.fromEntries(['start','duration','src','props','footage'].filter(k => !isDeepStrictEqual(old[k],next[k])).map(k => [k,{from:old[k],to:next[k]}]));
    const start = Math.max(0,left.first-old.start,right.first-next.start);
    const end = Math.min(old.duration,next.duration,left.end-old.start,right.end-next.start);
    const locals = canCompare && end>start ? [...new Set([start,Math.floor((start+end-1)/2),end-1])] : [];
    const samples = locals.map(local => ({local,oldFrame:old.start+local-left.first,newFrame:next.start+local-right.first}));
    return {id,status:'retained',changes,samples,...(!samples.length && {notCompared:canCompare ? 'No shared local range' : 'Different rate, resolution, or render scale'})};
  });
}

export async function compareCuts(before, after, {out}) {
  const [left,right] = await Promise.all([recorded(before),recorded(after)]);
  const scenes = alignScenes(left,right), samples = scenes.flatMap(s => s.samples);
  const parent = resolve(out ?? dirname(after));
  await mkdir(parent,{recursive:true});
  const folder = await mkdtemp(join(parent,'compare-'));
  const a = await extractFrames(before,samples.map(s => s.oldFrame),join(folder,'before'));
  const b = await extractFrames(after,samples.map(s => s.newFrame),join(folder,'after'));
  for (const sample of samples) {
    const old = a.get(sample.oldFrame), next = b.get(sample.newFrame), difference = `difference-${sample.oldFrame}-${sample.newFrame}.png`;
    const result = await comparePictures(old,next,join(folder,difference));
    Object.assign(sample,result,{before:relative(folder,old),after:relative(folder,next)},!result.match && {difference});
  }
  const changes = {};
  for (const key of ['size','rate','length','css','audio']) if (!isDeepStrictEqual(left.plan[key],right.plan[key])) changes[key]={from:left.plan[key],to:right.plan[key]};
  const order = p => p.scenes.map(s => s.id);
  if (!isDeepStrictEqual(order(left.plan),order(right.plan))) changes.sceneOrder = {from:order(left.plan),to:order(right.plan)};
  const cut = (file,r) => ({file:basename(file),sha256:r.sha256,first:r.first,end:r.end,scale:r.scale});
  const report={ before:cut(before,left),after:cut(after,right),changes,scenes,unchecked:['Unsampled pictures','Audio content and sync','Cause of visual changes not evident in the plan'] };
  await writeFile(join(folder,'report.json'),JSON.stringify(report,null,2)+'\n');
  for (const s of scenes) {
    const facts = Object.entries(s.changes ?? {}).map(([k,v]) => ['start','duration'].includes(k) ? `${k} ${v.from} → ${v.to} frames` : `${k} changed`);
    if (s.samples.length) facts.push(`${s.samples.filter(x => !x.match).length}/${s.samples.length} aligned pictures differ`);
    console.log(`${s.id}: ${[s.status,...facts,s.notCompared].filter(Boolean).join('; ')}`);
  }
  console.log(join(folder,'report.json'));
}
