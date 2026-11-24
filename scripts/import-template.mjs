import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error('Usage: node scripts/import-template.mjs scene.html output.mjs');
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath:process.env.CHROME_PATH } : { channel:'chrome' });
try {
  const page = await browser.newPage();
  const { markup, script, id } = await page.evaluate(html => {
    const doc = new DOMParser().parseFromString(html,'text/html');
    const template = doc.querySelector('template');
    if (!template || doc.querySelectorAll('template').length !== 1 || doc.querySelector('script,link,style,[data-composition-src]')) throw new Error('Expected one standalone scene template, not a film entry');
    const tree = template.content, roots = tree.querySelectorAll('[data-composition-id]');
    const unsupported = tree.querySelector('video,audio,canvas,iframe,link,template,[data-composition-src],[data-start],[data-duration],[data-variable-values]');
    if (unsupported) throw new Error(`Unsupported inside scene: ${unsupported.outerHTML.slice(0,160)}`);
    if (roots.length !== 1 || !roots[0].id || roots[0].id !== roots[0].dataset.compositionId) throw new Error('Expected one scene with matching id and data-composition-id');
    const scripts = [...tree.querySelectorAll('script')];
    if (scripts.length !== 1 || scripts[0].src || scripts[0].type) throw new Error('Expected one inline paused GSAP timeline script');
    const script = scripts[0].textContent; scripts[0].remove();
    return { markup:template.innerHTML, script, id:roots[0].id };
  },await readFile(input,'utf8'));
  const source = `export async function mount(host, { asset, props }) {\n  if (!props.gsap) throw new Error('Set props.gsap to your local GSAP browser bundle');\n  if (!window.gsap) await new Promise((ok, fail) => {\n    const script = document.createElement('script'); script.src = asset(props.gsap);\n    script.onload = ok; script.onerror = () => fail(new Error('GSAP failed: ' + script.src)); document.head.append(script);\n  });\n  const gsap = window.gsap;\n  const registry = window.__timelines ??= {};\n  host.innerHTML = ${JSON.stringify(markup)};\n  for (const img of host.querySelectorAll('img[src]')) img.src = asset(img.getAttribute('src'));\n  {\n${script}\n  }\n  const timeline = registry[${JSON.stringify(id)}];\n  if (!timeline?.paused()) throw new Error('Expected a registered paused timeline for ${id.replace(/[^\w-]/g,'')}');\n  return ({ time }) => { timeline.totalTime(time, true); };\n}\n`;
  await writeFile(output,source,{flag:'wx'});
  console.log(`Wrote ${output}. Supply the original CSS, local assets and GSAP bundle. Compare the result against the original.`);
} finally { await browser.close(); }
