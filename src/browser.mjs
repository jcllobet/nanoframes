import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { extname } from 'node:path';
import { chromium } from 'playwright-core';
import { inside } from './media.mjs';

const engine = import.meta.dirname;
const types = { '.html':'text/html', '.js':'text/javascript', '.mjs':'text/javascript', '.svg':'image/svg+xml', '.css':'text/css', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp', '.woff2':'font/woff2', '.woff':'font/woff', '.ttf':'font/ttf', '.json':'application/json', '.csv':'text/csv', '.wav':'audio/wav', '.mp4':'video/mp4' };
const stage = `<!doctype html><html><meta charset="utf-8"><style>*{box-sizing:border-box}html,body{margin:0;background:#000}#stage{position:relative;overflow:hidden;isolation:isolate}.scene{position:absolute;inset:0;overflow:hidden;isolation:isolate}.scene[hidden],.nf-caption[hidden],.nf-cutaway[hidden]{display:none!important}.nf-cutaway{position:absolute;inset:10% 5% auto auto;width:35%;max-height:65%;object-fit:contain;z-index:100}.nf-caption{position:absolute;bottom:7%;left:50%;transform:translateX(-50%);max-width:90%;padding:.15em .5em;background:#101010;color:white;font:bold 6vh/1.15 system-ui;text-align:center;z-index:101}</style><div id="stage"></div><script type="module" src="/engine/frame.js"></script></html>`;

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
      if (/^\/engine\/(frame|timeline|preview|html-scene|pose-motion|handoff-2d)\.js$/.test(path)) file = await inside(engine, path.slice(8));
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

export async function camera(url, size, scale = 1) {
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width:size[0], height:size[1] }, deviceScaleFactor:scale });
    await page.goto(`${url}/stage`);
    await page.evaluate(() => {
      window.bounded = async (work, label) => {
        let timer;
        try { return await Promise.race([work, new Promise((_,fail) => { timer = setTimeout(() => fail(new Error(`Timed out: ${label}`)),30000); })]); }
        finally { clearTimeout(timer); }
      };
      return window.bounded(window.ready,'scene setup').then(draw => { window.draw = draw; });
    });
    return {
      async shot(frame, path) {
        await page.evaluate(f => window.bounded(window.draw(f),`frame ${f}`), frame);
        await page.screenshot({ path, type:'png', timeout:30000 });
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
