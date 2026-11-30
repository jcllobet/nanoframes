import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const PINNED_FIGCRAFT_VERSION = '0.19.0';
let versionChecked = false;

/** Resolve pinned figcraft-cli binary (FIGCRAFT_CLI env -> ~/.cache/nanoframes/figcraft/0.19.0 -> PATH). */
export function resolveFigcraftBin() {
  if (process.env.FIGCRAFT_CLI && existsSync(process.env.FIGCRAFT_CLI)) return process.env.FIGCRAFT_CLI;
  const cached = join(process.env.NANOFRAMES_FIGCRAFT_HOME || join(homedir(), '.cache/nanoframes/figcraft'), PINNED_FIGCRAFT_VERSION, 'figcraft-cli');
  if (existsSync(cached)) return cached;
  return 'figcraft-cli';
}

export async function runFigcraft(args) {
  const bin = resolveFigcraftBin();
  if (!versionChecked && args[0] !== '--version') {
    versionChecked = true;
    try {
      const { stdout } = await execFileAsync(bin, ['--version'], { encoding: 'utf8', timeout: 10000 });
      if (!stdout.includes(PINNED_FIGCRAFT_VERSION)) {
        console.error(`nanoframes: warning: found "${stdout.trim()}", expected figcraft-cli ${PINNED_FIGCRAFT_VERSION} (run \`npm run setup:figcraft\`).`);
      }
    } catch {}
  }
  try {
    const { stdout, stderr } = await execFileAsync(bin, args, {
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      timeout: 120000,
    });
    return { stdout: stdout.trim(), stderr: stderr.trim() };
  } catch (err) {
    if (err.code === 'ENOENT') {
      throw new Error(`figcraft-cli ${PINNED_FIGCRAFT_VERSION} not found. Run \`npm run setup:figcraft\` to install the pinned binary.`);
    }
    throw new Error(`figcraft-cli ${args[0]} failed: ${(err.stderr || err.stdout || err.message || '').trim()}`);
  }
}

