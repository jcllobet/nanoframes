import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { at, compile } from '../src/timeline.js';
import { groupCaptionLines } from '../src/speech-cues.js';
import { prepare } from '../src/prepare.mjs';
import { camera, serve } from '../src/browser.mjs';
import { encode } from '../src/encode.mjs';
import { ffmpeg, numbered, probe } from '../src/media.mjs';

const root = await realpath(await mkdtemp(join(tmpdir(),'nanoframes-check-')));
let server, browser;
try {
  const rate = [30000,1001], sample = f => Math.round(f*48000*1001/30000);
  const src = 'marker.html';
  const plan = compile({ fps:rate, size:[160,90], scenes:[
    { id:'shot', src, duration:20, footage:{ src:'count.mkv',trim:3 } },
    { id:'card', src:'card.html', after:'shot', overlap:4, duration:14 },
  ], audio:[{ src:'tick.wav', scene:'card', at:1, duration:10 }] });
  assert.deepEqual(at(plan,16),[{ id:'shot',local:16,source:19 },{ id:'card',local:0,source:null }]);
  assert.deepEqual(at(plan,20),[{ id:'card',local:4,source:null }]);
  await writeFile(join(root,src),'<!doctype html><img data-footage style="width:100%" alt="frame marker">');
  await writeFile(join(root,'card.html'),'<!doctype html><body style="background:white"></body>');
  await ffmpeg(['-f','lavfi','-i',`nullsrc=s=160x90:r=30000/1001,geq=lum='if(bitand(N,pow(2,floor(X/20))),220,30)':cb=128:cr=128`, '-frames:v','24','-c:v','ffv1',join(root,'count.mkv')]);
  await ffmpeg(['-f','lavfi','-i',`aevalsrc=if(between(n\\,0\\,199)+between(n\\,${sample(8)}\\,${sample(8)+199})\\,0.5*sin(2*PI*3000*n/48000)\\,0):s=48000:d=0.4`,join(root,'tick.wav')]);
  assert.equal((await prepare(root,plan,15,16)).extracted,1);
  const { folders,extracted } = await prepare(root,plan,0,30);
  assert.equal(extracted,19);
  server = await serve(root,plan,folders); browser = await camera(server.url,plan.size);
  const still = join(root,'still.png');
  await browser.shot(15,still);
  for (let f=0;f<30;f++) await browser.shot(f,join(root,numbered(f)));
  assert.deepEqual(await readFile(still),await readFile(join(root,numbered(15))));
  const edited = structuredClone(plan); edited.scenes[0].props = { headline:'Replacement' };
  assert.equal((await prepare(root,edited,0,30)).extracted,0);
  function decode(file,args) { return execFileSync('ffmpeg',['-v','error','-i',file,...args,'pipe:1']); }
  for (const f of [0,1,14,15]) {
    const pixels = decode(join(root,numbered(f)),['-f','rawvideo','-pix_fmt','gray']);
    const source = Array.from({ length:8 },(_,i) => (pixels[45*160+i*20+10]>128 ? 1<<i : 0)).reduce((a,b) => a+b,0);
    assert.equal(source,f+3);
  }
  await ffmpeg(['-f','lavfi','-i','color=c=white@0.5:s=160x90:r=24,format=argb','-frames:v','1','-c:v','qtrle',join(root,'alpha.mov')]);
  const layered = compile({size:[160,90],fps:24,scenes:[{id:'plate',src,duration:1,footage:{src:'alpha.mov'}}]});
  const plate = await prepare(root,layered,0,1);
  const rgba = decode(join(root,'.nanoframes',plate.folders.plate,numbered(0)),['-f','rawvideo','-pix_fmt','rgba']);
  assert.ok([127,128].includes(rgba[3]),`Expected half-transparent foreground, got alpha ${rgba[3]}`);
  await ffmpeg(['-f','lavfi','-i','color=c=blue:s=320x180:r=24','-frames:v','1','-c:v','ffv1',join(root,'hi.mkv')]);
  const scaledPlan = compile({size:[160,90],fps:24,scenes:[{id:'hi',src,duration:1,footage:{src:'hi.mkv'}}]});
  const hi2x = await prepare(root,scaledPlan,0,1,undefined,2);
  const hi2xStream = (await probe(join(root,'.nanoframes',hi2x.folders.hi,numbered(0)))).find(s => s.codec_type === 'video');
  assert.equal(hi2xStream.width,320); assert.equal(hi2xStream.height,180);
  const nativePlan = compile({size:[160,90],fps:24,scenes:[{id:'hi',src,duration:1,footage:{src:'hi.mkv',native:true}}]});
  const hiNative = await prepare(root,nativePlan,0,1,undefined,1);
  const hiNativeStream = (await probe(join(root,'.nanoframes',hiNative.folders.hi,numbered(0)))).find(s => s.codec_type === 'video');
  assert.equal(hiNativeStream.width,320); assert.equal(hiNativeStream.height,180);
  const captionLines = groupCaptionLines([
    {src:'a.wav',text:'First',start:0,end:6},{src:'a.wav',text:'sentence.',start:6,end:12},
    {src:'a.wav',text:'Second',start:14,end:20},{src:'a.wav',text:'pause',start:40,end:46},
  ], 24);
  assert.deepEqual(captionLines.map(l => l.text), ['First sentence.', 'Second', 'pause']);
  const output = join(root,'proof.mp4'); await encode(root,plan,root,0,30,output);
  const video = (await probe(output)).find(s => s.codec_type === 'video');
  assert.equal(Number(video.nb_frames),30); assert.equal(video.avg_frame_rate,'30000/1001');
  const pcm = decode(output,['-map','0:a:0','-ac','1','-ar','48000','-f','f32le']);
  const errors = [];
  for (const n of [0,8]) {
    const expected = sample(17)+sample(n);
    let detected = expected-400;
    while (detected < expected+400 && Math.abs(pcm.readFloatLE(detected*4)) < .08) detected++;
    errors.push(detected-expected); assert.ok(Math.abs(detected-expected)<=32, `audio click ${detected-expected} samples off`);
  }
  console.log(`PASS: half-transparent footage, source-frame markers, overlap and cut, seek vs sequential PNG, copy-edit cache hit, ${video.nb_frames} frames at ${video.avg_frame_rate}, AAC click offsets ${errors.join(', ')} samples`);
} finally { await browser?.close(); await server?.close(); await rm(root,{ recursive:true,force:true }); }
