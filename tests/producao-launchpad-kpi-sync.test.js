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
const KPI_PATH = path.join(ROOT, 'src/components/producao/producao-launchpad/KPIsProducao.jsx');
const PAGE_PATH = path.join(ROOT, 'src/pages/Producao.jsx');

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
    name: 'producao-kpi-unit-stubs',
    setup(pluginBuild) {
      pluginBuild.onResolve({ filter: /^@\/|^react$|^react\/jsx-runtime$|^lucide-react$/ }, (args) => ({
        path: args.path,
        namespace: 'stub'
      }));
      pluginBuild.onLoad({ filter: /.*/, namespace: 'stub' }, (args) => {
        if (args.path === 'react') {
          return { contents: `const React = {}; export default React;`, loader: 'js' };
        }
        if (args.path === 'react/jsx-runtime') {
          return {
            contents: `
              export const Fragment = Symbol.for('react.fragment');
              export const jsx = () => null;
              export const jsxs = () => null;
            `,
            loader: 'js'
          };
        }
        return {
          contents: `
            const noop = () => null;
            export const Card = noop, CardContent = noop, CardHeader = noop, CardTitle = noop;
            export const Button = noop, Alert = noop, AlertDescription = noop;
            export const Package = noop, Clock = noop, CheckCircle = noop, TrendingUp = noop, AlertTriangle = noop;
          `,
          loader: 'js'
        };
      });
    }
  };
}

async function importModuleForUnitTest() {
  const tempFile = path.join(os.tmpdir(), `producao-kpi-unit-${Date.now()}-${Math.random().toString(16).slice(2)}.mjs`);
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
    import Producao from ${JSON.stringify(PAGE_PATH)};
    window.__mountProducao = (el) => {
      const root = ReactDOM.createRoot(el);
      root.render(React.createElement(Producao));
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
        name: 'producao-browser-stubs',
        setup(pluginBuild) {
          pluginBuild.onResolve({ filter: /^@\/components\/producao\/producao-launchpad\/KPIsProducao$/ }, () => ({
            path: KPI_PATH
          }));
          pluginBuild.onResolve({ filter: /^react$|^react\/jsx-runtime$|^react-dom\/client$|^@tanstack\/react-query$|^lucide-react$|^@\/api\/|^@\/components\/|^\.\.\/components\/producao\// }, (args) => ({
            path: args.path,
            namespace: 'browser-stub'
          }));
          pluginBuild.onLoad({ filter: /.*/, namespace: 'browser-stub' }, (args) => {
            if (args.path === 'react') {
              return {
                contents: `
                  const R = window.React;
                  export default R;
                  export const useState = R.useState;
                  export const useEffect = R.useEffect;
                  export const useMemo = R.useMemo;
                  export const useCallback = R.useCallback;
                  export const Suspense = R.Suspense || (({ children }) => children);
                  export const lazy = () => () => null;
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
            if (args.path === '@tanstack/react-query') {
              return {
                contents: `
                  import React from 'react';
                  export function useQuery({ queryKey, queryFn, enabled = true }) {
                    const [state, setState] = React.useState({ data: undefined, isLoading: Boolean(enabled), isError: false, error: null });
                    const keyStr = JSON.stringify(queryKey);
                    const run = React.useCallback(() => {
                      if (!enabled) {
                        setState({ data: undefined, isLoading: false, isError: false, error: null });
                        return;
                      }
                      let active = true;
                      setState((s) => ({ ...s, isLoading: true, isError: false, error: null }));
                      Promise.resolve().then(() => queryFn()).then(
                        (data) => active && setState({ data, isLoading: false, isError: false, error: null }),
                        (error) => active && setState({ data: undefined, isLoading: false, isError: true, error })
                      );
                      return () => { active = false; };
                    }, [keyStr, enabled]);
                    React.useEffect(() => run(), [run]);
                    return { ...state, refetch: run };
                  }
                `,
                loader: 'js'
              };
            }
            if (args.path === 'lucide-react') {
              return {
                contents: `
                  import React from 'react';
                  const icon = (name) => (props) => React.createElement('span', { ...props, 'data-icon': name });
                  export const Factory = icon('Factory');
                  export const LayoutGrid = icon('LayoutGrid');
                  export const Clock = icon('Clock');
                  export const CheckCircle = icon('CheckCircle');
                  export const AlertTriangle = icon('AlertTriangle');
                  export const Settings = icon('Settings');
                  export const BarChart3 = icon('BarChart3');
                  export const Activity = icon('Activity');
                  export const Zap = icon('Zap');
                  export const FileText = icon('FileText');
                  export const Sparkles = icon('Sparkles');
                  export const Package = icon('Package');
                  export const TrendingUp = icon('TrendingUp');
                `,
                loader: 'js'
              };
            }
            if (args.path === '@/api/base44Client') {
              return {
                contents: `export const base44 = { functions: { invoke: async () => ({ data: { count: window.__mockCount() } }) }, entities: { AuditLog: { create: async () => ({}) } } };`,
                loader: 'js'
              };
            }
            if (args.path === '@/components/lib/useContextoVisual') {
              return { contents: `export const useContextoVisual = () => window.__mockContextoVisual(); export default useContextoVisual;`, loader: 'js' };
            }
            if (args.path === '@/components/lib/usePermissions') {
              return { contents: `export default () => window.__mockPermissions();`, loader: 'js' };
            }
            if (args.path === '@/components/lib/UserContext') {
              return { contents: `export const useUser = () => window.__mockUser();`, loader: 'js' };
            }
            if (args.path === '@/components/lib/useWindow') {
              return { contents: `export const useWindow = () => ({ openWindow: () => {} });`, loader: 'js' };
            }
            if (args.path === '@/components/lib/ErrorBoundary') {
              return { contents: `export default ({ children }) => children;`, loader: 'js' };
            }
            if (args.path === '@/components/security/ProtectedSection') {
              return {
                contents: `
                  import React from 'react';
                  export default function ProtectedSection({ children }) {
                    const p = window.__mockPermissions();
                    if (!p.hasPermission('Produção', null, 'visualizar')) {
                      return React.createElement('div', null, 'Acesso negado');
                    }
                    return children;
                  }
                `,
                loader: 'js'
              };
            }
            if (args.path === '@/components/ui/use-toast') {
              return { contents: `export const useToast = () => ({ toast: () => {} });`, loader: 'js' };
            }
            if (args.path.startsWith('@/components/layout/')) {
              return {
                contents: `
                  import React from 'react';
                  export default function L({ children, title, actions }) {
                    return React.createElement('div', null, title ? React.createElement('h1', null, title) : null, actions, children);
                  }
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
            return { contents: `export default () => null;`, loader: 'js' };
          });
        }
      }
    ],
    logLevel: 'silent'
  });
  return result.outputFiles[0].text;
}