/** Build a native .figcraft storyboard from <APP_DIR>/screens.json + captures/*.png and write storyboard.json. */
export async function pushStoryboard(appDir, { out, in: inFile, page, section: sectionName, json = false } = {}) {
  if (!appDir) throw new Error('storyboard push requires <APP_DIR>');
  const root = resolve(appDir);
  const manifestPath = join(root, 'screens.json');
  if (!existsSync(manifestPath)) throw new Error(`Missing ${manifestPath}`);
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  if (!Array.isArray(manifest.screens) || !manifest.screens.length) {
    throw new Error(`No screens listed in ${manifestPath}`);
  }

  const isMac = manifest.device?.kind === 'mac' || (manifest.device?.width || 393) > 700;
  const deviceW = manifest.device?.width || (isMac ? 1280 : 393);
  const deviceH = manifest.device?.height || (isMac ? 720 : 852);
  const radius = manifest.device?.cornerRadius ?? (isMac ? 14 : 53);
  const bezelPad = isMac ? 8 : 10;

  const screens = manifest.screens.map(s => {
    const pngPath = join(root, 'captures', `${s.id}.png`);
    if (!existsSync(pngPath)) throw new Error(`Missing capture ${pngPath}`);
    return {
      id: s.id,
      title: s.title,
      flow: s.flow,
      components: s.iosComponents || s.components || [],
      pngPath,
    };
  });

  const outFile = resolve(out || join(root, 'storyboard.figcraft'));
  await mkdir(dirname(outFile), { recursive: true });
  const targetPage = page || `${manifest.app || 'App'} Storyboard`;
  const titleText = sectionName || `${manifest.app || 'App'} — ${manifest.platform || 'App'} Screen Storyboard (${screens.length} screens)`;

  const padX = 56, padY = 52, headerH = 112, colW = deviceW + bezelPad * 2, gap = 76;
  const totalW = padX * 2 + screens.length * colW + (screens.length - 1) * gap;
  const totalH = padY * 2 + headerH + 132 + deviceH + bezelPad * 2;

  const sectionChildren = [
    {
      type: 'text',
      name: 'Storyboard Title',
      x: padX,
      y: padY,
      text: titleText,
      props: { fontFamily: 'Inter', fontWeight: 700, fontSize: 28, fill: '#F5F6FA' },
    },
    {
      type: 'text',
      name: 'Storyboard Meta',
      x: padX,
      y: padY + 42,
      text: `Source: ${root}  ·  Viewport: ${deviceW}×${deviceH} (@2x)  ·  FigCraft ${PINNED_FIGCRAFT_VERSION}`,
      props: { fontFamily: 'Inter', fontWeight: 400, fontSize: 14, fill: '#9AA3B2' },
    },
  ];

  const bezelIndices = [];
  screens.forEach((s, i) => {
    const x = padX + i * (colW + gap);
    const y = padY + headerH;
    sectionChildren.push(
      {
        type: 'text',
        name: `title/${s.id}`,
        x,
        y,
        width: colW,
        text: s.title,
        props: { fontFamily: 'Inter', fontWeight: 700, fontSize: 16, fill: '#F5F6FA', textAutoResize: 'height' },
      },
      {
        type: 'text',
        name: `flow/${s.id}`,
        x,
        y: y + 26,
        width: colW,
        text: s.flow,
        props: { fontFamily: 'Inter', fontWeight: 400, fontSize: 13, fill: '#A0A8B8', textAutoResize: 'height' },
      },
      {
        type: 'text',
        name: `tags/${s.id}`,
        x,
        y: y + 66,
        width: colW,
        text: s.components.join(' · '),
        props: { fontFamily: 'Inter', fontWeight: 500, fontSize: 11, fill: '#78A9FF', textAutoResize: 'height' },
      },
    );

    const bezelChildIdx = sectionChildren.length;
    bezelIndices.push(bezelChildIdx);
    sectionChildren.push({
      type: 'frame',
      name: `bezel/${s.id}`,
      x,
      y: y + 108,
      width: colW,
      height: deviceH + bezelPad * 2,
      props: {
        cornerRadius: radius + bezelPad,
        cornerSmoothing: 0.6,
        fill: '#1C1B1F',
        stroke: '#5C5A62',
        strokeWeight: 1.5,
        clip: true,
      },
      children: [
        {
          type: 'frame',
          name: s.id,
          x: bezelPad,
          y: bezelPad,
          width: deviceW,
          height: deviceH,
          props: {
            cornerRadius: radius,
            cornerSmoothing: 0.6,
            clip: true,
            fill: '#121116',
          },
        },
      ],
    });

    if (i < screens.length - 1) {
      sectionChildren.push({
        type: 'text',
        name: `arrow/${i + 1}`,
        x: x + colW + 24,
        y: y + 108 + Math.round(deviceH / 2) - 18,
        text: '→',
        props: { fontFamily: 'Inter', fontWeight: 500, fontSize: 28, fill: '#6E788E' },
      });
    }
  });

  const step1 = [
    ...(inFile
      ? [{ command: 'page.add', params: { name: targetPage } }]
      : [{ command: 'page.rename', params: { name: targetPage } }]),
    { command: 'page.setBackground', params: { color: '#0E1015' } },
    {
      command: 'node.create',
      params: {
        type: 'section',
        name: titleText,
        x: 0,
        y: 0,
        width: totalW,
        height: totalH,
        props: { fill: '#101117' },
        children: sectionChildren,
      },
    },
  ];

  const workDir = await mkdtemp(join(tmpdir(), 'nanoframes-figcraft-'));
  try {
    const s1Path = join(workDir, 'step1.json');
    await writeFile(s1Path, JSON.stringify(step1));
    const runArgs = ['run', s1Path, '--out', outFile];
    if (inFile) runArgs.push('--in', resolve(inFile));
    if (inFile && resolve(inFile) === outFile) runArgs.push('--in-place');
    const { stdout: out1 } = await runFigcraft(runArgs);

    const lines = out1.split('\n').filter(l => l.trim().startsWith('{')).map(l => JSON.parse(l));
    const createRes = lines.find(l => l.command === 'node.create')?.result;
    if (!createRes?.id) throw new Error(`Failed to read section ID from figcraft-cli: ${out1}`);

    const step2 = [];
    const outScreens = [];
    screens.forEach((s, i) => {
      const bezelNode = createRes.children[bezelIndices[i]];
      const screenNode = bezelNode.children[0];
      step2.push(
        { command: 'image.place', params: { path: s.pngPath, target: screenNode.id, mode: 'fill' } },
        {
          command: 'effect.add',
          params: {
            ids: [bezelNode.id],
            effect: { type: 'dropShadow', color: '#00000073', offset: [0, 24], radius: 48, spread: 0 },
          },
        },
      );
      outScreens.push({ id: s.id, title: s.title, flow: s.flow, nodeId: screenNode.id, bezelId: bezelNode.id });
    });

    const s2Path = join(workDir, 'step2.json');
    await writeFile(s2Path, JSON.stringify(step2));
    await runFigcraft(['run', s2Path, '--in', outFile, '--out', outFile, '--in-place']);

    const record = {
      engine: `figcraft-cli ${PINNED_FIGCRAFT_VERSION}`,
      file: outFile,
      pageName: targetPage,
      sectionId: createRes.id,
      sectionName: titleText,
      appDir: root,
      screens: outScreens,
      pushedAt: new Date().toISOString(),
    };
    const recordPath = join(root, 'storyboard.json');
    await writeFile(recordPath, JSON.stringify(record, null, 2) + '\n');

    if (json) console.log(JSON.stringify(record, null, 2));
    else console.log(`Built FigCraft storyboard (${outScreens.length} screens) → ${outFile} (record: ${recordPath})`);
    return record;
  } finally {
    await rm(workDir, { recursive: true, force: true });
  }
}

