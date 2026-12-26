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
const HOOK_PATH = path.join(ROOT, 'src/components/crm/hooks/useCRMDerivedData.jsx');
const KPI_PATH = path.join(ROOT, 'src/components/crm/crm-launchpad/KPIsCRM.jsx');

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

async function importHook() {
  const tempFile = path.join(os.tmpdir(), `crm-hook-${Date.now()}-${Math.random().toString(16).slice(2)}.mjs`);
  await build({
    entryPoints: [HOOK_PATH],
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile: tempFile,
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
    import KPIsCRM from ${JSON.stringify(KPI_PATH)};
    window.__mountKPIsCRM = (el, props) => {
      const root = ReactDOM.createRoot(el);
      root.render(React.createElement(KPIsCRM, props));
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
        name: 'crm-kpi-browser-stubs',
        setup(pluginBuild) {
          pluginBuild.onResolve({ filter: /^react$|^react\/jsx-runtime$|^react-dom\/client$|^lucide-react$|^@\/components\// }, (args) => ({
            path: args.path,
            namespace: 'browser-stub'
          }));
          pluginBuild.onLoad({ filter: /.*/, namespace: 'browser-stub' }, (args) => {
            if (args.path === 'react') {
              return {
                contents: `
                  const R = window.React;
                  export default R;
                `,
                loader: 'js'
              };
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
              return {
                contents: `export default { createRoot: window.ReactDOM.createRoot }; export const createRoot = window.ReactDOM.createRoot;`,
                loader: 'js'
              };
            }
            if (args.path === 'lucide-react') {
              return {
                contents: `
                  import React from 'react';
                  const icon = (name) => (props) => React.createElement('span', { ...props, 'data-icon': name });
                  export const TrendingUp = icon('TrendingUp');
                  export const DollarSign = icon('DollarSign');
                  export const Target = icon('Target');
                  export const BarChart3 = icon('BarChart3');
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

test('computeCRMDerivedData soma pipeline e ponderado em centavos inteiros', async () => {
  const mod = await importHook();
  assert.deepEqual(mod.computeCRMDerivedData({ oportunidades: [] }), {
    totalOportunidades: 0,
    oportunidadesAbertas: 0,
    valorPipeline: 0,
    valorPonderado: 0,
    taxaConversao: '0.0'
  });

  const res = mod.computeCRMDerivedData({
    oportunidades: [
      { status: 'Aberto', valor_estimado: 0.10, probabilidade: 50 },
      { status: 'Em Andamento', valor_estimado: 0.20, probabilidade: 50 },
      { status: 'Ganho', valor_estimado: 1000, probabilidade: 100 },
      { status: 'Perdido', valor_estimado: 500, probabilidade: 0 }
    ]
  });
  assert.equal(res.totalOportunidades, 4);
  assert.equal(res.oportunidadesAbertas, 2);
  assert.equal(res.valorPipeline, 0.30);
  assert.equal(res.valorPonderado, 0.15);
  assert.equal(res.taxaConversao, '25.0');
});

test('Chrome real: KPIsCRM exibe carregamento, trava amostra 500 e erro 500 com retry sem zerar', { timeout: 30000 }, async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && fs.existsSync(binary), 'Chrome existente necessário para teste montado');

  const { reactJs, reactDomJs } = loadReactBrowserBundle();
  const bundleJs = await buildBrowserTestBundle();
  const profile = await mkdtemp(path.join(os.tmpdir(), 'crm-kpi-chrome-'));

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
          let root = window.__mountKPIsCRM(rootEl, { isLoading: true });
          await wait(() => rootEl.innerText.includes('Carregando indicadores do CRM'), 'loading');
          results.loading = rootEl.innerText;

          root.unmount();
          root = window.__mountKPIsCRM(rootEl, {
            oportunidadesAbertas: 12,
            totalOportunidades: 500,
            valorPipeline: 25000,
            valorPonderado: 10000,
            taxaConversao: '40.0',
            amostraTruncada: true
          });
          await wait(() => rootEl.innerText.includes('Amostra limitada às primeiras 500'), 'cap500');
          results.cap500 = rootEl.innerText;

          let retried = false;
          root.unmount();
          root = window.__mountKPIsCRM(rootEl, {
            isError: true,
            errorMessage: 'HTTP 500 CRM',
            onRetry: () => { retried = true; }
          });
          await wait(() => rootEl.innerText.includes('HTTP 500 CRM'), 'error');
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
  const timer = setTimeout(() => finish({ error: 'CRM_KPI_CHROME_TIMEOUT' }), 25000);

  try {
    const res = await report;
    assert.equal(res.error, undefined, JSON.stringify(res));
    assert.ok(res.loading.includes('Carregando indicadores do CRM'));
    assert.ok(res.cap500.includes('25k'));
    assert.ok(res.cap500.includes('40.0%'));
    assert.ok(res.errorText.includes('HTTP 500 CRM'));
    assert.ok(!res.errorText.includes('Pipeline'), 'Erro 500 não pode renderizar Pipeline zerado');
    assert.equal(res.retried, true);
  } finally {
    clearTimeout(timer);
    child.kill('SIGKILL');
    server.close();
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }).catch(() => {});
  }
});
