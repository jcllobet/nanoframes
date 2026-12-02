import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { dirname, extname, join, relative, resolve } from 'node:path';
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
      if (res.code === 'ENOENT') throw new Error(`figcraft-cli ${PINNED_VERSION} not found. Run \`npm run setup:figcraft\` (or omit --figcraft to use the built-in infinite canvas).`);
    } else if (!res.stdout.includes(PINNED_VERSION)) {
      console.error(`nanoframes: warning: found "${res.stdout.trim()}", expected figcraft-cli ${PINNED_VERSION}.`);
    }
  }
  try {
    const { stdout, stderr } = await execFileAsync(bin, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 120000 });
    return { stdout: stdout.trim(), stderr: stderr.trim() };
  } catch (err) {
    if (err.code === 'ENOENT') throw new Error(`figcraft-cli ${PINNED_VERSION} not found. Run \`npm run setup:figcraft\` (or omit --figcraft to use the built-in infinite canvas).`);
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

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function findCapture(root, id) {
  for (const ext of ['.png', '.svg', '.jpg', '.jpeg', '.webp']) {
    const candidate = join(root, 'captures', `${id}${ext}`);
    if (existsSync(candidate)) return candidate;
  }
  throw new Error(`Missing capture for "${id}" under ${join(root, 'captures')}`);
}

async function loadAnchors(root, screen) {
  const sidecar = join(root, 'captures', `${screen.id}.anchors.json`);
  const fromFile = existsSync(sidecar) ? JSON.parse(await readFile(sidecar, 'utf8')) : null;
  const inline = screen.anchors && typeof screen.anchors === 'object' ? screen.anchors : null;
  const merged = { ...(inline || {}), ...(fromFile || {}) };
  const normalized = {};
  for (const [key, val] of Object.entries(merged)) {
    if (val && typeof val === 'object' && Number.isFinite(val.x) && Number.isFinite(val.y) && Number.isFinite(val.w) && Number.isFinite(val.h)) {
      normalized[key] = {
        x: Number(val.x),
        y: Number(val.y),
        w: Number(val.w),
        h: Number(val.h),
        ...(Number.isFinite(val.radius) ? { radius: Number(val.radius) } : {}),
      };
    }
  }
  return Object.keys(normalized).length ? normalized : undefined;
}

function loadCanonicalManifest(appDir) {
  const root = resolve(appDir);
  const manifestPath = join(root, 'screens.json');
  if (!existsSync(manifestPath)) throw new Error(`Missing ${manifestPath}`);
  return { root, manifestPath };
}

function renderCanvasHtml({ titleText, app, platform, repository, windowLabel, device, screens, viewerDir }) {
  const isMac = device.kind === 'mac' || device.width > 700;
  const scaleDown = isMac ? 0.52 : 0.72;
  const cardW = Math.round(device.width * scaleDown);
  const cardH = Math.round(device.height * scaleDown);
  const radius = Math.max(8, Math.round(device.cornerRadius * scaleDown));
  const gap = 88;
  const padX = 80;
  const data = screens.map((s, i) => ({
    id: s.id,
    index: i,
    title: s.title,
    flow: s.flow || '',
    route: s.route || '',
    release: s.release || '',
    components: s.components || [],
    src: relative(viewerDir, s.capturePath).split('\\').join('/'),
    x: padX + i * (cardW + gap),
    y: 120,
    width: cardW,
    height: cardH,
  }));

  const payload = JSON.stringify({ titleText, app, platform, repository, windowLabel, device, cardW, cardH, radius, gap, padX, screens: data }).replace(/<\//g, '<\\/');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(titleText)}</title>
<style>
  :root { --bg:#0d0f14; --dot:rgba(255,255,255,0.07); --panel:rgba(22,25,33,0.92); --border:rgba(255,255,255,0.11); --text:#f4f5f8; --muted:#9aa3b2; --accent:#8b7cf6; --accent-soft:rgba(139,124,246,0.18); --ok:#2ec49c; }
  * { box-sizing:border-box; margin:0; padding:0; }
  html, body { width:100%; height:100%; overflow:hidden; background:var(--bg); color:var(--text); font:14px/1.45 -apple-system,BlinkMacSystemFont,'Inter','Segoe UI',sans-serif; -webkit-font-smoothing:antialiased; }
  #viewport { position:fixed; inset:0; overflow:hidden; cursor:grab; background-image:radial-gradient(var(--dot) 1px, transparent 1px); background-size:24px 24px; }
  #viewport.dragging { cursor:grabbing; }
  #world { position:absolute; left:0; top:0; transform-origin:0 0; will-change:transform; }
  .board-head { position:absolute; left:80px; top:28px; display:flex; flex-direction:column; gap:4px; pointer-events:none; }
  .board-head h1 { font-size:24px; font-weight:700; letter-spacing:-0.02em; }
  .board-head p { font-size:13px; color:var(--muted); }
  .screen-col { position:absolute; display:flex; flex-direction:column; gap:10px; }
  .screen-col.excluded { opacity:0.38; filter:grayscale(0.6); }
  .screen-meta { display:flex; align-items:flex-start; justify-content:space-between; gap:10px; }
  .screen-title { font-size:15px; font-weight:650; color:var(--text); }
  .screen-flow { font-size:12.5px; color:var(--muted); min-height:36px; }
  .chips { display:flex; flex-wrap:wrap; gap:5px; }
  .chip { font:500 11px/1 ui-monospace,SFMono-Regular,Menlo,monospace; padding:4px 8px; border-radius:999px; background:var(--accent-soft); color:#cfc7ff; border:1px solid rgba(139,124,246,0.28); }
  .chip.route { background:rgba(255,255,255,0.06); color:#c9d0dc; border-color:var(--border); }
  .bezel { position:relative; padding:10px; border-radius:${radius + 10}px; background:#181a22; border:1.5px solid rgba(255,255,255,0.16); box-shadow:0 28px 64px -18px rgba(0,0,0,0.72); transition:border-color 140ms ease; }
  .screen-col.selected .bezel { border-color:var(--accent); box-shadow:0 0 0 3px rgba(139,124,246,0.25), 0 28px 64px -18px rgba(0,0,0,0.72); }
  .bezel img { display:block; width:100%; height:100%; object-fit:cover; border-radius:${radius}px; background:#111; user-select:none; pointer-events:none; }
  .arrow { position:absolute; font-size:28px; color:#5e677a; pointer-events:none; user-select:none; }
  .pick-btn { flex-shrink:0; display:inline-flex; align-items:center; gap:6px; padding:5px 10px; border-radius:999px; border:1px solid var(--border); background:rgba(255,255,255,0.05); color:var(--text); font-size:12px; font-weight:500; cursor:pointer; }
  .pick-btn.on { background:rgba(46,196,156,0.16); border-color:rgba(46,196,156,0.5); color:#7ef2d2; }
  .hud { position:fixed; z-index:40; display:flex; align-items:center; gap:8px; padding:8px 12px; border-radius:999px; background:var(--panel); border:1px solid var(--border); backdrop-filter:blur(12px); box-shadow:0 12px 32px rgba(0,0,0,0.45); }
  .hud-top { top:16px; right:18px; }
  .hud-bottom { bottom:16px; left:50%; transform:translateX(-50%); max-width:calc(100vw - 32px); overflow-x:auto; }
  .btn { appearance:none; border:1px solid var(--border); background:rgba(255,255,255,0.06); color:var(--text); padding:6px 11px; border-radius:999px; font-size:12.5px; font-weight:500; cursor:pointer; white-space:nowrap; }
  .btn:hover { background:rgba(255,255,255,0.13); }
  .btn.primary { background:var(--accent); border-color:transparent; color:#0d0f14; font-weight:600; }
  .zoom-label { font:500 12px/1 ui-monospace,Menlo,monospace; color:var(--muted); min-width:44px; text-align:center; }
  .toast { position:fixed; top:66px; right:18px; z-index:50; padding:8px 14px; border-radius:10px; background:#1e2925; border:1px solid rgba(46,196,156,0.45); color:#a3f7df; font-size:12.5px; opacity:0; transition:opacity 180ms ease; pointer-events:none; }
  .toast.show { opacity:1; }
</style>
</head>
<body>
  <div id="viewport"><div id="world"></div></div>
  <div class="hud hud-top">
    <button class="btn" id="zoom-out" title="Zoom out (−)">−</button>
    <span class="zoom-label" id="zoom-pct">100%</span>
    <button class="btn" id="zoom-in" title="Zoom in (+)">+</button>
    <button class="btn" id="fit-all" title="Fit all screens (0)">Fit</button>
    <button class="btn primary" id="copy-sel">Copy selection</button>
  </div>
  <div class="hud hud-bottom" id="jump-bar"></div>
  <div class="toast" id="toast"></div>
<script>
const DATA = ${payload};
const viewport = document.getElementById('viewport');
const world = document.getElementById('world');
const zoomPct = document.getElementById('zoom-pct');
const jumpBar = document.getElementById('jump-bar');
const toast = document.getElementById('toast');

const included = new Set(DATA.screens.map(s => s.id));
let activeId = null;
let scale = 1, tx = 0, ty = 0;

function notify(msg) {
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(notify._t);
  notify._t = setTimeout(() => toast.classList.remove('show'), 2000);
}

function applyTransform() {
  world.style.transform = 'translate(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px) scale(' + scale.toFixed(4) + ')';
  zoomPct.textContent = Math.round(scale * 100) + '%';
}

function fitBounds(x0, y0, x1, y1, pad = 64) {
  const vw = window.innerWidth - pad * 2;
  const vh = window.innerHeight - pad * 2 - 56;
  const bw = Math.max(1, x1 - x0);
  const bh = Math.max(1, y1 - y0);
  scale = Math.max(0.12, Math.min(2.2, Math.min(vw / bw, vh / bh)));
  tx = (window.innerWidth - bw * scale) / 2 - x0 * scale;
  ty = (window.innerHeight - bh * scale) / 2 - y0 * scale - 10;
  applyTransform();
}

function fitAll() {
  if (!DATA.screens.length) return;
  const last = DATA.screens[DATA.screens.length - 1];
  fitBounds(DATA.padX - 20, 20, last.x + last.width + 40, last.y + last.height + 170);
}

function focusScreen(s) {
  activeId = s.id;
  document.querySelectorAll('.screen-col').forEach(el => el.classList.toggle('selected', el.dataset.id === activeId));
  fitBounds(s.x - 24, s.y - 24, s.x + s.width + 24, s.y + s.height + 150, 72);
}

const head = document.createElement('div');
head.className = 'board-head';
const metaParts = [DATA.repository, DATA.platform, DATA.windowLabel, DATA.device.width + '×' + DATA.device.height].filter(Boolean);
head.innerHTML = '<h1>' + DATA.titleText + '</h1><p>' + metaParts.join(' · ') + ' · ' + DATA.screens.length + ' screens</p>';
world.append(head);

DATA.screens.forEach((s, i) => {
  const col = document.createElement('section');
  col.className = 'screen-col';
  col.dataset.id = s.id;
  col.style.left = s.x + 'px';
  col.style.top = s.y + 'px';
  col.style.width = s.width + 'px';

  const meta = document.createElement('div');
  meta.className = 'screen-meta';
  const titleEl = document.createElement('div');
  titleEl.className = 'screen-title';
  titleEl.textContent = s.title;
  const pickBtn = document.createElement('button');
  pickBtn.className = 'pick-btn on';
  pickBtn.textContent = '✓ Included';
  pickBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (included.has(s.id)) { included.delete(s.id); pickBtn.classList.remove('on'); pickBtn.textContent = 'Excluded'; col.classList.add('excluded'); }
    else { included.add(s.id); pickBtn.classList.add('on'); pickBtn.textContent = '✓ Included'; col.classList.remove('excluded'); }
  });
  meta.append(titleEl, pickBtn);

  const flowEl = document.createElement('p');
  flowEl.className = 'screen-flow';
  flowEl.textContent = s.flow;

  const chips = document.createElement('div');
  chips.className = 'chips';
  if (s.release) { const c = document.createElement('span'); c.className = 'chip'; c.textContent = s.release; chips.append(c); }
  if (s.route) { const c = document.createElement('span'); c.className = 'chip route'; c.textContent = s.route; chips.append(c); }
  s.components.slice(0, 5).forEach(name => { const c = document.createElement('span'); c.className = 'chip'; c.textContent = name; chips.append(c); });

  const bezel = document.createElement('div');
  bezel.className = 'bezel';
  bezel.style.width = (s.width + 20) + 'px';
  bezel.style.height = (s.height + 20) + 'px';
  const img = document.createElement('img');
  img.src = s.src;
  img.alt = s.title;
  bezel.append(img);
  bezel.addEventListener('dblclick', () => focusScreen(s));

  col.append(meta, flowEl, chips, bezel);
  world.append(col);

  if (i < DATA.screens.length - 1) {
    const arrow = document.createElement('div');
    arrow.className = 'arrow';
    arrow.textContent = '→';
    arrow.style.left = (s.x + s.width + 36) + 'px';
    arrow.style.top = (s.y + 110 + Math.round(s.height / 2)) + 'px';
    world.append(arrow);
  }

  const jbtn = document.createElement('button');
  jbtn.className = 'btn';
  jbtn.textContent = (i + 1) + '. ' + s.id;
  jbtn.addEventListener('click', () => focusScreen(s));
  jumpBar.append(jbtn);
});

let dragging = false, sx = 0, sy = 0, stx = 0, sty = 0;
viewport.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button')) return;
  dragging = true; viewport.classList.add('dragging');
  sx = e.clientX; sy = e.clientY; stx = tx; sty = ty;
  viewport.setPointerCapture(e.pointerId);
});
viewport.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  tx = stx + (e.clientX - sx);
  ty = sty + (e.clientY - sy);
  applyTransform();
});
viewport.addEventListener('pointerup', () => { dragging = false; viewport.classList.remove('dragging'); });

viewport.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (e.ctrlKey || e.metaKey) {
    const factor = Math.exp(-e.deltaY * 0.004);
    const next = Math.max(0.12, Math.min(4, scale * factor));
    const ratio = next / scale;
    tx = e.clientX - (e.clientX - tx) * ratio;
    ty = e.clientY - (e.clientY - ty) * ratio;
    scale = next;
  } else {
    tx -= e.deltaX;
    ty -= e.deltaY;
  }
  applyTransform();
}, { passive: false });

function zoomStep(factor) {
  const cx = window.innerWidth / 2, cy = window.innerHeight / 2;
  const next = Math.max(0.12, Math.min(4, scale * factor));
  const ratio = next / scale;
  tx = cx - (cx - tx) * ratio;
  ty = cy - (cy - ty) * ratio;
  scale = next;
  applyTransform();
}

document.getElementById('zoom-in').addEventListener('click', () => zoomStep(1.25));
document.getElementById('zoom-out').addEventListener('click', () => zoomStep(0.8));
document.getElementById('fit-all').addEventListener('click', fitAll);
document.getElementById('copy-sel').addEventListener('click', async () => {
  const payload = JSON.stringify({ selectedScreenIds: DATA.screens.filter(s => included.has(s.id)).map(s => s.id) }, null, 2);
  try { await navigator.clipboard.writeText(payload); notify('Copied ' + included.size + ' selected screens'); }
  catch { notify(included.size + ' screens selected'); }
});

window.addEventListener('keydown', (e) => {
  if (e.key === '0') fitAll();
  if (e.key === '+' || e.key === '=') zoomStep(1.2);
  if (e.key === '-') zoomStep(0.82);
});
window.addEventListener('resize', fitAll);
fitAll();
</script>
</body>
</html>
`;
}

async function pushFigcraftFile({ root, manifest, screens, device, outFile, inFile, page, titleText }) {
  const pad = device.kind === 'mac' ? 8 : 10;
  await mkdir(dirname(outFile), { recursive: true });
  const targetPage = page || `${manifest.app || 'App'} Storyboard`;
  const padX = 56, padY = 52, headerH = 112, colW = device.width + pad * 2, gap = 76;
  const children = [
    labelNode('Storyboard Title', padX, padY, titleText, 28, 700, '#F5F6FA'),
    labelNode('Storyboard Meta', padX, padY + 42, `Source: ${root}  ·  Viewport: ${device.width}×${device.height} (@2x)  ·  FigCraft ${PINNED_VERSION}`, 14, 400, '#9AA3B2'),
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
      type: 'frame', name: `bezel/${s.id}`, x, y: y + 108, width: colW, height: device.height + pad * 2,
      props: { cornerRadius: device.cornerRadius + pad, cornerSmoothing: 0.6, fill: '#1C1B1F', stroke: '#5C5A62', strokeWeight: 1.5, clip: true },
      children: [{ type: 'frame', name: s.id, x: pad, y: pad, width: device.width, height: device.height, props: { cornerRadius: device.cornerRadius, cornerSmoothing: 0.6, clip: true, fill: '#121116' } }],
    });
    if (i < screens.length - 1) children.push(labelNode(`arrow/${i + 1}`, x + colW + 24, y + 108 + Math.round(device.height / 2) - 18, '→', 28, 500, '#6E788E'));
  });

  const s1Args = ['--out', outFile];
  if (inFile) s1Args.push('--in', resolve(inFile), ...(resolve(inFile) === outFile ? ['--in-place'] : []));
  const r1 = await runScript([
    { command: inFile ? 'page.add' : 'page.rename', params: { name: targetPage } },
    { command: 'page.setBackground', params: { color: '#0E1015' } },
    { command: 'node.create', params: { type: 'section', name: titleText, x: 0, y: 0, width: padX * 2 + screens.length * colW + (screens.length - 1) * gap, height: padY * 2 + headerH + 132 + device.height + pad * 2, props: { fill: '#101117' }, children } },
  ], s1Args);

  const sec = r1.find(r => r.command === 'node.create')?.result;
  if (!sec?.id) throw new Error('Failed to create FigCraft section');

  const s2 = [], outScreens = [];
  screens.forEach((s, i) => {
    const bezel = sec.children[bezelIdx[i]], screen = bezel.children[0];
    s2.push(
      { command: 'image.place', params: { path: s.capturePath, target: screen.id, mode: 'fill' } },
      { command: 'effect.add', params: { ids: [bezel.id], effect: { type: 'dropShadow', color: '#00000073', offset: [0, 24], radius: 48, spread: 0 } } },
    );
    outScreens.push({ ...s, nodeId: screen.id, bezelId: bezel.id });
  });
  await runScript(s2, ['--in', outFile, '--out', outFile, '--in-place']);
  return { engine: `figcraft-cli ${PINNED_VERSION}`, file: outFile, pageName: targetPage, sectionId: sec.id, screens: outScreens };
}

async function pushStoryboard(appDir, { out, in: inFile, page, section: sectionName, figcraft = false, json = false } = {}) {
  if (!appDir) throw new Error('storyboard push requires <APP_DIR>');
  const { root, manifestPath } = loadCanonicalManifest(appDir);
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  if (!Array.isArray(manifest.screens) || !manifest.screens.length) throw new Error(`No screens listed in ${manifestPath}`);

  const isMac = manifest.device?.kind === 'mac' || (manifest.device?.width || 393) > 700;
  const device = {
    kind: manifest.device?.kind || (isMac ? 'mac' : 'ios'),
    width: manifest.device?.width || (isMac ? 1280 : 393),
    height: manifest.device?.height || (isMac ? 720 : 852),
    cornerRadius: manifest.device?.cornerRadius ?? (isMac ? 14 : 53),
  };

  const screens = await Promise.all(manifest.screens.map(async s => {
    const capturePath = findCapture(root, s.id);
    const anchors = await loadAnchors(root, s);
    return {
      id: s.id,
      title: s.title || s.id,
      flow: s.flow || '',
      route: s.route || '',
      release: s.release || '',
      components: s.iosComponents || s.components || [],
      ...(anchors ? { anchors } : {}),
      capturePath,
      capture: relative(root, capturePath).split('\\').join('/'),
    };
  }));

  const wantsFigcraft = Boolean(figcraft || (out && String(out).endsWith('.figcraft')));
  const titleText = sectionName || `${manifest.app || 'App'} — ${manifest.platform || 'App'} Screen Storyboard (${screens.length} screens)`;
  const viewerPath = resolve(out && String(out).endsWith('.html') ? out : join(root, 'index.html'));
  await mkdir(dirname(viewerPath), { recursive: true });
  await writeFile(viewerPath, renderCanvasHtml({
    titleText,
    app: manifest.app || 'App',
    platform: manifest.platform || '',
    repository: manifest.repository || '',
    windowLabel: manifest.window || '',
    device,
    screens,
    viewerDir: dirname(viewerPath),
  }));

  let figcraftMeta = null;
  if (wantsFigcraft) {
    const fcOut = resolve(out && String(out).endsWith('.figcraft') ? out : join(root, 'storyboard.figcraft'));
    figcraftMeta = await pushFigcraftFile({ root, manifest, screens, device, outFile: fcOut, inFile, page, titleText });
  }

  const outScreens = (figcraftMeta?.screens || screens).map(({ capturePath, ...rest }) => rest);
  const record = {
    engine: figcraftMeta ? figcraftMeta.engine : 'nanoframes-canvas',
    viewer: viewerPath,
    ...(figcraftMeta ? { file: figcraftMeta.file, pageName: figcraftMeta.pageName, sectionId: figcraftMeta.sectionId } : {}),
    sectionName: titleText,
    app: manifest.app || 'App',
    platform: manifest.platform || '',
    device,
    appDir: root,
    screens: outScreens,
    pushedAt: new Date().toISOString(),
  };
  await writeFile(join(root, 'storyboard.json'), JSON.stringify(record, null, 2) + '\n');
  if (json) console.log(JSON.stringify(record, null, 2));
  else if (figcraftMeta) console.log(`Built infinite-canvas viewer (${viewerPath}) and FigCraft storyboard (${outScreens.length} screens) → ${figcraftMeta.file}`);
  else console.log(`Built infinite-canvas storyboard (${outScreens.length} screens) → ${viewerPath}`);
  return record;
}

async function pullStoryboard(sourceFile, { out, page, format = 'png', scale = '2', figcraft = false, json = false } = {}) {
  if (!sourceFile) throw new Error('storyboard pull requires <APP_DIR|storyboard.json|FILE.figcraft>');
  if (!out) throw new Error('storyboard pull requires --out <ASSETS_DIR>');
  const srcPath = resolve(sourceFile), outDir = resolve(out);
  await mkdir(outDir, { recursive: true });

  const isFigcraftFile = srcPath.endsWith('.figcraft');
  let rec = null;
  let appDir = null;
  if (!isFigcraftFile) {
    if (existsSync(join(srcPath, 'screens.json'))) {
      appDir = srcPath;
      rec = existsSync(join(srcPath, 'storyboard.json')) ? JSON.parse(await readFile(join(srcPath, 'storyboard.json'), 'utf8')) : null;
    } else if (srcPath.endsWith('.json')) {
      rec = JSON.parse(await readFile(srcPath, 'utf8'));
      appDir = rec.appDir ? resolve(dirname(srcPath), rec.appDir) : dirname(srcPath);
    }
  }

  const useFigcraft = isFigcraftFile || (Boolean(figcraft) && Boolean(rec?.file));
  if (!useFigcraft) {
    const manifest = appDir && existsSync(join(appDir, 'screens.json'))
      ? JSON.parse(await readFile(join(appDir, 'screens.json'), 'utf8'))
      : null;
    const list = rec?.screens?.length ? rec.screens : (manifest?.screens || []);
    if (!list.length) throw new Error(`No screens found in ${srcPath}`);
    const exported = [];
    for (const s of list) {
      const sourceImg = s.capture ? resolve(appDir, s.capture) : findCapture(appDir, s.id);
      const ext = extname(sourceImg).toLowerCase() || '.png';
      const destName = `${s.id}${ext}`;
      await copyFile(sourceImg, join(outDir, destName));
      const anchors = s.anchors || (appDir ? await loadAnchors(appDir, s) : undefined);
      exported.push({ id: s.id, title: s.title || s.id, flow: s.flow || '', file: destName, ...(anchors ? { anchors } : {}) });
    }
    const manifestOut = { engine: 'nanoframes-canvas', appDir, format: extname(exported[0].file).slice(1), screens: exported };
    await writeFile(join(outDir, 'storyboard.json'), JSON.stringify(manifestOut, null, 2) + '\n');
    console.log(json ? JSON.stringify({ outDir, screens: exported }, null, 2) : `Exported ${exported.length} screens from ${appDir} into ${outDir}`);
    return exported;
  }

  const fmt = String(format || 'svg').toLowerCase();
  if (!['svg', 'png'].includes(fmt)) throw new Error('storyboard pull --format must be svg or png');
  const scaleStr = String(Math.max(1, Math.min(4, Number(scale) || 2)));
  let figcraftFile = srcPath, pageName = page || null, screens = [];
  if (rec) {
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
    const anchors = s.anchors || (appDir ? await loadAnchors(appDir, s) : undefined);
    exported.push({ id: s.id, title: s.title, flow: s.flow || '', nodeId: s.nodeId, file: `${s.id}.${fmt}`, ...(anchors ? { anchors } : {}) });
  }
  await writeFile(join(outDir, 'storyboard.json'), JSON.stringify({ engine: `figcraft-cli ${PINNED_VERSION}`, file: figcraftFile, pageName, format: fmt, screens: exported }, null, 2) + '\n');
  console.log(json ? JSON.stringify({ outDir, format: fmt, screens: exported }, null, 2) : `Exported ${exported.length} ${fmt.toUpperCase()} screens from ${figcraftFile} into ${outDir}`);
  return exported;
}

async function searchKit(platform, { file, query = '', page = '', json = false } = {}) {
  const key = (platform || '').toLowerCase();
  const isIos = key === 'ios' || key === 'ipados', isMac = key === 'macos' || key === 'mac';
  if (!file && !isIos && !isMac) throw new Error('storyboard kit expects platform "ios" or "macos" (or --file <FILE.figcraft>)');
  const figcraftPath = file ? resolve(file) : join(ROOT, 'kits', isIos ? 'ios/ios-ui-kit.figcraft' : 'macos/macos-ui-kit.figcraft');
  if (!existsSync(figcraftPath)) throw new Error(`FigCraft kit not found: ${figcraftPath}`);
  const kitName = file ? figcraftPath : (isIos ? 'Nanoframes iOS 27 UI Kit' : 'Nanoframes macOS 27 UI Kit');
  const q = query.trim().toLowerCase(), pFilter = page.trim().toLowerCase();
  const [{ result: list }] = await runScript([{ command: 'component.list', params: {} }], ['--in', figcraftPath]);
  const hits = [];
  for (const c of list || []) {
    const pg = c.folder?.[0] || '';
    if (pFilter && !pg.toLowerCase().includes(pFilter)) continue;
    if (!q || `${pg} ${c.name} ${c.label || ''}`.toLowerCase().includes(q)) hits.push({ page: pg, id: c.id, name: c.name });
  }
  if (json) console.log(JSON.stringify({ kit: kitName, figcraft: figcraftPath, count: hits.length, results: hits }, null, 2));
  else {
    console.log(`${kitName} → ${figcraftPath}`);
    for (const h of hits.slice(0, 40)) console.log(`  [${h.page}] ${h.name} (id=${h.id})`);
    console.log(`\n${hits.length} matching component(s)`);
  }
  return hits;
}

export const storyboardSteps = {
  push: (appDir, opts) => pushStoryboard(appDir, opts),
  pull: (sourceFile, opts) => pullStoryboard(sourceFile, opts),
  kit: (platform, opts) => searchKit(platform, opts),
};