/** Export every screen frame from a .figcraft storyboard (or storyboard.json) as crisp vector SVG (default) or raster PNG. */
export async function pullStoryboard(sourceFile, { out, page, format = 'svg', scale = '2', json = false } = {}) {
  if (!sourceFile) throw new Error('storyboard pull requires <storyboard.json|FILE.figcraft>');
  if (!out) throw new Error('storyboard pull requires --out <ASSETS_DIR>');
  const fmt = String(format || 'svg').toLowerCase();
  if (!['svg', 'png'].includes(fmt)) throw new Error('storyboard pull --format must be svg or png');
  const srcPath = resolve(sourceFile);
  const outDir = resolve(out);
  await mkdir(outDir, { recursive: true });
  const scaleStr = String(Math.max(1, Math.min(4, Number(scale) || 2)));

  let figcraftFile = srcPath;
  let pageName = page || null;
  let screens = [];

  if (srcPath.endsWith('.json')) {
    const rec = JSON.parse(await readFile(srcPath, 'utf8'));
    figcraftFile = resolve(dirname(srcPath), rec.file);
    pageName = page || rec.pageName;
    screens = rec.screens || [];
  } else {
    const work = await mkdtemp(join(tmpdir(), 'nanoframes-fc-find-'));
    try {
      const findScript = join(work, 'find.json');
      await writeFile(findScript, JSON.stringify([{ command: 'node.find', params: { type: 'frame', limit: 5000 } }]));
      const { stdout: fOut } = await runFigcraft(['run', findScript, '--in', figcraftFile]);
      const ids = JSON.parse(fOut.split('\n').find(l => l.startsWith('{'))).result?.ids || [];
      if (ids.length) {
        const getScript = join(work, 'get.json');
        await writeFile(getScript, JSON.stringify(ids.map(id => ({ command: 'node.get', params: { id, fields: ['name', 'width', 'height'] } }))));
        const { stdout: gOut } = await runFigcraft(['run', getScript, '--in', figcraftFile]);
        for (const line of gOut.split('\n').filter(l => l.startsWith('{'))) {
          const r = JSON.parse(line).result;
          if (!r?.name || r.name.startsWith('bezel/') || r.name === 'Page Header') continue;
          if (r.width >= 300 && r.height >= 400) screens.push({ id: r.name, title: r.name, nodeId: r.id });
        }
      }
    } finally { await rm(work, { recursive: true, force: true }); }
  }

  const exported = [];
  for (const s of screens) {
    const dest = join(outDir, `${s.id}.${fmt}`);
    const args = ['export', figcraftFile, '--node', String(s.nodeId ?? s.id), '--format', fmt, '-o', dest];
    if (fmt === 'png') args.push('--scale', scaleStr);
    if (pageName) args.push('--page', pageName);
    await runFigcraft(args);
    exported.push({ id: s.id, title: s.title, flow: s.flow || '', nodeId: s.nodeId, file: `${s.id}.${fmt}` });
  }

  const indexPath = join(outDir, 'storyboard.json');
  await writeFile(indexPath, JSON.stringify({ engine: `figcraft-cli ${PINNED_FIGCRAFT_VERSION}`, file: figcraftFile, pageName, format: fmt, screens: exported }, null, 2) + '\n');
  if (json) console.log(JSON.stringify({ outDir, format: fmt, screens: exported }, null, 2));
  else console.log(`Exported ${exported.length} ${fmt.toUpperCase()} screens from ${figcraftFile} into ${outDir}`);
  return exported;
}

