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
