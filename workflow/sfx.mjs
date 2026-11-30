import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { ffmpeg, run } from '../src/media.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const SFX_DIR = join(ROOT, 'sfx');
export const MANIFEST_PATH = join(SFX_DIR, 'manifest.json');
const UA = 'Nanoframes/0.1 (CC0 SFX)';
const RATE = 48000;

async function readManifest() {
  return JSON.parse(await readFile(MANIFEST_PATH, 'utf8'));
}

async function fetchJson(url, headers = {}) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, ...headers }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function fetchBytes(url, headers = {}) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, ...headers }, signal: AbortSignal.timeout(45000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

function measurePcm(pcm) {
  const n = Math.floor(pcm.length / 4);
  if (n < 1) throw new Error('Audio is silent');
  const win = Math.round(0.01 * RATE), loud = Math.round(0.1 * RATE);
  const powers = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const l = pcm.readInt16LE(i * 4) / 32768, r = pcm.readInt16LE(i * 4 + 2) / 32768;
    powers[i] = 0.5 * (l * l + r * r);
  }
  let best = 0, sum = 0, hitIdx = 0;
  const env = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    sum += powers[i];
    if (i >= win) sum -= powers[i - win];
    env[i] = sum;
    if (sum > best) best = sum;
  }
  for (let i = 0; i < n; i++) { if (env[i] >= best * 0.5) { hitIdx = i; break; } }
  let loudest = 1e-12;
  sum = 0;
  const denom = Math.min(loud, n);
  for (let i = 0; i < n; i++) {
    sum += powers[i];
    if (i >= loud) sum -= powers[i - loud];
    loudest = Math.max(loudest, sum / denom);
  }
  const gain = Math.min(0.85, Math.max(0.05, Math.pow(10, (-28 - 10 * Math.log10(loudest)) / 20)));
  return {
    seconds: Number((n / RATE).toFixed(3)),
    hit: Number(Math.max(0, (hitIdx - win / 2) / RATE).toFixed(3)),
    gain: Number(gain.toFixed(2)),
  };
}

