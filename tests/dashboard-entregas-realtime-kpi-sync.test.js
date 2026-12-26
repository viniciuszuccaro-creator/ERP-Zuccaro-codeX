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
const COMPONENT_PATH = path.join(ROOT, 'src/components/expedicao/DashboardEntregasRealtime.jsx');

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
    name: 'entregas-realtime-unit-stubs',
    setup(pluginBuild) {
      pluginBuild.onResolve({ filter: /^@\/|^react$|^react\/jsx-runtime$|^lucide-react$|^recharts$|^@tanstack\/react-query$/ }, (args) => ({
        path: args.path,
        namespace: 'stub'
      }));
      pluginBuild.onLoad({ filter: /.*/, namespace: 'stub' }, (args) => {
        if (args.path === 'react') {
          return {
            contents: `
              const React = {
                memo: (c) => c,
                useMemo: (fn) => fn()
              };
              export default React;
              export const useMemo = React.useMemo;
            `,
            loader: 'js'
          };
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
            export const Badge = noop, Button = noop, Alert = noop, AlertDescription = noop;
            export const Truck = noop, TrendingUp = noop, AlertCircle = noop, Clock = noop, CheckCircle = noop, MapPin = noop, Activity = noop;
            export const LineChart = noop, Line = noop, XAxis = noop, YAxis = noop, CartesianGrid = noop, Tooltip = noop, ResponsiveContainer = noop;
            export const useQuery = () => ({ data: [], isLoading: false, isError: false });
            export const useContextoVisual = () => ({});
            export default useContextoVisual;
            export const usePermissions = () => ({ hasPermission: () => true });
            export const useUser = () => ({ user: { id: 'u1' } });
          `,
          loader: 'js'
        };
      });
    }
  };
}

async function importModuleForUnitTest() {
  const tempFile = path.join(os.tmpdir(), `entregas-realtime-unit-${Date.now()}-${Math.random().toString(16).slice(2)}.mjs`);
  await build({
    entryPoints: [COMPONENT_PATH],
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
    import DashboardEntregasRealtime from ${JSON.stringify(COMPONENT_PATH)};
    window.__mountDashboardEntregasRealtime = (el) => {
      const root = ReactDOM.createRoot(el);
      root.render(React.createElement(DashboardEntregasRealtime));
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
        name: 'entregas-realtime-browser-stubs',
        setup(pluginBuild) {
          pluginBuild.onResolve({ filter: /^react$|^react\/jsx-runtime$|^react-dom\/client$|^@tanstack\/react-query$|^lucide-react$|^recharts$|^@\/components\/|^@\/lib\// }, (args) => ({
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
                  export const Truck = icon('Truck');
                  export const TrendingUp = icon('TrendingUp');
                  export const AlertCircle = icon('AlertCircle');
                  export const Clock = icon('Clock');
                  export const CheckCircle = icon('CheckCircle');
                  export const MapPin = icon('MapPin');
                  export const Activity = icon('Activity');
                `,
                loader: 'js'
              };
            }
            if (args.path === 'recharts') {
              return {
                contents: `
                  import React from 'react';
                  const box = (name) => ({ children }) => React.createElement('div', { 'data-chart': name }, children);
                  export const ResponsiveContainer = box('ResponsiveContainer');
                  export const LineChart = box('LineChart');
                  export const Line = box('Line');
                  export const XAxis = box('XAxis');
                  export const YAxis = box('YAxis');
                  export const CartesianGrid = box('CartesianGrid');
                  export const Tooltip = box('Tooltip');
                `,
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
            if (args.path.startsWith('@/components/ui/')) {
              return {
                contents: `
                  import React from 'react';
                  const mk = (tag, cls) => ({ children, ...props }) => React.createElement(tag, { className: cls, ...props }, children);
                  export const Card = mk('div', 'card');
                  export const CardHeader = mk('div', 'card-header');
                  export const CardTitle = mk('h3', 'card-title');
                  export const CardContent = mk('div', 'card-content');
                  export const Badge = mk('span', 'badge');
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

test('DashboardEntregasRealtime: data civil SP, prevista para hoje não atrasa, cancelada não atrasa', async () => {
  const mod = await importModuleForUnitTest();
  const ref = new Date('2026-12-17T01:00:00Z'); // 2026-12-16 22:00 SP
  const entregas = [
    { id: 'e1', status: 'Entregue', data_entrega: '2026-12-17T01:00:00Z', data_previsao: '2026-12-16', tempo_total_minutos: 40 }, // hoje SP e no prazo
    { id: 'e2', status: 'Em Trânsito', data_previsao: '2026-12-16' }, // vence hoje -> não atrasada
    { id: 'e3', status: 'Em Trânsito', data_previsao: '2026-12-15' }, // vencida -> atrasada
    { id: 'e4', status: 'Cancelado', data_previsao: '2026-12-10' }, // cancelada -> não atrasada
  ];
  const rotas = [
    { id: 'r1', data_rota: '2026-12-16', otimizacao_ia: { distancia_total_km: 42.5 } },
    { id: 'r2', data_rota: '2026-12-15', distancia_total_km: 100 },
  ];

  const { metricas, dadosEntregasPorDia } = mod.computeDashboardEntregasRealtime({ entregas, rotas, referenceDate: ref });
  assert.equal(metricas.entregasHoje, 1);
  assert.equal(metricas.entregasPrazo, 1);
  assert.equal(metricas.entregasAtrasadas, 1);
  assert.equal(metricas.taxaSucesso, 100);
  assert.equal(metricas.tempoMedioEntrega, 40);
  assert.equal(metricas.kmRodadoHoje, 42.5);
  assert.equal(dadosEntregasPorDia.length, 7);
  assert.equal(dadosEntregasPorDia[6].entregas, 1);
});

test('DashboardEntregasRealtime: KM Rodado Hoje converte created_at e created_date à meia-noite UTC para SP e mantém regra civil para data_rota', async () => {
  const mod = await importModuleForUnitTest();
  const ref23hSp = new Date('2026-12-17T02:00:00Z'); // 16/12 às 23h em São Paulo

  const comCreatedAt = mod.computeDashboardEntregasRealtime({
    rotas: [
      { id: 'r-ontem', created_at: '2026-12-16T00:00:00Z', distancia_total_km: 100 }, // 15/12 21h SP -> fora
      { id: 'r-hoje', created_at: '2026-12-17T00:00:00Z', distancia_total_km: 200 }, // 16/12 21h SP -> dentro
    ],
    referenceDate: ref23hSp,
  });
  assert.equal(comCreatedAt.metricas.kmRodadoHoje, 200);

  const comCreatedDate = mod.computeDashboardEntregasRealtime({
    rotas: [
      { id: 'r-ontem', created_date: '2026-12-16T00:00:00Z', distancia_total_km: 100 }, // 15/12 21h SP -> fora
      { id: 'r-hoje', created_date: '2026-12-17T00:00:00Z', distancia_total_km: 200 }, // 16/12 21h SP -> dentro
      { id: 'r-civil', data_rota: '2026-12-16T00:00:00Z', distancia_total_km: 50 }, // data_rota civil 16/12 -> dentro
    ],
    referenceDate: ref23hSp,
  });
  assert.equal(comCreatedDate.metricas.kmRodadoHoje, 250);
});

test('Chrome real: DashboardEntregasRealtime isola CPA -> 3Z -> grupo, trava 500-cap e exibe 500/403', { timeout: 30000 }, async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && fs.existsSync(binary), 'Chrome existente necessário para teste montado');

  const { reactJs, reactDomJs } = loadReactBrowserBundle();
  const bundleJs = await buildBrowserTestBundle();
  const profile = await mkdtemp(path.join(os.tmpdir(), 'entregas-realtime-chrome-'));

  let finish;
  const report = new Promise((resolve) => {
    finish = resolve;
  });

  const html = `<!doctype html>
<html>
  <body>
    <div id="root"></div>
    <script>
      (() => {
        const FixedDate = class extends Date {
          constructor(...args) {
            if (args.length === 0) super('2026-12-16T15:00:00Z');
            else super(...args);
          }
          static now() { return new Date('2026-12-16T15:00:00Z').getTime(); }
        };
        window.Date = FixedDate;
      })();
    </script>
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
      window.__mockPermissions = () => ({ hasPermission: () => window.__state.canView });
      window.__mockContextoVisual = () => ({
        contexto: window.__state.contexto,
        empresaAtual: window.__state.empresaId ? { id: window.__state.empresaId, group_id: window.__state.groupId } : null,
        grupoAtual: { id: window.__state.groupId },
        filterInContext: async (entity, filters, sort, limit) => {
          const emp = window.__state.empresaId;
          window.__state.calls.push({ entity, emp, contexto: window.__state.contexto, limit, userId: window.__state.userId });
          if (window.__state.mode === 'error') throw new Error('HTTP 500 EntregasRealtime');
          if (entity === 'RoteirizacaoInteligente') {
            return [{ id: 'r1', data_rota: '2026-12-16', distancia_total_km: emp === 'CPA' ? 12 : 25 }];
          }
          if (window.__state.mode === 'cap500') {
            return Array.from({ length: 500 }, (_, i) => ({
              id: 'e-' + i, status: 'Entregue', data_entrega: '2026-12-16T12:00:00Z', data_previsao: '2026-12-16'
            }));
          }
          if (window.__state.contexto === 'grupo') {
            return [
              { id: 'e-cpa', status: 'Entregue', data_entrega: '2026-12-16T12:00:00Z', data_previsao: '2026-12-16' },
              { id: 'e-3z', status: 'Entregue', data_entrega: '2026-12-16T12:00:00Z', data_previsao: '2026-12-16' }
            ];
          }
          return emp === 'CPA'
            ? [{ id: 'e-cpa', status: 'Entregue', data_entrega: '2026-12-16T12:00:00Z', data_previsao: '2026-12-16' }]
            : [
                { id: 'e-3z-1', status: 'Entregue', data_entrega: '2026-12-16T12:00:00Z', data_previsao: '2026-12-16' },
                { id: 'e-3z-2', status: 'Entregue', data_entrega: '2026-12-16T12:00:00Z', data_previsao: '2026-12-16' }
              ];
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
          let root = window.__mountDashboardEntregasRealtime(rootEl);
          await wait(() => !document.querySelector('.animate-spin') && rootEl.innerText.includes('Entregas Hoje'), 'CPA');
          results.cpa = rootEl.innerText;

          window.__state.empresaId = '3Z';
          root.unmount();
          root = window.__mountDashboardEntregasRealtime(rootEl);
          await wait(() => !document.querySelector('.animate-spin') && rootEl.innerText.includes('25'), '3Z');
          results.emp3z = rootEl.innerText;

          window.__state.contexto = 'grupo';
          root.unmount();
          root = window.__mountDashboardEntregasRealtime(rootEl);
          await wait(() => !document.querySelector('.animate-spin') && rootEl.innerText.includes('Entregas Hoje'), 'grupo');
          results.grupo = rootEl.innerText;

          window.__state.contexto = 'empresa';
          window.__state.empresaId = 'CPA';
          window.__state.mode = 'cap500';
          root.unmount();
          root = window.__mountDashboardEntregasRealtime(rootEl);
          await wait(() => rootEl.innerText.includes('Amostra limitada aos primeiros 500'), 'cap500');
          results.cap500 = rootEl.innerText;

          window.__state.mode = 'error';
          root.unmount();
          root = window.__mountDashboardEntregasRealtime(rootEl);
          await wait(() => rootEl.innerText.includes('HTTP 500 EntregasRealtime'), 'error');
          results.errorText = rootEl.innerText;

          window.__state.mode = 'normal';
          window.__state.canView = false;
          root.unmount();
          root = window.__mountDashboardEntregasRealtime(rootEl);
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
  const timer = setTimeout(() => finish({ error: 'ENTREGAS_REALTIME_CHROME_TIMEOUT' }), 25000);

  try {
    const res = await report;
    assert.equal(res.error, undefined, JSON.stringify(res));
    assert.ok(res.cpa.includes('12'), 'CPA deve mostrar 12 km');
    assert.ok(res.emp3z.includes('25'), '3Z deve mostrar 25 km');
    assert.ok(res.grupo.includes('Entregas Hoje'), 'Grupo deve renderizar consolidado');
    assert.ok(res.cap500.includes('Amostra limitada aos primeiros 500'));
    assert.ok(!res.errorText.includes('Entregas Hoje'), 'Erro 500 não pode renderizar KPIs zerados');
    assert.ok(!res.denied.includes('Entregas Hoje'), '403 não pode renderizar KPIs zerados');
    assert.ok(res.calls.some((c) => c.entity === 'Entrega' && c.emp === 'CPA' && c.limit === 9999 && c.userId === 'usr-1'));
    assert.ok(res.calls.some((c) => c.entity === 'Entrega' && c.emp === '3Z' && c.limit === 9999 && c.userId === 'usr-1'));
  } finally {
    clearTimeout(timer);
    child.kill('SIGKILL');
    server.close();
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }).catch(() => {});
  }
});
