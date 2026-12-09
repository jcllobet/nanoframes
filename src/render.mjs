import { mkdir, mkdtemp, readFile, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { loadFilmPlan } from './film-plan.mjs';
import { at } from './timeline.js';
import { prepare } from './prepare.mjs';
import { resolveFrame } from './frame-selector.mjs';
import { captureSamples } from './samples.mjs';
import { diffPlans } from './plan-diff.mjs';
import { camera, serve } from './browser.mjs';
import { encode } from './encode.mjs';
import { numbered } from './media.mjs';
import { saveRecord, witnessFrames } from './render-record.mjs';

export async function render(command, input, options) {
  const started = performance.now();
  const file = await realpath(input), root = dirname(file);
  const wordsOnly = command === 'inspect' && options.words;
  const plan = await loadFilmPlan(file,{wordsOnly});
  if (wordsOnly) { console.log(JSON.stringify(plan.speech.words,null,2)); return; }
  if (command === 'inspect') {
    const value = options.against !== undefined ? diffPlans(JSON.parse(await readFile(options.against,'utf8')),plan) : options.frame === undefined ? plan : at(plan,resolveFrame(plan,options.frame));
    console.log(JSON.stringify(value,null,2)); return;
  }
  const boards = command === 'boards';
  let samples;
  if (boards || command === 'sample') {
    if (options.frames !== undefined) samples = options.frames.split(',').map(s => resolveFrame(plan,s));
    else if (boards) samples = [...new Set(plan.scenes.flatMap(scene => {
      const poses = Object.values(scene.poses ?? {});
      return poses.length ? poses.map(local => scene.start+local) : [scene.start];
    }))].sort((a,b) => a-b);
    if (!samples?.length || samples.length > 48 || !options.out) throw new Error(`${command}: use --out NEW_DIR and select 1–48 pictures with --frames`);
  }
  const first = samples ? Math.min(...samples) : resolveFrame(plan,options.frame ?? options.from ?? 0);
  const end = samples ? Math.max(...samples)+1 : command === 'still' ? first+1 : resolveFrame(plan,options.to ?? plan.length,true);
  if (end <= first) throw new Error('Empty frame range: --to is exclusive and must be after --from');
  const scale = options.scale === undefined ? (command === 'rough' ? 0.5 : 1) : Number(options.scale);
  if (!Number.isFinite(scale) || scale < 0.25 || scale > 4) throw new Error('--scale must be a number between 0.25 and 4');
  const timeout = options.timeout ?? '30';
  if (!/^\d+$/.test(timeout) || Number(timeout) > 2147483) {
    throw new Error('--timeout takes whole seconds from 0 to 2147483');
  }
  const out = resolve(options.out ?? (command === 'still' ? 'frame.png' : 'film.mp4'));
  if (!samples && command !== 'preview' && !out.toLowerCase().endsWith(command === 'still' ? '.png' : '.mp4')) {
    throw new Error('Expected .png for still or .mp4 for render');
  }
  const witnesses = witnessFrames(plan,first,end,options.witness === undefined ? [] : options.witness.split(',').map(s => resolveFrame(plan,s)));
  const { folders, extracted } = await prepare(root,plan,first,end,samples,scale);
  if (!samples) console.log(`Prepared ${extracted} new footage frames`);
  const server = await serve(root,plan,folders,boards);
  let browser, temp;
  try {
    if (command === 'preview') {
      console.log(server.url);
      await new Promise(ok => { process.once('SIGINT',ok); process.once('SIGTERM',ok); }); return;
    }
    browser = await camera(server.url,plan.size,scale,Number(timeout) * 1000);
    if (samples) {
      console.log(await captureSamples(browser,plan,samples,options.out,boards?'boards':'sample')); return;
    }
    await mkdir(dirname(out),{ recursive:true });
    if (command === 'still') await browser.shot(first,out);
    else {
      temp = await mkdtemp(join(tmpdir(),'nanoframes-'));
      await browser.captureRange(first, end, f => join(temp, numbered(f)));
      await encode(root,plan,temp,first,end,out);
      await saveRecord(out,plan,first,end,witnesses,temp,scale);
    }
    const seconds = ((performance.now() - started) / 1000).toFixed(2);
    console.log(`${out} (${end-first} frame${end-first === 1 ? '' : 's'} in ${seconds}s)`);
  } finally { try { await browser?.close(); } finally { await server.close(); if (temp) await rm(temp,{ recursive:true,force:true }); } }
}
