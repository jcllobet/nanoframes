import { at } from './timeline.js';

const project = name => '/project/' + name.split('/').map(encodeURIComponent).join('/');
const stage = document.querySelector('#stage');

function mountSpeech(speech) {
  if (!speech) return () => {};
  const images = speech.cutaways.map(({src,from,to}) => {
    const img = document.createElement('img');
    img.className = 'nf-cutaway'; img.alt = ''; img.hidden = true; img.src = project(src); stage.append(img);
    return {img,from,to};
  });
  const caption = document.createElement('div');
  caption.className = 'nf-caption'; caption.hidden = true;
  if (speech.captions) stage.append(caption);
  return async frame => {
    if (speech.captions) {
      caption.textContent = speech.words.filter(w => w.start <= frame && frame < w.end).map(w => w.text).join(' ');
      caption.hidden = !caption.textContent;
    }
    for (const {img,from,to} of images) {
      img.hidden = frame < from || frame >= to;
      if (!img.hidden) await img.decode();
    }
  };
}

async function setup() {
  const { plan, folders } = await (await fetch('/plan')).json();
  const entries = new Map();
  Object.assign(stage.style, { width: `${plan.size[0]}px`, height: `${plan.size[1]}px` });
  if (plan.css) {
    const link = document.createElement('link');
    link.rel = 'stylesheet'; link.href = project(plan.css);
    await new Promise((ok, fail) => { link.onload = ok; link.onerror = () => fail(new Error(`Stylesheet failed: ${plan.css}`)); document.head.append(link); });
  }
  for (const scene of plan.scenes) {
    const host = document.createElement('section');
    host.className = 'scene'; host.dataset.scene = scene.id;
    stage.append(host); host.hidden = true;
    const { mount } = await import(project(scene.src));
    if (typeof mount !== 'function') throw new Error(`${scene.id}: ${scene.src} must export mount`);
    const draw = await mount(host, { props: scene.props, asset: project, size: plan.size, rate: plan.rate, duration: scene.duration });
    if (typeof draw !== 'function') throw new Error(`${scene.id}: mount must return a draw function`);
    entries.set(scene.id, { host, draw });
  }
  const drawSpeech = mountSpeech(plan.speech);
  return async frame => {
    const visible = new Map(at(plan, frame).map(state => [state.id, state]));
    for (const [id, { host, draw }] of entries) {
      const state = visible.get(id);
      host.hidden = !state;
      if (!state) continue;
      const footage = state.source === null ? null : `/frames/${folders[id]}/${String(state.source).padStart(8, '0')}.png`;
      try {
        await draw({ ...state, frame, time: state.local * plan.rate[1] / plan.rate[0], footage });
        await Promise.all([...host.querySelectorAll('img')].map(img => img.decode().catch(() => { throw new Error(`image failed: ${img.currentSrc || img.src}`); })));
      } catch (error) { throw new Error(`${id} at frame ${frame}: ${error.message}`); }
    }
    await drawSpeech(frame);
    stage.getBoundingClientRect();
    await document.fonts.ready;
    for (const face of document.fonts) if (face.status === 'error') throw new Error(`Font failed: ${face.family} at frame ${frame}`);
    await new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok)));
  };
}

window.ready = setup();
