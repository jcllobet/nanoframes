import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { components } from '../kits/component-catalog.mjs';
import { motionComponents } from '../kits/components.js';

const native = components.filter(item => item.usage).map(item => item.id).sort();
assert.deepEqual(native, Object.keys(motionComponents).sort());
const chrome = process.env.CHROME_PATH;
const browser = await chromium.launch({ ...(chrome ? { executablePath: chrome } : { channel: 'chrome' }), args: ['--allow-file-access-from-files'] });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, offline: true });
  const errors = [], seen = new Set();
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (!request.url().startsWith('file:') || /\.(?:json|mjs)$/.test(request.url())) errors.push(request.url());
  });
  const draw = frame => page.evaluate(frame => window.draw(frame), frame);
  for (const [demo, middle, last] of [['motion', 98, 149], ['product-motion', 44, 119]]) {
    await page.goto(new URL(`../examples/${demo}.html`, import.meta.url).href);
    for (const id of await page.locator('[data-nf]').evaluateAll(nodes => nodes.map(node => node.dataset.nf))) seen.add(id);
    await draw(middle);
    const picture = await page.screenshot();
    await draw(last);
    assert.notDeepEqual(await page.screenshot(), picture, `${demo} did not change`);
    if (demo === 'motion') {
      assert.equal(await page.locator('h1 span').last().evaluate(node => node.style.opacity), '1');
      assert.equal(await page.locator('p span').textContent(), 'Group these tasks by owner.');
      assert.match(await page.locator('figure div').first().evaluate(node => node.style.clipPath), /100%/);
      await draw(29);
      assert.equal(await page.locator('p span').textContent(), '▏');
      await draw(48);
      assert.match(await page.locator('p span').textContent(), /^Group.*▏$/);
      assert.equal(await page.locator('figure span').evaluate(node => node.style.opacity), '0');
    } else {
      assert.equal(await page.locator('b').textContent(), '24');
      assert.equal(await page.locator('h1 span').last().evaluate(node => node.style.filter), 'blur(0px)');
      assert.equal(await page.locator('footer div').evaluate(node => node.style.scale), '1.08');
      assert.match(await page.locator('figure div').evaluate(node => node.style.transform), /scale\(1\.5\) translate\(-/);
      assert.equal(await page.locator('section > span').last().evaluate(node => node.style.opacity), '0');
      await draw(44);
      const [ring, cursor] = await page.locator('section > span').evaluateAll(nodes => nodes.slice(-2).map(node => [node.style.left, Number(node.style.opacity)]));
      assert.equal(cursor[0], '79%');
      assert.ok(ring[1] > 0 && cursor[1] > 0);
      await draw(0);
      assert.equal(await page.locator('b').textContent(), '0');
    }
    await draw(middle);
    assert.ok(picture.equals(await page.screenshot()), `${demo}: backward seek changed pixels`);
  }
  assert.deepEqual([...seen].sort(), native);
  const states = await page.evaluate(async () => {
    const { mountComponents } = await import('../kits/components.js');
    const root = document.body.attachShadow({ mode: 'open' });
    root.innerHTML = '<div data-nf="agent-cursor"><span data-nf="typed-prompt">Go 👩🏽‍💻</span><b data-nf="count-up">-1.50</b><i data-nf="push-in" data-nf-start="2" data-nf-end="3"></i></div>';
    const draw = mountComponents(root, { fps: 24, frames: 4 });
    return [0, 3, 1, 3].map(frame => {
      draw(frame);
      return [root.querySelector('span').textContent, root.querySelector('b').textContent, root.querySelector('i').style.scale, root.querySelector('div').lastElementChild.style.opacity];
    });
  });
  assert.equal(states[0][2], '1');
  assert.deepEqual(states[1], ['Go 👩🏽‍💻', '-1.50', '1.08', '0']);
  assert.deepEqual(states[1], states[3]);
  assert.deepEqual(errors, []);
  console.log(`Verified ${seen.size} native components offline, including backward seeks and short shots.`);
} finally {
  await browser.close();
}
