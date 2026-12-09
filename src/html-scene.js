import { connectPoses } from './pose-motion.js';
import { handoff2D } from './handoff-2d.js';

async function ready(doc) {
  await Promise.all([...doc.images].map(img => img.decode().catch(() => { throw new Error(`Image failed: ${img.currentSrc || img.src}`); })));
  doc.body.getBoundingClientRect();
  await doc.fonts.ready;
  for (const face of doc.fonts) if (face.status === 'error') throw new Error(`Font failed: ${face.family}`);
}

/** Load a script-free document with its own asset and CSS scope. Board captures do not import the optional motion module. */
export async function mountHtml(host, scene, context, boards, initialFootage) {
  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox','allow-same-origin');
  frame.style.cssText = 'display:block;width:100%;height:100%;border:0';
  frame.title = scene.id;
  const loaded = new Promise((ok,fail) => { frame.onload = ok; frame.onerror = () => fail(new Error(`Cannot load ${scene.src}`)); });
  if (scene.src) frame.src = context.asset(scene.src);
  else frame.srcdoc = '<!doctype html><img data-footage alt="" style="display:block;width:100%;height:100%;object-fit:contain">';
  host.append(frame);
  await loaded;
  const doc = frame.contentDocument, body = doc?.body;
  if (!body) throw new Error(`No HTML body in ${scene.src}`);
  const base = doc.createElement('style');
  base.textContent = 'html,body{margin:0;width:100%;height:100%;overflow:hidden}*,*::before,*::after{box-sizing:border-box}';
  doc.head.prepend(base);
  if (doc.querySelector('script,video,audio,iframe')) throw new Error('Use a scene motion module for code and the shot plan for media playback; embedded scripts, media players and frames are not supported.');
  for (const link of doc.querySelectorAll('link[rel~=stylesheet]')) if (!link.sheet) throw new Error(`Stylesheet failed: ${link.href}`);
  const plates = [...doc.querySelectorAll('img[data-footage]')];
  if (plates.length && !initialFootage) throw new Error('img[data-footage] needs a footage source in the shot plan');
  for (const plate of plates) plate.src = initialFootage;
  const poses = Object.entries(scene.poses ?? {}).sort((a,b) => a[1]-b[1]);
  if (poses.length) body.dataset.pose = poses[0][0];
  await ready(doc);
  let draw;
  if (scene.motion && !boards) {
    const module = await import(context.asset(scene.motion));
    if (typeof module.mount !== 'function') throw new Error(`${scene.motion} must export mount`);
    draw = await module.mount(body,{...context,poses:scene.poses ?? {},connectPoses,handoff2D});
    if (typeof draw !== 'function') throw new Error(`${scene.motion}: mount must return a draw function`);
  }
  return async state => {
    body.style.setProperty('--frame', String(state.local));
    for (const plate of plates) if (plate.getAttribute('src') !== state.footage) plate.src = state.footage;
    if (poses.length) body.dataset.pose = poses.findLast(([,frame]) => frame<=state.local)[0];
    if (draw) await draw(state);
    await ready(doc);
    if (doc.getAnimations().some(a => a.playState === 'running')) throw new Error('Use paused, seekable motion instead of a running animation or CSS transition.');
  };
}
