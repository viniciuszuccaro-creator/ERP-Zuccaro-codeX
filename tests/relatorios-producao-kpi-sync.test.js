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
const COMPONENT_PATH = path.join(ROOT, 'src/components/producao/RelatoriosProducao.jsx');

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
    name: 'producao-unit-stubs',
    setup(pluginBuild) {
      pluginBuild.onResolve({ filter: /^@\/|^react$|^react\/jsx-runtime$|^lucide-react$|^recharts$/ }, (args) => ({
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
            export const Input = noop, Label = noop, Badge = noop, Alert = noop, AlertDescription = noop, Button = noop;
            export const Tabs = noop, TabsContent = noop, TabsList = noop, TabsTrigger = noop;
            export const Table = noop, TableBody = noop, TableCell = noop, TableHead = noop, TableHeader = noop, TableRow = noop;
            export const BarChart = noop, Bar = noop, LineChart = noop, Line = noop, PieChart = noop, Pie = noop, Cell = noop;
            export const XAxis = noop, YAxis = noop, CartesianGrid = noop, Tooltip = noop, Legend = noop, ResponsiveContainer = noop;
            export const Factory = noop, Clock = noop, TrendingUp = noop, DollarSign = noop, AlertTriangle = noop, Download = noop, Printer = noop;
            export const useToast = () => ({ toast: () => {} });
            export const useContextoVisual = () => ({});
            export const useUser = () => ({ user: { id: 'u1' } });
            export const usePermissions = () => ({ hasPermission: () => true });
            export default usePermissions;
          `,
          loader: 'js'
        };
      });
    }
  };
}

async function importModuleForUnitTest() {
  const tempFile = path.join(os.tmpdir(), `relatorios-producao-unit-${Date.now()}-${Math.random().toString(16).slice(2)}.mjs`);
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
    import RelatoriosProducao from ${JSON.stringify(COMPONENT_PATH)};
    window.__mountRelatoriosProducao = (el, ops) => {
      const root = ReactDOM.createRoot(el);
      root.render(React.createElement(RelatoriosProducao, { ops }));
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
          pluginBuild.onResolve({ filter: /^react$|^react\/jsx-runtime$|^react-dom\/client$|^lucide-react$|^recharts$|^@\/api\/|^@\/components\/|^@\/lib\// }, (args) => ({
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
            if (args.path === '@/api/base44Client') {
              return {
                contents: `export const base44 = { entities: { AuditLog: { create: async () => ({}) } } };`,
                loader: 'js'
              };
            }
            if (args.path === 'lucide-react') {
              return {
                contents: `
                  import React from 'react';
                  const icon = (name) => (props) => React.createElement('span', { ...props, 'data-icon': name });
                  export const Factory = icon('Factory');
                  export const Clock = icon('Clock');
                  export const TrendingUp = icon('TrendingUp');
                  export const DollarSign = icon('DollarSign');
                  export const AlertTriangle = icon('AlertTriangle');
                  export const Download = icon('Download');
                  export const Printer = icon('Printer');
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
                  export const PieChart = box('PieChart');
                  export const Pie = box('Pie');
                  export const Cell = box('Cell');
                  export const XAxis = box('XAxis');
                  export const YAxis = box('YAxis');
                  export const CartesianGrid = box('CartesianGrid');
                  export const Tooltip = box('Tooltip');
                  export const Legend = box('Legend');
                `,
                loader: 'js'
              };
            }
            if (args.path === '@/components/lib/useContextoVisual') {
              return { contents: `export const useContextoVisual = () => window.__mockContextoVisual();`, loader: 'js' };
            }
            if (args.path === '@/components/lib/usePermissions') {
              return { contents: `export default () => window.__mockPermissions();`, loader: 'js' };
            }
            if (args.path === '@/components/lib/UserContext') {
              return { contents: `export const useUser = () => window.__mockUser();`, loader: 'js' };
            }
            if (args.path === '@/components/ui/use-toast') {
              return { contents: `export const useToast = () => ({ toast: () => {} });`, loader: 'js' };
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
                  export const Input = (props) => React.createElement('input', props);
                  export const Label = mk('label', 'label');
                  export const Button = mk('button', 'btn');
                  export const Badge = mk('span', 'badge');
                  export const Alert = mk('div', 'alert');
                  export const AlertDescription = mk('div', 'alert-desc');
                  export const Tabs = mk('div', 'tabs');
                  export const TabsList = mk('div', 'tabs-list');
                  export const TabsTrigger = mk('button', 'tabs-trigger');
                  export const TabsContent = mk('div', 'tabs-content');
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

test('RelatoriosProducao: cartão, gráfico e CSV coincidem no mesmo mês civil America/Sao_Paulo', async () => {
  const mod = await importModuleForUnitTest();
  const ops = [
    // 2026-12-01T01:00:00Z = 2026-11-30 22:00 SP -> novembro, fora de dezembro!
    { id: 'op-nov', numero_op: 'OP-NOV', group_id: 'GRP1', empresa_id: 'CPA', status: 'Finalizada', tipo_producao: 'corte', data_emissao: '2026-12-01T01:00:00Z', peso_teorico_total_kg: 100, peso_real_total_kg: 98 },
    // 2026-12-31T23:30:00Z = 2026-12-31 20:30 SP -> dezembro!
    { id: 'op-dez1', numero_op: 'OP-DEZ1', group_id: 'GRP1', empresa_id: 'CPA', status: 'Finalizada', tipo_producao: 'corte', data_emissao: '2026-12-31T23:30:00Z', peso_teorico_total_kg: 200, peso_real_total_kg: 195, apontamentos: [{ operador: 'Ana', peso_produzido_kg: 195, tempo_minutos: 60 }] },
    // Data civil sem hora -> preservada em dezembro!
    { id: 'op-dez2', numero_op: 'OP-DEZ2', group_id: 'GRP1', empresa_id: 'CPA', status: 'Em Produção', tipo_producao: 'dobra', data_emissao: '2026-12-16', peso_teorico_total_kg: 300, peso_real_total_kg: 290, apontamentos: [{ operador: 'Ana', peso_produzido_kg: 290, tempo_minutos: 90 }] },
    // Sem data -> excluída quando filtro de mês está ativo
    { id: 'op-sem', numero_op: 'OP-SEM', group_id: 'GRP1', empresa_id: 'CPA', status: 'Finalizada', tipo_producao: 'corte' },
    // Outra empresa -> excluída
    { id: 'op-3z', numero_op: 'OP-3Z', group_id: 'GRP1', empresa_id: '3Z', status: 'Finalizada', tipo_producao: 'corte', data_emissao: '2026-12-16' }
  ];

  const calc = mod.computeRelatoriosProducao(ops, {
    groupId: 'GRP1',
    empresaId: 'CPA',
    periodoInicio: '2026-12-01',
    periodoFim: '2026-12-31'
  });

  // Cartão: totalOPs = 2
  assert.equal(calc.totalOPs, 2);
  assert.equal(calc.opsFinalizadas, 1);
  // Gráfico: soma das quantidades por status e por tipo = 2
  assert.equal(calc.dadosStatus.reduce((s, r) => s + r.quantidade, 0), 2);
  assert.equal(calc.dadosTipo.reduce((s, r) => s + r.quantidade, 0), 2);
  // Operador Ana atuou em 2 OPs distintas
  assert.equal(calc.dadosOperadores[0].operador, 'Ana');
  assert.equal(calc.dadosOperadores[0].ops, 2);

  // CSV: cabeçalho + 2 linhas = 3 linhas, com datas civis 2026-12-31 e 2026-12-16
  const csv = mod.buildProducaoCsv(calc.opsFiltradas, { groupId: 'GRP1', empresaId: 'CPA' });
  const lines = csv.split('\n');
  assert.equal(lines.length, 3);
  assert.ok(lines[1].includes('"OP-DEZ1"'));
  assert.ok(lines[1].includes('"2026-12-31"'));
  assert.ok(lines[2].includes('"OP-DEZ2"'));
  assert.ok(lines[2].includes('"2026-12-16"'));
});

test('Chrome real: RelatoriosProducao isola CPA -> 3Z -> CPA, alerta amostra 500 e bloqueia 403', { timeout: 30000 }, async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && fs.existsSync(binary), 'Chrome existente necessário para teste montado');

  const { reactJs, reactDomJs } = loadReactBrowserBundle();
  const bundleJs = await buildBrowserTestBundle();
  const profile = await mkdtemp(path.join(os.tmpdir(), 'producao-chrome-'));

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
      window.__state = { empresaId: 'CPA', groupId: 'GRP1', canView: true };
      window.__mockUser = () => ({ user: { id: 'usr-1', email: 'op@zuccaro.test' } });
      window.__mockPermissions = () => ({ hasPermission: () => window.__state.canView });
      window.__mockContextoVisual = () => ({
        contexto: 'empresa',
        empresaAtual: { id: window.__state.empresaId, group_id: window.__state.groupId },
        grupoAtual: { id: window.__state.groupId }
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
        const ops = [
          { id: 'cpa-1', group_id: 'GRP1', empresa_id: 'CPA', status: 'Finalizada', data_emissao: '2026-12-16' },
          { id: 'cpa-2', group_id: 'GRP1', empresa_id: 'CPA', status: 'Em Produção', data_emissao: '2026-12-16' },
          { id: '3z-1', group_id: 'GRP1', empresa_id: '3Z', status: 'Finalizada', data_emissao: '2026-12-16' }
        ];
        const results = {};
        try {
          let root = window.__mountRelatoriosProducao(rootEl, ops);
          await wait(() => rootEl.innerText.includes('Total OPs'), 'CPA');
          results.cpa = rootEl.innerText;

          window.__state.empresaId = '3Z';
          root.unmount();
          root = window.__mountRelatoriosProducao(rootEl, ops);
          await wait(() => rootEl.innerText.includes('100.0%'), '3Z');
          results.emp3z = rootEl.innerText;

          const ops500 = Array.from({ length: 500 }, (_, i) => ({
            id: 'op-' + i, group_id: 'GRP1', empresa_id: 'CPA', status: 'Finalizada', data_emissao: '2026-12-16'
          }));
          window.__state.empresaId = 'CPA';
          root.unmount();
          root = window.__mountRelatoriosProducao(rootEl, ops500);
          await wait(() => rootEl.innerText.includes('Amostra limitada às primeiras 500'), 'cap500');
          results.cap500 = rootEl.innerText;

          window.__state.canView = false;
          root.unmount();
          root = window.__mountRelatoriosProducao(rootEl, ops);
          await wait(() => rootEl.innerText.includes('não possui permissão'), 'denied');
          results.denied = rootEl.innerText;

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
  const timer = setTimeout(() => finish({ error: 'PRODUCAO_CHROME_TIMEOUT' }), 25000);

  try {
    const res = await report;
    assert.equal(res.error, undefined, JSON.stringify(res));
    assert.ok(res.cpa.includes('50.0%'), 'CPA deve ter 1/2 = 50.0%');
    assert.ok(res.emp3z.includes('100.0%'), '3Z deve ter 1/1 = 100.0%');
    assert.ok(res.cap500.includes('Amostra limitada às primeiras 500 ordens de produção'));
    assert.ok(res.denied.includes('não possui permissão'));
  } finally {
    clearTimeout(timer);
    child.kill('SIGKILL');
    server.close();
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }).catch(() => {});
  }
});
