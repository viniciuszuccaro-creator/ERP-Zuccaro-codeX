import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

function formatBRL(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default function RentabilidadeTable({ top20 = [] }) {
  const lista = Array.isArray(top20) ? top20 : [];
  const headers = [
    "#",
    "Código",
    "Produto",
    "ABC",
    "Qtd Vendida",
    "Receita",
    "Custo",
    "Margem R$",
    "Margem %",
    "Preço Médio",
    "Giro",
  ];

  return (
    <Card className="border-0 shadow-md">
      <CardHeader>
        <CardTitle>Análise Detalhada - Top 20 Produtos</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                {headers.map((h, i) => (
                  <TableHead key={i} className={i >= 4 ? "text-right" : ""}>
                    {h}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {lista.map((produto, idx) => (
                <TableRow
                  key={produto.produto_id || idx}
                  className={`hover:bg-slate-50 ${Number(produto.margem_percentual || 0) < 0 ? "bg-red-50" : ""}`}
                >
                  <TableCell>
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-white ${
                        idx < 3 ? "bg-gradient-to-br from-blue-500 to-blue-600" : "bg-slate-400"
                      }`}
                    >
                      {idx + 1}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-slate-500">{produto.codigo || "-"}</TableCell>
                  <TableCell className="font-medium">{produto.descricao}</TableCell>
                  <TableCell>
                    <Badge
                      className={
                        produto.classificacao_abc === "A"
                          ? "bg-blue-100 text-blue-700"
                          : produto.classificacao_abc === "B"
                          ? "bg-green-100 text-green-700"
                          : produto.classificacao_abc === "C"
                          ? "bg-yellow-100 text-yellow-700"
                          : "bg-slate-100 text-slate-700"
                      }
                    >
                      {produto.classificacao_abc}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {Number(produto.quantidade_vendida || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}{" "}
                    {produto.unidade}
                  </TableCell>
                  <TableCell className="text-right font-semibold text-green-600">
                    {formatBRL(produto.receita_total)}
                  </TableCell>
                  <TableCell className="text-right text-red-600">{formatBRL(produto.custo_total)}</TableCell>
                  <TableCell
                    className={`text-right font-bold ${
                      Number(produto.margem_valor || 0) >= 0 ? "text-purple-600" : "text-red-600"
                    }`}
                  >
                    {formatBRL(produto.margem_valor)}
                  </TableCell>
                  <TableCell
                    className={`text-right font-bold ${
                      Number(produto.margem_percentual || 0) >= 0 ? "text-emerald-600" : "text-red-600"
                    }`}
                  >
                    {Number(produto.margem_percentual || 0).toFixed(1)}%
                  </TableCell>
                  <TableCell className="text-right">{formatBRL(produto.preco_medio_venda)}</TableCell>
                  <TableCell className="text-right">
                    <Badge variant="outline">{Number(produto.giro_estoque || 0).toFixed(1)}x</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
