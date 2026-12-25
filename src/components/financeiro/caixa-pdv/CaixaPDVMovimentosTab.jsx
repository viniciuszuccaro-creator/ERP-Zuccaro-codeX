import React, { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

function formatBRL(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatHoraSP(dataISO) {
  if (!dataISO) return "-";
  const d = new Date(dataISO);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleTimeString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function CaixaPDVMovimentosTab({
  movimentosHoje = [],
  somatoriaFormasPagamento = {},
  pedidos = [],
}) {
  // O(1): mapa de pedidos para reconciliação com movimentos (antes O(n²) por linha)
  const pedidosMap = useMemo(
    () => new Map((Array.isArray(pedidos) ? pedidos : []).map((p) => [p.id, p])),
    [pedidos]
  );

  const formasEntries = Object.entries(somatoriaFormasPagamento || {});
  const listaMovimentos = Array.isArray(movimentosHoje) ? movimentosHoje : [];

  return (
    <>
      <Card className="mb-4">
        <CardHeader>
          <CardTitle className="text-base">Somatória por Forma de Pagamento</CardTitle>
        </CardHeader>
        <CardContent>
          {formasEntries.length === 0 ? (
            <p className="text-sm text-slate-500">Nenhuma movimentação registrada.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {formasEntries.map(([forma, valores]) => {
                const entradas = Number(valores?.entradas || 0);
                const saidas = Number(valores?.saidas || 0);
                const total = Number(valores?.total || 0);
                return (
                  <Card key={forma} className="border-2">
                    <CardContent className="p-3">
                      <p className="font-semibold text-sm mb-2">{forma}</p>
                      <div className="flex justify-between text-sm">
                        <span className="text-green-600">+{formatBRL(entradas)}</span>
                        <span className="text-red-600">-{formatBRL(saidas)}</span>
                      </div>
                      <p className={`font-bold mt-1 ${total >= 0 ? "text-green-600" : "text-red-600"}`}>
                        Total: {formatBRL(total)}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Hora</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead className="text-right">Valor</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {listaMovimentos.map((m) => {
                const pedidoVinculado = pedidosMap.get(m.pedido_id);
                const isEntrada = m.tipo_movimento === "Entrada";
                return (
                  <TableRow key={m.id}>
                    <TableCell>{formatHoraSP(m.data_movimento)}</TableCell>
                    <TableCell>
                      <Badge className={isEntrada ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}>
                        {m.tipo_movimento}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{m.descricao || ""}</p>
                        {pedidoVinculado && (
                          <div className="text-xs text-slate-600 mt-1 space-y-0.5">
                            <p>
                              Pedido: <strong>{pedidoVinculado.numero_pedido}</strong>
                            </p>
                            <p>
                              Cliente: <strong>{pedidoVinculado.cliente_nome}</strong>
                            </p>
                            <p>
                              Pagto: <strong>{m.forma_pagamento}</strong>
                            </p>
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className={`text-right font-bold ${isEntrada ? "text-green-600" : "text-red-600"}`}>
                      {isEntrada ? "+" : "-"}
                      {formatBRL(m.valor || 0)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
