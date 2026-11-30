import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PINNED_VERSION = '0.19.0';
let versionChecked = false;

function resolveBin() {
  if (process.env.FIGCRAFT_CLI && existsSync(process.env.FIGCRAFT_CLI)) return process.env.FIGCRAFT_CLI;
  const cached = join(process.env.NANOFRAMES_FIGCRAFT_HOME || join(homedir(), '.cache/nanoframes/figcraft'), PINNED_VERSION, 'figcraft-cli');
  return existsSync(cached) ? cached : 'figcraft-cli';
}

export async function runFigcraft(args) {
  const bin = resolveBin();
  if (!versionChecked && args[0] !== '--version') {
    versionChecked = true;
    const res = await execFileAsync(bin, ['--version'], { encoding: 'utf8', timeout: 10000 }).catch(e => e);
    if (res instanceof Error) {
      if (res.code === 'ENOENT') throw new Error(`figcraft-cli ${PINNED_VERSION} not found. Run \`npm run setup:figcraft\`.`);
    } else if (!res.stdout.includes(PINNED_VERSION)) {
      console.error(`nanoframes: warning: found "${res.stdout.trim()}", expected figcraft-cli ${PINNED_VERSION}.`);
    }
  }
  try {
    const { stdout, stderr } = await execFileAsync(bin, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 120000 });
    return { stdout: stdout.trim(), stderr: stderr.trim() };
  } catch (err) {
    if (err.code === 'ENOENT') throw new Error(`figcraft-cli ${PINNED_VERSION} not found. Run \`npm run setup:figcraft\`.`);
    throw new Error(`figcraft-cli ${args[0]} failed: ${(err.stderr || err.stdout || err.message || '').trim()}`);
  }
}

async function runScript(cmds, extraArgs = []) {
  const work = await mkdtemp(join(tmpdir(), 'nanoframes-fc-'));
  try {
    const file = join(work, 'script.json');
    await writeFile(file, JSON.stringify(cmds));
    const { stdout } = await runFigcraft(['run', file, ...extraArgs]);
    return stdout.split('\n').filter(l => l.trim().startsWith('{')).map(l => JSON.parse(l));
  } finally { await rm(work, { recursive: true, force: true }); }
}

const labelNode = (name, x, y, text, size, weight, fill, width) => ({
  type: 'text', name, x, y, text, ...(width ? { width } : {}),
  props: { fontFamily: 'Inter', fontWeight: weight, fontSize: size, fill, ...(width ? { textAutoResize: 'height' } : {}) },
});

