import { createWriteStream } from 'node:fs';
import { mkdir, mkdtemp, rename, rm, stat } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { registerReference, shots, sheet, audio } from './reference.mjs';
import { run } from '../src/media.mjs';

async function download(url, path) {
  if (url.username || url.password) throw new Error('Use a direct media link without embedded credentials');
  const res = await fetch(url, { signal: AbortSignal.timeout(120000) });
  if (!res.ok) throw new Error(`Download failed: HTTP ${res.status}. Supply a local copy instead.`);
  let bytes = 0;
  await pipeline(res.body, new Transform({ transform(chunk, encoding, done) {
    bytes += chunk.length;
    done(bytes > 512 * 1024 ** 2 ? new Error('Reference exceeds 512 MiB. Supply a local copy.') : null, chunk);
  } }), createWriteStream(path, { flags: 'wx' }));
  const data = await run('ffprobe', ['-v','error','-protocol_whitelist','file','-f','mov','-show_streams','-of','json',path]).catch(error => { throw new Error(`Expected a direct MP4 link. Supply a local video instead. ${error.message}`); });
  const streams = JSON.parse(data).streams;
  if (!streams.some(s => s.codec_type === 'video')) throw new Error('Expected a direct MP4 video. Supply a local copy, not a publisher page.');
}

export async function study(input, { dir = '.', id }) {
  const url = /^https?:\/\//i.test(input) ? new URL(input) : null;
  id ??= basename(url?.pathname || input).replace(/\.[^.]+$/, '').replace(/[^\w-]+/g, '-');
  if (!/^[a-zA-Z0-9][\w-]*$/.test(id)) throw new Error('Choose a short reference slug with --id');
  const root = resolve(dir), refs = join(root, 'references'), target = join(refs, id);
  await mkdir(refs, { recursive: true });
  if (await stat(target).catch(e => { if (e.code !== 'ENOENT') throw e; })) throw new Error(`Reference already exists: ${target}. Choose a new --id or use teardown to refine it.`);
  const temp = await mkdtemp(join(refs, '.study-'));
  try {
    const file = url ? join(temp, 'source.mp4') : resolve(input);
    if (url) await download(url, file);
    const options = { dir: temp, id };
    await registerReference(file, { ...options, ...(url ? { url: url.origin + url.pathname, platform: 'file' } : {}) });
    shots(options);
    sheet(options);
    audio(options);
    await rename(join(temp, 'references', id), target);
    console.log(`Evidence: ${target}. Open the sheets; use the study skill to write and validate style.json and the beat sheet.`);
  } finally { await rm(temp, { recursive: true, force: true }); }
}
