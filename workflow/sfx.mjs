import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { ffmpeg } from '../src/media.mjs';

const execFileAsync = promisify(execFile);
const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const SFX_DIR = join(ROOT, 'sfx');
export const MANIFEST_PATH = join(SFX_DIR, 'manifest.json');
const UA = 'Nanoframes/0.1 (CC0 SFX)';
const RATE = 48000;
const PEAK_TARGET = Math.pow(10, -1 / 20);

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

function isolateOneShot(left, right) {
  const n = left.length, win = Math.round(0.005 * RATE), hop = Math.round(0.002 * RATE);
  const rms = [];
  let peakRms = 0;
  for (let start = 0; start < Math.max(1, n - win); start += hop) {
    let s = 0;
    const end = Math.min(n, start + win);
    for (let i = start; i < end; i++) s += 0.5 * (left[i] * left[i] + right[i] * right[i]);
    const v = Math.sqrt(s / win);
    rms.push([start, v]);
    if (v > peakRms) peakRms = v;
  }
  if (peakRms < 1e-5) return [left, right];
  const active = peakRms * Math.pow(10, -22 / 20), quiet = peakRms * Math.pow(10, -32 / 20);
  const first = rms.findIndex(([, v]) => v >= active);
  if (first < 0) return [left, right];
  let quietRun = 0, quietStart = 0;
  for (let i = first + 1; i < rms.length; i++) {
    const [pos, v] = rms[i];
    if (v < quiet) {
      if (quietRun === 0) quietStart = pos;
      quietRun++;
    } else {
      if (quietRun * hop >= Math.round(0.025 * RATE) && v >= active * 0.65) {
        const cut = Math.min(n, quietStart + Math.round(0.012 * RATE));
        return [left.slice(0, cut), right.slice(0, cut)];
      }
      quietRun = 0;
    }
  }
  return [left, right];
}