async function pushStoryboard(appDir, { out, in: inFile, page, section: sectionName, json = false } = {}) {
  if (!appDir) throw new Error('storyboard push requires <APP_DIR>');
  const root = resolve(appDir);
  const manifestPath = join(root, 'screens.json');
  if (!existsSync(manifestPath)) throw new Error(`Missing ${manifestPath}`);
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  if (!Array.isArray(manifest.screens) || !manifest.screens.length) throw new Error(`No screens listed in ${manifestPath}`);

  const isMac = manifest.device?.kind === 'mac' || (manifest.device?.width || 393) > 700;
  const deviceW = manifest.device?.width || (isMac ? 1280 : 393);
  const deviceH = manifest.device?.height || (isMac ? 720 : 852);
  const radius = manifest.device?.cornerRadius ?? (isMac ? 14 : 53);
  const pad = isMac ? 8 : 10;

  const screens = manifest.screens.map(s => {
    const pngPath = join(root, 'captures', `${s.id}.png`);
    if (!existsSync(pngPath)) throw new Error(`Missing capture ${pngPath}`);
    return { id: s.id, title: s.title, flow: s.flow, components: s.iosComponents || s.components || [], pngPath };
  });

  const outFile = resolve(out || join(root, 'storyboard.figcraft'));
  await mkdir(dirname(outFile), { recursive: true });
  const targetPage = page || `${manifest.app || 'App'} Storyboard`;
  const titleText = sectionName || `${manifest.app || 'App'} — ${manifest.platform || 'App'} Screen Storyboard (${screens.length} screens)`;

  const padX = 56, padY = 52, headerH = 112, colW = deviceW + pad * 2, gap = 76;
  const children = [
    labelNode('Storyboard Title', padX, padY, titleText, 28, 700, '#F5F6FA'),
    labelNode('Storyboard Meta', padX, padY + 42, `Source: ${root}  ·  Viewport: ${deviceW}×${deviceH} (@2x)  ·  FigCraft ${PINNED_VERSION}`, 14, 400, '#9AA3B2'),
  ];
  const bezelIdx = [];
  screens.forEach((s, i) => {
    const x = padX + i * (colW + gap), y = padY + headerH;
    children.push(
      labelNode(`title/${s.id}`, x, y, s.title, 16, 700, '#F5F6FA', colW),
      labelNode(`flow/${s.id}`, x, y + 26, s.flow, 13, 400, '#A0A8B8', colW),
      labelNode(`tags/${s.id}`, x, y + 66, s.components.join(' · '), 11, 500, '#78A9FF', colW),
    );
    bezelIdx.push(children.length);
    children.push({
      type: 'frame', name: `bezel/${s.id}`, x, y: y + 108, width: colW, height: deviceH + pad * 2,
      props: { cornerRadius: radius + pad, cornerSmoothing: 0.6, fill: '#1C1B1F', stroke: '#5C5A62', strokeWeight: 1.5, clip: true },
      children: [{ type: 'frame', name: s.id, x: pad, y: pad, width: deviceW, height: deviceH, props: { cornerRadius: radius, cornerSmoothing: 0.6, clip: true, fill: '#121116' } }],
    });
    if (i < screens.length - 1) children.push(labelNode(`arrow/${i + 1}`, x + colW + 24, y + 108 + Math.round(deviceH / 2) - 18, '→', 28, 500, '#6E788E'));
  });

  const s1Args = ['--out', outFile];
  if (inFile) s1Args.push('--in', resolve(inFile), ...(resolve(inFile) === outFile ? ['--in-place'] : []));
  const r1 = await runScript([
    { command: inFile ? 'page.add' : 'page.rename', params: { name: targetPage } },
    { command: 'page.setBackground', params: { color: '#0E1015' } },
    { type: 'section', command: 'node.create', params: { type: 'section', name: titleText, x: 0, y: 0, width: padX * 2 + screens.length * colW + (screens.length - 1) * gap, height: padY * 2 + headerH + 132 + deviceH + pad * 2, props: { fill: '#101117' }, children } },
  ].map(({ command, params }) => ({ command, params })), s1Args);

  const sec = r1.find(r => r.command === 'node.create')?.result;
  if (!sec?.id) throw new Error('Failed to create FigCraft section');

  const s2 = [], outScreens = [];
  screens.forEach((s, i) => {
    const bezel = sec.children[bezelIdx[i]], screen = bezel.children[0];
    s2.push(
      { command: 'image.place', params: { path: s.pngPath, target: screen.id, mode: 'fill' } },
      { command: 'effect.add', params: { ids: [bezel.id], effect: { type: 'dropShadow', color: '#00000073', offset: [0, 24], radius: 48, spread: 0 } } },
    );
    outScreens.push({ id: s.id, title: s.title, flow: s.flow, nodeId: screen.id, bezelId: bezel.id });
  });
  await runScript(s2, ['--in', outFile, '--out', outFile, '--in-place']);

  const record = { engine: `figcraft-cli ${PINNED_VERSION}`, file: outFile, pageName: targetPage, sectionId: sec.id, sectionName: titleText, appDir: root, screens: outScreens, pushedAt: new Date().toISOString() };
  const recordPath = join(root, 'storyboard.json');
  await writeFile(recordPath, JSON.stringify(record, null, 2) + '\n');
  console.log(json ? JSON.stringify(record, null, 2) : `Built FigCraft storyboard (${outScreens.length} screens) → ${outFile}`);
  return record;
}

