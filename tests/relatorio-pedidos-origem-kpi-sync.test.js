import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

function resolveChromeBinary() {
  const cache = join(homedir(), ".cache", "ms-playwright");
  const installed = existsSync(cache)
    ? readdirSync(cache)
        .filter((name) => /^chromium-\d+$/.test(name))
        .flatMap((name) =>
          ["chrome-linux/chrome", "chrome-linux64/chrome"].map((file) =>
            join(cache, name, file)
          )
        )
    : [];
  return (
    process.env.CHROME_BIN ||
    (process.platform === "win32"
      ? "C:/Program Files/Google/Chrome/Application/chrome.exe"
      : [
          "/usr/local/bin/google-chrome",
          "/usr/bin/google-chrome",
          "/usr/bin/chromium",
          "/usr/bin/chromium-browser",
          ...installed,
        ].find(existsSync))
  );
}

test("Unit: constants, civil date formatting (America/Sao_Paulo), Cancelado exclusion, cents & 500-cap", async () => {
  const bundle = await build({
    stdin: {
      loader: "js",
      resolveDir: process.cwd(),
      contents: `
        export {
          ORIGEM_QUERY_LIMIT,
          ORIGEM_ENTITY_LIST_CAP,
          formatOrigemPedidoDateLocal,
          computePedidosPorOrigem,
        } from './src/components/relatorios/RelatorioPedidosPorOrigem.jsx';
        export {
          computeCanaisOrigemAnalytics,
        } from './src/components/cadastros/DashboardCanaisOrigem.jsx';
      `,
    },
    bundle: true,
    write: false,
    format: "esm",
    platform: "node",
    plugins: [
      {
        name: "stub-ui-and-hooks",
        setup(b) {
          b.onResolve({ filter: /^@\/components\/lib\/dashboardKpiPolicy$/ }, () => ({
            path: join(process.cwd(), "src/components/lib/dashboardKpiPolicy.js"),
          }));
          b.onResolve({ filter: /^@\/components\/relatorios\/RelatorioPedidosPorOrigem$/ }, () => ({
            path: join(process.cwd(), "src/components/relatorios/RelatorioPedidosPorOrigem.jsx"),
          }));
          b.onResolve({ filter: /^(react|@tanstack\/react-query|lucide-react|recharts|@\/)/ }, (args) => ({
            path: args.path,
            namespace: "stub-ns",
          }));
          b.onLoad({ filter: /.*/, namespace: "stub-ns" }, () => ({
            contents: `
              const noop = () => null;
              export default noop;
              export const jsx = noop, jsxs = noop, Fragment = noop;
              export const useState = (v) => [v, noop];
              export const useQuery = () => ({ data: [], isLoading: false, isError: false, error: null });
              export const FileText = noop, Download = noop, Eye = noop, TrendingUp = noop, BarChart3 = noop;
              export const Bolt = noop, ShoppingCart = noop, CheckCircle = noop, AlertCircle = noop, Activity = noop;
              export const BarChart = noop, Bar = noop, XAxis = noop, YAxis = noop, CartesianGrid = noop, Tooltip = noop, ResponsiveContainer = noop, PieChart = noop, Pie = noop, Cell = noop, LineChart = noop, Line = noop;
              export const base44 = {};
              export const Card = noop, CardContent = noop, CardHeader = noop, CardTitle = noop;
              export const Button = noop, Input = noop, Label = noop, Badge = noop, Progress = noop;
              export const Alert = noop, AlertDescription = noop;
              export const Tabs = noop, TabsContent = noop, TabsList = noop, TabsTrigger = noop;
              export const Table = noop, TableBody = noop, TableCell = noop, TableHead = noop, TableHeader = noop, TableRow = noop;
              export const useUser = () => ({ user: null });
              export const useWindow = () => ({ openWindow: noop });
            `,
            loader: "js",
          }));
        },
      },
    ],
  });

  const dataUrl = `data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`;
  const {
    ORIGEM_QUERY_LIMIT,
    ORIGEM_ENTITY_LIST_CAP,
    formatOrigemPedidoDateLocal,
    computePedidosPorOrigem,
    computeCanaisOrigemAnalytics,
  } = await import(dataUrl);

  assert.equal(ORIGEM_QUERY_LIMIT, 9999);
  assert.equal(ORIGEM_ENTITY_LIST_CAP, 500);

  assert.equal(formatOrigemPedidoDateLocal("2026-12-01", "date"), "01/12/2026");
  assert.equal(
    formatOrigemPedidoDateLocal("2026-12-01T00:00:00.000Z", "date"),
    "01/12/2026"
  );
  // 2026-12-01T02:00:00Z = 2026-11-30 23:00 in America/Sao_Paulo
  assert.equal(
    formatOrigemPedidoDateLocal("2026-12-01T02:00:00Z", "timestamp"),
    "30/11/2026"
  );

  const pedidos = [
    {
      id: "p1",
      origem_pedido: "WhatsApp",
      data_pedido: "2026-12-01",
      status: "Aprovado",
      valor_total: 10.1,
    },
    {
      id: "p2",
      origem_pedido: "WhatsApp",
      created_at: "2026-12-01T15:00:00Z",
      status: "Faturado",
      valor_total: 20.2,
    },
    {
      id: "p3",
      origem_pedido: "WhatsApp",
      data_pedido: "2026-12-01",
      status: "Cancelado",
      valor_total: 999.99,
    },
    {
      id: "p4",
      origem_pedido: "Site",
      created_at: "2026-12-01T02:00:00Z", // 2026-11-30 in America/Sao_Paulo
      status: "Entregue",
      valor_total: 50.0,
    },
  ];

  const decRes = computePedidosPorOrigem({
    pedidos,
    clientes: [{ id: "c1" }],
    dataInicio: "2026-12-01",
    dataFim: "2026-12-31",
    origemFiltro: "todos",
  });

  assert.equal(decRes.amostraLimitada, false);
  assert.equal(decRes.pedidosFiltrados.length, 2);
  assert.deepEqual(decRes.origens, ["WhatsApp"]);
  assert.equal(decRes.pedidosPorOrigem["WhatsApp"].total, 2);
  assert.equal(decRes.pedidosPorOrigem["WhatsApp"].aprovados, 2);
  assert.equal(decRes.pedidosPorOrigem["WhatsApp"].valorTotal, 30.3);

  const novRes = computePedidosPorOrigem({
    pedidos,
    clientes: [],
    dataInicio: "2026-11-01",
    dataFim: "2026-11-30",
    origemFiltro: "Site",
  });
  assert.equal(novRes.pedidosFiltrados.length, 1);
  assert.equal(novRes.pedidosFiltrados[0].id, "p4");

  const cappedOrders = Array.from({ length: 500 }, (_, i) => ({
    id: `cap-${i}`,
    origem_pedido: "WhatsApp",
    data_pedido: "2026-12-01",
    status: "Aprovado",
    valor_total: 1,
  }));
  const cappedRes = computePedidosPorOrigem({ pedidos: cappedOrders, clientes: [] });
  assert.equal(cappedRes.amostraLimitada, true);
  assert.equal(cappedRes.amostraLimitadaPedidos, true);
  assert.equal(cappedRes.amostraLimitadaClientes, false);

  const cappedClients = computePedidosPorOrigem({
    pedidos: [],
    clientes: Array.from({ length: 500 }, (_, i) => ({ id: `cli-${i}` })),
  });
  assert.equal(cappedClients.amostraLimitada, true);
  assert.equal(cappedClients.amostraLimitadaClientes, true);

  // Revisão #842: R$ 1.000 aprovado + R$ 2.000 cancelado no mesmo canal -> R$ 1.000 em ambas as abas e exportação
  const parametros = [
    { id: "par-wpp", nome: "WhatsApp Oficial", canal: "WhatsApp", tipo_criacao: "Integrado", cor_badge: "green", ativo: true },
  ];
  const pedidosCancelamento = [
    { id: "ok-1", origem_pedido: "WhatsApp", data_pedido: "2026-12-10", status: "Aprovado", valor_total: 1000 },
    { id: "can-1", origem_pedido: "WhatsApp", data_pedido: "2026-12-10", status: "Cancelado", valor_total: 2000 },
  ];
  const detalhe = computePedidosPorOrigem({ pedidos: pedidosCancelamento, clientes: [] });
  const analytics = computeCanaisOrigemAnalytics({
    parametros,
    pedidos: pedidosCancelamento,
    groupId: "grp-1",
    empresaSelecionadaId: "emp-1",
  });
  assert.equal(detalhe.pedidosPorOrigem["WhatsApp"].valorTotal, 1000);
  assert.equal(detalhe.pedidosPorOrigem["WhatsApp"].total, 1);
  assert.equal(analytics.totalGeralValor, 1000);
  assert.equal(analytics.totalGeralPedidos, 1);
  assert.equal(analytics.dadosExportacao[0]["Valor Total"], 1000);
  assert.equal(analytics.dadosExportacao[0]["Total Pedidos"], 1);

  const analyticsCapped = computeCanaisOrigemAnalytics({ parametros, pedidos: cappedOrders });
  assert.equal(analyticsCapped.amostraLimitada, true);
});

