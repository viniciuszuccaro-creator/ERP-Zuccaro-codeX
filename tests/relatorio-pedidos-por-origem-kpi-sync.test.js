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
const COMPONENT_PATH = path.join(ROOT, 'src/components/relatorios/RelatorioPedidosPorOrigem.jsx');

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
    name: 'pedidos-origem-unit-stubs',
    setup(pluginBuild) {
      pluginBuild.onResolve({ filter: /^@\/|^react$|^react\/jsx-runtime$|^lucide-react$|^@tanstack\/react-query$/ }, (args) => ({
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
            export const Button = noop, Input = noop, Label = noop, Badge = noop, Alert = noop, AlertDescription = noop;
            export const Tabs = noop, TabsContent = noop, TabsList = noop, TabsTrigger = noop;
            export const Table = noop, TableBody = noop, TableCell = noop, TableHead = noop, TableHeader = noop, TableRow = noop;
            export const BadgeOrigemPedido = noop, DashboardCanaisOrigem = noop, PedidoFormCompleto = noop;
            export const FileText = noop, Download = noop, Eye = noop, TrendingUp = noop, BarChart3 = noop, AlertTriangle = noop;
            export const useQuery = () => ({ data: [], isLoading: false, isError: false });
            export const useContextoVisual = () => ({});
            export default useContextoVisual;
            export const usePermissions = () => ({ hasPermission: () => true });
            export const useUser = () => ({ user: { id: 'u1' } });
            export const useWindow = () => ({ openWindow: noop });
          `,
          loader: 'js'
        };
      });
    }
  };
}

async function importModuleForUnitTest() {
  const tempFile = path.join(os.tmpdir(), `pedidos-origem-unit-${Date.now()}-${Math.random().toString(16).slice(2)}.mjs`);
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
    import RelatorioPedidosPorOrigem from ${JSON.stringify(COMPONENT_PATH)};
    window.__mountRelatorioPedidosPorOrigem = (el) => {
      const root = ReactDOM.createRoot(el);
      root.render(React.createElement(RelatorioPedidosPorOrigem));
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
        name: 'pedidos-origem-browser-stubs',
        setup(pluginBuild) {
          pluginBuild.onResolve({ filter: /^react$|^react\/jsx-runtime$|^react-dom\/client$|^@tanstack\/react-query$|^lucide-react$|^@\/api\/|^@\/components\/|^@\/lib\// }, (args) => ({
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
                  export const FileText = icon('FileText');
                  export const Download = icon('Download');
                  export const Eye = icon('Eye');
                  export const TrendingUp = icon('TrendingUp');
                  export const BarChart3 = icon('BarChart3');
                  export const AlertTriangle = icon('AlertTriangle');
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
            if (args.path === '@/components/lib/useWindow') {
              return { contents: `export const useWindow = () => ({ openWindow: () => {} });`, loader: 'js' };
            }
            if (args.path === '@/components/comercial/BadgeOrigemPedido' || args.path === '@/components/cadastros/DashboardCanaisOrigem' || args.path === '@/components/comercial/PedidoFormCompleto') {
              return {
                contents: `import React from 'react'; export default function Stub({ origemPedido }) { return React.createElement('span', null, origemPedido || ''); }`,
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
                  export const Input = (props) => React.createElement('input', props);
                  export const Label = mk('label', 'label');
                  export const Badge = mk('span', 'badge');
                  export const Alert = mk('div', 'alert');
                  export const AlertDescription = mk('div', 'alert-desc');
                  export const Tabs = mk('div', 'tabs');
                  export const TabsList = mk('div', 'tabs-list');
                  export const TabsTrigger = mk('button', 'tab-trigger');
                  export const TabsContent = mk('div', 'tab-content');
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

test('RelatorioPedidosPorOrigem: data civil SP, centavos exatos, desempate pt-BR e CSV RFC 4180', async () => {
  const mod = await importModuleForUnitTest();
  const pedidos = [
    { id: '1', origem_pedido: 'Site; A', data_pedido: '2026-12-17T01:00:00Z', status: 'Aprovado', valor_total: 0.1 }, // 16/12 SP
    { id: '2', origem_pedido: 'Chat "B"', data_pedido: '2026-12-16', status: 'Pendente', valor_total: 0.2 }, // 16/12 SP
    { id: '3', origem_pedido: 'Site; A', data_pedido: '2026-12-16T12:00:00Z', status: 'Faturado', valor_total: 0.2 }, // 16/12 SP -> Site; A = 0.30
    { id: '4', origem_pedido: 'Fora', data_pedido: '2026-12-17T12:00:00Z', status: 'Aprovado', valor_total: 999 }, // 17/12 SP -> fora
  ];

  const calc = mod.computeRelatorioPedidosPorOrigem(pedidos, {
    dataInicio: '2026-12-01',
    dataFim: '2026-12-16'
  });

  assert.equal(calc.pedidosFiltrados.length, 3);
  assert.deepEqual(calc.origens, ['Site; A', 'Chat "B"']);
  assert.equal(calc.pedidosPorOrigem['Site; A'].valorTotal, 0.3);
  assert.equal(calc.pedidosPorOrigem['Site; A'].aprovados, 2);
  assert.equal(calc.pedidosPorOrigem['Chat "B"'].valorTotal, 0.2);

  const csv = mod.buildPedidosOrigemCsv({ ...calc, groupId: 'GRP1', empresaSelecionadaId: 'CPA' });
  assert.ok(csv.includes('"Site; A";2;R$ 0.30;2;100.0%;GRP1;GRP1;CPA'));
  assert.ok(csv.includes('"Chat ""B""";1;R$ 0.20;0;0.0%;GRP1;GRP1;CPA'));
});

test('Chrome real: RelatorioPedidosPorOrigem isola CPA -> 3Z -> grupo, trava 500-cap e exibe 500/403', { timeout: 30000 }, async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && fs.existsSync(binary), 'Chrome existente necessário para teste montado');

  const { reactJs, reactDomJs } = loadReactBrowserBundle();
  const bundleJs = await buildBrowserTestBundle();
  const profile = await mkdtemp(path.join(os.tmpdir(), 'pedidos-origem-chrome-'));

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
      window.__mockPermissions = () => ({ hasPermission: () => window.__state.canView });
      window.__mockContextoVisual = () => ({
        contexto: window.__state.contexto,
        empresaAtual: window.__state.empresaId ? { id: window.__state.empresaId, group_id: window.__state.groupId } : null,
        grupoAtual: { id: window.__state.groupId },
        filterInContext: async (entity, filters, sort, limit) => {
          const emp = window.__state.empresaId;
          window.__state.calls.push({ entity, emp, contexto: window.__state.contexto, limit, userId: window.__state.userId });
          if (window.__state.mode === 'error') throw new Error('HTTP 500 Origem');
          if (entity === 'Cliente') return [];
          if (window.__state.mode === 'cap500') {
            return Array.from({ length: 500 }, (_, i) => ({
              id: 'p-' + i, empresa_id: 'CPA', origem_pedido: 'ERP', status: 'Aprovado', valor_total: 10, data_pedido: '2026-12-16'
            }));
          }
          const all = [
            { id: 'cpa-1', empresa_id: 'CPA', origem_pedido: 'Origem CPA', status: 'Aprovado', valor_total: 100, data_pedido: '2026-12-16' },
            { id: '3z-1', empresa_id: '3Z', origem_pedido: 'Origem 3Z', status: 'Faturado', valor_total: 200, data_pedido: '2026-12-16' }
          ];
          if (window.__state.contexto === 'grupo') return all;
          return all.filter((p) => p.empresa_id === emp);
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
          let root = window.__mountRelatorioPedidosPorOrigem(rootEl);
          await wait(() => !document.querySelector('.animate-spin') && rootEl.innerText.includes('Origem CPA'), 'CPA');
          results.cpa = rootEl.innerText;

          window.__state.empresaId = '3Z';
          root.unmount();
          root = window.__mountRelatorioPedidosPorOrigem(rootEl);
          await wait(() => !document.querySelector('.animate-spin') && rootEl.innerText.includes('Origem 3Z'), '3Z');
          results.emp3z = rootEl.innerText;

          window.__state.contexto = 'grupo';
          root.unmount();
          root = window.__mountRelatorioPedidosPorOrigem(rootEl);
          await wait(() => rootEl.innerText.includes('Origem CPA') && rootEl.innerText.includes('Origem 3Z'), 'grupo');
          results.grupo = rootEl.innerText;

          window.__state.contexto = 'empresa';
          window.__state.empresaId = 'CPA';
          window.__state.mode = 'cap500';
          root.unmount();
          root = window.__mountRelatorioPedidosPorOrigem(rootEl);
          await wait(() => rootEl.innerText.includes('Amostra limitada aos primeiros 500'), 'cap500');
          results.cap500 = rootEl.innerText;
          const exportBtn = rootEl.querySelector('[data-action="RelatorioPedidosPorOrigem.exportarCSV"]');
          results.cap500ExportDisabled = Boolean(exportBtn && exportBtn.disabled);

          window.__state.mode = 'error';
          root.unmount();
          root = window.__mountRelatorioPedidosPorOrigem(rootEl);
          await wait(() => rootEl.innerText.includes('HTTP 500 Origem'), 'error');
          results.errorText = rootEl.innerText;

          window.__state.mode = 'normal';
          window.__state.canView = false;
          root.unmount();
          root = window.__mountRelatorioPedidosPorOrigem(rootEl);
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
  const timer = setTimeout(() => finish({ error: 'PEDIDOS_ORIGEM_CHROME_TIMEOUT' }), 25000);

  try {
    const res = await report;
    assert.equal(res.error, undefined, JSON.stringify(res));
    assert.ok(res.cpa.includes('Origem CPA') && !res.cpa.includes('Origem 3Z'), 'CPA deve isolar apenas Origem CPA');
    assert.ok(res.emp3z.includes('Origem 3Z') && !res.emp3z.includes('Origem CPA'), '3Z deve isolar apenas Origem 3Z');
    assert.ok(res.grupo.includes('Origem CPA') && res.grupo.includes('Origem 3Z'), 'Grupo deve consolidar CPA e 3Z');
    assert.ok(res.cap500.includes('Amostra limitada aos primeiros 500'));
    assert.equal(res.cap500ExportDisabled, true, 'Exportar CSV deve ficar bloqueado em amostra parcial');
    assert.ok(!res.errorText.includes('Resumo por Origem'), 'Erro 500 não pode renderizar resumo zerado');
    assert.ok(!res.denied.includes('Resumo por Origem'), '403 não pode renderizar resumo zerado');
    assert.ok(res.calls.some((c) => c.entity === 'Pedido' && c.emp === 'CPA' && c.limit === 9999 && c.userId === 'usr-1'));
    assert.ok(res.calls.some((c) => c.entity === 'Pedido' && c.emp === '3Z' && c.limit === 9999 && c.userId === 'usr-1'));
  } finally {
    clearTimeout(timer);
    child.kill('SIGKILL');
    server.close();
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }).catch(() => {});
  }
});
