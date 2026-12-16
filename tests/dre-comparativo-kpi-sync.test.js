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

async function loadDreCompHelpers() {
  const res = await esbuild.build({
    stdin: {
      contents: `
        export {
          DRE_COMP_ENTITY_LIST_CAP,
          resolveDreCompCivilMonth,
          computeDreComparativo,
        } from './src/components/relatorios/DREComparativo.jsx';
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
        name: "drecomp-unit-stubs",
        setup(build) {
          build.onResolve(
            { filter: /^(recharts|lucide-react|@tanstack\/react-query)$/ },
            (args) => ({ path: args.path, namespace: "stub" })
          );
          build.onResolve(
            {
              filter:
                /(?:\/components\/(?:ui|lib)\/|useContextoVisual$|usePermissions$|UserContext$|ExportMenu$)/,
            },
            () => ({ path: "ui", namespace: "stub" })
          );
          build.onLoad({ filter: /.*/, namespace: "stub" }, () => ({
            contents: `
              const noop = () => null;
              export const Card = noop, CardContent = noop, CardHeader = noop, CardTitle = noop;
              export const Alert = noop, AlertDescription = noop;
              export const Select = noop, SelectContent = noop, SelectItem = noop, SelectTrigger = noop, SelectValue = noop;
              export const Table = noop, TableBody = noop, TableCell = noop, TableHead = noop, TableHeader = noop, TableRow = noop;
              export const LineChart = noop, Line = noop, BarChart = noop, Bar = noop, XAxis = noop, YAxis = noop, CartesianGrid = noop, Tooltip = noop, Legend = noop, ResponsiveContainer = noop;
              export const TrendingUp = noop, TrendingDown = noop, AlertTriangle = noop;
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

test("DREComparativo: mês civil America/Sao_Paulo, exclui Cancelado em ContaPagar, centavos e amostra >= 500", async () => {
  const {
    DRE_COMP_ENTITY_LIST_CAP,
    resolveDreCompCivilMonth,
    computeDreComparativo,
  } = await loadDreCompHelpers();
  assert.equal(DRE_COMP_ENTITY_LIST_CAP, 500);

  assert.equal(resolveDreCompCivilMonth("2026-12-01", "date"), "2026-12");
  assert.equal(
    resolveDreCompCivilMonth("2026-12-01T00:00:00.000Z", "date"),
    "2026-12"
  );
  // 2026-12-01T02:00:00Z = 2026-11-30 23:00 em America/Sao_Paulo
  assert.equal(
    resolveDreCompCivilMonth("2026-12-01T02:00:00Z", "timestamp"),
    "2026-11"
  );

  const ref = new Date(2026, 11, 16, 12, 0, 0);
  const res = computeDreComparativo({
    pedidos: [
      {
        id: "p1",
        empresa_id: "emp-1",
        status: "Faturado",
        data_pedido: "2026-12-01",
        valor_total: 1000,
        custo_total: 200,
      },
      {
        id: "p2",
        empresa_id: "emp-1",
        status: "Entregue",
        created_at: "2026-12-01T02:00:00Z", // novembro em SP
        valor_total: 500,
        custo_total: 100,
      },
      {
        id: "p3",
        empresa_id: "emp-1",
        status: "Cancelado",
        data_pedido: "2026-12-10",
        valor_total: 9999,
        custo_total: 0,
      },
    ],
    contasPagar: [
      {
        id: "cp1",
        empresa_id: "emp-1",
        status: "Pago",
        data_emissao: "2026-12-01",
        valor: 120.0,
      },
      {
        id: "cp2",
        empresa_id: "emp-1",
        status: "Cancelado",
        data_emissao: "2026-12-05",
        valor: 5000.0,
      },
    ],
    contasReceber: [],
    periodo: "3",
    empresaId: "emp-1",
    referenceDate: ref,
  });

  assert.equal(res.amostraLimitada, false);
  assert.equal(res.dadosComparativos.length, 3);
  const nov = res.dadosComparativos[1];
  const dez = res.dadosComparativos[2];
  assert.equal(nov.mesCompleto, "2026-11");
  assert.equal(nov.receitaBruta, 500);
  assert.equal(dez.mesCompleto, "2026-12");
  assert.equal(dez.receitaBruta, 1000);
  assert.equal(dez.receitaLiquida, 920);
  assert.equal(dez.cpv, 200);
  assert.equal(dez.lucroBruto, 720);
  assert.equal(dez.despesas, 120);
  assert.equal(dez.lucroLiquido, 600);

  const capped = Array.from({ length: 500 }, (_, i) => ({
    id: `cap-${i}`,
    empresa_id: "emp-1",
    status: "Faturado",
    data_pedido: "2026-12-10",
    valor_total: 10,
  }));
  assert.equal(
    computeDreComparativo({
      pedidos: capped,
      contasPagar: [],
      contasReceber: [],
      empresaId: "emp-1",
      referenceDate: ref,
    }).amostraLimitada,
    true
  );
});

test("Chrome real: DREComparativo isola troca CPA -> 3Z -> CPA, trava amostra 500 e exibe estados 500/403", async () => {
  const chromeBin = resolveChrome();
  assert.ok(chromeBin, "Chrome/Chromium deve estar disponível");

  const bundle = await esbuild.build({
    stdin: {
      contents: `
        import React, { useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
        import DREComparativo from './src/components/relatorios/DREComparativo.jsx';

        const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        function Harness() {
          const [emp, setEmp] = useState('CPA');
          window.__setEmp = setEmp;
          window.__currentEmp = emp;
          return React.createElement(DREComparativo, { empresaId: emp });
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
        name: "chrome-drecomp-stubs",
        setup(build) {
          build.onResolve({ filter: /\/components\/lib\/useContextoVisual$/ }, () => ({
            path: "ctx",
            namespace: "s",
          }));
          build.onResolve({ filter: /\/components\/lib\/usePermissions$/ }, () => ({
            path: "perm",
            namespace: "s",
          }));
          build.onResolve({ filter: /\/components\/lib\/UserContext$/ }, () => ({
            path: "usr",
            namespace: "s",
          }));
          build.onResolve({ filter: /\/components\/ui\/ExportMenu$/ }, () => ({
            path: "exp",
            namespace: "s",
          }));
          build.onResolve({ filter: /^recharts$/ }, () => ({
            path: "recharts",
            namespace: "s",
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
          build.onLoad({ filter: /^exp$/, namespace: "s" }, () => ({
            contents: `
              import React from 'react';
              export default function ExportMenu({ disabled }) {
                return React.createElement('button', { disabled, 'data-testid': 'drecomp-export-btn' }, 'Exportar');
              }
            `,
            loader: "jsx",
            resolveDir: ROOT,
          }));
          build.onLoad({ filter: /^recharts$/, namespace: "s" }, () => ({
            contents: `
              const box = ({ children }) => children || null;
              export const LineChart = box, Line = box, BarChart = box, Bar = box, XAxis = box, YAxis = box, CartesianGrid = box, Tooltip = box, Legend = box, ResponsiveContainer = box;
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
          const readKpi = () => ({
            receita: document.querySelector('[data-testid="kpi-drecomp-receita"]')?.textContent || '',
            lucro: document.querySelector('[data-testid="kpi-drecomp-lucro-liquido"]')?.textContent || '',
            bannerCap: Boolean(document.querySelector('[data-testid="dre-comparativo-amostra-limitada"]')),
            bannerErr: Boolean(document.querySelector('[data-testid="dre-comparativo-erro"]')),
            exportDisabled: Boolean(document.querySelector('[data-testid="drecomp-export-btn"]')?.disabled),
          });
          const waitFor = async (fn, tries = 80) => {
            for (let i = 0; i < tries; i++) {
              const v = fn();
              if (v) return v;
              await tick();
            }
            throw new Error('timeout');
          };
          await waitFor(() => readKpi().receita.includes('920,00'));
          const cpa = readKpi();
          window.__setEmp('3Z');
          await waitFor(() => readKpi().receita.includes('1.840,00'));
          const e3z = readKpi();
          window.__setEmp('CPA');
          await waitFor(() => readKpi().receita.includes('920,00'));
          const cpa2 = readKpi();
          window.__setEmp('CAP');
          await waitFor(() => readKpi().bannerCap && readKpi().receita === 'Indisponível');
          const cap = readKpi();
          window.__setEmp('ERR500');
          await waitFor(() => readKpi().bannerErr && readKpi().receita === 'Indisponível');
          const err500 = readKpi();
          window.__setEmp('ERR403');
          await waitFor(() => readKpi().receita === 'Sem acesso');
          const err403 = readKpi();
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
      if (entity === "Pedido") {
        if (emp === "CAP") {
          res.end(
            JSON.stringify(
              Array.from({ length: 500 }, (_, i) => ({
                id: `p-${i}`,
                empresa_id: "CAP",
                status: "Faturado",
                data_pedido: "2026-12-10",
                valor_total: 10,
              }))
            )
          );
          return;
        }
        const val = emp === "3Z" ? 2000 : 1000;
        res.end(
          JSON.stringify([
            {
              id: `p-${emp}`,
              empresa_id: emp,
              status: "Faturado",
              data_pedido: "2026-12-10",
              valor_total: val,
              custo_total: 100,
            },
          ])
        );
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
  const profileDir = await mkdtemp(path.join(tmpdir(), "drecomp-chrome-"));
  const chrome = spawn(
    chromeBin,
    [
      "--headless=new",
      "--no-sandbox",
      "--disable-gpu",
      `--user-data-dir=${profileDir}`,
      `http://127.0.0.1:${port}/`,
    ],
    { stdio: "ignore" }
  );

  try {
    const deadline = Date.now() + 20000;
    while (!result && Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 100));
    }
    assert.ok(result, "Chrome deve concluir os cenários");
    assert.equal(result.error, undefined, result.error);
    assert.match(result.cpa.receita, /920,00/);
    assert.equal(result.cpa.exportDisabled, false);
    assert.match(result.e3z.receita, /1\.840,00/);
    assert.match(result.cpa2.receita, /920,00/);
    assert.equal(result.cap.bannerCap, true);
    assert.equal(result.cap.receita, "Indisponível");
    assert.equal(result.cap.exportDisabled, true);
    assert.equal(result.err500.bannerErr, true);
    assert.equal(result.err500.receita, "Indisponível");
    assert.equal(result.err500.exportDisabled, true);
    assert.equal(result.err403.receita, "Sem acesso");
    assert.equal(result.err403.exportDisabled, true);
  } finally {
    chrome.kill("SIGKILL");
    server.close();
    await rm(profileDir, { recursive: true, force: true }).catch(() => {});
  }
});
