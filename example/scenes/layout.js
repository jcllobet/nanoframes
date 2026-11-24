export function panel(host, asset, index, label) {
  host.innerHTML = `<div class="panel"><div class="mast"><div><img class="mark" alt="">SIGNAL STUDIES</div><div>Field note / 001</div></div><main></main><div class="foot"><span></span><span></span></div><div class="tape"></div></div>`;
  host.querySelector('.mark').src = asset('assets/mark.svg');
  host.querySelector('.foot span').textContent = label;
  host.querySelector('.foot span:last-child').textContent = `${index} / 03`;
  const tape = host.querySelector('.tape');
  return { main: host.querySelector('main'), progress: n => { tape.style.transform = `scaleX(${n})`; } };
}
