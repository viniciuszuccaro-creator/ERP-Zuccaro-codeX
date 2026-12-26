import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { TrendingUp, CheckCircle, AlertCircle, Download } from "lucide-react";
import ExportButton from "@/components/ExportButton";
import usePermissions from "@/components/lib/usePermissions";

function formatBRL(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default function CanaisPerformanceTable({
  metricas = {},
  totalGeralPedidos = 0,
  CORES = {},
  podeExportar,
}) {
  const { canExport, isLoading: permLoading } = usePermissions();
  const allowExportar =
    typeof podeExportar === "boolean"
      ? podeExportar
      : !permLoading && Boolean(canExport?.("Cadastros"));

  const listaMetricas = Object.values(metricas || {});
  const sorted = [...listaMetricas].sort((a, b) => Number(b.totalPedidos || 0) - Number(a.totalPedidos || 0));

  return (
    <Card className="mb-6">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            Performance por Canal
          </CardTitle>
          {allowExportar ? (
            <ExportButton
              data={listaMetricas.map((m) => ({
                Canal: m.nome,
                Tipo: m.tipo,
                Ativo: m.ativo ? "Sim" : "Não",
                "Total Pedidos": m.totalPedidos,
                "Valor Total": m.valorTotal,
                "Pedidos Aprovados": m.pedidosAprovados,
                "Taxa Conversão (%)": Number(m.taxaConversao || 0).toFixed(2),
                "Ticket Médio": Number(m.ticketMedio || 0).toFixed(2),
              }))}
              filename="performance-canais-origem"
              className="bg-green-600 hover:bg-green-700"
              data-action="Cadastros.ParametroOrigemPedido.exportar"
              data-sensitive="true"
            >
              <Download className="w-4 h-4 mr-2" />
              Exportar
            </ExportButton>
          ) : (
            <button
              type="button"
              data-testid="btn-exportar-canais-disabled"
              disabled
              className="h-9 px-3 rounded-md bg-green-600 text-white text-sm font-medium flex items-center opacity-50"
            >
              <Download className="w-4 h-4 mr-2" />
              Exportar
            </button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {sorted.map((metrica, idx) => {
            const participacao =
              totalGeralPedidos > 0 ? (Number(metrica.totalPedidos || 0) / totalGeralPedidos) * 100 : 0;
            return (
              <div key={metrica.canal || idx} className="p-4 border rounded-lg hover:bg-slate-50 transition-colors">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-2">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: CORES[metrica.cor] || "#3b82f6" }}
                    />
                    <div>
                      <p className="font-semibold text-slate-900">{metrica.nome}</p>
                      <div className="flex gap-2 mt-1">
                        <Badge variant="outline" className="text-xs">
                          {metrica.tipo}
                        </Badge>
                        {metrica.ativo ? (
                          <Badge className="bg-green-100 text-green-700 text-xs">
                            <CheckCircle className="w-3 h-3 mr-1" /> Ativo
                          </Badge>
                        ) : (
                          <Badge className="bg-gray-100 text-gray-700 text-xs">
                            <AlertCircle className="w-3 h-3 mr-1" /> Inativo
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 md:gap-6 text-right">
                    <div>
                      <p className="text-xs text-slate-600">Pedidos</p>
                      <p className="text-lg font-bold text-blue-600">{metrica.totalPedidos}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-600">Valor Total</p>
                      <p className="text-lg font-bold text-green-600">
                        {formatBRL(metrica.valorTotal)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-600">Conversão</p>
                      <p className="text-lg font-bold text-purple-600">
                        {Number(metrica.taxaConversao || 0).toFixed(0)}%
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-600">Ticket Médio</p>
                      <p className="text-lg font-bold text-orange-600">
                        {formatBRL(metrica.ticketMedio)}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="mt-2">
                  <div className="flex justify-between text-xs text-slate-600 mb-1">
                    <span>Participação</span>
                    <span>{participacao.toFixed(1)}%</span>
                  </div>
                  <Progress value={participacao} className="h-2" />
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
