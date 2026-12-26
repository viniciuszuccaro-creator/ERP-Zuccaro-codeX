import React from "react";
import { Clock } from "lucide-react";
import TimelineCliente, { ResumoHistorico } from "@/components/cliente/TimelineCliente";

/**
 * Coluna 2 do PainelDinamicoCliente (Regra-Mãe P1).
 * Timeline de atividades do cliente.
 */
export default function PainelClienteColunaHistorico({ clienteId }) {
  return (
    <div className="space-y-4 h-full">
      <div className="rounded-lg border border-slate-200 bg-white shadow-sm h-full">
        <div className="px-4 pt-4 pb-3 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
            <Clock className="w-4 h-4 text-blue-600" />
            Histórico de Atividades
          </h3>
        </div>
        <div className="p-4 overflow-y-auto max-h-[480px]">
          <ResumoHistorico clienteId={clienteId} />
          <div className="mt-4">
            <TimelineCliente clienteId={clienteId} showFilters={false} />
          </div>
        </div>
      </div>
    </div>
  );
}
