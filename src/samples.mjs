import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { numbered } from './media.mjs';
import { at } from './timeline.js';

/** Create a new evidence directory in request order. Repeated selectors share a single lossless picture. */
export async function captureSamples(browser, plan, frames, out, mode) {
  const folder = resolve(out);
  await mkdir(dirname(folder),{recursive:true});
  await mkdir(folder);
  try {
    const posesAt = new Map();
    for (const scene of plan.scenes) for (const [name,local] of Object.entries(scene.poses ?? {})) {
      const frame = scene.start+local;
      posesAt.set(frame,[...(posesAt.get(frame) ?? []),`${scene.id}/${name}`]);
    }
    const samples = frames.map(frame => ({frame,file:numbered(frame),scenes:at(plan,frame),poses:posesAt.get(frame) ?? []}));
    for (const frame of new Set(frames)) await browser.shot(frame,join(folder,numbered(frame)));
    const columns = Math.min(4,frames.length);
    const tiles = samples.map(s => `<figure><img src="${s.file}"><figcaption>${s.poses.length ? s.poses.join(' + ')+' · ' : ''}${s.frame} · ${s.scenes.map(v => `${v.id}:${v.local}`).join(' + ') || 'no scene'}</figcaption></figure>`).join('');
    const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sampled frames</title><style>*{box-sizing:border-box}body{margin:0}main{background:#202126;color:white;font:16px system-ui;display:grid;grid-template-columns:repeat(${columns},1fr);gap:4px;padding:4px}figure{min-width:0;margin:0}img{display:block;width:100%;height:160px;object-fit:contain;background:#101114}figcaption{padding:4px;overflow-wrap:anywhere}@media(max-width:600px){main{grid-template-columns:1fr}img{height:auto;object-fit:contain}}</style><main>${tiles}</main>`;
    await writeFile(join(folder,'sheet.html'),html);
    await browser.sheet(pathToFileURL(join(folder,'sheet.html')).href,join(folder,'sheet.png'),columns*288);
    await writeFile(join(folder,'index.json'),JSON.stringify({mode,size:plan.size,rate:plan.rate,sheet:'sheet.png',samples},null,2)+'\n');
    return join(folder,'index.json');
  } catch (error) { await rm(folder,{recursive:true,force:true}); throw error; }
}
