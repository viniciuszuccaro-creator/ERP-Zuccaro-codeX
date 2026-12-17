import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { build } from 'esbuild';

const require = createRequire(import.meta.url);
const ROOT = process.cwd();
const KPI_PATH = path.join(ROOT, 'src/components/fiscal/fiscal-launchpad/KPIsFiscal.jsx');

function resolveChromeBinary() {
  const cache = path.join(os.homedir(), '.cache', 'ms-playwright');
  const installed = fs.existsSync(cache)
    ? fs.readdirSync(cache)
      .filter((name) => /^chromium-\d+$/.test(name))
      .flatMap((name) => ['chrome-linux/chrome', 'chrome-linux64/chrome'].map((file) => path.join(cache, name, file)))
    : [];
  return (
    process.env.CHROME_BIN
    || (process.platform === 'win32'
      ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
      : ['/usr/local/bin/google-chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', ...installed].find(fs.existsSync))
  );
}

function loadReactBrowserBundle() {
  const reactDir = path.dirname(require.resolve('react/package.json'));
  const reactDomDir = path.dirname(require.resolve('react-dom/package.json'));
  return {
    reactJs: fs.readFileSync(path.join(reactDir, 'umd/react.production.min.js'), 'utf8'),
    reactDomJs: fs.readFileSync(path.join(reactDomDir, 'umd/react-dom.production.min.js'), 'utf8')
  };
}

function createUnitStubsPlugin() {
  return {
    name: 'fiscal-unit-stubs',
    setup(pluginBuild) {
      pluginBuild.onResolve({ filter: /^@\/|^react$|^react\/jsx-runtime$|^lucide-react$/ }, (args) => ({
        path: args.path,
        namespace: 'stub'
      }));
      pluginBuild.onLoad({ filter: /.*/, namespace: 'stub' }, (args) => {
        if (args.path === 'react') {
          return { contents: `export default {};`, loader: 'js' };
        }
        if (args.path === 'react/jsx-runtime') {
          return { contents: `export const Fragment = Symbol.for('react.fragment'); export const jsx = () => null; export const jsxs = () => null;`, loader: 'js' };
        }
        return {
          contents: `
            const noop = () => null;
            export const Card = noop, CardContent = noop, CardHeader = noop, CardTitle = noop;
            export const Alert = noop, AlertDescription = noop, Button = noop;
            export const FileText = noop, CheckCircle = noop, XCircle = noop, Clock = noop, AlertCircle = noop, AlertTriangle = noop;
          `,
          loader: 'js'
        };
      });
    }
  };
}

async function importKpiModule() {
  const tempFile = path.join(os.tmpdir(), `fiscal-kpi-unit-${Date.now()}-${Math.random().toString(16).slice(2)}.mjs`);
  await build({
    entryPoints: [KPI_PATH],
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile: tempFile,
    plugins: [createUnitStubsPlugin()],
    logLevel: 'silent'
  });
  try {
    return await import(`file://${tempFile}?t=${Date.now()}`);
  } finally {
    fs.rmSync(tempFile, { force: true });
  }
}

async function buildBrowserTestBundle() {
  const entry = `
    import React from 'react';
    import ReactDOM from 'react-dom/client';
    import KPIsFiscal from ${JSON.stringify(KPI_PATH)};
    window.__mountKPIsFiscal = (el, props) => {
      const root = ReactDOM.createRoot(el);
      root.render(React.createElement(KPIsFiscal, props));
      return root;
    };
  `;
  const result = await build({
    stdin: { contents: entry, resolveDir: ROOT, loader: 'jsx' },
    bundle: true,
    write: false,
    format: 'iife',
    platform: 'browser',
    plugins: [
      {
        name: 'fiscal-kpi-browser-stubs',
        setup(pluginBuild) {
          pluginBuild.onResolve({ filter: /^react$|^react\/jsx-runtime$|^react-dom\/client$|^lucide-react$|^@\/components\// }, (args) => ({
            path: args.path,
            namespace: 'browser-stub'
          }));
          pluginBuild.onLoad({ filter: /.*/, namespace: 'browser-stub' }, (args) => {
            if (args.path === 'react') {
              return { contents: `const R = window.React; export default R;`, loader: 'js' };
            }
            if (args.path === 'react/jsx-runtime') {
              return {
                contents: `
                  const R = window.React;
                  export const Fragment = R.Fragment;
                  export const jsx = (type, props, key) => R.createElement(type, key !== undefined ? { ...props, key } : props);
                  export const jsxs = jsx;
                `,
                loader: 'js'
              };
            }
            if (args.path === 'react-dom/client') {
              return { contents: `export default { createRoot: window.ReactDOM.createRoot }; export const createRoot = window.ReactDOM.createRoot;`, loader: 'js' };
            }
            if (args.path === 'lucide-react') {
              return {
                contents: `
                  import React from 'react';
                  const icon = (name) => (props) => React.createElement('span', { ...props, 'data-icon': name });
                  export const FileText = icon('FileText');
                  export const CheckCircle = icon('CheckCircle');
                  export const XCircle = icon('XCircle');
                  export const Clock = icon('Clock');
                  export const AlertCircle = icon('AlertCircle');
                  export const AlertTriangle = icon('AlertTriangle');
                `,
                loader: 'js'
              };
            }
            if (args.path.startsWith('@/components/ui/')) {
              return {
                contents: `
                  import React from 'react';
                  const mk = (tag, cls) => ({ children, ...props }) => React.createElement(tag, { className: cls, ...props }, children);
                  export const Card = mk('div', 'card');
                  export const CardHeader = mk('div', 'card-header');
                  export const CardTitle = mk('h3', 'card-title');
                  export const CardContent = mk('div', 'card-content');
                  export const Button = mk('button', 'btn');
                  export const Alert = mk('div', 'alert');
                  export const AlertDescription = mk('div', 'alert-desc');
                `,
                loader: 'js'
              };
            }
            return { contents: 'export default {};', loader: 'js' };
          });
        }
      }
    ],
    logLevel: 'silent'
  });
  return result.outputFiles[0].text;
}

