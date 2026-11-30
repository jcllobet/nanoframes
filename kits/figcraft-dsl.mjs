import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runFigcraft } from '../workflow/storyboard.mjs';

export const FONT = 'Inter';
export const SERIF = 'Playfair Display';
export const MONO = 'Liberation Mono';

export const txt = (name, text, { x = 0, y = 0, size = 14, weight = 400, fill = { $var: 'Label/Primary' }, width, align = 'left', family = FONT, letterSpacing } = {}) => ({
  type: 'text', name, x, y,
  ...(width ? { width } : {}),
  text,
  props: {
    fontFamily: family, fontWeight: weight, fontSize: size, fill, textAlign: align,
    ...(letterSpacing !== undefined ? { letterSpacing } : {}),
    ...(width ? { textAutoResize: 'height' } : {}),
  },
});

export const rect = (name, x, y, w, h, props = {}) => ({ type: 'rectangle', name, x, y, width: w, height: h, props });
export const ellipse = (name, x, y, w, h, props = {}) => ({ type: 'ellipse', name, x, y, width: w, height: h, props });
export const frame = (name, x, y, w, h, props = {}, children = []) => ({ type: 'frame', name, x, y, width: w, height: h, props, children });
export const comp = (name, x, y, w, h, props = {}, children = []) => ({ type: 'component', name, x, y, width: w, height: h, props, children });

export function pageHeader(title, subtitle, w = 1320) {
  return frame('Page Header', 48, 40, w, 76, { fill: 'none' }, [
    txt('Title', title, { x: 0, y: 0, size: 30, weight: 700, fill: '#F5F6FA' }),
    txt('Subtitle', subtitle, { x: 0, y: 40, size: 14, weight: 400, fill: '#9AA3B2' }),
  ]);
}

/** Run FigCraft build commands, apply Dark mode to specified section child indices, publish as a library, and print info. */
export async function buildFigcraftKit(outFile, cmds, { darkTargets = [], publishDescription } = {}) {
  const work = await mkdtemp(join(tmpdir(), 'nf-kit-fc-'));
  try {
    const s1 = join(work, 'build.json');
    await writeFile(s1, JSON.stringify(cmds));
    const { stdout } = await runFigcraft(['run', s1, '--out', outFile]);
    const sections = stdout.split('\n').filter(l => l.trim().startsWith('{')).map(l => JSON.parse(l)).filter(r => r.command === 'node.create').map(r => r.result);

    const post = [];
    for (const [secIdx, childIdx] of darkTargets) {
      const id = sections[secIdx]?.children?.[childIdx]?.id;
      if (id) post.push({ command: 'variable.setMode', params: { ids: [id], collection: 'Colors', mode: 'Dark' } });
    }
    if (publishDescription) post.push({ command: 'library.publish', params: { description: publishDescription } });
    if (post.length) {
      const s2 = join(work, 'post.json');
      await writeFile(s2, JSON.stringify(post));
      await runFigcraft(['run', s2, '--in', outFile, '--out', outFile, '--in-place']);
    }
    const { stdout: info } = await runFigcraft(['info', outFile]);
    console.log(info);
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}
