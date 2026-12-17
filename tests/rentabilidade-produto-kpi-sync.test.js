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
const COMPONENT_PATH = path.join(ROOT, 'src/components/relatorios/RentabilidadeProduto.jsx');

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
    name: 'rentabilidade-produto-unit-stubs',
    setup(pluginBuild) {
      pluginBuild.onResolve({ filter: /^@\/|^react$|^react\/jsx-runtime$|^lucide-react$|^recharts$|^@tanstack\/react-query$|^date-fns$/ }, (args) => ({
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
            export const Card = noop, CardContent = noop, CardHeader = noop, CardTitle = noop;
            export const Button = noop, Badge = noop, Alert = noop, AlertDescription = noop;
            export const Table = noop, TableBody = noop, TableCell = noop, TableHead = noop, TableHeader = noop, TableRow = noop;
            export const BarChart = noop, Bar = noop, LineChart = noop, Line = noop, XAxis = noop, YAxis = noop, CartesianGrid = noop, Tooltip = noop, Legend = noop, ResponsiveContainer = noop, ComposedChart = noop;
            export const Package = noop, TrendingUp = noop, Download = noop, AlertCircle = noop;
            export const ExportMenu = noop;
            export const format = () => '';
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
  const tempFile = path.join(os.tmpdir(), `rentabilidade-produto-unit-${Date.now()}-${Math.random().toString(16).slice(2)}.mjs`);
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
    import RentabilidadeProduto from ${JSON.stringify(COMPONENT_PATH)};
    window.__mountRentabilidadeProduto = (el) => {
      const root = ReactDOM.createRoot(el);
      root.render(React.createElement(RentabilidadeProduto));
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
        name: 'rentabilidade-produto-browser-stubs',
        setup(pluginBuild) {
          pluginBuild.onResolve({ filter: /^react$|^react\/jsx-runtime$|^react-dom\/client$|^@tanstack\/react-query$|^lucide-react$|^recharts$|^date-fns$|^@\/components\/|^@\/lib\// }, (args) => ({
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
                  export const Package = icon('Package');
                  export const TrendingUp = icon('TrendingUp');
                  export const Download = icon('Download');
                  export const AlertCircle = icon('AlertCircle');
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
                  export const LineChart = box('LineChart');
                  export const Line = box('Line');
                  export const XAxis = box('XAxis');
                  export const YAxis = box('YAxis');
                  export const CartesianGrid = box('CartesianGrid');
                  export const Tooltip = box('Tooltip');
                  export const Legend = box('Legend');
                  export const ComposedChart = box('ComposedChart');
                `,
                loader: 'js'
              };
            }
            if (args.path === 'date-fns') {
              return { contents: `export const format = () => '';`, loader: 'js' };
            }
            if (args.path === '@/components/ui/ExportMenu') {
              return {
                contents: `
                  import React from 'react';
                  export default function ExportMenu({ disabled }) {
                    return React.createElement('button', { disabled: Boolean(disabled), 'data-export-menu': '1' }, 'Exportar');
                  }
                `,
                loader: 'js'
              };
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
                  export const Button = mk('button', 'btn');
                  export const Badge = mk('span', 'badge');
                  export const Alert = mk('div', 'alert');
                  export const AlertDescription = mk('div', 'alert-desc');
                  export const Table = mk('table', 'table');
                  export const TableHeader = mk('thead', 'thead');
                  export const TableBody = mk('tbody', 'tbody');
                  export const TableRow = mk('tr', 'tr');
                  export const TableHead = mk('th', 'th');
                  export const TableCell = mk('td', 'td');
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

test('RentabilidadeProduto: data civil SP, centavos exatos, cancelados ignorados e desempate pt-BR', async () => {
  const mod = await importModuleForUnitTest();
  const ref = new Date('2026-12-17T01:00:00Z'); // 2026-12-16 22:00 SP
  const produtos = [
    { id: 'p1', codigo: 'A01', descricao: 'Vergalhão Beta', custo_medio: 0.05, estoque_atual: 10 },
    { id: 'p2', codigo: 'A02', descricao: 'Vergalhão Alfa', custo_medio: 0.05, estoque_atual: 10 },
  ];
  const pedidos = [
    {
      id: 'ped1',
      empresa_id: 'CPA',
      status: 'Faturado',
      data_pedido: '2026-12-17T01:00:00Z', // 2026-12-16 SP -> dentro
      itens_revenda: [
        { produto_id: 'p1', quantidade: 1, valor_item: 0.1, custo_unitario: 0.05 },
        { produto_id: 'p2', quantidade: 1, valor_item: 0.3, custo_unitario: 0.15 },
      ],
    },
    {
      id: 'ped2',
      empresa_id: 'CPA',
      status: 'Faturado',
      data_pedido: '2026-12-16',
      itens_revenda: [
        { produto_id: 'p1', quantidade: 1, valor_item: 0.2, custo_unitario: 0.1 }, // p1: 0.1 + 0.2 = 0.30, custo 0.15, margem 0.15
      ],
    },
    {
      id: 'ped-cancelado',
      empresa_id: 'CPA',
      status: 'Cancelado',
      data_pedido: '2026-12-16',
      itens_revenda: [{ produto_id: 'p1', quantidade: 10, valor_item: 999, custo_unitario: 1 }],
    },
    {
      id: 'ped-antigo',
      empresa_id: 'CPA',
      status: 'Faturado',
      data_pedido: '2025-12-16T01:00:00Z', // 2025-12-15 SP -> > 12 meses, fora
      itens_revenda: [{ produto_id: 'p1', quantidade: 5, valor_item: 500, custo_unitario: 10 }],
    },
  ];

  const calc = mod.computeRentabilidadeProduto({
    produtos,
    pedidos,
    periodoMeses: 12,
    ordenacao: 'margem_valor',
    empresaSelecionadaId: 'CPA',
    referenceDate: ref,
  });

  assert.equal(calc.dados.length, 2);
  assert.equal(calc.totalReceita, 0.6);
  assert.equal(calc.totalMargem, 0.3);
  assert.equal(calc.margemMediaPonderada, 50);
  // Empate de margem (0.15 vs 0.15): desempate pt-BR coloca Vergalhão Alfa antes de Vergalhão Beta
  assert.deepEqual(calc.dados.map((d) => d.descricao), ['Vergalhão Alfa', 'Vergalhão Beta']);
});

test('Chrome real: RentabilidadeProduto isola CPA -> 3Z -> grupo, bloqueia export em 500-cap e exibe 500/403', { timeout: 30000 }, async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && fs.existsSync(binary), 'Chrome existente necessário para teste montado');

  const { reactJs, reactDomJs } = loadReactBrowserBundle();
  const bundleJs = await buildBrowserTestBundle();
  const profile = await mkdtemp(path.join(os.tmpdir(), 'rentabilidade-prod-chrome-'));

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
          if (window.__state.mode === 'error') throw new Error('HTTP 500 Rentabilidade');
          if (window.__state.mode === 'cap500' && entity === 'Pedido') {
            return Array.from({ length: 500 }, (_, i) => ({
              id: 'ped-' + i,
              empresa_id: 'CPA',
              status: 'Faturado',
              data_pedido: '2026-12-16',
              itens_revenda: [{ produto_id: 'p1', descricao: 'Produto Cap', quantidade: 1, valor_item: 100, custo_unitario: 50 }]
            }));
          }
          if (entity === 'Produto') {
            return [
              { id: 'p-cpa', codigo: 'C1', descricao: 'Item CPA' },
              { id: 'p-3z', codigo: 'Z1', descricao: 'Item 3Z' }
            ];
          }
          const allPedidos = [
            { id: 'ped-cpa', empresa_id: 'CPA', status: 'Faturado', data_pedido: '2026-12-16', itens_revenda: [{ produto_id: 'p-cpa', descricao: 'Item CPA', quantidade: 1, valor_item: 100, custo_unitario: 40 }] },
            { id: 'ped-3z', empresa_id: '3Z', status: 'Faturado', data_pedido: '2026-12-16', itens_revenda: [{ produto_id: 'p-3z', descricao: 'Item 3Z', quantidade: 1, valor_item: 200, custo_unitario: 80 }] }
          ];
          if (window.__state.contexto === 'grupo') return allPedidos;
          return allPedidos.filter((p) => p.empresa_id === emp);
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
          let root = window.__mountRentabilidadeProduto(rootEl);
          await wait(() => !document.querySelector('.animate-spin') && rootEl.innerText.includes('Item CPA'), 'CPA');
          results.cpa = rootEl.innerText;

          window.__state.empresaId = '3Z';
          root.unmount();
          root = window.__mountRentabilidadeProduto(rootEl);
          await wait(() => !document.querySelector('.animate-spin') && rootEl.innerText.includes('Item 3Z'), '3Z');
          results.emp3z = rootEl.innerText;

          window.__state.contexto = 'grupo';
          root.unmount();
          root = window.__mountRentabilidadeProduto(rootEl);
          await wait(() => rootEl.innerText.includes('Item CPA') && rootEl.innerText.includes('Item 3Z'), 'grupo');
          results.grupo = rootEl.innerText;

          window.__state.contexto = 'empresa';
          window.__state.empresaId = 'CPA';
          window.__state.mode = 'cap500';
          root.unmount();
          root = window.__mountRentabilidadeProduto(rootEl);
          await wait(() => rootEl.innerText.includes('Amostra limitada aos primeiros 500'), 'cap500');
          results.cap500 = rootEl.innerText;
          const exportBtn = rootEl.querySelector('[data-export-menu="1"]');
          results.cap500ExportDisabled = Boolean(exportBtn && exportBtn.disabled);

          window.__state.mode = 'error';
          root.unmount();
          root = window.__mountRentabilidadeProduto(rootEl);
          await wait(() => rootEl.innerText.includes('HTTP 500 Rentabilidade'), 'error');
          results.errorText = rootEl.innerText;

          window.__state.mode = 'normal';
          window.__state.canView = false;
          root.unmount();
          root = window.__mountRentabilidadeProduto(rootEl);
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
  const timer = setTimeout(() => finish({ error: 'RENTABILIDADE_PRODUTO_CHROME_TIMEOUT' }), 25000);

  try {
    const res = await report;
    assert.equal(res.error, undefined, JSON.stringify(res));
    assert.ok(res.cpa.includes('Item CPA') && !res.cpa.includes('Item 3Z'), 'CPA deve isolar apenas Item CPA');
    assert.ok(res.emp3z.includes('Item 3Z') && !res.emp3z.includes('Item CPA'), '3Z deve isolar apenas Item 3Z');
    assert.ok(res.grupo.includes('Item CPA') && res.grupo.includes('Item 3Z'), 'Grupo deve consolidar CPA e 3Z');
    assert.ok(res.cap500.includes('Amostra limitada aos primeiros 500'));
    assert.equal(res.cap500ExportDisabled, true, 'ExportMenu deve ficar desabilitado em amostra parcial');
    assert.ok(!res.errorText.includes('Receita Total'), 'Erro 500 não pode renderizar KPIs zerados');
    assert.ok(!res.denied.includes('Receita Total'), '403 não pode renderizar KPIs zerados');
    assert.ok(res.calls.some((c) => c.entity === 'Pedido' && c.emp === 'CPA' && c.limit === 9999 && c.userId === 'usr-1'));
    assert.ok(res.calls.some((c) => c.entity === 'Pedido' && c.emp === '3Z' && c.limit === 9999 && c.userId === 'usr-1'));
  } finally {
    clearTimeout(timer);
    child.kill('SIGKILL');
    server.close();
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }).catch(() => {});
  }
});
