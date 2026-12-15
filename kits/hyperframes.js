/**
 * Adapted from HeyGen Hyperframes registry/components/{per-word-rise,typed-prompt,before-after-wipe}
 * at 12906e0bfba41b72d9aad83d6a98c0c8943e5682. Copyright 2026 HeyGen, Inc. Apache-2.0 (HYPERFRAMES-LICENSE).
 * Modified for Nanoframes: seek by elapsed seconds without GSAP, keep the product's typography and hold the final state.
 */
import { clamp01, easeOut } from './motion.js';

function landing(progress) {
  const split = 0.78, residual = 0.07;
  if (progress < split) {
    const x = progress / split;
    return (1 - residual) * (easeOut(x) + x) / 2;
  }
  const tail = (progress - split) / (1 - split);
  const slope = (1 - residual) / split * 0.5 * (1 - split);
  return 1 - residual + slope * tail + (3 * residual - 2 * slope) * tail ** 2 + (slope - 2 * residual) * tail ** 3;
}

function perWordRise(line, duration) {
  const words = line.textContent.trim().split(/\s+/);
  const units = words.map(word => {
    const unit = line.ownerDocument.createElement('span');
    unit.style.display = 'inline-block';
    unit.textContent = word;
    return unit;
  });
  line.replaceChildren(...units.flatMap((unit, index) => index ? [' ', unit] : [unit]));
  const scale = Math.min(1, duration * 0.6 / 1.36);
  return seconds => units.forEach((unit, index) => {
    const start = index * 0.62 / Math.max(1, units.length - 1);
    const amount = landing(clamp01((seconds / scale - start) / 0.74));
    unit.style.opacity = amount;
    unit.style.transform = `translateY(${(1 - amount) * 0.8}em)`;
    unit.style.filter = amount >= 1 ? 'none' : `blur(${(1 - amount) * 0.14}em)`;
  });
}

function typedPrompt(line, duration) {
  let seed = 0x7f4a7c15;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const chars = Array.from(line.textContent);
  const rows = [];
  let at = 0.35;
  for (let i = 0; i < chars.length;) {
    if (/\s/.test(chars[i])) at += 0.1 + random() * 0.1;
    const count = 1 + Math.floor(random() * 3);
    at += count * (0.05 + random() * 0.04);
    i += count;
    rows.push({ at, end: i });
  }
  const scale = Math.min(1, duration * 0.65 / at);
  return seconds => {
    const end = rows.findLast(row => row.at * scale <= seconds)?.end ?? 0;
    line.textContent = chars.slice(0, end).join('') + (end < chars.length ? '▏' : '');
  };
}

function beforeAfterWipe(box, duration) {
  const [before, after] = box.children;
  if (box.children.length !== 2) throw new Error('A before-after-wipe needs exactly two pictures.');
  if (box.ownerDocument.defaultView.getComputedStyle(box).position === 'static') box.style.position = 'relative';
  box.style.overflow = 'hidden';
  for (const layer of [before, after]) Object.assign(layer.style, { position: 'absolute', inset: '0' });
  const divider = box.ownerDocument.createElement('span');
  divider.style.cssText = 'position:absolute;inset:0 auto 0 0;width:4px;background:var(--ink,currentColor);box-shadow:0 0 0 1px #fff8';
  box.append(divider);
  const scale = Math.min(1, duration * 0.65 / 1.3);
  return seconds => {
    const progress = clamp01((seconds / scale - 0.25) / 1.05);
    const split = 50 * (1 - Math.cos(progress * Math.PI));
    after.style.clipPath = `inset(0 ${100 - split}% 0 0)`;
    before.style.clipPath = `inset(0 0 0 ${split}%)`;
    divider.style.left = `${split}%`;
    divider.style.opacity = clamp01(Math.min(progress, 1 - progress) * 6);
  };
}

/** Mount once on a scene or shadow root. Seek its marked descendants in either direction, in seconds since the cut. */
export function mountMotion(root, duration) {
  if (!Number.isFinite(duration) || duration <= 0) throw new RangeError('Supply a positive scene duration in seconds.');
  const tracks = [];
  for (const [name, mount] of [['per-word-rise', perWordRise], ['typed-prompt', typedPrompt], ['before-after-wipe', beforeAfterWipe]]) {
    for (const element of root.querySelectorAll(`[data-nf="${name}"]`)) tracks.push(mount(element, duration));
  }
  return seconds => tracks.forEach(seek => seek(seconds));
}