/** Search UI kit components in local Apple 27 maps (~/.cache/nanoframes/ui-kits/) or fall back to committed clean-room kits/*.figcraft. */
export async function searchKit(platform, { query = '', page = '', json = false } = {}) {
  const key = (platform || '').toLowerCase();
  const isIos = key === 'ios' || key === 'ipados';
  const isMac = key === 'macos' || key === 'mac';
  if (!isIos && !isMac) throw new Error('storyboard kit expects platform "ios" or "macos"');

  const cacheDir = join(process.env.NANOFRAMES_UI_KITS_HOME || join(homedir(), '.cache/nanoframes/ui-kits'));
  const cachedMap = join(cacheDir, isIos ? 'ios-ipados-27.map.json' : 'macos-27.map.json');
  const q = query.trim().toLowerCase();
  const pFilter = page.trim().toLowerCase();

  let kitName, figcraftPath, variables = [], hits = [];
  if (existsSync(cachedMap)) {
    const data = JSON.parse(await readFile(cachedMap, 'utf8'));
    kitName = data.fileName;
    figcraftPath = cachedMap.replace(/\.map\.json$/, '.figcraft');
    variables = data.variables || [];
    for (const p of data.pages || []) {
      if (pFilter && !p.name.toLowerCase().includes(pFilter)) continue;
      for (const s of p.sets || []) {
        const hay = `${p.name} ${s.name} ${Object.keys(s.axes || {}).join(' ')} ${Object.values(s.axes || {}).flat().join(' ')}`.toLowerCase();
        if (!q || hay.includes(q)) hits.push({ page: p.name, kind: 'component_set', ...s });
      }
      for (const c of p.singles || []) {
        const hay = `${p.name} ${c.name}`.toLowerCase();
        if (!q || hay.includes(q)) hits.push({ page: p.name, kind: 'component', ...c });
      }
    }
  } else {
    figcraftPath = join(ROOT, 'kits', isIos ? 'ios/ios-ui-kit.figcraft' : 'macos/macos-ui-kit.figcraft');
    kitName = isIos ? 'Nanoframes iOS 27 UI Kit' : 'Nanoframes macOS 27 UI Kit';
    const work = await mkdtemp(join(tmpdir(), 'nanoframes-fc-kit-'));
    try {
      const script = join(work, 'list.json');
      await writeFile(script, JSON.stringify([{ command: 'component.list', params: {} }]));
      const { stdout } = await runFigcraft(['run', script, '--in', figcraftPath]);
      const list = JSON.parse(stdout.split('\n').find(l => l.startsWith('{'))).result || [];
      for (const c of list) {
        const pg = c.folder?.[0] || '';
        if (pFilter && !pg.toLowerCase().includes(pFilter)) continue;
        const hay = `${pg} ${c.name} ${c.label || ''}`.toLowerCase();
        if (!q || hay.includes(q)) hits.push({ page: pg, kind: c.type.toLowerCase(), id: c.id, name: c.name });
      }
    } finally { await rm(work, { recursive: true, force: true }); }
  }

  if (json) {
    console.log(JSON.stringify({ kit: kitName, figcraft: figcraftPath, variables, count: hits.length, results: hits }, null, 2));
  } else {
    console.log(`${kitName} → ${figcraftPath}`);
    for (const h of hits.slice(0, 40)) {
      const axes = h.axes ? ` | ${Object.entries(h.axes).map(([k, v]) => `${k}=${Array.isArray(v) ? v.join('/') : v}`).join(', ')}` : '';
      const meta = h.size ? ` (${h.size}${h.variants ? `, ${h.variants}v` : ''})` : ` (id=${h.id})`;
      console.log(`  [${h.page}] ${h.name}${meta}${axes}`);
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
