import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, Bell, CheckCircle } from "lucide-react";

function formatDateSP(value) {
  if (!value) return "—";
  const dt = new Date(value);
  return Number.isNaN(dt.getTime())
    ? "—"
    : dt.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
}

function formatDateTimeSP(value) {
  if (!value) return "—";
  const dt = new Date(value);
  return Number.isNaN(dt.getTime())
    ? "—"
    : dt.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
}

function formatBRL(value) {
  return Number(value || 0).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function ContratoHistoryDialog({ contrato, open, onOpenChange }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto w-full">
        <DialogHeader>
          <DialogTitle>Histórico do Contrato {contrato?.numero_contrato}</DialogTitle>
        </DialogHeader>
        {contrato && (
          <div className="space-y-6">
            {contrato.historico_renovacoes && contrato.historico_renovacoes.length > 0 && (
              <div>
                <h4 className="font-semibold mb-3 flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 text-blue-600" />
                  Renovações e Reajustes
                </h4>
                <div className="space-y-2">
                  {contrato.historico_renovacoes.map((renovacao, idx) => (
                    <Card key={idx} className="p-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-semibold">{renovacao.observacao}</p>
                          <p className="text-sm text-slate-600">
                            {formatDateSP(renovacao.data_renovacao)} - Por {renovacao.usuario}
                          </p>
                          <div className="text-sm mt-2">
                            <p>
                              Valor anterior:{" "}
                              <span className="font-semibold">
                                R$ {formatBRL(renovacao.valor_anterior)}
                              </span>
                            </p>
                            <p>
                              Valor novo:{" "}
                              <span className="font-semibold text-green-600">
                                R$ {formatBRL(renovacao.valor_novo)}
                              </span>
                            </p>
                            {renovacao.percentual_reajuste > 0 && (
                              <div className="flex items-center gap-1 mt-1">
                                <span>Reajuste:</span>
                                <Badge className="bg-blue-100 text-blue-700">
                                  {renovacao.percentual_reajuste}% ({renovacao.indice_utilizado})
                                </Badge>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {contrato.alertas_enviados && contrato.alertas_enviados.length > 0 && (
              <div>
                <h4 className="font-semibold mb-3 flex items-center gap-2">
                  <Bell className="w-4 h-4 text-orange-600" />
                  Alertas Enviados
                </h4>
                <div className="space-y-2">
                  {contrato.alertas_enviados.map((alerta, idx) => (
                    <Card key={idx} className="p-3 bg-orange-50 border-orange-200">
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="font-semibold text-orange-900">{alerta.tipo}</p>
                          <p className="text-sm text-orange-700">
                            Enviado em {formatDateTimeSP(alerta.data_envio)}
                          </p>
                          <p className="text-xs text-orange-600">Para: {alerta.destinatario}</p>
                        </div>
                        {alerta.enviado && <CheckCircle className="w-5 h-5 text-green-600" />}
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
