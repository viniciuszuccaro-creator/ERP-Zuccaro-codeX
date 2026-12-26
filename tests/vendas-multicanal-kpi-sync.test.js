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
const COMPONENT_PATH = path.join(ROOT, 'src/components/financeiro/VendasMulticanal.jsx');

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
    name: 'vendas-multicanal-unit-stubs',
    setup(pluginBuild) {
      pluginBuild.onResolve({ filter: /^@\/|^react$|^react\/jsx-runtime$|^lucide-react$|^sonner$|^@tanstack\/react-query$/ }, (args) => ({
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
            export const Button = noop, Input = noop, Badge = noop, Alert = noop, AlertDescription = noop;
            export const Table = noop, TableBody = noop, TableCell = noop, TableHead = noop, TableHeader = noop, TableRow = noop;
            export const Tabs = noop, TabsContent = noop, TabsList = noop, TabsTrigger = noop;
            export const Select = noop, SelectContent = noop, SelectItem = noop, SelectTrigger = noop, SelectValue = noop;
            export const ShoppingBag = noop, Globe = noop, Store = noop, Smartphone = noop, MessageCircle = noop, TrendingUp = noop, CheckCircle2 = noop, Clock = noop, XCircle = noop, Eye = noop, Truck = noop, FileText = noop, AlertTriangle = noop;
            export const toast = { success: noop, error: noop };
            export const useQuery = () => ({ data: [], isLoading: false, isError: false });
            export const useMutation = () => ({ mutate: noop });
            export const useQueryClient = () => ({ invalidateQueries: noop });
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
  const tempFile = path.join(os.tmpdir(), `vendas-multicanal-unit-${Date.now()}-${Math.random().toString(16).slice(2)}.mjs`);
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
    import VendasMulticanal from ${JSON.stringify(COMPONENT_PATH)};
    window.__mountVendasMulticanal = (el) => {
      const root = ReactDOM.createRoot(el);
      root.render(React.createElement(VendasMulticanal));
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
        name: 'vendas-multicanal-browser-stubs',
        setup(pluginBuild) {
          pluginBuild.onResolve({ filter: /^react$|^react\/jsx-runtime$|^react-dom\/client$|^@tanstack\/react-query$|^lucide-react$|^sonner$|^@\/api\/|^@\/components\/|^@\/lib\// }, (args) => ({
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
                  export function useMutation() { return { mutate: () => {} }; }
                  export function useQueryClient() { return { invalidateQueries: () => {} }; }
                `,
                loader: 'js'
              };
            }
            if (args.path === 'lucide-react') {
              return {
                contents: `
                  import React from 'react';
                  const icon = (name) => (props) => React.createElement('span', { ...props, 'data-icon': name });
                  export const ShoppingBag = icon('ShoppingBag');
                  export const Globe = icon('Globe');
                  export const Store = icon('Store');
                  export const Smartphone = icon('Smartphone');
                  export const MessageCircle = icon('MessageCircle');
                  export const TrendingUp = icon('TrendingUp');
                  export const CheckCircle2 = icon('CheckCircle2');
                  export const Clock = icon('Clock');
                  export const XCircle = icon('XCircle');
                  export const Eye = icon('Eye');
                  export const Truck = icon('Truck');
                  export const FileText = icon('FileText');
                  export const AlertTriangle = icon('AlertTriangle');
                `,
                loader: 'js'
              };
            }
            if (args.path === 'sonner') {
              return { contents: `export const toast = { success: () => {}, error: () => {} };`, loader: 'js' };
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
                  export const Button = mk('button', 'btn');
                  export const Input = (props) => React.createElement('input', props);
                  export const Badge = mk('span', 'badge');
                  export const Alert = mk('div', 'alert');
                  export const AlertDescription = mk('div', 'alert-desc');
                  export const Table = mk('table', 'table');
                  export const TableHeader = mk('thead', 'thead');
                  export const TableBody = mk('tbody', 'tbody');
                  export const TableRow = mk('tr', 'tr');
                  export const TableHead = mk('th', 'th');
                  export const TableCell = mk('td', 'td');
                  export const Tabs = mk('div', 'tabs');
                  export const TabsList = mk('div', 'tabs-list');
                  export const TabsTrigger = mk('button', 'tab-trigger');
                  export const TabsContent = mk('div', 'tab-content');
                  export const Select = mk('div', 'select');
                  export const SelectTrigger = mk('div', 'select-trigger');
                  export const SelectValue = () => null;
                  export const SelectContent = mk('div', 'select-content');
                  export const SelectItem = mk('div', 'select-item');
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

test('VendasMulticanal: centavos exatos, cancelados ignorados, canais filtrados e desempate pt-BR', async () => {
  const mod = await importModuleForUnitTest();
  const pedidos = [
    { id: '1', origem_pedido: 'WhatsApp', status: 'Aprovado', valor_total: 0.1 },
    { id: '2', origem_pedido: 'WhatsApp', status: 'Faturado', valor_total: 0.2 },
    { id: '3', origem_pedido: 'Site', status: 'Aguardando Aprovação', valor_total: 0.3 },
    { id: '4', origem_pedido: 'Site', status: 'Cancelado', valor_total: 999 },
    { id: '5', origem_pedido: 'ERP', status: 'Faturado', valor_total: 500 },
  ];

  const calc = mod.computeVendasMulticanal({ pedidos });
  assert.equal(calc.totalPedidos, 3);
  assert.equal(calc.totalValor, 0.6);
  assert.equal(calc.pedidosPendentes, 2);
  // Empate 0.30 vs 0.30 -> pt-BR: Site antes de WhatsApp
  assert.deepEqual(Object.keys(calc.pedidosPorCanal), ['Site', 'WhatsApp']);
  assert.equal(calc.pedidosPorCanal.WhatsApp.valor, 0.3);
});

test('Chrome real: VendasMulticanal isola CPA -> 3Z -> grupo, trava 500-cap e exibe 500/403', { timeout: 30000 }, async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && fs.existsSync(binary), 'Chrome existente necessário para teste montado');

  const { reactJs, reactDomJs } = loadReactBrowserBundle();
  const bundleJs = await buildBrowserTestBundle();
  const profile = await mkdtemp(path.join(os.tmpdir(), 'vendas-multicanal-chrome-'));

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
        estaNoGrupo: false,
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
        estaNoGrupo: window.__state.estaNoGrupo,
        empresaAtual: window.__state.empresaId ? { id: window.__state.empresaId, group_id: window.__state.groupId } : null,
        grupoAtual: { id: window.__state.groupId },
        createInContext: async () => ({}),
        filtrarPorContexto: async (entity, filters, sort, limit) => {
          const emp = window.__state.empresaId;
          window.__state.calls.push({ entity, emp, estaNoGrupo: window.__state.estaNoGrupo, limit, userId: window.__state.userId });
          if (window.__state.mode === 'error') throw new Error('HTTP 500 Multicanal');
          if (entity === 'PagamentoOmnichannel') return [];
          if (window.__state.mode === 'cap500') {
            return Array.from({ length: 500 }, (_, i) => ({
              id: 'p-' + i, origem_pedido: 'Site', status: 'Aprovado', valor_total: 10
            }));
          }
          if (window.__state.estaNoGrupo) {
            return [
              { id: 'cpa-1', origem_pedido: 'Site', status: 'Aprovado', valor_total: 100 },
              { id: '3z-1', origem_pedido: 'WhatsApp', status: 'Aprovado', valor_total: 200 }
            ];
          }
          return emp === 'CPA'
            ? [{ id: 'cpa-1', origem_pedido: 'Site', status: 'Aprovado', valor_total: 100 }]
            : [{ id: '3z-1', origem_pedido: 'WhatsApp', status: 'Aprovado', valor_total: 200 }];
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
          let root = window.__mountVendasMulticanal(rootEl);
          await wait(() => !document.querySelector('.animate-spin') && rootEl.innerText.includes('100.00'), 'CPA');
          results.cpa = rootEl.innerText;

          window.__state.empresaId = '3Z';
          root.unmount();
          root = window.__mountVendasMulticanal(rootEl);
          await wait(() => !document.querySelector('.animate-spin') && rootEl.innerText.includes('200.00'), '3Z');
          results.emp3z = rootEl.innerText;

          window.__state.estaNoGrupo = true;
          root.unmount();
          root = window.__mountVendasMulticanal(rootEl);
          await wait(() => !document.querySelector('.animate-spin') && rootEl.innerText.includes('300.00'), 'grupo');
          results.grupo = rootEl.innerText;

          window.__state.estaNoGrupo = false;
          window.__state.empresaId = 'CPA';
          window.__state.mode = 'cap500';
          root.unmount();
          root = window.__mountVendasMulticanal(rootEl);
          await wait(() => rootEl.innerText.includes('Amostra limitada aos primeiros 500'), 'cap500');
          results.cap500 = rootEl.innerText;

          window.__state.mode = 'error';
          root.unmount();
          root = window.__mountVendasMulticanal(rootEl);
          await wait(() => rootEl.innerText.includes('HTTP 500 Multicanal'), 'error');
          results.errorText = rootEl.innerText;

          window.__state.mode = 'normal';
          window.__state.canView = false;
          root.unmount();
          root = window.__mountVendasMulticanal(rootEl);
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
  const timer = setTimeout(() => finish({ error: 'VENDAS_MULTICANAL_CHROME_TIMEOUT' }), 25000);

  try {
    const res = await report;
    assert.equal(res.error, undefined, JSON.stringify(res));
    assert.ok(res.cpa.includes('100.00'), 'CPA deve mostrar 100.00');
    assert.ok(res.emp3z.includes('200.00'), '3Z deve mostrar 200.00');
    assert.ok(res.grupo.includes('300.00'), 'Grupo deve consolidar 300.00');
    assert.ok(res.cap500.includes('Amostra limitada aos primeiros 500'));
    assert.ok(!res.errorText.includes('Total de Pedidos'), 'Erro 500 não pode renderizar KPIs zerados');
    assert.ok(!res.denied.includes('Total de Pedidos'), '403 não pode renderizar KPIs zerados');
    assert.ok(res.calls.some((c) => c.entity === 'Pedido' && c.emp === 'CPA' && c.limit === 9999 && c.userId === 'usr-1'));
    assert.ok(res.calls.some((c) => c.entity === 'Pedido' && c.emp === '3Z' && c.limit === 9999 && c.userId === 'usr-1'));
  } finally {
    clearTimeout(timer);
    child.kill('SIGKILL');
    server.close();
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }).catch(() => {});
  }
});