test('computeFiscalStatusCounts contabiliza corretamente cada status de NF-e', async () => {
  const mod = await importKpiModule();
  assert.deepEqual(mod.computeFiscalStatusCounts([]), {
    total: 0,
    autorizadas: 0,
    rascunho: 0,
    rejeitadas: 0,
    canceladas: 0,
  });

  const counts = mod.computeFiscalStatusCounts([
    { status: 'Autorizada' },
    { status: 'Autorizada' },
    { status: 'Rascunho' },
    { status: 'Rejeitada' },
    { status: 'Cancelada' },
  ]);
  assert.deepEqual(counts, {
    total: 5,
    autorizadas: 2,
    rascunho: 1,
    rejeitadas: 1,
    canceladas: 1,
  });
});

test('Chrome real: KPIsFiscal exibe carregamento, trava amostra 100 e erro 500 com retry sem zerar', { timeout: 30000 }, async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && fs.existsSync(binary), 'Chrome existente necessário para teste montado');

  const { reactJs, reactDomJs } = loadReactBrowserBundle();
  const bundleJs = await buildBrowserTestBundle();
  const profile = await mkdtemp(path.join(os.tmpdir(), 'fiscal-kpi-chrome-'));

  let finish;
  const report = new Promise((resolve) => {
    finish = resolve;
  });

  const html = `<!doctype html>
<html>
  <body>
    <div id="root"></div>
    <script>${reactJs}</script>
    <script>${reactDomJs}</script>
    <script>${bundleJs}</script>
    <script>
      (async () => {
        const wait = async (pred, label) => {
          for (let i = 0; i < 100; i++) {
            if (pred()) return;
            await new Promise((r) => setTimeout(r, 25));
          }
          throw new Error('Timeout waiting for: ' + label);
        };
        const rootEl = document.getElementById('root');
        const results = {};
        try {
          let root = window.__mountKPIsFiscal(rootEl, { isLoading: true });
          await wait(() => rootEl.innerText.includes('Carregando indicadores fiscais'), 'loading');
          results.loading = rootEl.innerText;

          root.unmount();
          root = window.__mountKPIsFiscal(rootEl, {
            total: 100,
            autorizadas: 80,
            rascunho: 10,
            rejeitadas: 5,
            canceladas: 5,
            amostraTruncada: true
          });
          await wait(() => rootEl.innerText.includes('Amostra limitada às primeiras 100 NF-e'), 'cap100');
          results.cap100 = rootEl.innerText;

          let retried = false;
          root.unmount();
          root = window.__mountKPIsFiscal(rootEl, {
            isError: true,
            errorMessage: 'HTTP 500 Fiscal',
            onRetry: () => { retried = true; }
          });
          await wait(() => rootEl.innerText.includes('HTTP 500 Fiscal'), 'error');
          rootEl.querySelector('button').click();
          results.errorText = rootEl.innerText;
          results.retried = retried;

          await fetch('/report', { method: 'POST', body: JSON.stringify(results) });
        } catch (err) {
          await fetch('/report', { method: 'POST', body: JSON.stringify({ error: err.message || String(err) }) });
        }
      })();
    </script>
  </body>
</html>`;

  const server = createServer((req, res) => {
    if (req.method === 'POST' && req.url === '/report') {
      let body = '';
      req.on('data', (chunk) => { body += chunk; });
      req.on('end', () => {
        res.writeHead(200);
        res.end('ok');
        finish(JSON.parse(body));
      });
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const child = spawn(
    binary,
    ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', '--no-default-browser-check', `--user-data-dir=${profile}`, `http://127.0.0.1:${server.address().port}/`],
    { stdio: 'ignore', windowsHide: true }
  );
  child.on('error', (error) => finish({ error: error.code || error.message }));
  const timer = setTimeout(() => finish({ error: 'FISCAL_KPI_CHROME_TIMEOUT' }), 25000);

  try {
    const res = await report;
    assert.equal(res.error, undefined, JSON.stringify(res));
    assert.ok(res.loading.includes('Carregando indicadores fiscais'));
    assert.ok(res.cap100.includes('100'));
    assert.ok(res.cap100.includes('80'));
    assert.ok(res.errorText.includes('HTTP 500 Fiscal'));
    assert.ok(!res.errorText.includes('Autorizadas'), 'Erro 500 não pode renderizar cards zerados');
    assert.equal(res.retried, true);
  } finally {
    clearTimeout(timer);
    child.kill('SIGKILL');
    server.close();
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }).catch(() => {});
  }
});
