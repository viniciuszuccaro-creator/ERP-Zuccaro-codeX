import { execFile, spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs/promises';
import { promisify } from 'node:util';
import { join } from 'node:path';
import { findTestBrowser } from '../../scripts/run-tests.mjs';

export async function renderChromeDom({ bundle, readySelector, readyText, tmpDir, windowSize }) {
  const browser = findTestBrowser();
  if (!browser) throw new Error('Chrome/Chromium binary not found');
  const html = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><body><div id="root"></div>
    <script>
      window.addEventListener('error', event => {
        fetch('/error', { method: 'POST', body: event.message || 'Erro ao carregar o script' });
      }, true);
      const selector = ${JSON.stringify(readySelector)};
      const text = ${JSON.stringify(readyText)};
      const wait = setInterval(() => {
        if (selector && !document.querySelector(selector)) return;
        if (text && !document.getElementById('root').textContent.includes(text)) return;
        clearInterval(wait);
        fetch('/result', { method: 'POST', body: document.documentElement.outerHTML });
      }, 25);
    </script><script type="module" src="/bundle.js"></script></body></html>`;
  let finish;
  let fail;
  const result = new Promise((resolve, reject) => { finish = resolve; fail = reject; });

  const server = http.createServer((req, res) => {
    if (req.method === 'POST' && ['/result', '/error'].includes(req.url)) {
      req.setEncoding('utf8');
      let dom = '';
      req.on('data', chunk => { dom += chunk; });
      req.on('end', () => {
        res.end();
        if (req.url === '/error') fail(new Error(dom));
        else finish(dom);
      });
      return;
    }
    if (req.url === '/bundle.js') {
      res.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8' });
      res.end(bundle);
      return;
    }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(html);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  const child = spawn(browser, [
    '--headless', '--no-sandbox', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    ...(windowSize ? [`--window-size=${windowSize}`] : []),
    `--user-data-dir=${join(tmpDir, 'chrome-profile')}`, `http://127.0.0.1:${port}/`,
  ], { stdio: 'ignore', windowsHide: true });
  child.once('error', fail);
  child.once('exit', code => fail(new Error(`Chrome encerrou antes de renderizar: ${code}`)));
  const timer = setTimeout(() => fail(new Error(`Chrome não renderizou ${readySelector || readyText}`)), 25000);

  try {
    return await result;
  } finally {
    clearTimeout(timer);
    if (child.pid && child.exitCode === null && child.signalCode === null) {
      const exited = new Promise(resolve => child.once('exit', resolve));
      child.kill();
      await exited;
    }
    server.closeAllConnections?.();
    server.close();
    await fs.rm(tmpDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  }
}

const execFileAsync = promisify(execFile);

export function readAdminPageInChrome(port, tmpDir) {
  const browser = findTestBrowser();
  if (!browser) throw new Error('Chrome/Chromium binary not found; set CHROME_BIN to run browser test');
  return execFileAsync(browser, [
    '--headless',
    '--no-sandbox',
    '--disable-gpu',
    `--user-data-dir=${join(tmpDir, 'chrome-profile')}`,
    '--virtual-time-budget=3000',
    '--dump-dom',
    `http://127.0.0.1:${port}/`,
  ], { timeout: 30000 });
}
