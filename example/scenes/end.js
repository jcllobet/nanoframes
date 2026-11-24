import { panel } from './layout.js';

export function mount(host, { props, asset, duration }) {
  const { main, progress } = panel(host, asset, '03', 'Result / beat frequency');
  main.innerHTML = `<div class="end-grid"><div class="number">2<small>Hz</small></div><div class="formula">Subtract the two frequencies.<strong>222 − 220 = 2</strong>Two beats per second.</div></div>`;
  return ({ local }) => { host.style.opacity = Math.min(1,local/props.fadeFrames); progress(local/(duration-1)); };
}
