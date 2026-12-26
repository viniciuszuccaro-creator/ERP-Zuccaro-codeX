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
const COMPONENT_PATH = path.join(ROOT, 'src/components/chatbot/RelatoriosAtendimento.jsx');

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
    name: 'atendimento-unit-stubs',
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
            export const Card = noop, CardContent = noop, CardHeader = noop, CardTitle = noop;
            export const Button = noop, Badge = noop, Alert = noop, AlertDescription = noop;
            export const BarChart = noop, Bar = noop, PieChart = noop, Pie = noop, Cell = noop;
            export const XAxis = noop, YAxis = noop, CartesianGrid = noop, Tooltip = noop, Legend = noop;
            export const ResponsiveContainer = noop, AreaChart = noop, Area = noop;
            export const FileText = noop, Download = noop, TrendingUp = noop, Users = noop;
            export const Clock = noop, MessageCircle = noop, ThumbsUp = noop, Bot = noop, AlertTriangle = noop;
            export const useQuery = () => ({ data: [], isLoading: false, isError: false });
            export const useContextoVisual = () => ({});
            export const usePermissions = () => ({ hasPermission: () => true });
            export default usePermissions;
            export const useUser = () => ({ user: { id: 'u1' } });
          `,
          loader: 'js'
        };
      });
    }
  };
}

async function importModuleForUnitTest() {
  const tempFile = path.join(os.tmpdir(), `relatorios-atendimento-unit-${Date.now()}-${Math.random().toString(16).slice(2)}.mjs`);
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
    import RelatoriosAtendimento from ${JSON.stringify(COMPONENT_PATH)};
    window.__mountRelatoriosAtendimento = (el) => {
      const root = ReactDOM.createRoot(el);
      root.render(React.createElement(RelatoriosAtendimento));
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
        name: 'atendimento-browser-stubs',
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
                  export const FileText = icon('FileText');
                  export const Download = icon('Download');
                  export const TrendingUp = icon('TrendingUp');
                  export const Users = icon('Users');
                  export const Clock = icon('Clock');
                  export const MessageCircle = icon('MessageCircle');
                  export const ThumbsUp = icon('ThumbsUp');
                  export const Bot = icon('Bot');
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
                  export const AreaChart = box('AreaChart');
                  export const Area = box('Area');
                  export const BarChart = box('BarChart');
                  export const Bar = box('Bar');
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
              return {
                contents: `export const useContextoVisual = () => window.__mockContextoVisual();`,
                loader: 'js'
              };
            }
            if (args.path === '@/components/lib/usePermissions') {
              return {
                contents: `export default () => window.__mockPermissions();`,
                loader: 'js'
              };
            }
            if (args.path === '@/components/lib/UserContext') {
              return {
                contents: `export const useUser = () => window.__mockUser();`,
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
                  export const Badge = mk('span', 'badge');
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

test('RelatoriosAtendimento: janela civil SP na virada UTC, ordenação cronológica e escape CSV RFC 4180', async () => {
  const mod = await importModuleForUnitTest();
  // 2026-12-17T01:00:00Z é 2026-12-16 22:00 em America/Sao_Paulo -> janela 7 dias: 2026-12-10 .. 2026-12-16
  const ref = new Date('2026-12-17T01:00:00Z');
  const conversas = [
    { id: 'c1', data_inicio: '2026-12-17T01:30:00Z', status: 'Resolvida', tipo_atendimento: 'Bot', canal: 'WhatsApp, VIP', tempo_primeira_resposta_minutos: 2, score_satisfacao: 5 },
    { id: 'c2', data_inicio: '2026-12-10', status: 'Aberta', tipo_atendimento: 'Humano', canal: 'E-mail "Suporte"', tempo_primeira_resposta_minutos: 4, score_satisfacao: 4 },
    { id: 'c3', data_inicio: '2026-12-09T23:59:59Z', status: 'Resolvida', tipo_atendimento: 'Bot', canal: 'Site' },
    { id: 'c4', status: 'Resolvida', tipo_atendimento: 'Bot', canal: 'Site' }
  ];

  const metricas = mod.computeRelatoriosAtendimento(conversas, '7dias', ref);
  assert.equal(metricas.periodoInicioCivil, '2026-12-10');
  assert.equal(metricas.periodoFimCivil, '2026-12-16');
  assert.equal(metricas.total, 2);
  assert.equal(metricas.resolvidas, 1);
  assert.equal(metricas.resolvidasBot, 1);
  assert.equal(metricas.tempoMedioResposta, 3);
  assert.equal(metricas.csatMedio, 4.5);
  assert.deepEqual(metricas.porDia.map((d) => d.dia), ['10/12/2026', '16/12/2026']);
  assert.deepEqual(metricas.porCanal.map((c) => c.canal), ['E-mail "Suporte"', 'WhatsApp, VIP']);

  const csv = mod.buildAtendimentoCsv(metricas);
  assert.ok(csv.includes('"WhatsApp, VIP",1'));
  assert.ok(csv.includes('"E-mail ""Suporte""",1'));
});

test('Chrome real: RelatoriosAtendimento isola troca CPA -> 3Z -> CPA, trava amostra 500 e exibe estados 500/403', { timeout: 30000 }, async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && fs.existsSync(binary), 'Chrome existente necessário para teste montado');

  const { reactJs, reactDomJs } = loadReactBrowserBundle();
  const bundleJs = await buildBrowserTestBundle();
  const profile = await mkdtemp(path.join(os.tmpdir(), 'atendimento-chrome-'));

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
        empresaAtual: window.__state.empresaId ? { id: window.__state.empresaId, group_id: window.__state.groupId } : null,
        grupoAtual: { id: window.__state.groupId },
        createInContext: async () => ({}),
        filterInContext: async (entity, filters, sort, limit) => {
          const emp = window.__state.empresaId;
          window.__state.calls.push({ entity, emp, limit, userId: window.__state.userId });
          if (window.__state.mode === 'error') throw new Error('HTTP 500 Atendimento');
          if (window.__state.mode === 'cap500') {
            return Array.from({ length: 500 }, (_, idx) => ({
              id: 'cap-' + idx,
              data_inicio: '2026-12-16T12:00:00Z',
              status: 'Resolvida',
              tipo_atendimento: 'Bot',
              canal: 'WhatsApp'
            }));
          }
          if (emp === 'CPA') {
            return [
              { id: 'cpa-1', data_inicio: '2026-12-16T12:00:00Z', status: 'Resolvida', tipo_atendimento: 'Bot', canal: 'WhatsApp' },
              { id: 'cpa-2', data_inicio: '2026-12-15T12:00:00Z', status: 'Aberta', tipo_atendimento: 'Humano', canal: 'WhatsApp' }
            ];
          }
          return [
            { id: '3z-1', data_inicio: '2026-12-16T12:00:00Z', status: 'Resolvida', tipo_atendimento: 'Humano', canal: 'Site' }
          ];
        }
      });
    </script>
    <script>${bundleJs}</script>
    <script>
      (async () => {
        const wait = async (pred, label) => {
          for (let i = 0; i < 100; i++) {
            if (pred()) return;
            await new Promise((r) => setTimeout(r, 30));
          }
          throw new Error('Timeout waiting for: ' + label);
        };
        const rootEl = document.getElementById('root');
        let root = window.__mountRelatoriosAtendimento(rootEl);
        const results = {};
        try {
          await wait(() => !document.querySelector('.animate-spin') && rootEl.innerText.includes('Relatórios de Atendimento'), 'CPA');
          results.cpa = rootEl.innerText;

          window.__state.empresaId = '3Z';
          root.unmount();
          root = window.__mountRelatoriosAtendimento(rootEl);
          await wait(() => window.__state.calls.some((c) => c.emp === '3Z') && !document.querySelector('.animate-spin'), '3Z');
          results.emp3z = rootEl.innerText;

          window.__state.empresaId = 'CPA';
          window.__state.mode = 'cap500';
          root.unmount();
          root = window.__mountRelatoriosAtendimento(rootEl);
          await wait(() => rootEl.innerText.includes('Amostra limitada aos primeiros 500'), 'cap500');
          results.cap500 = rootEl.innerText;

          window.__state.mode = 'error';
          root.unmount();
          root = window.__mountRelatoriosAtendimento(rootEl);
          await wait(() => rootEl.innerText.includes('HTTP 500 Atendimento'), 'error');
          results.errorText = rootEl.innerText;

          window.__state.mode = 'normal';
          window.__state.canView = false;
          root.unmount();
          root = window.__mountRelatoriosAtendimento(rootEl);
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
  const timer = setTimeout(() => finish({ error: 'ATENDIMENTO_CHROME_TIMEOUT' }), 25000);

  try {
    const res = await report;
    assert.equal(res.error, undefined, JSON.stringify(res));
    assert.ok(res.cpa.includes('2'), 'CPA deve mostrar 2 conversas');
    assert.ok(res.emp3z.includes('1'), '3Z deve mostrar 1 conversa');
    assert.ok(res.cap500.includes('Amostra limitada aos primeiros 500'), 'Deve alertar amostra truncada em 500');
    assert.ok(res.errorText.includes('HTTP 500 Atendimento'), 'Erro 500 deve aparecer');
    assert.ok(!res.errorText.includes('Nenhum dado disponível'), 'Erro 500 não pode mascarar como vazio');
    assert.ok(res.calls.some((c) => c.emp === 'CPA' && c.limit === 9999 && c.userId === 'usr-1'));
    assert.ok(res.calls.some((c) => c.emp === '3Z' && c.limit === 9999 && c.userId === 'usr-1'));
    assert.ok(!res.denied.includes('Nenhum dado disponível'), 'Acesso negado não pode mascarar como vazio');
  } finally {
    clearTimeout(timer);
    child.kill('SIGKILL');
    server.close();
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }).catch(() => {});
  }
});
