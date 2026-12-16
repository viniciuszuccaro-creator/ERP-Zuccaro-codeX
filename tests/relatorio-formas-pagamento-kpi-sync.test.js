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

async function loadFormasHelpers() {
  const res = await esbuild.build({
    stdin: {
      contents: `
        export {
          FORMAS_PAGAMENTO_ENTITY_LIST_CAP,
          toFormasPagamentoCivilIso,
          computeRelatorioFormasPagamento,
          buildFormasPagamentoCsv,
        } from './src/components/financeiro/RelatorioFormasPagamento.jsx';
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
        name: "formas-unit-stubs",
        setup(build) {
          build.onResolve(
            { filter: /^(recharts|lucide-react|@tanstack\/react-query)$/ },
            (args) => ({ path: args.path, namespace: "stub" })
          );
          build.onResolve(
            {
              filter:
                /(?:\/components\/(?:ui|lib)\/|useContextoVisual$|usePermissions$|UserContext$|base44Client$)/,
            },
            () => ({ path: "ui", namespace: "stub" })
          );
          build.onLoad({ filter: /.*/, namespace: "stub" }, () => ({
            contents: `
              const noop = () => null;
              export const Card = noop, CardContent = noop, CardHeader = noop, CardTitle = noop;
              export const Badge = noop, Button = noop, Alert = noop, AlertDescription = noop;
              export const BarChart = noop, Bar = noop, LineChart = noop, Line = noop, XAxis = noop, YAxis = noop, CartesianGrid = noop, Tooltip = noop, Legend = noop, ResponsiveContainer = noop, PieChart = noop, Pie = noop, Cell = noop;
              export const TrendingUp = noop, Download = noop, DollarSign = noop;
              export const useQuery = () => ({ data: [] });
              export const useContextoVisual = () => ({});
              export const usePermissions = () => ({ hasPermission: () => true });
              export const useUser = () => ({ user: null });
              export const base44 = { entities: { AuditLog: { create: async () => ({}) } } };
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

function parseCsvRows(csvText) {
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;
  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    if (inQuotes) {
      if (ch === '"' && csvText[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  row.push(cell);
  rows.push(row);
  return rows;
}

test("RelatorioFormasPagamento: janela civil 7d (10..16/12), exclui Cancelado, centavos e amostra >= 500", async () => {
  const {
    FORMAS_PAGAMENTO_ENTITY_LIST_CAP,
    toFormasPagamentoCivilIso,
    computeRelatorioFormasPagamento,
  } = await loadFormasHelpers();
  assert.equal(FORMAS_PAGAMENTO_ENTITY_LIST_CAP, 500);

  assert.equal(toFormasPagamentoCivilIso("2026-12-01", "date"), "2026-12-01");
  assert.equal(
    toFormasPagamentoCivilIso("2026-12-01T00:00:00.000Z", "date"),
    "2026-12-01"
  );
  assert.equal(
    toFormasPagamentoCivilIso("2026-12-01T02:00:00Z", "timestamp"),
    "2026-11-30"
  );

  const ref = new Date(2026, 11, 16, 15, 0, 0);
  const formasPagamento = [
    { id: "fp-pix", descricao: "PIX", tipo: "PIX", icone: "⚡" },
  ];
  const dias = ["09", "10", "11", "12", "13", "14", "15", "16", "17"];
  const pedidos = [
    ...dias.map((dia) => ({
      id: `p-${dia}`,
      forma_pagamento: "PIX",
      status: "Aprovado",
      data_pedido: `2026-12-${dia}`,
      valor_total: 10,
    })),
    {
      id: "p-can",
      forma_pagamento: "PIX",
      status: "Cancelado",
      data_pedido: "2026-12-16",
      valor_total: 999,
    },
  ];
  const contasReceber = [
    { id: "cr-1", forma_recebimento: "PIX", status: "Recebido", data_emissao: "2026-12-16", valor_recebido: 0.1 },
    { id: "cr-can", forma_recebimento: "PIX", status: "Cancelado", data_emissao: "2026-12-16", valor_recebido: 500 },
  ];
  const movimentosCaixa = [
    { id: "mc-1", forma_pagamento: "PIX", status: "Confirmado", data_movimento: "2026-12-16", valor: 0.2 },
    { id: "mc-can", forma_pagamento: "PIX", status: "Cancelado", data_movimento: "2026-12-16", valor: 500 },
  ];

  const res = computeRelatorioFormasPagamento({
    formasPagamento,
    pedidos,
    contasReceber,
    movimentosCaixa,
    periodo: 7,
    referenceDate: ref,
  });

  assert.equal(res.amostraLimitada, false);
  assert.equal(res.dadosTemporal.length, 7);
  assert.equal(res.totalizadores[0].pedidos, 7);
  assert.equal(res.totalizadores[0].contas, 1);
  assert.equal(res.totalizadores[0].movimentos, 1);
  assert.equal(res.valorTotalGeral, 70.3);

  const capped = Array.from({ length: 500 }, (_, i) => ({
    id: `cap-${i}`,
    forma_pagamento: "PIX",
    status: "Aprovado",
    data_pedido: "2026-12-16",
    valor_total: 1,
  }));
  assert.equal(
    computeRelatorioFormasPagamento({
      formasPagamento,
      pedidos: capped,
      contasReceber: [],
      movimentosCaixa: [],
      periodo: 7,
      referenceDate: ref,
    }).amostraLimitada,
    true
  );
});

test("RelatorioFormasPagamento (missão #846): virada UTC em 7 dias SP soma R$ 300 e CSV escapa vírgula/aspas/quebra mantendo 10 colunas", async () => {
  const { computeRelatorioFormasPagamento, buildFormasPagamentoCsv } = await loadFormasHelpers();

  // Virada UTC: 2026-12-17T01:00:00Z = 2026-12-16 22:00 em America/Sao_Paulo -> 7 dias civis = 10/12 a 16/12
  const viradaUtc = new Date("2026-12-17T01:00:00Z");
  const formas = [{ id: "fp-cartao", descricao: "Cartão, 2x", tipo: 'Crédito "Especial"\nParcelado' }];
  const pedidos = [
    { id: "p-09", forma_pagamento: "Cartão, 2x", status: "Aprovado", data_pedido: "2026-12-09", valor_total: 100 }, // fora (09/12)
    { id: "p-10", forma_pagamento: "Cartão, 2x", status: "Aprovado", data_pedido: "2026-12-10", valor_total: 100 }, // dentro (10/12)
    { id: "p-16a", forma_pagamento: "Cartão, 2x", status: "Aprovado", data_pedido: "2026-12-16", valor_total: 100 }, // dentro (16/12)
    { id: "p-16b", forma_pagamento: "Cartão, 2x", status: "Aprovado", created_at: "2026-12-17T00:30:00Z", valor_total: 100 }, // dentro (16/12 21:30 SP)
    { id: "p-17", forma_pagamento: "Cartão, 2x", status: "Aprovado", data_pedido: "2026-12-17", valor_total: 100 }, // futuro em SP (17/12)
  ];

  const res = computeRelatorioFormasPagamento({
    formasPagamento: formas,
    pedidos,
    contasReceber: [],
    movimentosCaixa: [],
    periodo: 7,
    referenceDate: viradaUtc,
  });

  assert.equal(res.valorTotalGeral, 300);
  assert.equal(res.totalizadores[0].pedidos, 3);
  assert.equal(res.totalizadores[0].valor_total, 300);

  const csv = buildFormasPagamentoCsv({
    totalizadores: res.totalizadores,
    valorTotalGeral: res.valorTotalGeral,
    groupId: "grp-1",
    empresaSelecionadaId: "emp-1",
  });
  const parsed = parseCsvRows(csv);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].length, 10);
  assert.equal(parsed[1].length, 10);
  assert.equal(parsed[1][0], "Cartão, 2x");
  assert.equal(parsed[1][1], 'Crédito "Especial"\nParcelado');
  assert.equal(parsed[1][5], "300.00");
});

test("Chrome real: RelatorioFormasPagamento isola troca CPA -> 3Z -> CPA, trava amostra 500 e exibe estados 500/403", async () => {
  const chromeBin = resolveChrome();
  assert.ok(chromeBin, "Chrome/Chromium deve estar disponível");

  const bundle = await esbuild.build({
    stdin: {
      contents: `
        import React, { useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
        import RelatorioFormasPagamento from './src/components/financeiro/RelatorioFormasPagamento.jsx';

        const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        function Harness() {
          const [emp, setEmp] = useState('CPA');
          window.__setEmp = setEmp;
          window.__currentEmp = emp;
          return React.createElement(RelatorioFormasPagamento, { empresaId: emp });
        }
        createRoot(document.getElementById('root')).render(
          React.createElement(QueryClientProvider, { client: qc }, React.createElement(Harness))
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
        name: "chrome-formas-stubs",
        setup(build) {
          build.onResolve({ filter: /\/components\/lib\/useContextoVisual$/ }, () => ({ path: "ctx", namespace: "s" }));
          build.onResolve({ filter: /\/components\/lib\/usePermissions$/ }, () => ({ path: "perm", namespace: "s" }));
          build.onResolve({ filter: /\/components\/lib\/UserContext$/ }, () => ({ path: "usr", namespace: "s" }));
          build.onResolve({ filter: /\/api\/base44Client$/ }, () => ({ path: "b44", namespace: "s" }));
          build.onResolve({ filter: /^recharts$/ }, () => ({ path: "recharts", namespace: "s" }));
          build.onLoad({ filter: /^b44$/, namespace: "s" }, () => ({
            contents: `export const base44 = { entities: { AuditLog: { create: async () => ({}) } } };`,
            loader: "js",
          }));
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
              export const BarChart = box, Bar = box, LineChart = box, Line = box, XAxis = box, YAxis = box, CartesianGrid = box, Tooltip = box, Legend = box, ResponsiveContainer = box, PieChart = box, Pie = box, Cell = box;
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
      res.end(`<!doctype html><html><body><div id="root"></div><script>
        (() => {
          const RealDate = Date;
          const FIXED_MS = RealDate.UTC(2026, 11, 16, 15, 0, 0);
          class FixedDate extends RealDate {
            constructor(...args) {
              super(...(args.length === 0 ? [FIXED_MS] : args));
            }
            static now() { return FIXED_MS; }
          }
          window.Date = FixedDate;
        })();
      </script><script>${code}</script><script>
        (async () => {
          const tick = () => new Promise(r => setTimeout(r, 30));
          const readState = () => ({
            total: document.querySelector('[data-testid="formas-total-geral"]')?.textContent || '',
            tabelaEstado: document.querySelector('[data-testid="formas-tabela-estado"]')?.textContent || '',
            bannerCap: Boolean(document.querySelector('[data-testid="formas-amostra-limitada"]')),
            bannerErr: Boolean(document.querySelector('[data-testid="formas-erro"]')),
            bannerDenied: Boolean(document.querySelector('[data-testid="formas-sem-acesso"]')),
            exportDisabled: Boolean(document.querySelector('[data-testid="formas-export-btn"]')?.disabled),
          });
          const waitFor = async (fn, tries = 80) => {
            for (let i = 0; i < tries; i++) {
              const v = fn();
              if (v) return v;
              await tick();
            }
            throw new Error('timeout');
          };
          await waitFor(() => readState().total.includes('1.000,00'));
          const cpa = readState();
          window.__setEmp('3Z');
          await waitFor(() => readState().total.includes('2.500,00'));
          const e3z = readState();
          window.__setEmp('CPA');
          await waitFor(() => readState().total.includes('1.000,00'));
          const cpa2 = readState();
          window.__setEmp('CAP');
          await waitFor(() => readState().bannerCap && readState().tabelaEstado === 'Indisponível');
          const cap = readState();
          window.__setEmp('ERR500');
          await waitFor(() => readState().bannerErr && readState().tabelaEstado === 'Indisponível');
          const err500 = readState();
          window.__setEmp('ERR403');
          await waitFor(() => readState().bannerDenied && readState().tabelaEstado === 'Sem acesso');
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
      if (emp === "ERR500") {
        res.writeHead(500);
        res.end("{}");
        return;
      }
      if (emp === "ERR403") {
        res.writeHead(403);
        res.end("{}");
        return;
      }
      const entity = u.pathname.split("/").pop();
      res.writeHead(200, { "content-type": "application/json" });
      if (entity === "FormaPagamento") {
        res.end(JSON.stringify([{ id: "fp-pix", descricao: "PIX", tipo: "PIX", icone: "⚡" }]));
        return;
      }
      if (entity === "Pedido") {
        if (emp === "CAP") {
          res.end(JSON.stringify(Array.from({ length: 500 }, (_, i) => ({
            id: `p-${i}`, forma_pagamento: "PIX", status: "Aprovado", data_pedido: "2026-12-10", valor_total: 10
          }))));
          return;
        }
        const val = emp === "3Z" ? 2500 : 1000;
        res.end(JSON.stringify([{
          id: `p-${emp}`, forma_pagamento: "PIX", status: "Aprovado", data_pedido: "2026-12-10", valor_total: val
        }]));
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
  const profileDir = await mkdtemp(path.join(tmpdir(), "formas-chrome-"));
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
    assert.match(result.cpa.total, /1\.000,00/);
    assert.equal(result.cpa.exportDisabled, false);
    assert.match(result.e3z.total, /2\.500,00/);
    assert.match(result.cpa2.total, /1\.000,00/);
    assert.equal(result.cap.bannerCap, true);
    assert.equal(result.cap.tabelaEstado, "Indisponível");
    assert.equal(result.cap.exportDisabled, true);
    assert.equal(result.err500.bannerErr, true);
    assert.equal(result.err500.tabelaEstado, "Indisponível");
    assert.equal(result.err500.exportDisabled, true);
    assert.equal(result.err403.bannerDenied, true);
    assert.equal(result.err403.tabelaEstado, "Sem acesso");
    assert.equal(result.err403.exportDisabled, true);
  } finally {
    chrome.kill("SIGKILL");
    server.close();
    await rm(profileDir, { recursive: true, force: true }).catch(() => {});
  }
});
