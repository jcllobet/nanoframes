import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { fileHash, loadRecord } from '../src/render-record.mjs';
import { sceneChanges, timelineChanges } from '../src/plan-diff.mjs';
import { ffmpeg } from '../src/media.mjs';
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
    const changes = sceneChanges(old,next);
    const start = Math.max(0,left.first-old.start,right.first-next.start);
    const end = Math.min(old.duration,next.duration,left.end-old.start,right.end-next.start);
    const locals = canCompare && end>start ? [...new Set([start,Math.floor((start+end-1)/2),end-1])] : [];
    const samples = locals.map(local => ({local,oldFrame:old.start+local-left.first,newFrame:next.start+local-right.first}));
    return {id,status:'retained',changes,samples,...(!samples.length && {notCompared:canCompare ? 'No shared local range' : 'Different rate, resolution, or render scale'})};
  });
}

async function poseWitness(record, sceneId, pose) {
  const scene = record.plan.scenes.find(s => s.id === sceneId);
  if (!scene || !Object.hasOwn(scene.poses ?? {},pose)) return {error:'Missing named pose'};
  const frame = scene.start + scene.poses[pose];
  if (frame < record.first || frame >= record.end) return {frame,error:'Pose outside exported range'};
  const sample = record.samples.find(s => s.frame === frame);
  if (!sample) return {frame,error:`Missing witness. Render with --witness ${sceneId}/${pose}`};
  const file = join(record.folder,`${sample.hash}.png`);
  try { if (await fileHash(file) === sample.hash) return {frame,hash:sample.hash,file}; }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  return {frame,error:'Missing or corrupt witness PNG'};
}

async function comparePose(left,right,selector) {
  if (!/^[a-zA-Z][\w-]*\/[a-zA-Z][\w-]*$/.test(selector)) throw new Error('--protect expects one scene/pose');
  const [id,pose] = selector.split('/');
  const [before,after] = await Promise.all([left,right].map(r => poseWitness(r,id,pose)));
  if (before.error || after.error) return {selector,status:'unchecked',before,after};
  if (left.scale !== right.scale || !isDeepStrictEqual(left.plan.size,right.plan.size)) return {selector,status:'unchecked',reason:'Different picture dimensions or render scale',before,after};
  let equal = before.hash === after.hash;
  if (!equal) {
    const pixels = await Promise.all([before,after].map(s => ffmpeg(['-i',s.file,'-frames:v','1','-pix_fmt','rgba','-f','hash','-hash','sha256','-'])));
    equal = pixels[0] === pixels[1];
  }
  return {selector,status:equal ? 'identical' : 'changed',before,after};
}

export async function compareCuts(before, after, {out,protect}) {
  const [left,right] = await Promise.all([recorded(before),recorded(after)]);
  const parent = resolve(out ?? dirname(after));
  await mkdir(parent,{recursive:true});
  const folder = await mkdtemp(join(parent,'compare-'));
  if (protect !== undefined) {
    const result = await comparePose(left,right,protect);
    const path = join(folder,'report.json');
    await writeFile(path,JSON.stringify({before:left.sha256,after:right.sha256,protectedPose:result},null,2)+'\n');
    console.log(`${protect}: ${result.status} (lossless pre-encode picture)\n${path}`);
    if (result.status !== 'identical') throw new Error([`Protected pose ${result.status}`,result.before.error,result.after.error,result.reason].filter(Boolean).join(': '));
    return;
  }
  const scenes = alignScenes(left,right), samples = scenes.flatMap(s => s.samples);
  const a = await extractFrames(before,samples.map(s => s.oldFrame),join(folder,'before'));
  const b = await extractFrames(after,samples.map(s => s.newFrame),join(folder,'after'));
  for (const sample of samples) {
    const old = a.get(sample.oldFrame), next = b.get(sample.newFrame), difference = `difference-${sample.oldFrame}-${sample.newFrame}.png`;
    const result = await comparePictures(old,next,join(folder,difference));
    Object.assign(sample,result,{before:relative(folder,old),after:relative(folder,next)},!result.match && {difference});
  }
  const changes = timelineChanges(left.plan,right.plan);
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