test(
  "Chrome real: RelatorioPedidosPorOrigem CPA -> 3Z -> CPA, 500-cap banner/CSV, erro 500 e erro 403",
  { timeout: 30000 },
  async (t) => {
    const binary = resolveChromeBinary();
    assert.ok(binary && existsSync(binary), "Chrome existente necessario");

    const stubDir = await mkdtemp(join(tmpdir(), "erp-origem-stubs-"));
    const stubUseContexto = join(stubDir, "useContextoVisual.js");
    const stubPermissions = join(stubDir, "usePermissions.js");
    const stubUserContext = join(stubDir, "UserContext.js");
    const stubUseWindow = join(stubDir, "useWindow.js");
    const stubBase44 = join(stubDir, "base44Client.js");
    const stubDashboardCanais = join(stubDir, "DashboardCanaisOrigem.js");
    const stubPedidoForm = join(stubDir, "PedidoFormCompleto.js");

    await writeFile(
      stubUseContexto,
      `
      export function __setScenario(s) { window.__ctxScenario = s; }
      export default function useContextoVisual() {
        const s = window.__ctxScenario || {
          empresaAtual: { id: 'emp-cpa', group_id: 'grp-1', nome: 'CPA' },
          grupoAtual: { id: 'grp-1' },
          pedidos: [],
          clientes: [],
          errorStatus: null,
        };
        return {
          empresaAtual: s.empresaAtual,
          grupoAtual: s.grupoAtual,
          filterInContext: async (entity) => {
            if (s.errorStatus) {
              const err = new Error('HTTP ' + s.errorStatus);
              err.status = s.errorStatus;
              throw err;
            }
            if (entity === 'Pedido') return s.pedidos || [];
            if (entity === 'Cliente') return s.clientes || [];
            if (entity === 'ParametroOrigemPedido') return s.parametros || [];
            return [];
          },
        };
      }
    `
    );

    await writeFile(
      stubPermissions,
      `
      export default function usePermissions() {
        return { hasPermission: () => true };
      }
    `
    );

    await writeFile(
      stubUserContext,
      `
      export function useUser() {
        return { user: { id: 'usr-1', email: 'teste@zuccaro.test', full_name: 'Teste' } };
      }
    `
    );

    await writeFile(
      stubUseWindow,
      `
      export function useWindow() {
        return { openWindow: () => {} };
      }
    `
    );

    await writeFile(
      stubBase44,
      `
      export const base44 = { entities: { AuditLog: { create: async () => ({}) } } };
    `
    );

    await writeFile(
      stubPedidoForm,
      `
      export default function PedidoFormCompleto() { return null; }
    `
    );

    const bundle = await build({
      stdin: {
        loader: "jsx",
        resolveDir: process.cwd(),
        contents: `
          import React, { useState } from 'react';
          import { createRoot } from 'react-dom/client';
          import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
          import RelatorioPedidosPorOrigem from './src/components/relatorios/RelatorioPedidosPorOrigem.jsx';
          import { __setScenario } from '@/components/lib/useContextoVisual';

          const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });

          function App() {
            const [tick, setTick] = useState(0);
            window.__applyScenario = (s) => {
              __setScenario(s);
              setTick((t) => t + 1);
            };
            return (
              <QueryClientProvider client={client}>
                <RelatorioPedidosPorOrigem key={tick} />
              </QueryClientProvider>
            );
          }

          createRoot(document.querySelector('#root')).render(<App />);

          const wait = async (fn, label) => {
            for (let i = 0; i < 80; i++) {
              if (fn()) return;
              await new Promise((r) => setTimeout(r, 25));
            }
            throw new Error('Timeout waiting for: ' + label);
          };

          const readState = () => {
            const btn = document.querySelector('[data-action="RelatorioPedidosPorOrigem.exportarCSV"]');
            const dashBtn = document.querySelector('[data-action="DashboardCanaisOrigem.exportar"]');
            return {
              text: document.body.innerText,
              csvDisabled: btn ? btn.disabled : null,
              dashExportDisabled: dashBtn ? dashBtn.disabled : null,
              dashValor: document.querySelector('[data-testid="canais-kpi-valor"]')?.textContent || '',
              dashPedidos: document.querySelector('[data-testid="canais-kpi-pedidos"]')?.textContent || '',
            };
          };

          const openAnalyticsTab = async () => {
            const tab = Array.from(document.querySelectorAll('[role="tab"]'))
              .find((el) => el.textContent.includes('Dashboard Analytics'));
            if (!tab) throw new Error('Tab Dashboard Analytics not found');
            tab.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
            tab.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
            tab.click();
          };

          (async () => {
            try {
              await wait(() => typeof window.__applyScenario === 'function', 'mount');
              const cpaScenario = {
                empresaAtual: { id: 'emp-cpa', group_id: 'grp-1' },
                grupoAtual: { id: 'grp-1' },
                parametros: [
                  { id: 'par-wpp', nome: 'WhatsApp Comercial', canal: 'WhatsApp', tipo_criacao: 'Integrado', cor_badge: 'green', ativo: true },
                ],
                pedidos: [
                  { id: 'c1', numero_pedido: 'CPA-001', cliente_nome: 'Cliente CPA', data_pedido: '2026-12-01', origem_pedido: 'WhatsApp', status: 'Aprovado', valor_total: 100 },
                  { id: 'c2', numero_pedido: 'CPA-002', cliente_nome: 'Cliente CPA 2', created_at: '2026-12-01T02:00:00Z', origem_pedido: 'Site', status: 'Aprovado', valor_total: 50 },
                ],
                clientes: [{ id: 'cli-1' }],
              };
              window.__applyScenario(cpaScenario);
              await wait(() => document.body.innerText.includes('CPA-001'), 'CPA');
              const cpa = readState();

              const z3Scenario = {
                empresaAtual: { id: 'emp-3z', group_id: 'grp-1' },
                grupoAtual: { id: 'grp-1' },
                parametros: [],
                pedidos: [
                  { id: 'z1', numero_pedido: '3Z-009', cliente_nome: 'Cliente 3Z', data_pedido: '2026-12-02', origem_pedido: 'Balcao', status: 'Faturado', valor_total: 200 },
                ],
                clientes: [{ id: 'cli-2' }],
              };
              window.__applyScenario(z3Scenario);
              await wait(() => document.body.innerText.includes('3Z-009'), '3Z');
              const z3 = readState();

              window.__applyScenario(cpaScenario);
              await wait(() => document.body.innerText.includes('CPA-001') && !document.body.innerText.includes('3Z-009'), 'CPA back');
              const cpaBack = readState();

              // Revisão #842 caso 1: R$ 1.000 aprovado + R$ 2.000 cancelado no mesmo canal (painel real)
              window.__applyScenario({
                empresaAtual: { id: 'emp-cancel', group_id: 'grp-1' },
                grupoAtual: { id: 'grp-1' },
                parametros: [
                  { id: 'par-wpp', nome: 'WhatsApp Comercial', canal: 'WhatsApp', tipo_criacao: 'Integrado', cor_badge: 'green', ativo: true },
                ],
                pedidos: [
                  { id: 'ok-1', numero_pedido: 'OK-1000', cliente_nome: 'Cli OK', data_pedido: '2026-12-10', origem_pedido: 'WhatsApp', status: 'Aprovado', valor_total: 1000 },
                  { id: 'can-1', numero_pedido: 'CAN-2000', cliente_nome: 'Cli Cancel', data_pedido: '2026-12-10', origem_pedido: 'WhatsApp', status: 'Cancelado', valor_total: 2000 },
                ],
                clientes: [],
              });
              await wait(() => document.body.innerText.includes('OK-1000'), 'Cancel detail');
              const cancelDetail = readState();
              await openAnalyticsTab();
              await wait(() => Boolean(document.querySelector('[data-testid="canais-kpi-valor"]')), 'Cancel analytics');
              const cancelAnalytics = readState();

              // Revisão #842 caso 2: 500 pedidos bloqueia exportação no detalhe E no Dashboard Analytics real
              window.__applyScenario({
                empresaAtual: { id: 'emp-cap', group_id: 'grp-1' },
                grupoAtual: { id: 'grp-1' },
                parametros: [
                  { id: 'par-wpp', nome: 'WhatsApp Comercial', canal: 'WhatsApp', tipo_criacao: 'Integrado', cor_badge: 'green', ativo: true },
                ],
                pedidos: Array.from({ length: 500 }, (_, i) => ({
                  id: 'cap-' + i, numero_pedido: 'P-' + i, cliente_nome: 'C', data_pedido: '2026-12-01', origem_pedido: 'WhatsApp', status: 'Aprovado', valor_total: 1
                })),
                clientes: [],
              });
              await wait(() => document.body.innerText.includes('Amostra limitada ao teto de 500'), '500 cap detail');
              const cap = readState();
              await openAnalyticsTab();
              await wait(() => Boolean(document.querySelector('[data-testid="canais-kpi-valor"]')) && document.body.innerText.includes('Amostra limitada ao teto de 500'), '500 cap analytics');
              const capAnalytics = readState();

              window.__applyScenario({
                empresaAtual: { id: 'emp-500', group_id: 'grp-1' },
                grupoAtual: { id: 'grp-1' },
                errorStatus: 500,
              });
              await wait(() => document.body.innerText.includes('Indisponível'), '500 error');
              const err500 = readState();

              window.__applyScenario({
                empresaAtual: { id: 'emp-403', group_id: 'grp-1' },
                grupoAtual: { id: 'grp-1' },
                errorStatus: 403,
              });
              await wait(() => document.body.innerText.includes('Sem acesso'), '403 error');
              const err403 = readState();

              await fetch('/result', {
                method: 'POST',
                body: JSON.stringify({ cpa, z3, cpaBack, cancelDetail, cancelAnalytics, cap, capAnalytics, err500, err403 }),
              });
            } catch (err) {
              await fetch('/result', {
                method: 'POST',
                body: JSON.stringify({ error: String(err && err.stack || err) }),
              });
            }
          })();
        `,
      },
      bundle: true,
      write: false,
      format: "iife",
      alias: {
        "@/components/lib/useContextoVisual": stubUseContexto,
        "@/components/lib/usePermissions": stubPermissions,
        "@/components/lib/UserContext": stubUserContext,
        "@/components/lib/useWindow": stubUseWindow,
        "@/api/base44Client": stubBase44,
        "@/components/comercial/PedidoFormCompleto": stubPedidoForm,
        "@": join(process.cwd(), "src"),
      },
    });

    const js = bundle.outputFiles[0].text;
    let finish;
    const done = new Promise((resolve) => {
      finish = resolve;
    });

    const server = createServer((req, res) => {
      if (req.method === "POST" && req.url === "/result") {
        const chunks = [];
        req.on("data", (c) => chunks.push(c));
        req.on("end", () => {
          res.end("ok");
          finish(JSON.parse(Buffer.concat(chunks).toString()));
        });
        return;
      }
      if (req.url === "/app.js") {
        res.writeHead(200, { "content-type": "application/javascript" });
        res.end(js);
        return;
      }
      res.writeHead(200, { "content-type": "text/html" });
      res.end('<!doctype html><html><body><div id="root"></div><script src="/app.js"></script></body></html>');
    });

    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address();
    const profile = await mkdtemp(join(tmpdir(), "erp-origem-chrome-"));
    const child = spawn(
      binary,
      ["--headless=new", "--no-sandbox", "--disable-gpu", `--user-data-dir=${profile}`, `http://127.0.0.1:${port}/`],
      { stdio: ["ignore", "pipe", "pipe"] }
    );
    const timer = setTimeout(() => finish({ error: "Chrome timeout" }), 25000);

    try {
      const res = await done;
      assert.equal(res.error, undefined, `Erro no browser: ${res.error}`);

      assert.match(res.cpa.text, /CPA-001/);
      assert.match(res.cpa.text, /01\/12\/2026/);
      assert.match(res.cpa.text, /30\/11\/2026/);
      assert.equal(res.cpa.csvDisabled, false);

      assert.match(res.z3.text, /3Z-009/);
      assert.doesNotMatch(res.z3.text, /CPA-001/);
      assert.equal(res.z3.csvDisabled, false);

      assert.match(res.cpaBack.text, /CPA-001/);
      assert.doesNotMatch(res.cpaBack.text, /3Z-009/);
      assert.equal(res.cpaBack.csvDisabled, false);

      assert.match(res.cancelDetail.text, /1\.000,00/);
      assert.doesNotMatch(res.cancelDetail.text, /3\.000,00/);
      assert.equal(res.cancelAnalytics.dashPedidos, "1");
      assert.match(res.cancelAnalytics.dashValor, /1\.000,00/);
      assert.doesNotMatch(res.cancelAnalytics.dashValor, /3\.000,00/);
      assert.equal(res.cancelAnalytics.dashExportDisabled, false);

      assert.match(res.cap.text, /Amostra limitada ao teto de 500/);
      assert.match(res.cap.text, /Indisponível/);
      assert.equal(res.cap.csvDisabled, true);

      assert.match(res.capAnalytics.text, /Amostra limitada ao teto de 500/);
      assert.equal(res.capAnalytics.dashValor, "Indisponível");
      assert.equal(res.capAnalytics.dashExportDisabled, true);

      assert.match(res.err500.text, /Indisponível/);
      assert.equal(res.err500.csvDisabled, true);

      assert.match(res.err403.text, /Sem acesso/);
      assert.equal(res.err403.csvDisabled, true);

      t.diagnostic("Chrome real passed for RelatorioPedidosPorOrigem + real DashboardCanaisOrigem (CPA->3Z->CPA, R$ 1000 vs R$ 2000 canceled, 500-cap export lock, 500 error, 403 error)");
    } finally {
      clearTimeout(timer);
      if (child.pid && child.exitCode === null && child.signalCode === null) {
        const exited = new Promise((resolve) => child.once("exit", resolve));
        child.kill();
        await exited;
      }
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
      await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
      await rm(stubDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
    }
  }
);
