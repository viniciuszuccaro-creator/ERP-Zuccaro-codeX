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
const COMPONENT_PATH = path.join(ROOT, 'src/components/relatorios/RelatorioVendasPorRegiao.jsx');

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
    name: 'vendas-regiao-unit-stubs',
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
                useState: (init) => [typeof init === 'function' ? init() : init, () => {}],
                useMemo: (fn) => fn()
              };
              export default React;
              export const useState = React.useState;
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
            export const base44 = { entities: { AuditLog: { create: async () => ({}) } } };
            export const Card = noop, CardContent = noop, CardHeader = noop, CardTitle = noop;
            export const Badge = noop, Button = noop, Alert = noop, AlertDescription = noop;
            export const Select = noop, SelectContent = noop, SelectItem = noop, SelectTrigger = noop, SelectValue = noop, Label = noop;
            export const MapPin = noop, TrendingUp = noop, DollarSign = noop, Users = noop, Package = noop, Award = noop, FileDown = noop, AlertTriangle = noop;
            export const BarChart = noop, Bar = noop, XAxis = noop, YAxis = noop, CartesianGrid = noop, Tooltip = noop, Legend = noop, ResponsiveContainer = noop, PieChart = noop, Pie = noop, Cell = noop;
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
  const tempFile = path.join(os.tmpdir(), `vendas-regiao-unit-${Date.now()}-${Math.random().toString(16).slice(2)}.mjs`);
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
    import RelatorioVendasPorRegiao from ${JSON.stringify(COMPONENT_PATH)};
    window.__mountRelatorioVendasPorRegiao = (el) => {
      const root = ReactDOM.createRoot(el);
      root.render(React.createElement(RelatorioVendasPorRegiao));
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
        name: 'vendas-regiao-browser-stubs',
        setup(pluginBuild) {
          pluginBuild.onResolve({ filter: /^react$|^react\/jsx-runtime$|^react-dom\/client$|^@tanstack\/react-query$|^lucide-react$|^recharts$|^@\/api\/|^@\/components\/|^@\/lib\// }, (args) => ({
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
                  export const MapPin = icon('MapPin');
                  export const TrendingUp = icon('TrendingUp');
                  export const DollarSign = icon('DollarSign');
                  export const Users = icon('Users');
                  export const Package = icon('Package');
                  export const Award = icon('Award');
                  export const FileDown = icon('FileDown');
                  export const AlertTriangle = icon('AlertTriangle');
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
                  export const BarChart = box('BarChart');
                  export const Bar = box('Bar');
                  export const XAxis = box('XAxis');
                  export const YAxis = box('YAxis');
                  export const CartesianGrid = box('CartesianGrid');
                  export const Tooltip = box('Tooltip');
                  export const Legend = box('Legend');
                  export const PieChart = box('PieChart');
                  export const Pie = box('Pie');
                  export const Cell = box('Cell');
                `,
                loader: 'js'
              };
            }
            if (args.path === '@/api/base44Client') {
              return { contents: `export const base44 = { entities: { AuditLog: { create: async () => ({}) } } };`, loader: 'js' };
            }
            if (args.path === '@/components/lib/useContextoVisual') {
              return { contents: `export default () => window.__mockContextoVisual();`, loader: 'js' };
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
                  export const Select = mk('div', 'select');
                  export const SelectTrigger = mk('div', 'select-trigger');
                  export const SelectValue = () => null;
                  export const SelectContent = mk('div', 'select-content');
                  export const SelectItem = mk('div', 'select-item');
                  export const Label = mk('label', 'label');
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

test('RelatorioVendasPorRegiao: data civil SP, centavos exatos, cancelados ignorados, desempate pt-BR e CSV RFC 4180', async () => {
  const mod = await importModuleForUnitTest();
  const ref = new Date('2026-12-17T01:00:00Z'); // 2026-12-16 22:00 SP
  const regioes = [
    { id: 'r1', nome_regiao: 'Zona; Sul', tipo_regiao: 'Urbana', comercial: { meta_vendas_mensal: 1 } },
    { id: 'r2', nome_regiao: 'Zona "Alfa"', tipo_regiao: 'Rural', comercial: { meta_vendas_mensal: 1 } },
  ];
  const clientes = [
    { id: 'c1', regiao_atendimento_id: 'r1' },
    { id: 'c2', regiao_atendimento_id: 'r2' },
  ];
  const pedidos = [
    { id: 'p1', cliente_id: 'c1', status: 'Faturado', valor_total: 0.1, data_pedido: '2026-12-17T01:00:00Z' }, // 16/12 SP
    { id: 'p2', cliente_id: 'c1', status: 'Aprovado', valor_total: 0.2, data_pedido: '2026-12-16' }, // r1 = 0.30
    { id: 'p3', cliente_id: 'c2', status: 'Faturado', valor_total: 0.3, data_pedido: '2026-12-16' }, // r2 = 0.30
    { id: 'p4', cliente_id: 'c1', status: 'Cancelado', valor_total: 999, data_pedido: '2026-12-16' }, // ignorado
    { id: 'p4b', cliente_id: 'c1', status: 'CANCELADO', valor_total: 200, data_pedido: '2026-12-16' }, // ignorado (canônico)
    { id: 'p4c', cliente_id: 'c1', status: 'Cancelada', valor_total: 300, data_pedido: '2026-12-16' }, // ignorado
    { id: 'p5', cliente_id: 'c1', status: 'Faturado', valor_total: 500, data_pedido: '2026-11-16T01:00:00Z' }, // 15/11 SP -> >30d, fora
  ];

  const calc = mod.computeRelatorioVendasPorRegiao({ regioes, pedidos, clientes, periodoDias: 30, referenceDate: ref });
  assert.equal(calc.totaisGerais.totalPedidos, 3);
  assert.equal(calc.totaisGerais.totalVendas, 0.6);
  // Empate 0.30 vs 0.30 -> desempate pt-BR: Zona "Alfa" antes de Zona; Sul
  assert.deepEqual(calc.dadosPorRegiao.map((r) => r.nome), ['Zona "Alfa"', 'Zona; Sul']);

  const csv = mod.buildVendasRegiaoCsv({ ...calc, groupId: 'GRP1', empresaId: 'CPA' });
  assert.ok(csv.includes('"Zona ""Alfa""";Rural;1;1;0.30;0.30;1.00;30.0;GRP1;GRP1;CPA'));
  assert.ok(csv.includes('"Zona; Sul";Urbana;1;2;0.30;0.15;1.00;30.0;GRP1;GRP1;CPA'));
});

test('Chrome real: RelatorioVendasPorRegiao isola CPA -> 3Z -> grupo, trava 500-cap e exibe 500/403', { timeout: 30000 }, async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && fs.existsSync(binary), 'Chrome existente necessário para teste montado');

  const { reactJs, reactDomJs } = loadReactBrowserBundle();
  const bundleJs = await buildBrowserTestBundle();
  const profile = await mkdtemp(path.join(os.tmpdir(), 'vendas-regiao-chrome-'));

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
          if (window.__state.mode === 'error') throw new Error('HTTP 500 Regiao');
          if (entity === 'Colaborador') return [];
          if (window.__state.mode === 'cap500' && entity === 'Pedido') {
            return Array.from({ length: 500 }, (_, i) => ({
              id: 'p-' + i, empresa_id: 'CPA', cliente_id: 'c-cpa', status: 'Faturado', valor_total: 10, data_pedido: '2026-12-16'
            }));
          }
          if (entity === 'RegiaoAtendimento') {
            const all = [
              { id: 'reg-cpa', empresa_id: 'CPA', nome_regiao: 'Região CPA', tipo_regiao: 'Urbana' },
              { id: 'reg-3z', empresa_id: '3Z', nome_regiao: 'Região 3Z', tipo_regiao: 'Urbana' }
            ];
            return window.__state.contexto === 'grupo' ? all : all.filter((r) => r.empresa_id === emp);
          }
          if (entity === 'Cliente') {
            return [
              { id: 'c-cpa', regiao_atendimento_id: 'reg-cpa' },
              { id: 'c-3z', regiao_atendimento_id: 'reg-3z' }
            ];
          }
          const allPed = [
            { id: 'ped-cpa', empresa_id: 'CPA', cliente_id: 'c-cpa', status: 'Faturado', valor_total: 100, data_pedido: '2026-12-16' },
            { id: 'ped-3z', empresa_id: '3Z', cliente_id: 'c-3z', status: 'Faturado', valor_total: 200, data_pedido: '2026-12-16' }
          ];
          return window.__state.contexto === 'grupo' ? allPed : allPed.filter((p) => p.empresa_id === emp);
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
          let root = window.__mountRelatorioVendasPorRegiao(rootEl);
          await wait(() => !document.querySelector('.animate-spin') && rootEl.innerText.includes('Região CPA'), 'CPA');
          results.cpa = rootEl.innerText;

          window.__state.empresaId = '3Z';
          root.unmount();
          root = window.__mountRelatorioVendasPorRegiao(rootEl);
          await wait(() => !document.querySelector('.animate-spin') && rootEl.innerText.includes('Região 3Z'), '3Z');
          results.emp3z = rootEl.innerText;

          window.__state.contexto = 'grupo';
          root.unmount();
          root = window.__mountRelatorioVendasPorRegiao(rootEl);
          await wait(() => rootEl.innerText.includes('Região CPA') && rootEl.innerText.includes('Região 3Z'), 'grupo');
          results.grupo = rootEl.innerText;

          window.__state.contexto = 'empresa';
          window.__state.empresaId = 'CPA';
          window.__state.mode = 'cap500';
          root.unmount();
          root = window.__mountRelatorioVendasPorRegiao(rootEl);
          await wait(() => rootEl.innerText.includes('Amostra limitada aos primeiros 500'), 'cap500');
          results.cap500 = rootEl.innerText;
          const exportBtn = rootEl.querySelector('[data-action="RelatorioVendasPorRegiao.exportarCSV"]');
          results.cap500ExportDisabled = Boolean(exportBtn && exportBtn.disabled);

          window.__state.mode = 'error';
          root.unmount();
          root = window.__mountRelatorioVendasPorRegiao(rootEl);
          await wait(() => rootEl.innerText.includes('HTTP 500 Regiao'), 'error');
          results.errorText = rootEl.innerText;

          window.__state.mode = 'normal';
          window.__state.canView = false;
          root.unmount();
          root = window.__mountRelatorioVendasPorRegiao(rootEl);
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
  const timer = setTimeout(() => finish({ error: 'VENDAS_REGIAO_CHROME_TIMEOUT' }), 25000);

  try {
    const res = await report;
    assert.equal(res.error, undefined, JSON.stringify(res));
    assert.ok(res.cpa.includes('Região CPA') && !res.cpa.includes('Região 3Z'), 'CPA deve isolar apenas Região CPA');
    assert.ok(res.emp3z.includes('Região 3Z') && !res.emp3z.includes('Região CPA'), '3Z deve isolar apenas Região 3Z');
    assert.ok(res.grupo.includes('Região CPA') && res.grupo.includes('Região 3Z'), 'Grupo deve consolidar CPA e 3Z');
    assert.ok(res.cap500.includes('Amostra limitada aos primeiros 500'));
    assert.equal(res.cap500ExportDisabled, true, 'Exportar CSV deve ficar bloqueado em amostra parcial');
    assert.ok(!res.errorText.includes('Relatório de Vendas por Região'), 'Erro 500 não pode renderizar painel zerado');
    assert.ok(!res.denied.includes('Relatório de Vendas por Região'), '403 não pode renderizar painel zerado');
    assert.ok(res.calls.some((c) => c.entity === 'Pedido' && c.emp === 'CPA' && c.limit === 9999 && c.userId === 'usr-1'));
    assert.ok(res.calls.some((c) => c.entity === 'Pedido' && c.emp === '3Z' && c.limit === 9999 && c.userId === 'usr-1'));
  } finally {
    clearTimeout(timer);
    child.kill('SIGKILL');
    server.close();
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }).catch(() => {});
  }
});
