import { execFileSync } from "node:child_process";
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

async function loadRepresentantesHelpers() {
  const res = await esbuild.build({
    stdin: {
      contents: `
        export { computeDashboardRepresentantes } from './src/components/relatorios/DashboardRepresentantes.jsx';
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
        name: "rep-unit-stubs",
        setup(build) {
          build.onResolve(
            { filter: /^(recharts|lucide-react|sonner|\.\/useSecureReport)$/ },
            (args) => ({ path: args.path, namespace: "stub" })
          );
          build.onResolve(
            { filter: /\/components\/ui\// },
            () => ({ path: "ui", namespace: "stub" })
          );
          build.onLoad({ filter: /.*/, namespace: "stub" }, () => ({
            contents: `
              const noop = () => null;
              export const Card = noop, CardContent = noop, CardHeader = noop, CardTitle = noop;
              export const Alert = noop, AlertDescription = noop, Badge = noop, Button = noop;
              export const Select = noop, SelectContent = noop, SelectItem = noop, SelectTrigger = noop, SelectValue = noop;
              export const BarChart = noop, Bar = noop, XAxis = noop, YAxis = noop, CartesianGrid = noop, Tooltip = noop, Legend = noop, ResponsiveContainer = noop, PieChart = noop, Pie = noop, Cell = noop;
              export const Users = noop, DollarSign = noop, TrendingUp = noop, Award = noop, Target = noop, Calendar = noop, Download = noop;
              export const toast = { error: noop };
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

test("DashboardRepresentantes: soma em centavos exatos, ordenação determinística e distribuição por tipo", async () => {
  const { computeDashboardRepresentantes } = await loadRepresentantesHelpers();

  const reps = [
    { id: "r2", nome: "Bruno", tipo: "Arquiteto", clientes: 2, pedidos: 3, vendas: 0.2, comissao: 0.02 },
    { id: "r1", nome: "Ana", tipo: "Representante Comercial", clientes: 1, pedidos: 1, vendas: 0.1, comissao: 0.01 },
    { id: "r3", nome: "Carlos", tipo: "Construtor", clientes: 3, pedidos: 4, vendas: 0.2, comissao: 0.02 },
  ];

  const res = computeDashboardRepresentantes(reps);
  assert.equal(res.metricas.totalRepresentantes, 3);
  assert.equal(res.metricas.clientesIndicados, 6);
  assert.equal(res.metricas.totalVendas, 0.5);
  assert.equal(res.metricas.totalComissoes, 0.05);
  assert.deepEqual(
    res.dadosRankingRepresentantes.map((r) => r.nome),
    ["Bruno", "Carlos", "Ana"]
  );
  assert.equal(res.dadosPorTipo.length, 3);

  const empty = computeDashboardRepresentantes([]);
  assert.equal(empty.metricas.totalRepresentantes, 0);
  assert.equal(empty.metricas.totalVendas, 0);
  assert.equal(empty.metricas.ticketMedio, 0);
});

test("DashboardRepresentantes (missão #844): top 10 IDs estáveis com pt-BR + desempate por ID em entrada invertida e pt-BR/es-ES", async () => {
  const { computeDashboardRepresentantes } = await loadRepresentantesHelpers();

  const lista12 = [
    { id: "rep-01", nome: "Áurea", tipo: "Arquiteto", vendas: 500 },
    { id: "rep-02", nome: "Chico", tipo: "Arquiteto", vendas: 500 },
    { id: "rep-03", nome: "Daniel", tipo: "Arquiteto", vendas: 500 },
    { id: "rep-04", nome: "João", tipo: "Construtor", vendas: 300 },
    { id: "rep-05", nome: "João", tipo: "Construtor", vendas: 300 },
    { id: "rep-06", nome: "Lúcia", tipo: "Parceiro", vendas: 300 },
    { id: "rep-07", nome: "Ñando", tipo: "Parceiro", vendas: 300 },
    { id: "rep-08", nome: "Oscar", tipo: "Engenheiro", vendas: 200 },
    { id: "rep-09", nome: "Zélia", tipo: "Engenheiro", vendas: 100 },
    { id: "rep-10", nome: "Zélia", tipo: "Engenheiro", vendas: 100 },
    { id: "rep-11", nome: "Zélia", tipo: "Engenheiro", vendas: 100 },
    { id: "rep-12", nome: "Zico", tipo: "Outro", vendas: 50 },
  ];

  const idsDireto = computeDashboardRepresentantes(lista12).dadosRankingRepresentantes.map((r) => r.id);
  const idsInvertido = computeDashboardRepresentantes([...lista12].reverse()).dadosRankingRepresentantes.map((r) => r.id);
  assert.equal(idsDireto.length, 10);
  assert.deepEqual(idsDireto, idsInvertido);
  assert.deepEqual(idsDireto, [
    "rep-01", "rep-02", "rep-03",
    "rep-04", "rep-05", "rep-06", "rep-07",
    "rep-08",
    "rep-09", "rep-10",
  ]);

  const runInLocale = (locale) =>
    JSON.parse(
      execFileSync(
        process.execPath,
        [
          "--input-type=module",
          "-e",
          `
            import * as esbuild from 'esbuild';
            import path from 'node:path';
            const res = await esbuild.build({
              stdin: { contents: "export { computeDashboardRepresentantes } from './src/components/relatorios/DashboardRepresentantes.jsx';", resolveDir: process.cwd(), loader: 'js' },
              bundle: true, format: 'esm', write: false, jsx: 'automatic',
              alias: { '@': path.join(process.cwd(), 'src') },
              plugins: [{ name: 's', setup(b) {
                b.onResolve({ filter: /^(recharts|lucide-react|sonner|\\.\\/useSecureReport)$/ }, (a) => ({ path: a.path, namespace: 's' }));
                b.onResolve({ filter: /\\/components\\/ui\\// }, () => ({ path: 'ui', namespace: 's' }));
                b.onLoad({ filter: /.*/, namespace: 's' }, () => ({ contents: 'const n=()=>null;export const Card=n,CardContent=n,CardHeader=n,CardTitle=n,Alert=n,AlertDescription=n,Badge=n,Button=n,Select=n,SelectContent=n,SelectItem=n,SelectTrigger=n,SelectValue=n,BarChart=n,Bar=n,XAxis=n,YAxis=n,CartesianGrid=n,Tooltip=n,Legend=n,ResponsiveContainer=n,PieChart=n,Pie=n,Cell=n,Users=n,DollarSign=n,TrendingUp=n,Award=n,Target=n,Calendar=n,Download=n,toast={error:n};export default n;', loader: 'js', resolveDir: process.cwd() }));
              }}]
            });
            const { computeDashboardRepresentantes } = await import('data:text/javascript;base64,' + Buffer.from(res.outputFiles[0].text).toString('base64'));
            const data = ${JSON.stringify(lista12)};
            console.log(JSON.stringify(computeDashboardRepresentantes([...data].reverse()).dadosRankingRepresentantes.map(r => r.id)));
          `,
        ],
        { cwd: ROOT, env: { ...process.env, LC_ALL: locale, LANG: locale }, encoding: "utf8" }
      ).trim()
    );

  const idsPtBr = runInLocale("pt_BR.UTF-8");
  const idsEsEs = runInLocale("es_ES.UTF-8");
  assert.deepEqual(idsPtBr, idsDireto);
  assert.deepEqual(idsEsEs, idsDireto);
});
