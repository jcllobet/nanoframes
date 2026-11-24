const { plan } = await (await fetch('/plan')).json();
const iframe = document.querySelector('iframe'), view = document.querySelector('#view');
const slider = document.querySelector('input'), label = document.querySelector('output');
const [w,h] = plan.size;
Object.assign(iframe.style, { width: `${w}px`, height: `${h}px` });
view.style.aspectRatio = `${w}/${h}`;
new ResizeObserver(() => { iframe.style.transform = `scale(${view.clientWidth/w})`; }).observe(view);
if (!iframe.contentWindow.ready) await new Promise(ok => iframe.addEventListener('load', ok, { once: true }));
try {
  const draw = await iframe.contentWindow.ready;
  let busy = false, shown = -1;
  async function update() {
    if (busy) return;
    busy = true;
    try {
      while (shown !== Number(slider.value)) {
        const next = Number(slider.value);
        await draw(next);
        shown = next; label.textContent = `Frame ${next} / ${plan.length-1}`;
      }
    } catch (error) { document.querySelector('[role=alert]').textContent = error.message; }
    finally { busy = false; }
  }
  slider.max = plan.length-1; slider.disabled = false; slider.addEventListener('input', update);
  await update();
} catch (error) { document.querySelector('[role=alert]').textContent = error.message; }
