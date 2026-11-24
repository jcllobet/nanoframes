import { fileHash, loadRecord } from '../src/render-record.mjs';
import { comparePictures, extractFrames } from './media/pictures.mjs';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { loadFilmPlan } from '../src/film-plan.mjs';
import { isDeepStrictEqual } from 'node:util';
import { ffmpeg } from '../src/media.mjs';
import { analyseAudio, contactSheets, labelFont } from './media/evidence.mjs';
import { probeVideo } from './media/probe.mjs';

export async function review(command, input, { film, out, record: explicit }) {
  const file = resolve(input), record = await loadRecord(file, explicit);
  const current = film ? await loadFilmPlan(film) : null;
  const plan = record?.plan ?? current, first = record?.first ?? 0, end = record?.end ?? plan?.length;
  if (command === 'audit' && !plan) throw new Error('Missing render record. Supply --record PATH or use --film FILM.mjs for a structural-only audit.');
  const { video:v, audio:a, rate:[n,d] } = await probeVideo(file,true);
  const count = Number(v.nb_read_frames), fps = n/d, seconds = Number(v.duration);
  if (!(count > 0 && seconds > 0 && fps > 0)) throw new Error('Cannot determine encoded duration, rate or frame count');
  const folder = resolve(out || dirname(file));
  await mkdir(folder, { recursive: true });
  const evidence = await mkdtemp(join(folder, `${command}-`));
  const sha256 = await fileHash(file), checks = { decoded:false };
  if (record) checks.exportHash = sha256 === record.sha256;
  if (record && current) checks.timeline = isDeepStrictEqual(record.plan,current);
  if (plan) Object.assign(checks, {
    frames: count === end-first,
    rate: n * plan.rate[1] === d * plan.rate[0],
    videoDuration: Math.abs(seconds - (end-first) * plan.rate[1]/plan.rate[0]) <= 0.001,
    audioDuration: !!a && Math.abs(Number(a.duration) - seconds) <= 0.05,
    streams: v.codec_name === 'h264' && a?.codec_name === 'aac' && Number(a.sample_rate) === 48000
  });
  if (command === 'audit') checks.size = plan.size[0] === v.width && plan.size[1] === v.height;
  await ffmpeg(['-xerror','-i',file,'-map','0:v:0','-map','0:a:0?','-f','null','-']);
  checks.decoded = true;
  const sheets = contactSheets(file, evidence, { width: v.width, height: v.height, seconds }, { font: labelFont() });
  const frames = [...new Set([0,count-1,...(plan?.scenes ?? []).flatMap(s => [s.start-1,s.start,s.end-1,s.end]).map(f => f-first),...(record?.samples ?? []).map(s => s.frame-first)])].filter(f => f >= 0 && f < count).sort((a,b) => a-b);
  const decoded = await extractFrames(file,frames,join(evidence,'decoded'));
  const pictures = [];
  if (command === 'audit' && record) {
    for (const {frame,hash} of record.samples) {
      const expected = join(record.folder,`${hash}.png`), actual = decoded.get(frame-first), difference = `difference-${frame}.png`;
      const storedHash = await fileHash(expected).catch(e => { if (e.code !== 'ENOENT') throw e; return null; });
      if (!actual || storedHash !== hash) { pictures.push({frame,match:false,error:'Missing decoded frame or invalid witness hash'}); continue; }
      const result = await comparePictures(expected,actual,join(evidence,difference));
      pictures.push({frame, expected:relative(evidence,expected), actual:relative(evidence,actual), ...result, ...(!result.match && {difference})});
    }
    checks.sampledPictures = pictures.every(p => p.match);
  }
  const report = { artifact: basename(file), sha256, pictures, film: film ? basename(film) : null, checks,
    encoded: { width:v.width, height:v.height, count, fps, seconds }, audio: a ? analyseAudio(file,evidence,seconds,{}) : null,
    sheets, boundaries: frames.map(frame => ({ frame, filmFrame:first+frame, seconds:frame/fps, file:relative(evidence,decoded.get(frame)) })),
    unchecked: [pictures.length ? 'Pictures between sampled frames' : 'Match to pre-encode pictures', 'Story and claims', 'Readability and unintended overlap', 'Spoken words, sync and music balance', 'User approval'] };
  await writeFile(join(evidence,'report.json'), JSON.stringify(report,null,2)+'\n');
  await writeFile(join(evidence,'feedback.md'), `# ${command}: ${basename(file)}\n\nArtifact SHA-256: ${report.sha256}\n\nDecision: not reviewed\n\n| Time / frame | Observation | Requested change | Owning file | Verified in revision |\n| --- | --- | --- | --- | --- |\n\nRecord who watched, which frames and audio were checked, and what remains unverified.\n`);
  console.log(`${evidence}/report.json`);
  const failed = Object.keys(checks).filter(k => !checks[k]);
  if (failed.length) throw new Error(`Export failed: ${failed.join(', ')}. Inspect ${evidence}/report.json`);
}