test('KPIsProducao: calcula estágios e prioriza total oficial quando disponível', async () => {
  const mod = await importModuleForUnitTest();
  const ops = [
    { id: '1', status: 'Liberada' },
    { id: '2', status: 'Em Corte' },
    { id: '3', status: 'Em Dobra' },
    { id: '4', status: 'Em Armação' },
    { id: '5', status: 'Finalizada' },
  ];

  const comOficial = mod.computeKPIsProducao(ops, { totalOficial: 640 });
  assert.equal(comOficial.totalOPs, 640);
  assert.equal(comOficial.opsLiberadas, 1);
  assert.equal(comOficial.opsEmProducao, 3);
  assert.equal(comOficial.opsFinalizadas, 1);

  const semOficial = mod.computeKPIsProducao(ops, { totalOficial: null });
  assert.equal(semOficial.totalOPs, 5);
});

test('Chrome real: Producao KPIs isola CPA -> 3Z -> grupo, trava 500-cap e exibe 500/403', { timeout: 30000 }, async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && fs.existsSync(binary), 'Chrome existente necessário para teste montado');

  const { reactJs, reactDomJs } = loadReactBrowserBundle();
  const bundleJs = await buildBrowserTestBundle();
  const profile = await mkdtemp(path.join(os.tmpdir(), 'producao-kpi-chrome-'));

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
    <script>
      window.__state = {
        contexto: 'empresa',
        empresaId: 'CPA',
        groupId: 'GRP1',
        userId: 'usr-1',
        canView: true,
        mode: 'normal',
        calls: []
      };
      window.__mockUser = () => ({ user: { id: window.__state.userId, email: 'op@zuccaro.test' } });
      window.__mockPermissions = () => ({ hasPermission: () => window.__state.canView, isLoading: false });
      window.__mockCount = () => {
        if (window.__state.contexto === 'grupo') return 33;
        return window.__state.empresaId === 'CPA' ? 11 : 22;
      };
      window.__mockContextoVisual = () => ({
        contexto: window.__state.contexto,
        empresaAtual: window.__state.empresaId ? { id: window.__state.empresaId, group_id: window.__state.groupId } : null,
        grupoAtual: { id: window.__state.groupId },
        getFiltroContexto: () => ({}),
        filtrarPorContexto: async (entity, filters, sort, limit) => {
          const emp = window.__state.empresaId;
          window.__state.calls.push({ entity, emp, contexto: window.__state.contexto, limit, userId: window.__state.userId });
          if (window.__state.mode === 'error') throw new Error('HTTP 500 Producao');
          if (window.__state.mode === 'cap500') {
            return Array.from({ length: 500 }, (_, i) => ({ id: 'op-' + i, status: 'Liberada' }));
          }
          if (window.__state.contexto === 'grupo') {
            return [{ id: 'op1', status: 'Liberada' }, { id: 'op2', status: 'Finalizada' }];
          }
          return emp === 'CPA'
            ? [{ id: 'op-cpa', status: 'Liberada' }]
            : [{ id: 'op-3z-1', status: 'Em Corte' }, { id: 'op-3z-2', status: 'Finalizada' }];
        }
      });
    </script>
    <script>${bundleJs}</script>
    <script>
      window.__pageErrors = [];
      window.addEventListener('error', (e) => window.__pageErrors.push(e.message || String(e)));
      (async () => {
        const wait = async (pred, label) => {
          for (let i = 0; i < 100; i++) {
            if (pred()) return;
            await new Promise((r) => setTimeout(r, 30));
          }
          throw new Error('Timeout waiting for: ' + label + ' | text=' + JSON.stringify(document.getElementById('root')?.innerText || '') + ' | errors=' + JSON.stringify(window.__pageErrors));
        };
        const rootEl = document.getElementById('root');
        const results = {};
        try {
          let root = window.__mountProducao(rootEl);
          await wait(() => rootEl.innerText.includes('Total OPs') && rootEl.innerText.includes('11'), 'CPA');
          results.cpa = rootEl.innerText;

          window.__state.empresaId = '3Z';
          root.unmount();
          root = window.__mountProducao(rootEl);
          await wait(() => rootEl.innerText.includes('Total OPs') && rootEl.innerText.includes('22'), '3Z');
          results.emp3z = rootEl.innerText;

          window.__state.contexto = 'grupo';
          root.unmount();
          root = window.__mountProducao(rootEl);
          await wait(() => rootEl.innerText.includes('Total OPs') && rootEl.innerText.includes('33'), 'grupo');
          results.grupo = rootEl.innerText;

          window.__state.contexto = 'empresa';
          window.__state.empresaId = 'CPA';
          window.__state.mode = 'cap500';
          root.unmount();
          root = window.__mountProducao(rootEl);
          await wait(() => rootEl.innerText.includes('Amostra limitada aos primeiros 500'), 'cap500');
          results.cap500 = rootEl.innerText;

          window.__state.mode = 'error';
          root.unmount();
          root = window.__mountProducao(rootEl);
          await wait(() => rootEl.innerText.includes('HTTP 500 Producao'), 'error');
          results.errorText = rootEl.innerText;

          window.__state.mode = 'normal';
          window.__state.canView = false;
          root.unmount();
          root = window.__mountProducao(rootEl);
          await wait(() => rootEl.innerText.includes('Acesso negado'), 'denied');
          results.denied = rootEl.innerText;

          results.calls = window.__state.calls;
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
  const timer = setTimeout(() => finish({ error: 'PRODUCAO_KPI_CHROME_TIMEOUT' }), 25000);

  try {
    const res = await report;
    assert.equal(res.error, undefined, JSON.stringify(res));
    assert.ok(res.cpa.includes('11'), 'CPA deve mostrar total 11');
    assert.ok(res.emp3z.includes('22'), '3Z deve mostrar total 22');
    assert.ok(res.grupo.includes('33'), 'Grupo deve mostrar total 33');
    assert.ok(res.cap500.includes('Amostra limitada aos primeiros 500'));
    assert.ok(!res.errorText.includes('Total OPs'), 'Erro 500 não pode renderizar KPIs zerados');
    assert.ok(!res.denied.includes('Total OPs'), '403 não pode renderizar KPIs');
    assert.ok(res.calls.some((c) => c.entity === 'OrdemProducao' && c.emp === 'CPA' && c.limit === 9999 && c.userId === 'usr-1'));
    assert.ok(res.calls.some((c) => c.entity === 'OrdemProducao' && c.emp === '3Z' && c.limit === 9999 && c.userId === 'usr-1'));
  } finally {
    clearTimeout(timer);
    child.kill('SIGKILL');
    server.close();
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }).catch(() => {});
  }
});
