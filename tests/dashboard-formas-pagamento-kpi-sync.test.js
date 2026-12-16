import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import path from "node:path";
import { existsSync, readdirSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function resolveChrome() {
  const cache = path.join(homedir(), ".cache", "ms-playwright");
  const installed = existsSync(cache)
    ? readdirSync(cache)
        .filter((name) => /^chromium-\d+$/.test(name))
        .flatMap((name) =>
          ["chrome-linux/chrome", "chrome-linux64/chrome"].map((file) =>
            path.join(cache, name, file)
          )
        )
    : [];
  return (
    process.env.CHROME_BIN ||
    [
      "/usr/local/bin/google-chrome",
      "/usr/bin/google-chrome",
      "/usr/bin/chromium",
      "/usr/bin/chromium-browser",
      ...installed,
    ].find(existsSync) ||
    null
  );
}

async function loadDashFormasHelpers() {
  const res = await esbuild.build({
    stdin: {
      contents: `
        export {
          DASHBOARD_FORMAS_ENTITY_LIST_CAP,
          computeDashboardFormasPagamento,
        } from './src/components/financeiro/DashboardFormasPagamento.jsx';
      `,
      resolveDir: ROOT,
      loader: "js",
    },
    bundle: true,
    format: "esm",
    write: false,
    jsx: "automatic",
    define: { "import.meta.env": "{}" },
    alias: { "@": path.join(ROOT, "src") },
    plugins: [
      {
        name: "dash-formas-unit-stubs",
        setup(build) {
          build.onResolve(
            { filter: /^(recharts|lucide-react|@tanstack\/react-query)$/ },
            (args) => ({ path: args.path, namespace: "stub" })
          );
          build.onResolve(
            {
              filter:
                /(?:\/components\/(?:ui|lib)\/|formas-pagamento\/|useContextoVisual$|usePermissions$|UserContext$)/,
            },
            () => ({ path: "ui", namespace: "stub" })
          );
          build.onLoad({ filter: /.*/, namespace: "stub" }, () => ({
            contents: `
              const noop = () => null;
              export const Card = noop, CardContent = noop, CardHeader = noop, CardTitle = noop;
              export const Badge = noop, Alert = noop, AlertDescription = noop;
              export const BarChart = noop, Bar = noop, XAxis = noop, YAxis = noop, CartesianGrid = noop, Tooltip = noop, ResponsiveContainer = noop, PieChart = noop, Pie = noop, Cell = noop, Legend = noop;
              export const TrendingUp = noop, DollarSign = noop, Zap = noop;
              export const useQuery = () => ({ data: [] });
              export const useContextoVisual = () => ({});
              export const usePermissions = () => ({ hasPermission: () => true });
              export const useUser = () => ({ user: null });
              export default noop;
            `,
            loader: "js",
            resolveDir: ROOT,
          }));
        },
      },
    ],
  });
  return import(
    `data:text/javascript;base64,${Buffer.from(res.outputFiles[0].text, "utf8").toString("base64")}`
  );
}

test("DashboardFormasPagamento: exclui Cancelado, soma em centavos e detecta amostra >= 500", async () => {
  const { DASHBOARD_FORMAS_ENTITY_LIST_CAP, computeDashboardFormasPagamento } =
    await loadDashFormasHelpers();
  assert.equal(DASHBOARD_FORMAS_ENTITY_LIST_CAP, 500);

  const formasPagamento = [
    { id: "f1", descricao: "PIX", ativa: true, disponivel_pdv: true },
    { id: "f2", descricao: "Boleto", ativa: true, gerar_cobranca_online: true },
  ];
  const pedidos = [
    { id: "p1", forma_pagamento: "PIX", status: "Aprovado", valor_total: 0.1 },
    { id: "p2", forma_pagamento: "PIX", status: "Cancelado", valor_total: 999 },
  ];
  const contasReceber = [
    { id: "c1", forma_recebimento: "PIX", status: "Recebido", valor_recebido: 0.2 },
    { id: "c2", forma_recebimento: "PIX", status: "Cancelado", valor_recebido: 500 },
  ];
  const movimentosCaixa = [
    { id: "m1", forma_pagamento: "PIX", status: "Confirmado", valor: 10 },
    { id: "m2", forma_pagamento: "PIX", status: "Cancelado", valor: 500 },
  ];

  const res = computeDashboardFormasPagamento({
    formasPagamento,
    pedidos,
    contasReceber,
    movimentosCaixa,
  });

  assert.equal(res.amostraLimitada, false);
  assert.equal(res.totalAtivas, 2);
  assert.equal(res.totalPDV, 1);
  assert.equal(res.totalIntegradas, 1);
  assert.equal(res.dadosAnalytics[0].forma.descricao, "PIX");
  assert.equal(res.dadosAnalytics[0].pedidos, 1);
  assert.equal(res.dadosAnalytics[0].contas, 1);
  assert.equal(res.dadosAnalytics[0].caixa, 1);
  assert.equal(res.dadosAnalytics[0].total_usos, 3);
  assert.equal(res.dadosAnalytics[0].valor_total, 0.3);

  const capped = Array.from({ length: 500 }, (_, i) => ({
    id: `cap-${i}`,
    forma_pagamento: "PIX",
    status: "Aprovado",
    valor_total: 1,
  }));
  assert.equal(
    computeDashboardFormasPagamento({ formasPagamento, pedidos: capped }).amostraLimitada,
    true
  );
});

test("Chrome real: DashboardFormasPagamento isola troca CPA -> 3Z -> CPA, trava amostra 500 e exibe estados 500/403", async () => {
  const chromeBin = resolveChrome();
  assert.ok(chromeBin, "Chrome/Chromium deve estar disponível");

  const bundle = await esbuild.build({
    stdin: {
      contents: `
        import React, { useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
        import DashboardFormasPagamento from './src/components/financeiro/DashboardFormasPagamento.jsx';

        const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        class ErrBox extends React.Component {
          constructor(p) { super(p); this.state = { err: null }; }
          static getDerivedStateFromError(err) { return { err: String(err && err.stack || err) }; }
          render() { return this.state.err ? React.createElement('pre', { id: 'render-err' }, this.state.err) : this.props.children; }
        }
        function Harness() {
          const [emp, setEmp] = useState('CPA');
          window.__setEmp = setEmp;
          window.__currentEmp = emp;
          return React.createElement(DashboardFormasPagamento, { key: 'root' });
        }
        createRoot(document.getElementById('root')).render(
          React.createElement(ErrBox, null, React.createElement(QueryClientProvider, { client: qc }, React.createElement(Harness)))
        );
      `,
      resolveDir: ROOT,
      loader: "jsx",
    },
    bundle: true,
    format: "iife",
    write: false,
    jsx: "automatic",
    define: { "import.meta.env": "{}" },
    alias: { "@": path.join(ROOT, "src") },
    plugins: [
      {
        name: "chrome-dash-formas-stubs",
        setup(build) {
          build.onResolve({ filter: /\/components\/lib\/useContextoVisual$/ }, () => ({ path: "ctx", namespace: "s" }));
          build.onResolve({ filter: /\/components\/lib\/usePermissions$/ }, () => ({ path: "perm", namespace: "s" }));
          build.onResolve({ filter: /\/components\/lib\/UserContext$/ }, () => ({ path: "usr", namespace: "s" }));
          build.onResolve({ filter: /^recharts$/ }, () => ({ path: "recharts", namespace: "s" }));
          build.onLoad({ filter: /^ctx$/, namespace: "s" }, () => ({
            contents: `
              export function useContextoVisual() {
                const emp = window.__currentEmp || 'CPA';
                return {
                  empresaAtual: { id: emp, group_id: 'grp-1' },
                  grupoAtual: { id: 'grp-1' },
                  filterInContext: async (entity) => {
                    const res = await fetch('/mock/' + entity + '?emp=' + emp);
                    if (!res.ok) {
                      const err = new Error('HTTP ' + res.status);
                      err.status = res.status;
                      throw err;
                    }
                    return res.json();
                  },
                };
              }
              export default useContextoVisual;
            `,
            loader: "js",
          }));
          build.onLoad({ filter: /^perm$/, namespace: "s" }, () => ({
            contents: `export default function usePermissions() { return { hasPermission: () => true }; }`,
            loader: "js",
          }));
          build.onLoad({ filter: /^usr$/, namespace: "s" }, () => ({
            contents: `export function useUser() { return { user: { id: 'u1', full_name: 'Tester' } }; }`,
            loader: "js",
          }));
          build.onLoad({ filter: /^recharts$/, namespace: "s" }, () => ({
            contents: `
              const box = ({ children }) => children || null;
              export const BarChart = box, Bar = box, XAxis = box, YAxis = box, CartesianGrid = box, Tooltip = box, ResponsiveContainer = box, PieChart = box, Pie = box, Cell = box, Legend = box;
            `,
            loader: "js",
          }));
        },
      },
    ],
  });

  const code = bundle.outputFiles[0].text;
  let result = null;
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, "http://127.0.0.1");
    if (u.pathname === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(`<!doctype html><html><body><div id="root"></div><script>${code}</script><script>
        (async () => {
          const tick = () => new Promise(r => setTimeout(r, 30));
          const readState = () => ({
            text: document.body.innerText,
            estado: document.querySelector('[data-testid="dash-formas-estado"]')?.textContent || '',
            bannerCap: Boolean(document.querySelector('[data-testid="dash-formas-amostra-limitada"]')),
            bannerErr: Boolean(document.querySelector('[data-testid="dash-formas-erro"]')),
            bannerDenied: Boolean(document.querySelector('[data-testid="dash-formas-sem-acesso"]')),
          });
          const waitFor = async (fn, label, tries = 80) => {
            for (let i = 0; i < tries; i++) {
              const v = fn();
              if (v) return v;
              await tick();
            }
            throw new Error('timeout (' + label + '): ' + JSON.stringify(readState()));
          };
          await waitFor(() => readState().text.includes('1.000,00'), 'cpa');
          const cpa = readState();
          window.__setEmp('3Z');
          await waitFor(() => readState().text.includes('2.500,00'), '3z');
          const e3z = readState();
          window.__setEmp('CPA');
          await waitFor(() => readState().text.includes('1.000,00'), 'cpa2');
          const cpa2 = readState();
          window.__setEmp('CAP');
          await waitFor(() => readState().bannerCap && readState().estado === 'Indisponível', 'cap');
          const cap = readState();
          window.__setEmp('ERR500');
          await waitFor(() => readState().bannerErr && readState().estado === 'Indisponível', 'err500');
          const err500 = readState();
          window.__setEmp('ERR403');
          await waitFor(() => readState().bannerDenied && readState().estado === 'Sem acesso', 'err403');
          const err403 = readState();
          await fetch('/done', { method: 'POST', body: JSON.stringify({ cpa, e3z, cpa2, cap, err500, err403 }) });
        })().catch(async (e) => {
          await fetch('/done', { method: 'POST', body: JSON.stringify({ error: String(e) }) });
        });
      </script></body></html>`);
      return;
    }
    if (u.pathname === "/done") {
      const chunks = [];
      req.on("data", (c) => chunks.push(c));
      req.on("end", () => {
        result = JSON.parse(Buffer.concat(chunks).toString("utf8"));
        res.end("ok");
      });
      return;
    }
    if (u.pathname.startsWith("/mock/")) {
      const emp = u.searchParams.get("emp") || "CPA";
      if (emp === "ERR500") { res.writeHead(500); res.end("{}"); return; }
      if (emp === "ERR403") { res.writeHead(403); res.end("{}"); return; }
      const entity = u.pathname.split("/").pop();
      res.writeHead(200, { "content-type": "application/json" });
      if (entity === "FormaPagamento") {
        res.end(JSON.stringify([{ id: "f-pix", descricao: "PIX", ativa: true, disponivel_pdv: true, icone: "⚡" }]));
        return;
      }
      if (entity === "Pedido") {
        if (emp === "CAP") {
          res.end(JSON.stringify(Array.from({ length: 500 }, (_, i) => ({
            id: `p-${i}`, forma_pagamento: "PIX", status: "Aprovado", valor_total: 10
          }))));
          return;
        }
        const val = emp === "3Z" ? 2500 : 1000;
        res.end(JSON.stringify([{ id: `p-${emp}`, forma_pagamento: "PIX", status: "Aprovado", valor_total: val }]));
        return;
      }
      res.end(JSON.stringify([]));
      return;
    }
    res.writeHead(404);
    res.end();
  });

  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address();
  const profileDir = await mkdtemp(path.join(tmpdir(), "dash-formas-chrome-"));
  const chrome = spawn(
    chromeBin,
    ["--headless=new", "--no-sandbox", "--disable-gpu", `--user-data-dir=${profileDir}`, `http://127.0.0.1:${port}/`],
    { stdio: "ignore" }
  );

  try {
    const deadline = Date.now() + 20000;
    while (!result && Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 100));
    }
    assert.ok(result, "Chrome deve concluir os cenários");
    assert.equal(result.error, undefined, result.error);
    assert.match(result.cpa.text, /1\.000,00/);
    assert.match(result.e3z.text, /2\.500,00/);
    assert.match(result.cpa2.text, /1\.000,00/);
    assert.equal(result.cap.bannerCap, true);
    assert.equal(result.cap.estado, "Indisponível");
    assert.equal(result.err500.bannerErr, true);
    assert.equal(result.err500.estado, "Indisponível");
    assert.equal(result.err403.bannerDenied, true);
    assert.equal(result.err403.estado, "Sem acesso");
  } finally {
    chrome.kill("SIGKILL");
    server.close();
    await rm(profileDir, { recursive: true, force: true }).catch(() => {});
  }
});
