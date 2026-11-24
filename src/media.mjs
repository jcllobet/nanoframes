import { spawn } from 'node:child_process';
import { realpath } from 'node:fs/promises';
import { isAbsolute, relative, resolve, sep } from 'node:path';

export async function inside(root, name) {
  if (!name || isAbsolute(name)) throw new Error(`Expected relative project path: ${name}`);
  const file = await realpath(resolve(root, name));
  const rel = relative(root, file);
  if (rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) throw new Error(`Outside project: ${name}`);
  return file;
}

export function run(tool, args) {
  return new Promise((ok, fail) => {
    const child = spawn(tool, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = '';
    child.stdout.on('data', b => { out += b; });
    child.stderr.on('data', b => { err = (err + b).slice(-8192); });
    child.on('error', fail);
    child.on('close', code => code === 0 ? ok(out) : fail(new Error(`${tool} failed (${code}): ${err.trim()}`)));
  });
}

export const ffmpeg = args => run('ffmpeg', ['-nostdin', '-v', 'error', '-y', ...args]);
export const probe = async file => JSON.parse(await run('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', file])).streams;
export const numbered = f => String(f).padStart(8, '0') + '.png';
