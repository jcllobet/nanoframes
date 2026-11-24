import { panel } from './layout.js';

export function mount(host, { props, asset, duration }) {
  const { main, progress } = panel(host, asset, '02', 'Oscilloscope / live signal');
  main.innerHTML = `<div class="scope-title">Listen to 220 Hz and 222 Hz together.</div><img class="scope-frame" alt="Waveform of the combined tones"><div class="callout">The pitches stay steady. <b>The loudness pulses.</b></div>`;
  const scope = main.querySelector('.scope-frame'), callout = main.querySelector('.callout');
  return ({ local, footage }) => {
    scope.src = footage;
    callout.style.opacity = Math.min(1,Math.max(0,(local-props.calloutAt)/10));
    progress(local/(duration-1));
  };
}