/** Master a 48 kHz stereo 16-bit PCM WAV buffer: DC filter, silence trim, -1 dBFS peak normalization, and hit/gain metrics. */
export function masterWav(wavBuffer, { oneShot = false } = {}) {
  const dataOffset = wavBuffer.indexOf(Buffer.from('data'));
  if (dataOffset < 0) throw new Error('Invalid WAV buffer');
  const pcm = wavBuffer.subarray(dataOffset + 8);
  const frames = Math.floor(pcm.length / 4);
  let left = new Float64Array(frames), right = new Float64Array(frames);
  for (let i = 0; i < frames; i++) {
    left[i] = pcm.readInt16LE(i * 4) / 32768;
    right[i] = pcm.readInt16LE(i * 4 + 2) / 32768;
  }

  const pole = Math.exp((-2 * Math.PI * 20) / RATE);
  for (const ch of [left, right]) {
    let x1 = 0, y1 = 0;
    for (let i = 0; i < ch.length; i++) {
      const y = ch[i] - x1 + pole * y1;
      x1 = ch[i]; y1 = y; ch[i] = y;
    }
  }
  if (oneShot) [left, right] = isolateOneShot(left, right);

  let peak = 0;
  for (let i = 0; i < left.length; i++) peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
  if (peak < 1e-4) throw new Error('Audio is silent');

  const leadThresh = peak * Math.pow(10, (oneShot ? -38 : -48) / 20);
  const tailThresh = peak * Math.pow(10, (oneShot ? -44 : -56) / 20);
  let start = 0, end = left.length;
  while (start < end && Math.abs(left[start]) < leadThresh && Math.abs(right[start]) < leadThresh) start++;
  while (end > start + 1 && Math.abs(left[end - 1]) < tailThresh && Math.abs(right[end - 1]) < tailThresh) end--;
  start = Math.max(0, start - Math.round(0.002 * RATE));
  end = Math.min(left.length, end + Math.round(0.015 * RATE));

  const outL = left.slice(start, end), outR = right.slice(start, end), n = outL.length;
  const fadeIn = Math.min(Math.round(0.0015 * RATE), n);
  for (let i = 0; i < fadeIn; i++) {
    const g = 0.5 - 0.5 * Math.cos((Math.PI * i) / fadeIn);
    outL[i] *= g; outR[i] *= g;
  }
  const fadeOut = Math.min(Math.round(0.01 * RATE), n);
  for (let i = 0; i < fadeOut; i++) {
    const g = i / fadeOut;
    outL[n - 1 - i] *= g; outR[n - 1 - i] *= g;
  }

  let finalPeak = 0;
  for (let i = 0; i < n; i++) finalPeak = Math.max(finalPeak, Math.abs(outL[i]), Math.abs(outR[i]));
  const scale = PEAK_TARGET / finalPeak;
  for (let i = 0; i < n; i++) { outL[i] *= scale; outR[i] *= scale; }

  const win = Math.round(0.01 * RATE), loud = Math.round(0.1 * RATE), powers = new Float64Array(n);
  for (let i = 0; i < n; i++) powers[i] = 0.5 * (outL[i] * outL[i] + outR[i] * outR[i]);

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

  const data = Buffer.alloc(n * 4);
  for (let i = 0; i < n; i++) {
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, outL[i])) * 32767), i * 4);
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, outR[i])) * 32767), i * 4 + 2);
  }
  const head = Buffer.alloc(44);
  head.write('RIFF', 0); head.writeUInt32LE(36 + data.length, 4); head.write('WAVE', 8); head.write('fmt ', 12);
  head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22); head.writeUInt32LE(RATE, 24);
  head.writeUInt32LE(RATE * 4, 28); head.writeUInt16LE(4, 32); head.writeUInt16LE(16, 34); head.write('data', 36);
  head.writeUInt32LE(data.length, 40);

  return {
    wav: Buffer.concat([head, data]),
    seconds: Number((n / RATE).toFixed(3)),
    hit: Number(Math.max(0, (hitIdx - win / 2) / RATE).toFixed(3)),
    gain: Number(gain.toFixed(2)),
  };
}

