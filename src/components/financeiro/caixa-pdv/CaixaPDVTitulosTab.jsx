import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import usePermissions from "@/components/lib/usePermissions";

function formatBRL(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default function CaixaPDVTitulosTab({
  tipo = "receber",
  titulos = [],
  liquidarTitulo,
  contextoValido = false,
  podeLiquidarTitulos,
}) {
  const { hasPermission, isLoading: permLoading } = usePermissions();
  const podeLiquidarRBAC =
    typeof podeLiquidarTitulos === "boolean"
      ? podeLiquidarTitulos
      : !permLoading && Boolean(hasPermission?.("Financeiro", "CaixaPDV", "baixar"));

  const isTipoReceber = tipo === "receber";
  const listaTitulos = Array.isArray(titulos) ? titulos : [];
  const acaoBloqueada = !contextoValido || !podeLiquidarRBAC || Boolean(liquidarTitulo?.isPending);

  return (
    <Card>
      <CardContent className="p-0 overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{isTipoReceber ? "Cliente" : "Fornecedor"}</TableHead>
              <TableHead>Descrição</TableHead>
              <TableHead>Valor</TableHead>
              <TableHead>Ação</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {listaTitulos.map((c) => (
              <TableRow key={c.id}>
                <TableCell>{isTipoReceber ? c.cliente : c.fornecedor}</TableCell>
                <TableCell>{c.descricao}</TableCell>
                <TableCell className={`font-bold ${isTipoReceber ? "text-green-600" : "text-red-600"}`}>
                  {formatBRL(c.valor || 0)}
                </TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      data-testid={`liquidar-dinheiro-${c.id}`}
                      className={`px-2.5 py-1 rounded text-xs font-medium text-white disabled:opacity-50 ${
                        isTipoReceber ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"
                      }`}
                      disabled={acaoBloqueada}
                      onClick={() => liquidarTitulo?.mutate?.({ titulo: c, tipo, forma: "Dinheiro" })}
                    >
                      Dinheiro
                    </button>
                    <button
                      type="button"
                      data-testid={`liquidar-pix-${c.id}`}
                      className={`px-2.5 py-1 rounded text-xs font-medium text-white disabled:opacity-50 ${
                        isTipoReceber ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"
                      }`}
                      disabled={acaoBloqueada}
                      onClick={() => liquidarTitulo?.mutate?.({ titulo: c, tipo, forma: "PIX" })}
                    >
                      PIX
                    </button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
