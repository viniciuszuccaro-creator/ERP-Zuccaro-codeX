import React from 'react';
import { FileText } from 'lucide-react';

const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export function calcularMetricasNotasFiscais(notasList = [], { groupId, empresaId } = {}) {
  const lista = Array.isArray(notasList) ? notasList : [];
  const noEscopo = lista.filter((n) => {
    if (!n) return false;
    if (groupId && (n.group_id ?? n.groupId) !== groupId) return false;
    if (empresaId && (n.empresa_id ?? n.empresaId) !== empresaId) return false;
    return true;
  });

  let autorizadasCents = 0;
  let canceladasCents = 0;

  for (const n of noEscopo) {
    const val = Number(n.valor_total);
    if (!Number.isFinite(val) || val < 0) continue;
    const cents = Math.round(val * 100);
    if (n.status === 'Autorizada') autorizadasCents += cents;
    else if (n.status === 'Cancelada') canceladasCents += cents;
  }

  return {
    totalEmitidas: noEscopo.length,
    totalAutorizada: autorizadasCents / 100,
    totalCancelada: canceladasCents / 100,
  };
}

export default function NotasFiscaisKPIs({ notasList = [], groupId, empresaId }) {
  const { totalEmitidas, totalAutorizada, totalCancelada } = calcularMetricasNotasFiscais(notasList, {
    groupId,
    empresaId,
  });

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="rounded-lg bg-white shadow-md p-6 flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-600">Total Emitidas</p>
          <p data-testid="kpi-nf-total" className="text-2xl font-bold text-slate-900">
            {totalEmitidas}
          </p>
        </div>
        <FileText className="w-8 h-8 text-slate-400" />
      </div>

      <div className="rounded-lg bg-green-50 shadow-md p-6 flex items-center justify-between">
        <div>
          <p className="text-sm text-green-700">Autorizadas</p>
          <p data-testid="kpi-nf-autorizadas" className="text-2xl font-bold text-green-900">
            {brlFormatter.format(totalAutorizada)}
          </p>
        </div>
        <FileText className="w-8 h-8 text-green-600" />
      </div>

      <div className="rounded-lg bg-red-50 shadow-md p-6 flex items-center justify-between">
        <div>
          <p className="text-sm text-red-700">Canceladas</p>
          <p data-testid="kpi-nf-canceladas" className="text-2xl font-bold text-red-900">
            {brlFormatter.format(totalCancelada)}
          </p>
        </div>
        <FileText className="w-8 h-8 text-red-600" />
      </div>
    </div>
  );
}
