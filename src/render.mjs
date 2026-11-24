import { mkdir, mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { at, compile } from './timeline.js';
import { prepare } from './prepare.mjs';
import { camera, serve } from './browser.mjs';
import { encode } from './encode.mjs';
import { numbered } from './media.mjs';

export async function render(command, input, options) {
  const file = await realpath(input), root = dirname(file);
  const plan = compile((await import(pathToFileURL(file))).default);
  if (command === 'inspect') {
    console.log(JSON.stringify(options.frame === undefined ? plan : at(plan, Number(options.frame)), null, 2)); return;
  }
  const first = Number(options.frame ?? options.from ?? 0), end = command === 'still' ? first+1 : Number(options.to ?? plan.length);
  at(plan,first); at(plan,end-1);
  if (end <= first) throw new Error('Empty frame range');
  const { folders, extracted } = await prepare(root,plan,first,end);
  console.log(`Prepared ${extracted} new footage frames`);
  const server = await serve(root,plan,folders);
  let browser, temp;
  try {
    if (command === 'preview') {
      console.log(server.url);
      await new Promise(ok => { process.once('SIGINT',ok); process.once('SIGTERM',ok); }); return;
    }
    const out = resolve(options.out ?? (command === 'still' ? 'frame.png' : 'film.mp4'));
    if (!out.toLowerCase().endsWith(command === 'still' ? '.png' : '.mp4')) throw new Error('Expected .png for still or .mp4 for render');
    await mkdir(dirname(out),{ recursive:true });
    browser = await camera(server.url,plan.size);
    if (command === 'still') await browser.shot(first,out);
    else {
      temp = await mkdtemp(join(tmpdir(),'nanoframes-'));
      for (let f=first; f<end; f++) await browser.shot(f,join(temp,numbered(f)));
      await encode(root,plan,temp,first,end,out);
    }
    console.log(`${out} (${end-first} frame${end-first === 1 ? '' : 's'})`);
  } finally { try { await browser?.close(); } finally { await server.close(); if (temp) await rm(temp,{ recursive:true,force:true }); } }
}
