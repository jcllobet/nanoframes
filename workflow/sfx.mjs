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
const SFX_DIR = join(ROOT, 'sfx');
const CC0_DIR = join(SFX_DIR, 'cc0');
const UA = 'Nanoframes/0.1 (CC0 SFX search)';
const RATE = 48000;
const PEAK_TARGET = Math.pow(10, -1 / 20);

async function readJson(path) {
  return existsSync(path) ? JSON.parse(await readFile(path, 'utf8')) : null;
}

async function fetchJson(url, headers = {}) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, ...headers }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function fetchText(url, headers = {}) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, ...headers }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

async function fetchBytes(url, headers = {}) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, ...headers }, signal: AbortSignal.timeout(45000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

async function extractZipEntry(zipPath, entry) {
  const { stdout } = await execFileAsync('unzip', ['-p', zipPath, entry], { encoding: 'buffer', maxBuffer: 64 * 1024 * 1024 });
  return stdout;
}

async function listZipEntries(zipPath) {
  const { stdout } = await execFileAsync('unzip', ['-Z1', zipPath], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
  return stdout.split('\n').map(s => s.trim()).filter(Boolean);
}

function measureAndMasterPcm(wavBuffer) {
  const headerLen = wavBuffer.indexOf(Buffer.from('data')) + 8;
  const pcm = wavBuffer.subarray(headerLen);
  const frames = Math.floor(pcm.length / 4);
  const left = new Float64Array(frames);
  const right = new Float64Array(frames);
  for (let i = 0; i < frames; i++) {
    left[i] = pcm.readInt16LE(i * 4) / 32768;
    right[i] = pcm.readInt16LE(i * 4 + 2) / 32768;
  }

  const pole = Math.exp((-2 * Math.PI * 20) / RATE);
  for (const ch of [left, right]) {
    let x1 = 0, y1 = 0;
    for (let i = 0; i < ch.length; i++) {
      const y = ch[i] - x1 + pole * y1;
      x1 = ch[i];
      y1 = y;
      ch[i] = y;
    }
  }

  let peak = 0;
  for (let i = 0; i < frames; i++) peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
  if (peak < 1e-4) throw new Error('Audio is silent');

  const leadThresh = peak * Math.pow(10, -46 / 20);
  const tailThresh = peak * Math.pow(10, -54 / 20);
  let start = 0;
  while (start < frames && Math.abs(left[start]) < leadThresh && Math.abs(right[start]) < leadThresh) start++;
  let end = frames;
  while (end > start + 1 && Math.abs(left[end - 1]) < tailThresh && Math.abs(right[end - 1]) < tailThresh) end--;
  start = Math.max(0, start - Math.round(0.002 * RATE));
  end = Math.min(frames, end + Math.round(0.015 * RATE));

  const n = end - start;
  const outL = left.slice(start, end);
  const outR = right.slice(start, end);
  const fadeIn = Math.min(Math.round(0.0015 * RATE), n);
  for (let i = 0; i < fadeIn; i++) {
    const g = 0.5 - 0.5 * Math.cos((Math.PI * i) / fadeIn);
    outL[i] *= g;
    outR[i] *= g;
  }
  const fadeOut = Math.min(Math.round(0.01 * RATE), n);
  for (let i = 0; i < fadeOut; i++) {
    const g = i / fadeOut;
    outL[n - 1 - i] *= g;
    outR[n - 1 - i] *= g;
  }

  let finalPeak = 0;
  for (let i = 0; i < n; i++) finalPeak = Math.max(finalPeak, Math.abs(outL[i]), Math.abs(outR[i]));
  const scale = PEAK_TARGET / finalPeak;
  for (let i = 0; i < n; i++) {
    outL[i] *= scale;
    outR[i] *= scale;
  }

  const win = Math.round(0.01 * RATE);
  const loud = Math.round(0.1 * RATE);
  const powers = new Float64Array(n);
  for (let i = 0; i < n; i++) powers[i] = 0.5 * (outL[i] * outL[i] + outR[i] * outR[i]);

  const env = new Float64Array(n);
  let best = 0, sum = 0;
  for (let i = 0; i < n; i++) {
    sum += powers[i];
    if (i >= win) sum -= powers[i - win];
    env[i] = sum;
    if (sum > best) best = sum;
  }
  let hitIdx = 0;
  for (let i = 0; i < n; i++) {
    if (env[i] >= best * 0.5) { hitIdx = i; break; }
  }
  const hit = Math.max(0, (hitIdx - win / 2) / RATE);

  let loudest = 1e-12;
  sum = 0;
  const denom = Math.min(loud, n);
  for (let i = 0; i < n; i++) {
    sum += powers[i];
    if (i >= loud) sum -= powers[i - loud];
    loudest = Math.max(loudest, sum / denom);
  }
  const loudestDb = 10 * Math.log10(loudest);
  const gain = Math.min(0.85, Math.max(0.05, Math.pow(10, (-28 - loudestDb) / 20)));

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
    hit: Number(hit.toFixed(3)),
    gain: Number(gain.toFixed(2)),
  };
}

async function transcodeAndMaster(rawBytes, extHint, outFile) {
  const dir = await mkdtemp(join(tmpdir(), 'nanoframes-sfx-'));
  try {
    const src = join(dir, `in${extHint || '.bin'}`);
    const decoded = join(dir, 'decoded.wav');
    await writeFile(src, rawBytes);
    await ffmpeg(['-y', '-i', src, '-t', '10', '-ar', String(RATE), '-ac', '2', '-c:a', 'pcm_s16le', decoded]);
    const result = measureAndMasterPcm(await readFile(decoded));
    await mkdir(dirname(outFile), { recursive: true });
    await writeFile(outFile, result.wav);
    return { seconds: result.seconds, hit: result.hit, gain: result.gain };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

async function searchOpenverse(query, limit, sourceFilter = null) {
  const params = new URLSearchParams({ q: query, license: 'cc0', page_size: String(Math.min(20, Math.max(limit * 2, 10))) });
  if (sourceFilter) params.set('source', sourceFilter);
  const data = await fetchJson(`https://api.openverse.org/v1/audio/?${params}`);
  const items = (data.results || [])
    .filter(r => r.license === 'cc0' && r.url && (r.duration || 0) <= 15000)
    .sort((a, b) => ((a.duration || 0) > 6000 ? 1 : 0) - ((b.duration || 0) > 6000 ? 1 : 0))
    .slice(0, limit);
  return items.map(r => ({
    source: sourceFilter || `openverse:${r.source || 'audio'}`,
    license: 'CC0 1.0',
    title: r.title || 'Untitled',
    creator: r.creator || 'Unknown',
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
    fields: 'id,name,username,duration,url,previews,license',
    page_size: String(limit),
    token,
  });
  const data = await fetchJson(`https://freesound.org/apiv2/search/text/?${params}`);
  return (data.results || []).map(r => ({
    source: 'freesound',
    license: 'CC0 1.0',
    title: r.name,
    creator: r.username,
    seconds: r.duration ? Number(r.duration.toFixed(2)) : null,
    url: r.previews?.['preview-hq-mp3'] || r.previews?.['preview-lq-mp3'],
    page: r.url,
  })).filter(r => r.url);
}

async function searchWikimedia(query, limit) {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    generator: 'search',
    gsrnamespace: '6',
    gsrsearch: `filetype:audio incategory:CC-Zero ${query}`,
    gsrlimit: String(Math.min(20, limit * 2)),
    prop: 'imageinfo',
    iiprop: 'url|mime|extmetadata',
  });
  const data = await fetchJson(`https://commons.wikimedia.org/w/api.php?${params}`);
  const pages = Object.values(data.query?.pages || {});
  const results = [];
  for (const page of pages) {
    const info = page.imageinfo?.[0];
    const lic = info?.extmetadata?.LicenseShortName?.value || '';
    if (!info?.url || !/^cc0\b/i.test(lic)) continue;
    const cleanUrl = info.url.split('?')[0];
    results.push({
      source: 'wikimedia',
      license: 'CC0 1.0',
      title: page.title.replace(/^File:/, ''),
      creator: 'Wikimedia Commons',
      seconds: null,
      url: cleanUrl,
      page: `https://commons.wikimedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, '_'))}`,
    });
    if (results.length >= limit) break;
  }
  return results;
}

async function searchOpenGameArt(query, limit) {
  const url = `https://opengameart.org/art-search-advanced?keys=${encodeURIComponent(query)}&field_art_type_tid%5B%5D=13&field_art_licenses_tid%5B%5D=4`;
  const html = await fetchText(url);
  const paths = [...new Set([...html.matchAll(/href="(\/content\/[^"#?]+)"/g)].map(m => m[1]))]
    .filter(p => p !== '/content/faq')
    .slice(0, limit);
  const results = [];
  for (const path of paths) {
    try {
      const pageUrl = `https://opengameart.org${path}`;
      const phtml = await fetchText(pageUrl);
      if (!/CC0/i.test(phtml)) continue;
      const files = [...new Set([...phtml.matchAll(/https:\/\/opengameart\.org\/sites\/default\/files\/[^\s"'<>]+\.(?:wav|ogg|mp3|zip|flac)/gi)].map(m => m[0]))]
        .filter(f => !f.includes('/styles/') && !f.includes('/audio_preview/'));
      const title = phtml.match(/<h1[^>]*>([^<]+)<\/h1>/i)?.[1]?.trim() || path.replace('/content/', '');
      for (const fileUrl of files.slice(0, 2)) {
        results.push({
          source: 'opengameart',
          license: 'CC0 1.0',
          title,
          creator: 'OpenGameArt',
          seconds: null,
          url: fileUrl,
          page: pageUrl,
        });
        if (results.length >= limit) break;
      }
    } catch {}
    if (results.length >= limit) break;
  }
  return results;
}

async function searchKenney(query, limit) {
  const catalog = await readJson(join(CC0_DIR, 'catalog.json'));
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  const curated = Object.entries(catalog?.effects || {})
    .filter(([, meta]) => meta.source === 'kenney')
    .map(([slug, meta]) => ({
      slug,
      source: 'kenney',
      license: 'CC0 1.0',
      title: meta.title,
      creator: 'Kenney',
      seconds: null,
      url: meta.url,
      archiveEntry: meta.archiveEntry,
      page: meta.page,
      haystack: `${slug} ${meta.title} ${meta.use} ${meta.category} ${meta.archiveEntry}`.toLowerCase(),
    }))
    .filter(item => tokens.every(t => item.haystack.includes(t)))
    .map(({ haystack, ...rest }) => rest);

  if (curated.length >= limit) return curated.slice(0, limit);

  const packs = catalog?.kenneyPacks || {};
  const live = [...curated];
  const seen = new Set(live.map(x => `${x.page}#${x.archiveEntry}`));
  const dir = await mkdtemp(join(tmpdir(), 'nanoframes-kenney-'));
  try {
    for (const [packName, pack] of Object.entries(packs)) {
      if (live.length >= limit) break;
      const { url: zipUrl } = await fetchJson(pack.downloadLink, { Referer: pack.page });
      const zipPath = join(dir, `${packName}.zip`);
      await writeFile(zipPath, await fetchBytes(zipUrl, { Referer: pack.page }));
      const entries = (await listZipEntries(zipPath)).filter(e => /\.(ogg|wav|mp3)$/i.test(e) && !/preview/i.test(e));
      for (const entry of entries) {
        const hay = `${packName} ${entry}`.toLowerCase();
        if (!tokens.every(t => hay.includes(t))) continue;
        const key = `${pack.page}#${entry}`;
        if (seen.has(key)) continue;
        seen.add(key);
        live.push({
          source: 'kenney',
          license: 'CC0 1.0',
          title: `Kenney ${packName} — ${entry.split('/').pop()}`,
          creator: 'Kenney',
          seconds: null,
          url: pack.downloadLink,
          archiveEntry: entry,
          page: pack.page,
        });
        if (live.length >= limit) break;
      }
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
  return live.slice(0, limit);
}

async function resolveDownloadBytes(url, { referer, archiveEntry } = {}) {
  let downloadUrl = url;
  if (url.startsWith('https://kenney.nl/download-link/')) {
    const resolved = await fetchJson(url, referer ? { Referer: referer } : {});
    downloadUrl = resolved.url;
  }
  const bytes = await fetchBytes(downloadUrl, referer ? { Referer: referer } : {});
  if (!archiveEntry) {
    return { bytes, ext: extname(downloadUrl.split('?')[0]) || '.bin' };
  }
  const dir = await mkdtemp(join(tmpdir(), 'nanoframes-zip-'));
  try {
    const zipPath = join(dir, 'pack.zip');
    await writeFile(zipPath, bytes);
    const extracted = await extractZipEntry(zipPath, archiveEntry);
    return { bytes: extracted, ext: extname(archiveEntry) || '.ogg' };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

/** List local ElevenLabs SFX and curated CC0 hashmap entries with direct URLs. */
async function listSfx({ source = 'all', query = '', json = false } = {}) {
  const eleven = (await readJson(join(SFX_DIR, 'manifest.json')))?.effects || {};
  const cc0Catalog = (await readJson(join(CC0_DIR, 'catalog.json')))?.effects || {};
  const cc0Manifest = (await readJson(join(CC0_DIR, 'manifest.json')))?.effects || {};
  const rows = [];

  if (source === 'all' || source === 'elevenlabs') {
    for (const [slug, meta] of Object.entries(eleven)) {
      rows.push({
        slug,
        source: 'elevenlabs',
        category: meta.category,
        license: 'ElevenLabs v3',
        seconds: meta.seconds,
        hit: meta.hit,
        gain: meta.gain,
        local: join('sfx', meta.file),
        use: meta.use,
      });
    }
  }

  for (const [slug, meta] of Object.entries(cc0Catalog)) {
    const matchSource =
      source === 'all' ||
      source === 'cc0' ||
      source === meta.source ||
      (source === 'openverse' && meta.source === 'freesound');
    if (!matchSource) continue;
    const measured = cc0Manifest[slug];
    rows.push({
      slug,
      source: meta.source,
      category: meta.category,
      license: meta.license,
      seconds: measured?.seconds ?? null,
      hit: measured?.hit ?? null,
      gain: measured?.gain ?? null,
      local: existsSync(join(CC0_DIR, `${slug}.wav`)) ? join('sfx/cc0', `${slug}.wav`) : null,
      url: meta.url,
      ...(meta.archiveEntry ? { archiveEntry: meta.archiveEntry } : {}),
      page: meta.page,
      use: meta.use,
    });
  }

  const q = query.trim().toLowerCase();
  const filtered = q
    ? rows.filter(r => `${r.slug} ${r.source} ${r.category} ${r.use}`.toLowerCase().includes(q))
    : rows;

  if (json) {
    console.log(JSON.stringify(filtered, null, 2));
  } else {
    for (const r of filtered) {
      const timing = r.seconds != null ? `${r.seconds}s hit=${r.hit}s gain=${r.gain}` : 'remote';
      const loc = r.local || r.url;
      console.log(`${r.slug.padEnd(28)} ${r.source.padEnd(11)} ${r.category.padEnd(11)} ${timing.padEnd(26)} ${loc}`);
    }
    console.log(`\n${filtered.length} sound effect(s)`);
  }
  return filtered;
}

async function querySfx(query, { source = 'all', limit = 5 } = {}) {
  if (!query) throw new Error('sfx search requires a QUERY');
  const max = Math.max(1, Math.min(20, Number(limit) || 5));
  const providers = {
    openverse: () => searchOpenverse(query, max),
    freesound: () => searchFreesound(query, max),
    kenney: () => searchKenney(query, max),
    opengameart: () => searchOpenGameArt(query, max),
    wikimedia: () => searchWikimedia(query, max),
  };
  const active = source === 'all' ? Object.keys(providers) : [source];
  for (const name of active) {
    if (!Object.hasOwn(providers, name)) throw new Error(`Unknown SFX source: ${name}`);
  }

  const settled = await Promise.allSettled(active.map(name => providers[name]()));
  const results = [];
  const errors = [];
  settled.forEach((outcome, i) => {
    if (outcome.status === 'fulfilled') results.push(...outcome.value);
    else errors.push({ source: active[i], error: outcome.reason?.message || String(outcome.reason) });
  });
  return { results, errors };
}

/** Search live CC0 sound effects across Openverse, Freesound, Kenney, OpenGameArt, and Wikimedia Commons. */
async function searchSfx(query, { source = 'all', limit = '5', json = false } = {}) {
  const { results, errors } = await querySfx(query, { source, limit });

  if (json) {
    console.log(JSON.stringify({ query, results, errors }, null, 2));
  } else {
    for (const r of results) {
      const dur = r.seconds != null ? `${r.seconds}s` : '—';
      const extra = r.archiveEntry ? ` [${r.archiveEntry}]` : '';
      console.log(`[${r.source}] ${r.title} (${dur}, ${r.license})\n  url: ${r.url}${extra}\n  page: ${r.page}`);
    }
    for (const e of errors) console.error(`warn [${e.source}]: ${e.error}`);
    console.log(`\n${results.length} CC0 result(s) for "${query}"`);
  }
  return results;
}

/** Fetch an SFX by local/hashmap slug, direct URL, or live CC0 search query and write a mastered 48 kHz WAV. */
async function getSfx(target, { out, source = 'openverse', entry, json = false } = {}) {
  if (!target) throw new Error('sfx get requires SLUG_OR_URL_OR_QUERY');
  if (!out) throw new Error('sfx get requires --out FILE.wav');
  const outPath = resolve(out);
  const eleven = (await readJson(join(SFX_DIR, 'manifest.json')))?.effects || {};
  const cc0Catalog = (await readJson(join(CC0_DIR, 'catalog.json')))?.effects || {};
  const cc0Manifest = (await readJson(join(CC0_DIR, 'manifest.json')))?.effects || {};

  let result;

  if (eleven[target] && existsSync(join(SFX_DIR, eleven[target].file))) {
    await mkdir(dirname(outPath), { recursive: true });
    await copyFile(join(SFX_DIR, eleven[target].file), outPath);
    result = {
      file: outPath,
      slug: target,
      source: 'elevenlabs',
      license: 'ElevenLabs v3',
      seconds: eleven[target].seconds,
      hit: eleven[target].hit,
      gain: eleven[target].gain,
    };
  } else if (cc0Catalog[target]) {
    const meta = cc0Catalog[target];
    const localFile = join(CC0_DIR, `${target}.wav`);
    if (existsSync(localFile) && cc0Manifest[target]) {
      await mkdir(dirname(outPath), { recursive: true });
      await copyFile(localFile, outPath);
      const m = cc0Manifest[target];
      result = {
        file: outPath,
        slug: target,
        source: meta.source,
        license: meta.license,
        url: meta.url,
        page: meta.page,
        seconds: m.seconds,
        hit: m.hit,
        gain: m.gain,
      };
    } else {
      const { bytes, ext } = await resolveDownloadBytes(meta.url, { referer: meta.page, archiveEntry: meta.archiveEntry });
      const stats = await transcodeAndMaster(bytes, ext, outPath);
      result = {
        file: outPath,
        slug: target,
        source: meta.source,
        license: meta.license,
        url: meta.url,
        page: meta.page,
        ...stats,
      };
    }
  } else if (/^https?:\/\//i.test(target)) {
    const { bytes, ext } = await resolveDownloadBytes(target, { archiveEntry: entry });
    const stats = await transcodeAndMaster(bytes, ext, outPath);
    result = { file: outPath, source: 'url', url: target, ...(entry ? { archiveEntry: entry } : {}), ...stats };
  } else {
    const { results: hits } = await querySfx(target, { source, limit: 3 });
    const pick = hits[0];
    if (!pick) throw new Error(`No CC0 SFX found for "${target}" on ${source}`);
    const { bytes, ext } = await resolveDownloadBytes(pick.url, { referer: pick.page, archiveEntry: entry || pick.archiveEntry });
    const stats = await transcodeAndMaster(bytes, ext, outPath);
    result = {
      file: outPath,
      source: pick.source,
      license: pick.license,
      title: pick.title,
      url: pick.url,
      page: pick.page,
      ...stats,
    };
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
