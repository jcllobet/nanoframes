import { at } from './timeline.js';
import { mountHtml } from './html-scene.js';
import { groupCaptionLines } from './speech-cues.js';

const project = name => '/project/' + name.split('/').map(encodeURIComponent).join('/');
const stage = document.querySelector('#stage');

function mountSpeech(speech, rate) {
  if (!speech) return () => {};
  const images = speech.cutaways.map(({src,from,to}) => {
    const img = document.createElement('img');
    img.className = 'nf-cutaway'; img.alt = ''; img.hidden = true; img.src = project(src); stage.append(img);
    return {img,from,to};
  });
  const caption = document.createElement('div');
  caption.className = 'nf-caption'; caption.hidden = true;
  if (speech.captions) stage.append(caption);
  const lines = speech.captions && speech.captions !== 'word'
    ? groupCaptionLines(speech.words, rate[0] / rate[1])
    : null;
  return async frame => {
    if (speech.captions) {
      caption.textContent = lines
        ? (lines.find(l => l.start <= frame && frame < l.end)?.text ?? '')
        : speech.words.filter(w => w.start <= frame && frame < w.end).map(w => w.text).join(' ');
      caption.hidden = !caption.textContent;
    }
    for (const {img,from,to} of images) {
      img.hidden = frame < from || frame >= to;
      if (!img.hidden) await img.decode();
    }
  };
}

async function setup() {
  const { plan, folders, boards } = await (await fetch('/plan')).json();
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
    entries.set(scene.id, { host, scene, draw:null });
  }
  const drawSpeech = mountSpeech(plan.speech, plan.rate);
  return async frame => {
    const visible = new Map(at(plan, frame).map(state => [state.id, state]));
    for (const [id, entry] of entries) {
      const { host, scene } = entry;
      const state = visible.get(id);
      host.hidden = !state;
      if (!state) continue;
      const footage = state.source === null ? null : `/frames/${folders[id]}/${String(state.source).padStart(8, '0')}.png`;
      try {
        if (!entry.draw) {
          const context = { props:scene.props, asset:project, size:plan.size, rate:plan.rate, duration:scene.duration };
          entry.draw = await mountHtml(host,scene,context,boards,footage);
        }
        await entry.draw({ ...state, frame, time: state.local * plan.rate[1] / plan.rate[0], footage });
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
