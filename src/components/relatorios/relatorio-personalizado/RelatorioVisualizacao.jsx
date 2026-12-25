import React from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];

function formatBRL(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default function RelatorioVisualizacao({
  tipo = "tabela",
  dados = [],
  dadosGrafico = [],
  camposExibir = [],
  isLoading = false,
}) {
  const listaDados = Array.isArray(dados) ? dados : [];
  const listaGrafico = Array.isArray(dadosGrafico) ? dadosGrafico : [];
  const listaCampos = Array.isArray(camposExibir) ? camposExibir : [];

  if (isLoading) return <div className="text-center py-12">Carregando dados...</div>;
  if (!listaDados.length) return <div className="text-center py-12 text-slate-500">Nenhum dado encontrado</div>;

  switch (tipo) {
    case "tabela":
      return (
        <div className="rounded-lg border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                {listaCampos.map((campo) => (
                  <TableHead key={campo} className="capitalize">
                    {campo.replace(/_/g, " ")}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {listaDados.map((item, idx) => (
                <TableRow key={item.id || idx}>
                  {listaCampos.map((campo) => (
                    <TableCell key={campo}>
                      {typeof item[campo] === "number" && campo.includes("valor")
                        ? formatBRL(item[campo])
                        : item[campo] ?? "-"}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      );

    case "grafico_barras":
      return (
        <ResponsiveContainer width="100%" height={400}>
          <BarChart data={listaGrafico}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="nome" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="quantidade" fill="#3b82f6" name="Quantidade" />
            {listaGrafico[0]?.valor !== undefined && <Bar dataKey="valor" fill="#10b981" name="Valor (R$)" />}
          </BarChart>
        </ResponsiveContainer>
      );

    case "grafico_pizza":
      return (
        <ResponsiveContainer width="100%" height={400}>
          <PieChart>
            <Pie data={listaGrafico} dataKey="quantidade" nameKey="nome" cx="50%" cy="50%" outerRadius={120} label>
              {listaGrafico.map((_, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      );

    case "grafico_linha":
      return (
        <ResponsiveContainer width="100%" height={400}>
          <LineChart data={listaGrafico}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="nome" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="quantidade" stroke="#3b82f6" name="Quantidade" />
            {listaGrafico[0]?.valor !== undefined && (
              <Line type="monotone" dataKey="valor" stroke="#10b981" name="Valor (R$)" />
            )}
          </LineChart>
        </ResponsiveContainer>
      );

    default:
      return null;
  }
}
