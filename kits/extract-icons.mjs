#!/usr/bin/env node
import { mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

const [platform = 'ios', ...args] = process.argv.slice(2);
if (!['ios', 'macos'].includes(platform)) {
  throw new Error('Usage: node kits/extract-icons.mjs <ios|macos> --out <DIR> [--app <App.app> --name <slug>]');
}
const flag = (k, def) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : def; };
const outDir = resolve(flag('--out', `assets/${platform}-icons`));
const customApp = flag('--app', '');
const customName = flag('--name', 'app');

if (process.platform !== 'darwin') {
  throw new Error(`extract-icons.mjs requires macOS to read local Apple system app icons. On other platforms, kits/${platform}/${platform}.js falls back to built-in SVG icons.`);
}

const SETS = {
  ios: [
    ['messages', '/System/Applications/Messages.app'],
    ['mail', '/System/Applications/Mail.app'],
    ['notes', '/System/Applications/Notes.app'],
    ['safari', '/Applications/Safari.app'],
    ['photos', '/System/Applications/Photos.app'],
    ['calendar', '/System/Applications/Calendar.app'],
    ['facetime', '/System/Applications/FaceTime.app'],
    ['maps', '/System/Applications/Maps.app'],
    ['clock', '/System/Applications/Clock.app'],
    ['reminders', '/System/Applications/Reminders.app'],
    ['appstore', '/System/Applications/App Store.app'],
    ['settings', '/System/Applications/System Settings.app'],
    ['airdrop', '/System/Library/CoreServices/CoreTypes.bundle/Contents/Resources/AirDrop.icns'],
  ],
  macos: [
    ['finder', '/System/Library/CoreServices/Finder.app'],
    ['safari', '/Applications/Safari.app'],
    ['messages', '/System/Applications/Messages.app'],
    ['mail', '/System/Applications/Mail.app'],
    ['notes', '/System/Applications/Notes.app'],
    ['calendar', '/System/Applications/Calendar.app'],
    ['photos', '/System/Applications/Photos.app'],
    ['terminal', '/System/Applications/Utilities/Terminal.app'],
    ['settings', '/System/Applications/System Settings.app'],
  ],
};

const entries = [...SETS[platform], ...(customApp ? [[customName, resolve(customApp)]] : [])];
mkdirSync(outDir, { recursive: true });

const swift = `
import AppKit
import Foundation
let out = CommandLine.arguments[1]
let items = try JSONSerialization.jsonObject(with: Data(CommandLine.arguments[2].utf8)) as! [[String]]
var count = 0
for pair in items {
  let name = pair[0], path = pair[1]
  guard FileManager.default.fileExists(atPath: path) else { continue }
  let img: NSImage? = path.hasSuffix(".icns") ? NSImage(contentsOfFile: path) : NSWorkspace.shared.icon(forFile: path)
  guard let image = img else { continue }
  let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: 256, pixelsHigh: 256, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
  NSGraphicsContext.saveGraphicsState()
  NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
  image.draw(in: NSRect(x: 0, y: 0, width: 256, height: 256))
  NSGraphicsContext.restoreGraphicsState()
  if let png = rep.representation(using: .png, properties: [:]) {
    try png.write(to: URL(fileURLWithPath: "\\(out)/\\(name).png"))
    count += 1
  }
}
print("Extracted \\(count) Apple icons to \\(out)")
`;

execFileSync('swift', ['-e', swift, outDir, JSON.stringify(entries)], { stdio: 'inherit' });
