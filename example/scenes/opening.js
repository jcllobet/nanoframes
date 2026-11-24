import { panel } from './layout.js';

export function mount(host, { props, asset, duration }) {
  const { main, progress } = panel(host, asset, '01', 'Acoustics / superposition');
  main.innerHTML = `<div class="hero"><div></div><span></span></div><div class="intro-detail">What happens when two pitches almost match?</div>`;
  const title = main.querySelector('.hero'), sub = title.querySelector('span');
  title.firstChild.textContent = props.title; sub.textContent = props.sub;
  return ({ local }) => {
    const rise = (1-Math.min(1,local/24))**3;
    title.style.transform = `translateY(${18*rise}px)`;
    sub.style.opacity = Math.min(1, Math.max(0,(local-5)/16));
    progress(local/(duration-1));
  };
}