/** Master raw audio bytes via FFmpeg (DC highpass, silence trim, -1 dBFS peak normalization) to FLAC or WAV and return {seconds, hit, gain}. */
export async function masterAudio(rawBytes, extHint, outFile, { oneShot = false } = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'nanoframes-sfx-'));
  try {
    const src = join(dir, `in${extHint || '.bin'}`);
    const trimmed = join(dir, 'trimmed.wav');
    const pcmOut = join(dir, 'norm.s16');
    await writeFile(src, rawBytes);
    const leadDb = oneShot ? -38 : -48, tailDb = oneShot ? -44 : -56;
    const trimFilter = `highpass=f=20,silenceremove=start_periods=1:start_threshold=${leadDb}dB:detection=peak,areverse,silenceremove=start_periods=1:start_threshold=${tailDb}dB:detection=peak,areverse`;
    await ffmpeg(['-y', '-i', src, '-t', '10', '-af', trimFilter, '-ar', String(RATE), '-ac', '2', '-c:a', 'pcm_s16le', trimmed]);

    const volOut = await run('ffmpeg', ['-hide_banner', '-i', trimmed, '-af', 'volumedetect', '-f', 'null', '-']).catch(e => e.message);
    const peakMatch = String(volOut).match(/max_volume:\s*([-\d.]+)\s*dB/);
    const maxDb = peakMatch ? Number(peakMatch[1]) : -1;
    if (!Number.isFinite(maxDb) || maxDb < -70) throw new Error('Audio is silent');
    const boostDb = (-1 - maxDb).toFixed(2);
    const codec = outFile.toLowerCase().endsWith('.wav') ? ['-c:a', 'pcm_s16le'] : ['-c:a', 'flac', '-compression_level', '8'];

    await mkdir(dirname(outFile), { recursive: true });
    await ffmpeg(['-y', '-i', trimmed, '-af', `volume=${boostDb}dB,afade=t=in:st=0:d=0.002`, '-ar', String(RATE), '-ac', '2', ...codec, outFile]);
    await ffmpeg(['-y', '-i', outFile, '-f', 's16le', '-ar', String(RATE), '-ac', '2', pcmOut]);
    return measurePcm(await readFile(pcmOut));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

async function searchOpenverse(query, limit, sourceFilter = null) {
  const params = new URLSearchParams({ q: query, license: 'cc0', page_size: String(Math.min(20, Math.max(limit * 2, 10))) });
  if (sourceFilter) params.set('source', sourceFilter);
  const data = await fetchJson(`https://api.openverse.org/v1/audio/?${params}`);
  return (data.results || [])
    .filter(r => r.license === 'cc0' && r.url && (r.duration || 0) <= 15000)
    .sort((a, b) => ((a.duration || 0) > 6000 ? 1 : 0) - ((b.duration || 0) > 6000 ? 1 : 0))
    .slice(0, limit)
    .map(r => ({
      source: sourceFilter || `openverse:${r.source || 'audio'}`,
      license: 'CC0 1.0',
      title: r.title || 'Untitled',
      seconds: r.duration ? Number((r.duration / 1000).toFixed(2)) : null,
      url: r.url,
      page: r.foreign_landing_url || r.url,
    }));
}

async function searchFreesound(query, limit) {
  const token = process.env.FREESOUND_API_KEY;
  if (!token) return searchOpenverse(query, limit, 'freesound');
  const params = new URLSearchParams({ query, filter: 'license:"Creative Commons 0" duration:[0.05 TO 12]', fields: 'name,duration,url,previews', page_size: String(limit), token });
  const data = await fetchJson(`https://freesound.org/apiv2/search/text/?${params}`);
  return (data.results || [])
    .map(r => ({ source: 'freesound', license: 'CC0 1.0', title: r.name, seconds: r.duration ? Number(r.duration.toFixed(2)) : null, url: r.previews?.['preview-hq-mp3'], page: r.url }))
    .filter(r => r.url);
}

async function searchHashmap(query, limit, sourceFilter = null) {
  const { effects } = await readManifest();
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  return Object.entries(effects)
    .filter(([slug, m]) => (!sourceFilter ? m.license === 'CC0 1.0' : m.source === sourceFilter) && tokens.every(t => `${slug} ${m.source} ${m.category} ${m.use}`.toLowerCase().includes(t)))
    .slice(0, limit)
    .map(([slug, m]) => ({ slug, source: m.source, license: m.license, title: `${slug} — ${m.use}`, seconds: m.seconds ?? null, url: m.url || join('sfx', m.file), page: m.page || join('sfx', m.file) }));
}

function matchesSource(entry, source) {
  if (source === 'all') return true;
  if (source === 'cc0') return entry.license === 'CC0 1.0';
  if (source === 'openverse') return entry.source === 'freesound' || entry.source === 'wikimedia';
  return entry.source === source;
}

async function listSfx({ source = 'all', query = '', json = false } = {}) {
  const { effects } = await readManifest();
  const q = query.trim().toLowerCase();
  const rows = Object.entries(effects)
    .filter(([slug, m]) => matchesSource(m, source) && (!q || `${slug} ${m.source} ${m.category} ${m.use}`.toLowerCase().includes(q)))
    .map(([slug, m]) => ({ slug, ...m, local: existsSync(join(SFX_DIR, m.file)) ? join('sfx', m.file) : null }));
  if (json) console.log(JSON.stringify(rows, null, 2));
  else {
    for (const r of rows) console.log(`${r.slug.padEnd(28)} ${r.source.padEnd(11)} ${r.category.padEnd(11)} ${`${r.seconds}s hit=${r.hit}s gain=${r.gain}`.padEnd(26)} ${r.local || r.url}`);
    console.log(`\n${rows.length} sound effect(s)`);
  }
  return rows;
}

async function queryRemoteOrHashmap(query, { source = 'all', limit = 5 } = {}) {
  if (!query) throw new Error('sfx search requires a QUERY');
  const max = Math.max(1, Math.min(20, Number(limit) || 5));
  if (['kenney', 'opengameart', 'elevenlabs'].includes(source)) return { results: await searchHashmap(query, max, source), errors: [] };
  const tasks = [];
  if (source === 'all' || source === 'cc0') tasks.push(['hashmap', () => searchHashmap(query, max)]);
  if (source === 'all' || source === 'openverse') tasks.push(['openverse', () => searchOpenverse(query, max)]);
  if (source === 'freesound') tasks.push(['freesound', () => searchFreesound(query, max)]);
  if (source === 'wikimedia') tasks.push(['wikimedia', () => searchOpenverse(query, max, 'wikimedia_audio')]);
  if (!tasks.length) throw new Error(`Unknown SFX source: ${source}`);
  const settled = await Promise.allSettled(tasks.map(([, fn]) => fn()));
  const results = [], errors = [];
  settled.forEach((o, i) => (o.status === 'fulfilled' ? results.push(...o.value) : errors.push({ source: tasks[i][0], error: o.reason?.message || String(o.reason) })));
  return { results, errors };
}

async function searchSfx(query, { source = 'all', limit = '5', json = false } = {}) {
  const { results, errors } = await queryRemoteOrHashmap(query, { source, limit });
  if (json) console.log(JSON.stringify({ query, results, errors }, null, 2));
  else {
    for (const r of results) console.log(`[${r.source}] ${r.title}${r.slug ? ` (${r.slug})` : ''} (${r.seconds ?? '—'}s, ${r.license})\n  url: ${r.url}\n  page: ${r.page}`);
    for (const e of errors) console.error(`warn [${e.source}]: ${e.error}`);
    console.log(`\n${results.length} result(s) for "${query}"`);
  }
  return results;
}

async function getSfx(target, { out, source = 'openverse', json = false } = {}) {
  if (!target || !out) throw new Error('sfx get requires SLUG_OR_URL_OR_QUERY and --out FILE.(flac|wav)');
  const outPath = resolve(out);
  const { effects } = await readManifest();
  let result;

  if (effects[target] && existsSync(join(SFX_DIR, effects[target].file))) {
    const meta = effects[target], localPath = join(SFX_DIR, meta.file);
    await mkdir(dirname(outPath), { recursive: true });
    if (extname(outPath).toLowerCase() === extname(localPath).toLowerCase()) await copyFile(localPath, outPath);
    else await ffmpeg(['-y', '-i', localPath, '-ar', String(RATE), '-ac', '2', ...(outPath.endsWith('.wav') ? ['-c:a', 'pcm_s16le'] : ['-c:a', 'flac']), outPath]);
    result = { ...meta, file: outPath, slug: target };
  } else if (/^https?:\/\//i.test(target)) {
    const bytes = await fetchBytes(target);
    const stats = await masterAudio(bytes, extname(target.split('?')[0]) || '.bin', outPath);
    result = { file: outPath, source: 'url', url: target, ...stats };
  } else {
    const { results } = await queryRemoteOrHashmap(target, { source, limit: 3 });
    const pick = results[0];
    if (!pick) throw new Error(`No CC0 SFX found for "${target}" on ${source}`);
    const bytes = await fetchBytes(pick.url);
    const stats = await masterAudio(bytes, extname(pick.url.split('?')[0]) || '.bin', outPath);
    result = { ...pick, ...stats, file: outPath };
  }

  if (json) console.log(JSON.stringify(result, null, 2));
  else console.log(`${result.file} (${result.seconds}s, hit=${result.hit}s, gain=${result.gain}, ${result.source}, ${result.license || 'direct'})`);
  return result;
}

export const sfxSteps = {
  list: opts => listSfx(opts),
  search: (query, opts) => searchSfx(query, opts),
  get: (target, opts) => getSfx(target, opts),
};
