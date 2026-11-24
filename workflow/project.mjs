import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';

export async function initProject(target, options) {
  const root = resolve(target);
  const documents = await Promise.all(Object.entries(options).map(async ([name, path]) => [name, await readFile(path)]));
  await mkdir(dirname(root), { recursive: true });
  await mkdir(root);
  try {
    await cp(new URL('../starter/', import.meta.url), root, { recursive: true });
    for (const [name, data] of documents) await writeFile(join(root, `${name}.md`), data);
    for (const dir of ['media/narration', 'media/clips', 'out']) await mkdir(join(root, dir), { recursive: true });
    console.log(`${root}\nEdit scenes/*.html and the linked CSS. Use boards to review poses or render film.mjs.`);
  } catch (error) { await rm(root, { recursive: true, force: true }); throw error; }
}