async function transcodeAndMaster(rawBytes, extHint, outFile) {
  const dir = await mkdtemp(join(tmpdir(), 'nanoframes-sfx-'));
  try {
    const src = join(dir, `in${extHint || '.bin'}`), decoded = join(dir, 'decoded.wav');
    await writeFile(src, rawBytes);
    await ffmpeg(['-y', '-i', src, '-t', '10', '-ar', String(RATE), '-ac', '2', '-c:a', 'pcm_s16le', decoded]);
    const result = masterWav(await readFile(decoded));
    await mkdir(dirname(outFile), { recursive: true });
    await writeFile(outFile, result.wav);
    return { seconds: result.seconds, hit: result.hit, gain: result.gain };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

async function downloadAudio(url, { referer, archiveEntry, zipCache } = {}) {
  const fetchArchive = async () => {
    let target = url;
    if (url.startsWith('https://kenney.nl/download-link/')) {
      target = (await fetchJson(url, referer ? { Referer: referer } : {})).url;
    }
    return fetchBytes(target, referer ? { Referer: referer } : {});
  };
  if (!archiveEntry) {
    const bytes = await fetchArchive();
    return { bytes, ext: extname(url.split('?')[0]) || '.bin' };
  }
  const dir = await mkdtemp(join(tmpdir(), 'nanoframes-zip-'));
  try {
    const zipBytes = zipCache?.get(url) ?? await fetchArchive();
    if (zipCache && !zipCache.has(url)) zipCache.set(url, zipBytes);
    const zipPath = join(dir, 'pack.zip');
    await writeFile(zipPath, zipBytes);
    const { stdout } = await execFileAsync('unzip', ['-p', zipPath, archiveEntry], { encoding: 'buffer', maxBuffer: 64 * 1024 * 1024 });
    return { bytes: stdout, ext: extname(archiveEntry) || '.ogg' };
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
  const params = new URLSearchParams({
    query,
    filter: 'license:"Creative Commons 0" duration:[0.05 TO 12]',
    fields: 'name,duration,url,previews',
    page_size: String(limit),
    token,
  });
  const data = await fetchJson(`https://freesound.org/apiv2/search/text/?${params}`);
  return (data.results || [])
    .map(r => ({
      source: 'freesound',
      license: 'CC0 1.0',
      title: r.name,
      seconds: r.duration ? Number(r.duration.toFixed(2)) : null,
      url: r.previews?.['preview-hq-mp3'] || r.previews?.['preview-lq-mp3'],
      page: r.url,
    }))
    .filter(r => r.url);
}

async function searchHashmap(query, limit, sourceFilter = null) {
  const { effects } = await readManifest();
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  return Object.entries(effects)
    .filter(([slug, m]) => {
      if (sourceFilter && m.source !== sourceFilter) return false;
      if (!sourceFilter && m.license !== 'CC0 1.0') return false;
      const hay = `${slug} ${m.source} ${m.category} ${m.use} ${m.archiveEntry || ''}`.toLowerCase();
      return tokens.every(t => hay.includes(t));
    })
    .slice(0, limit)
    .map(([slug, m]) => ({
      slug,
      source: m.source,
      license: m.license,
      title: `${slug} — ${m.use}`,
      seconds: m.seconds ?? null,
      url: m.url || join('sfx', m.file),
      ...(m.archiveEntry ? { archiveEntry: m.archiveEntry } : {}),
      page: m.page || join('sfx', m.file),
    }));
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
    .map(([slug, m]) => ({
      slug,
      ...m,
      local: existsSync(join(SFX_DIR, m.file)) ? join('sfx', m.file) : null,
    }));

  if (json) console.log(JSON.stringify(rows, null, 2));
  else {
    for (const r of rows) {
      const timing = `${r.seconds}s hit=${r.hit}s gain=${r.gain}`;
      console.log(`${r.slug.padEnd(28)} ${r.source.padEnd(11)} ${r.category.padEnd(11)} ${timing.padEnd(26)} ${r.local || r.url}`);
    }
    console.log(`\n${rows.length} sound effect(s)`);
  }
  return rows;
}

async function queryRemoteOrHashmap(query, { source = 'all', limit = 5 } = {}) {
  if (!query) throw new Error('sfx search requires a QUERY');
  const max = Math.max(1, Math.min(20, Number(limit) || 5));
  if (source === 'kenney' || source === 'opengameart' || source === 'elevenlabs') {
    return { results: await searchHashmap(query, max, source), errors: [] };
  }
  const tasks = [];
  if (source === 'all' || source === 'cc0') tasks.push(['hashmap', () => searchHashmap(query, max)]);
  if (source === 'all' || source === 'openverse') tasks.push(['openverse', () => searchOpenverse(query, max)]);
  if (source === 'freesound') tasks.push(['freesound', () => searchFreesound(query, max)]);
  if (source === 'wikimedia') tasks.push(['wikimedia', () => searchOpenverse(query, max, 'wikimedia_audio')]);
  if (!tasks.length) throw new Error(`Unknown SFX source: ${source}`);

  const settled = await Promise.allSettled(tasks.map(([, fn]) => fn()));
  const results = [], errors = [];
  settled.forEach((outcome, i) => {
    if (outcome.status === 'fulfilled') results.push(...outcome.value);
    else errors.push({ source: tasks[i][0], error: outcome.reason?.message || String(outcome.reason) });
  });
  return { results, errors };
}

async function searchSfx(query, { source = 'all', limit = '5', json = false } = {}) {
  const { results, errors } = await queryRemoteOrHashmap(query, { source, limit });
  if (json) console.log(JSON.stringify({ query, results, errors }, null, 2));
  else {
    for (const r of results) {
      const dur = r.seconds != null ? `${r.seconds}s` : '—';
      const extra = r.archiveEntry ? ` [${r.archiveEntry}]` : '';
      const slug = r.slug ? ` (${r.slug})` : '';
      console.log(`[${r.source}] ${r.title}${slug} (${dur}, ${r.license})\n  url: ${r.url}${extra}\n  page: ${r.page}`);
    }
    for (const e of errors) console.error(`warn [${e.source}]: ${e.error}`);
    console.log(`\n${results.length} result(s) for "${query}"`);
  }
  return results;
}

async function getSfx(target, { out, source = 'openverse', entry, json = false } = {}) {
  if (!target) throw new Error('sfx get requires SLUG_OR_URL_OR_QUERY');
  if (!out) throw new Error('sfx get requires --out FILE.wav');
  const outPath = resolve(out);
  const { effects } = await readManifest();
  let result;

  if (effects[target]) {
    const meta = effects[target];
    const localPath = join(SFX_DIR, meta.file);
    if (existsSync(localPath)) {
      await mkdir(dirname(outPath), { recursive: true });
      await copyFile(localPath, outPath);
      result = { ...meta, file: outPath, slug: target };
    } else if (meta.url) {
      const { bytes, ext } = await downloadAudio(meta.url, { referer: meta.page, archiveEntry: meta.archiveEntry });
      const stats = await transcodeAndMaster(bytes, ext, outPath);
      result = { ...meta, ...stats, file: outPath, slug: target };
    } else {
      throw new Error(`Local SFX missing and has no remote URL: ${target}`);
    }
  } else if (/^https?:\/\//i.test(target)) {
    const { bytes, ext } = await downloadAudio(target, { archiveEntry: entry });
    const stats = await transcodeAndMaster(bytes, ext, outPath);
    result = { file: outPath, source: 'url', url: target, ...(entry ? { archiveEntry: entry } : {}), ...stats };
  } else {
    const { results } = await queryRemoteOrHashmap(target, { source, limit: 3 });
    const pick = results[0];
    if (!pick) throw new Error(`No CC0 SFX found for "${target}" on ${source}`);
    const { bytes, ext } = await downloadAudio(pick.url, { referer: pick.page, archiveEntry: entry || pick.archiveEntry });
    const stats = await transcodeAndMaster(bytes, ext, outPath);
    result = { file: outPath, ...pick, ...stats };
  }

  if (json) console.log(JSON.stringify(result, null, 2));
  else console.log(`${result.file} (${result.seconds}s, hit=${result.hit}s, gain=${result.gain}, ${result.source}, ${result.license || 'direct'})`);
  return result;
}

async function pullCc0({ force = false } = {}) {
  const manifest = await readManifest();
  const zipCache = new Map();
  let updated = 0;
  for (const [slug, meta] of Object.entries(manifest.effects)) {
    if (meta.license !== 'CC0 1.0' || !meta.url) continue;
    const target = join(SFX_DIR, meta.file);
    if (existsSync(target) && !force) continue;
    const { bytes, ext } = await downloadAudio(meta.url, { referer: meta.page, archiveEntry: meta.archiveEntry, zipCache });
    const stats = await transcodeAndMaster(bytes, ext, target);
    Object.assign(meta, stats);
    updated++;
    console.log(`${slug.padEnd(28)} ok  ${stats.seconds}s hit=${stats.hit}s gain=${stats.gain}`);
  }
  if (updated) await writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n');
  console.log(`${updated ? `Updated ${updated}` : 'All'} CC0 effects ready in ${join(SFX_DIR, 'cc0')}`);
}

export const sfxSteps = {
  list: opts => listSfx(opts),
  search: (query, opts) => searchSfx(query, opts),
  get: (target, opts) => getSfx(target, opts),
  pull: opts => pullCc0(opts),
};
