import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ComposedChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

const ABC_CARD_STYLES = {
  A: {
    box: "p-3 bg-blue-50 rounded-lg border border-blue-200",
    label: "text-xs text-blue-700",
    count: "font-bold text-blue-900",
    desc: "text-xs text-blue-600 mt-1",
  },
  B: {
    box: "p-3 bg-green-50 rounded-lg border border-green-200",
    label: "text-xs text-green-700",
    count: "font-bold text-green-900",
    desc: "text-xs text-green-600 mt-1",
  },
  C: {
    box: "p-3 bg-yellow-50 rounded-lg border border-yellow-200",
    label: "text-xs text-yellow-700",
    count: "font-bold text-yellow-900",
    desc: "text-xs text-yellow-600 mt-1",
  },
};

export default function RentabilidadeCharts({ top20 = [], curvaABCData = [] }) {
  const listaTop20 = Array.isArray(top20) ? top20 : [];
  const listaCurva = Array.isArray(curvaABCData) ? curvaABCData : [];

  const abcCounts = {
    A: listaCurva.filter((c) => c.classe === "A").length,
    B: listaCurva.filter((c) => c.classe === "B").length,
    C: listaCurva.filter((c) => c.classe === "C").length,
  };

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle>Receita x Custo x Margem (Top 20)</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={350}>
            <ComposedChart data={listaTop20}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="descricao" angle={-45} textAnchor="end" height={120} fontSize={10} />
              <YAxis yAxisId="left" />
              <YAxis yAxisId="right" orientation="right" />
              <Tooltip
                formatter={(value, name) =>
                  name === "Margem %"
                    ? `${Number(value || 0).toFixed(1)}%`
                    : Number(value || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
                }
              />
              <Legend />
              <Bar yAxisId="left" dataKey="receita_total" fill="#10b981" name="Receita" />
              <Bar yAxisId="left" dataKey="custo_total" fill="#ef4444" name="Custo" />
              <Line yAxisId="right" type="monotone" dataKey="margem_percentual" stroke="#8b5cf6" strokeWidth={2} name="Margem %" />
            </ComposedChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle>Curva ABC - Participação na Receita</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={350}>
            <LineChart data={listaCurva}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="posicao" label={{ value: "Produtos (ordenados)", position: "insideBottom", offset: -5 }} />
              <YAxis label={{ value: "% Acumulado", angle: -90, position: "insideLeft" }} />
              <Tooltip
                formatter={(value, name) =>
                  name === "% Acumulado"
                    ? `${Number(value || 0).toFixed(1)}%`
                    : Number(value || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
                }
              />
              <Legend />
              <Line type="monotone" dataKey="percentualAcumulado" stroke="#3b82f6" strokeWidth={3} name="% Acumulado" />
              <Line dataKey={() => 80} stroke="#10b981" strokeDasharray="5 5" name="Classe A (80%)" strokeWidth={1} dot={false} />
              <Line dataKey={() => 95} stroke="#f59e0b" strokeDasharray="5 5" name="Classe B (95%)" strokeWidth={1} dot={false} />
            </LineChart>
          </ResponsiveContainer>
          <div className="grid grid-cols-3 gap-3 mt-4">
            {[
              { classe: "A", label: "0-80%", desc: "80% da receita" },
              { classe: "B", label: "80-95%", desc: "15% da receita" },
              { classe: "C", label: "95-100%", desc: "5% da receita" },
            ].map((c) => {
              const st = ABC_CARD_STYLES[c.classe];
              return (
                <div key={c.classe} className={st.box}>
                  <p className={st.label}>
                    Classe {c.classe} ({c.label})
                  </p>
                  <p className={st.count}>{abcCounts[c.classe]} produtos</p>
                  <p className={st.desc}>{c.desc}</p>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
