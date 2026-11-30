import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rename, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { ffmpeg, probe } from '../src/media.mjs';

const execFileAsync = promisify(execFile);

async function listMacWindows() {
  const swift = `
import CoreGraphics
import Foundation
let list = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] ?? []
var out: [[String: Any]] = []
for w in list {
  let layer = w[kCGWindowLayer as String] as? Int ?? 0
  if layer != 0 { continue }
  let owner = w[kCGWindowOwnerName as String] as? String ?? ""
  let name = w[kCGWindowName as String] as? String ?? ""
  let id = w[kCGWindowNumber as String] as? Int ?? 0
  let b = w[kCGWindowBounds as String] as? [String: Any] ?? [:]
  let width = Int((b["Width"] as? Double) ?? 0)
  let height = Int((b["Height"] as? Double) ?? 0)
  if width < 80 || height < 80 { continue }
  out.append(["id": id, "app": owner, "title": name, "width": width, "height": height])
}
let data = try JSONSerialization.data(withJSONObject: out, options: [])
print(String(data: data, encoding: .utf8)!)
`;
  const { stdout } = await execFileAsync('swift', ['-e', swift], { encoding: 'utf8', timeout: 20000 });
  return JSON.parse(stdout.trim());
}

/** Record a native Retina/4K macOS display or window clip via macOS screencapture and normalize to clean MP4. */
export async function recordMac({ out, seconds, window: windowId, display, fps = '60', windows = false, json = false } = {}) {
  if (process.platform !== 'darwin') throw new Error('nanoframes record requires macOS (uses native Retina screencapture).');
  if (windows) {
    const list = await listMacWindows();
    if (json) console.log(JSON.stringify(list, null, 2));
    else {
      for (const w of list) console.log(`${String(w.id).padEnd(8)} ${w.app.padEnd(22)} ${String(w.width + '×' + w.height).padEnd(11)} ${w.title}`);
      console.log(`\n${list.length} visible window(s)`);
    }
    return list;
  }
  if (!out?.toLowerCase().endsWith('.mp4')) throw new Error('record requires --out <FILE.mp4>');
  const sec = Number(seconds);
  if (!Number.isFinite(sec) || sec <= 0 || sec > 300) throw new Error('record requires --seconds <1..300>');
  const outPath = resolve(out);
  const fpsNum = Math.max(12, Math.min(60, Number(fps) || 60));
  const args = ['-v', '-x', '-V', String(sec)];
  if (windowId !== undefined) args.push('-l', String(windowId));
  else if (display !== undefined) args.push('-D', String(display));

  await mkdir(dirname(outPath), { recursive: true });
  const temp = await mkdtemp(join(tmpdir(), 'nanoframes-rec-'));
  try {
    const rawMov = join(temp, 'raw.mov');
    const cleanMp4 = join(temp, 'clean.mp4');
    await execFileAsync('screencapture', [...args, rawMov], { timeout: (sec + 30) * 1000 });
    await ffmpeg([
      '-y', '-i', rawMov,
      '-vf', `fps=${fpsNum},pad=ceil(iw/2)*2:ceil(ih/2)*2`,
      '-c:v', 'libx264', '-crf', '14', '-pix_fmt', 'yuv420p',
      '-an', '-movflags', '+faststart', cleanMp4,
    ]);
    await rename(cleanMp4, outPath);
    const streams = await probe(outPath);
    const v = streams.find(s => s.codec_type === 'video');
    const info = { file: outPath, width: v?.width, height: v?.height, fps: fpsNum, duration: Number(Number(v?.duration || 0).toFixed(2)) };
    if (json) console.log(JSON.stringify(info, null, 2));
    else console.log(`${info.file} (${info.width}×${info.height} @ ${info.fps} fps, ${info.duration}s)`);
    return info;
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}
