import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { at, compile } from '../src/timeline.js';
import { groupCaptionLines } from '../src/speech-cues.js';
import { cameraTransform, pointerArc, spring } from '../kits/motion.js';
import { prepare } from '../src/prepare.mjs';
import { camera, serve } from '../src/browser.mjs';
import { encode } from '../src/encode.mjs';
import { ffmpeg, numbered, probe } from '../src/media.mjs';
import { render } from '../src/render.mjs';
import { checkFilm } from '../workflow/check.mjs';

const root = await realpath(await mkdtemp(join(tmpdir(), 'nanoframes-check-')));
let server, browser;
try {
  const rate = [30000, 1001], sample = f => Math.round(f * 48000 * 1001 / 30000);
  const src = 'marker.html';
  const plan = compile({ fps: rate, size: [160, 90], scenes: [
    { id: 'shot', src, duration: 20, footage: { src: 'count.mkv', trim: 3 } },
    { id: 'card', src: 'card.html', after: 'shot', overlap: 4, duration: 14 },
  ], audio: [{ src: 'tick.wav', scene: 'card', at: 1, duration: 10 }] });
  assert.deepEqual(at(plan, 16), [{ id: 'shot', local: 16, source: 19 }, { id: 'card', local: 0, source: null }]);
  assert.deepEqual(at(plan, 20), [{ id: 'card', local: 4, source: null }]);

  await writeFile(join(root, src), '<!doctype html><img data-footage style="width:100%" alt="frame marker">');
  await writeFile(join(root, 'card.html'), '<!doctype html><body style="background:rgb(var(--frame, 255) 0 0)"></body>');
  await ffmpeg(['-f', 'lavfi', '-i', `nullsrc=s=160x90:r=30000/1001,geq=lum='if(bitand(N,pow(2,floor(X/20))),220,30)':cb=128:cr=128`, '-frames:v', '24', '-c:v', 'ffv1', join(root, 'count.mkv')]);
  await ffmpeg(['-f', 'lavfi', '-i', `aevalsrc=if(between(n\\,0\\,199)+between(n\\,${sample(8)}\\,${sample(8) + 199})\\,0.5*sin(2*PI*3000*n/48000)\\,0):s=48000:d=0.4`, join(root, 'tick.wav')]);

  assert.equal((await prepare(root, plan, 15, 16)).extracted, 1);
  const { folders, extracted } = await prepare(root, plan, 0, 30);
  assert.equal(extracted, 19);

  server = await serve(root, plan, folders);
  browser = await camera(server.url, plan.size);
  const still = join(root, 'still.png');
  await browser.shot(15, still);
  await browser.captureRange(0, 30, f => join(root, numbered(f)));
  assert.deepEqual(await readFile(still), await readFile(join(root, numbered(15))));
  const hiCam = await camera(server.url, plan.size, 2);
  try {
    await hiCam.shot(0, join(root, '2x.png'));
    const s2x = (await probe(join(root, '2x.png'))).find(s => s.codec_type === 'video');
    assert.deepEqual([s2x.width, s2x.height], [320, 180]);
  } finally { await hiCam.close(); }
  assert.equal((await prepare(root, { ...plan, scenes: [{ ...plan.scenes[0], props: { headline: 'Edit' } }, plan.scenes[1]] }, 0, 30)).extracted, 0);

  const decode = (file, args) => execFileSync('ffmpeg', ['-v', 'error', '-i', file, ...args, 'pipe:1']);
  const rgb = file => decode(file, ['-f', 'rawvideo', '-pix_fmt', 'rgb24']);
  for (const f of [29, 16, 20]) {
    await browser.shot(f, still);
    assert.deepEqual([...rgb(still).subarray(0, 3)], [f - 16, 0, 0]);
  }
  const film = join(root, 'clip.mjs');
  await writeFile(film, `export default ${JSON.stringify({
    size: plan.size, fps: rate, scenes: [{ id: 'clip', duration: 20, footage: { src: 'count.mkv', trim: 3 } }]
  })}`);
  assert.equal((await checkFilm(film)).ok, true);
  await render('still', film, { frame: 'clip:15', out: still, timeout: '0' });
  assert.deepEqual(rgb(still), rgb(join(root, numbered(15))));
  assert.throws(() => compile({size: plan.size, fps: rate, scenes: [{id: 'missing', duration: 1}]}), /src or footage/);
  for (const f of [0, 1, 14, 15]) {
    const pixels = decode(join(root, numbered(f)), ['-f', 'rawvideo', '-pix_fmt', 'gray']);
    const source = Array.from({ length: 8 }, (_, i) => (pixels[45 * 160 + i * 20 + 10] > 128 ? 1 << i : 0)).reduce((a, b) => a + b, 0);
    assert.equal(source, f + 3);
  }

  await ffmpeg(['-f', 'lavfi', '-i', 'color=c=white@0.5:s=320x180:r=24,format=argb', '-frames:v', '1', '-c:v', 'qtrle', join(root, 'alpha-hi.mov')]);
  const plate = await prepare(root, compile({ size: [160, 90], fps: 24, scenes: [{ id: 'plate', src, duration: 1, footage: { src: 'alpha-hi.mov' } }] }), 0, 1);
  const plateFile = join(root, '.nanoframes', plate.folders.plate, numbered(0));
  const plateStream = (await probe(plateFile)).find(s => s.codec_type === 'video');
  assert.deepEqual([plateStream.width, plateStream.height], [320, 180]);
  assert.ok([127, 128].includes(decode(plateFile, ['-f', 'rawvideo', '-pix_fmt', 'rgba'])[3]));

  assert.deepEqual(groupCaptionLines([
    { src: 'a', text: 'One', start: 0, end: 5 }, { src: 'a', text: 'line.', start: 5, end: 12 },
    { src: 'a', text: 'Keep', start: 14, end: 18 }, { src: 'a', text: 'together', start: 28, end: 32 },
    { src: 'a', text: 'Paused', start: 43, end: 48 }, { src: 'b', text: 'NextClip', start: 48, end: 54 },
  ], 24), [
    { start: 0, end: 12, text: 'One line.' },
    { start: 14, end: 32, text: 'Keep together' },
    { start: 43, end: 48, text: 'Paused' },
    { start: 48, end: 54, text: 'NextClip' },
  ]);
  assert.equal(spring(0), 0);
  assert.ok(Math.abs(spring(2) - 1) < 1e-3);
  assert.equal(cameraTransform(0.5, [{ at: 0, x: 0, y: 0, scale: 1 }, { at: 1, x: -100, y: 40, scale: 2 }]), 'scale(1.5000) translate(-50.00px, 20.00px)');
  assert.deepEqual(pointerArc(0.5, [0, 0], [100, 0], 0, 1, -40), { x: 50, y: -20, visible: true });

  const output = join(root, 'proof.mp4');
  await encode(root, plan, root, 0, 30, output);
  const video = (await probe(output)).find(s => s.codec_type === 'video');
  assert.equal(Number(video.nb_frames), 30);
  assert.equal(video.avg_frame_rate, '30000/1001');
  const pcm = decode(output, ['-map', '0:a:0', '-ac', '1', '-ar', '48000', '-f', 'f32le']);
  const errors = [0, 8].map(n => {
    const expected = sample(17) + sample(n);
    let hit = expected - 400;
    while (hit < expected + 400 && Math.abs(pcm.readFloatLE(hit * 4)) < 0.08) hit++;
    assert.ok(Math.abs(hit - expected) <= 32, `audio click ${hit - expected} samples off`);
    return hit - expected;
  });
  console.log(`PASS: alpha+hi-res footage, frame markers, overlap/cut, parallel capture, captions, ${video.nb_frames} frames @ ${video.avg_frame_rate}, AAC offsets ${errors.join(', ')}`);
} finally { await browser?.close(); await server?.close(); await rm(root, { recursive: true, force: true }); }
