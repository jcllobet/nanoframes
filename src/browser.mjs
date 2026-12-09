import { createServer } from 'node:http';
import { availableParallelism } from 'node:os';
import { readFile, stat, writeFile } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { extname } from 'node:path';
import { inside } from './media.mjs';

const engine = import.meta.dirname;
const types = { '.html':'text/html', '.js':'text/javascript', '.mjs':'text/javascript', '.svg':'image/svg+xml', '.css':'text/css', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp', '.woff2':'font/woff2', '.woff':'font/woff', '.ttf':'font/ttf', '.json':'application/json', '.csv':'text/csv', '.wav':'audio/wav', '.mp4':'video/mp4' };
const stage = `<!doctype html><html><meta charset="utf-8"><style>*{box-sizing:border-box}html,body{margin:0;background:#000}#stage{position:relative;overflow:hidden;isolation:isolate}.scene{position:absolute;inset:0;overflow:hidden;isolation:isolate}.scene[hidden],.nf-caption[hidden],.nf-cutaway[hidden]{display:none!important}.nf-cutaway{position:absolute;inset:10% 5% auto auto;width:35%;max-height:65%;object-fit:contain;z-index:100}.nf-caption{position:absolute;bottom:5.5%;left:50%;transform:translateX(-50%);max-width:78%;padding:.38em .85em;border-radius:.45em;background:rgba(14,15,20,.82);backdrop-filter:blur(16px);color:#fff;font:600 3.3vh/1.35 -apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif;text-align:center;text-wrap:balance;box-shadow:0 6px 24px rgba(0,0,0,.32);z-index:101}</style><div id="stage"></div><script type="module" src="/engine/frame.js"></script></html>`;

export async function serve(root, plan, folders, boards = false) {
  const server = createServer(async (req,res) => {
    res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'self'");
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const send = (type, body) => { res.setHeader('Content-Type', type); res.end(body); };
    try {
      if (req.headers.host !== `127.0.0.1:${server.address().port}`) throw new Error('Invalid host');
      const path = decodeURIComponent(new URL(req.url, 'http://local').pathname);
      if (path === '/') return send('text/html', await readFile(`${engine}/preview.html`));
      if (path === '/stage') return send('text/html', stage);
      if (path === '/plan') return send('application/json', JSON.stringify({ plan, folders, boards }));
      let file;
      if (/^\/engine\/(frame|timeline|preview|html-scene|pose-motion|handoff-2d|speech-cues)\.js$/.test(path)) file = await inside(engine, path.slice(8));
      if (path === '/engine/effects.css') file = await inside(engine,'effects.css');
      if (path.startsWith('/project/') && !path.split('/').some(p => p.startsWith('.')) && types[extname(path)]) file = await inside(root, path.slice(9));
      if (/^\/frames\/[a-f0-9]{64}\/\d{8}\.png$/.test(path) && Object.values(folders).includes(path.split('/')[2])) file = await inside(root, `.nanoframes/${path.slice(8)}`);
      if (!file || !(await stat(file)).isFile()) throw new Error('Missing file');
      if (extname(file) === '.html') res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-src 'none'; form-action 'none'; frame-ancestors 'self'");
      res.setHeader('Content-Type', types[extname(file)]);
      createReadStream(file).on('error', () => res.destroy()).pipe(res);
    } catch { res.writeHead(404).end('Not found'); }
  });
  await new Promise((ok,fail) => { server.once('error', fail); server.listen(0,'127.0.0.1',ok); });
  return { url: `http://127.0.0.1:${server.address().port}`, close: () => { server.closeAllConnections(); return new Promise(ok => server.close(ok)); } };
}

export async function camera(url, size, scale = 1, timeoutMs = 30000) {
  const { chromium } = await import('playwright-core');
  async function bounded(work, label) {
    if (timeoutMs === 0) return work;
    let timer;
    try {
      return await Promise.race([work, new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(`Timed out after ${timeoutMs / 1000}s: ${label}`)), timeoutMs);
      })]);
    } finally { clearTimeout(timer); }
  }
  const launch = () => chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
  const openStage = async b => {
    const p = await b.newPage({ viewport: { width:size[0], height:size[1] }, deviceScaleFactor:scale });
    await p.goto(`${url}/stage`, { timeout: timeoutMs });
    await bounded(p.evaluate(async () => { window.draw = await window.ready; }), 'scene setup');
    const cdp = await p.context().newCDPSession(p);
    return { p, cdp };
  };
  const shoot = async ({ p, cdp }, frame, path) => {
    await bounded(p.evaluate(f => window.draw(f), frame), `frame ${frame}`);
    const { data } = await cdp.send('Page.captureScreenshot', {
      format: 'png',
      optimizeForSpeed: true,
      clip: { x: 0, y: 0, width: size[0], height: size[1], scale },
    });
    await writeFile(path, Buffer.from(data, 'base64'));
  };
  const browser = await launch();
  try {
    const page = await openStage(browser);
    return {
      shot: (frame, path) => shoot(page, frame, path),
      async captureRange(first, end, pathFor) {
        const count = end - first;
        const workers = Math.max(1, Math.min(availableParallelism(), 4, Math.floor(count / 15)));
        if (workers === 1) {
          for (let f = first; f < end; f++) await shoot(page, f, pathFor(f));
          return;
        }
        const extraBrowsers = [];
        try {
          await Promise.all(Array.from({ length: workers - 1 }, async () => { extraBrowsers.push(await launch()); }));
          const extraPages = await Promise.all(extraBrowsers.map(b => openStage(b)));
          const pages = [page, ...extraPages];
          const chunk = Math.ceil(count / pages.length);
          await Promise.all(pages.map(async (p, idx) => {
            const a = first + idx * chunk, b = Math.min(end, a + chunk);
            for (let f = a; f < b; f++) await shoot(p, f, pathFor(f));
          }));
        } finally { await Promise.allSettled(extraBrowsers.map(b => b.close())); }
      },
      async sheet(url, path, width) {
        const sheet = await browser.newPage({ viewport:{ width, height:128 } });
        try {
          await sheet.goto(url);
          await sheet.evaluate(() => Promise.all(Array.from(document.images, image => image.decode())));
          await sheet.locator('main').screenshot({path});
        } finally { await sheet.close(); }
      },
      close: () => browser.close()
    };
  } catch (error) { await browser.close(); throw error; }
}