async function pullStoryboard(sourceFile, { out, page, format = 'svg', scale = '2', json = false } = {}) {
  if (!sourceFile) throw new Error('storyboard pull requires <storyboard.json|FILE.figcraft>');
  if (!out) throw new Error('storyboard pull requires --out <ASSETS_DIR>');
  const fmt = String(format || 'svg').toLowerCase();
  if (!['svg', 'png'].includes(fmt)) throw new Error('storyboard pull --format must be svg or png');
  const srcPath = resolve(sourceFile), outDir = resolve(out);
  await mkdir(outDir, { recursive: true });
  const scaleStr = String(Math.max(1, Math.min(4, Number(scale) || 2)));

  let figcraftFile = srcPath, pageName = page || null, screens = [];
  if (srcPath.endsWith('.json')) {
    const rec = JSON.parse(await readFile(srcPath, 'utf8'));
    figcraftFile = resolve(dirname(srcPath), rec.file);
    pageName = page || rec.pageName;
    screens = rec.screens || [];
  } else {
    const [{ result: found }] = await runScript([{ command: 'node.find', params: { type: 'frame', limit: 5000 } }], ['--in', figcraftFile]);
    const ids = found?.ids || [];
    if (ids.length) {
      const nodes = await runScript(ids.map(id => ({ command: 'node.get', params: { id, fields: ['name', 'width', 'height'] } })), ['--in', figcraftFile]);
      for (const { result: r } of nodes) {
        if (r?.name && !r.name.startsWith('bezel/') && r.name !== 'Page Header' && r.width >= 300 && r.height >= 400) {
          screens.push({ id: r.name, title: r.name, nodeId: r.id });
        }
      }
    }
  }

  const exported = [];
  for (const s of screens) {
    const args = ['export', figcraftFile, '--node', String(s.nodeId ?? s.id), '--format', fmt, '-o', join(outDir, `${s.id}.${fmt}`)];
    if (fmt === 'png') args.push('--scale', scaleStr);
    if (pageName) args.push('--page', pageName);
    await runFigcraft(args);
    exported.push({ id: s.id, title: s.title, flow: s.flow || '', nodeId: s.nodeId, file: `${s.id}.${fmt}` });
  }
  await writeFile(join(outDir, 'storyboard.json'), JSON.stringify({ engine: `figcraft-cli ${PINNED_VERSION}`, file: figcraftFile, pageName, format: fmt, screens: exported }, null, 2) + '\n');
  console.log(json ? JSON.stringify({ outDir, format: fmt, screens: exported }, null, 2) : `Exported ${exported.length} ${fmt.toUpperCase()} screens from ${figcraftFile} into ${outDir}`);
  return exported;
}

async function searchKit(platform, { query = '', page = '', json = false } = {}) {
  const key = (platform || '').toLowerCase();
  const isIos = key === 'ios' || key === 'ipados', isMac = key === 'macos' || key === 'mac';
  if (!isIos && !isMac) throw new Error('storyboard kit expects platform "ios" or "macos"');

  const cacheMap = join(process.env.NANOFRAMES_UI_KITS_HOME || join(homedir(), '.cache/nanoframes/ui-kits'), isIos ? 'ios-ipados-27.map.json' : 'macos-27.map.json');
  const q = query.trim().toLowerCase(), pFilter = page.trim().toLowerCase();
  let kitName, figcraftPath, hits = [];

  if (existsSync(cacheMap)) {
    const data = JSON.parse(await readFile(cacheMap, 'utf8'));
    kitName = data.fileName; figcraftPath = cacheMap.replace(/\.map\.json$/, '.figcraft');
    for (const p of data.pages || []) {
      if (pFilter && !p.name.toLowerCase().includes(pFilter)) continue;
      for (const s of [...(p.sets || []), ...(p.singles || [])]) {
        const hay = `${p.name} ${s.name} ${Object.keys(s.axes || {}).join(' ')} ${Object.values(s.axes || {}).flat().join(' ')}`.toLowerCase();
        if (!q || hay.includes(q)) hits.push({ page: p.name, ...s });
      }
    }
  } else {
    figcraftPath = join(ROOT, 'kits', isIos ? 'ios/ios-ui-kit.figcraft' : 'macos/macos-ui-kit.figcraft');
    kitName = isIos ? 'Nanoframes iOS 27 UI Kit' : 'Nanoframes macOS 27 UI Kit';
    const [{ result: list }] = await runScript([{ command: 'component.list', params: {} }], ['--in', figcraftPath]);
    for (const c of list || []) {
      const pg = c.folder?.[0] || '';
      if (pFilter && !pg.toLowerCase().includes(pFilter)) continue;
      if (!q || `${pg} ${c.name} ${c.label || ''}`.toLowerCase().includes(q)) hits.push({ page: pg, id: c.id, name: c.name });
    }
  }

  if (json) console.log(JSON.stringify({ kit: kitName, figcraft: figcraftPath, count: hits.length, results: hits }, null, 2));
  else {
    console.log(`${kitName} → ${figcraftPath}`);
    for (const h of hits.slice(0, 40)) {
      const axes = h.axes ? ` | ${Object.entries(h.axes).map(([k, v]) => `${k}=${Array.isArray(v) ? v.join('/') : v}`).join(', ')}` : '';
      console.log(`  [${h.page}] ${h.name} (${h.size ? `${h.size}${h.variants ? `, ${h.variants}v` : ''}` : `id=${h.id}`})${axes}`);
    }
    console.log(`\n${hits.length} matching component(s)`);
  }
  return hits;
}

export const storyboardSteps = {
  push: (appDir, opts) => pushStoryboard(appDir, opts),
  pull: (sourceFile, opts) => pullStoryboard(sourceFile, opts),
  kit: (platform, opts) => searchKit(platform, opts),
};
