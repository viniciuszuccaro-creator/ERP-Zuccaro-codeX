import React from 'react';
import { Clock } from 'lucide-react';

const spDateTimeFmt = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

const nf2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatarDataHoraSP(valor) {
  if (!valor) return '—';
  const dt = new Date(valor);
  if (Number.isNaN(dt.getTime())) return '—';
  return spDateTimeFmt.format(dt);
}

export default function ApontamentoHistorico({ apontamentos = [] }) {
  if (!Array.isArray(apontamentos) || apontamentos.length === 0) return null;

  const ordenados = [...apontamentos]
    .sort((a, b) => new Date(b?.data_hora || 0).getTime() - new Date(a?.data_hora || 0).getTime())
    .slice(0, 10);

  return (
    <div data-testid="apontamento-historico" className="mt-6 pt-6 border-t">
      <h3 className="font-semibold mb-3 text-sm">Histórico de Apontamentos</h3>
      <div className="space-y-2">
        {ordenados.map((apt, idx) => (
          <div key={apt?.id ?? idx} className="flex items-start gap-3 p-3 bg-slate-50 rounded text-sm">
            <Clock className="w-4 h-4 text-slate-400 mt-0.5" />
            <div className="flex-1">
              <div className="flex justify-between">
                <span className="font-medium">
                  {apt.item_elemento || '—'} - {apt.setor || '—'}
                </span>
                <span data-testid={`apt-data-${idx}`} className="text-xs text-slate-500">
                  {formatarDataHoraSP(apt.data_hora)}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1">
                Produzido: {apt.quantidade_produzida ?? 0} un ({nf2.format(Number(apt.peso_produzido_kg) || 0)} kg)
                {Number(apt.quantidade_refugada) > 0 && ` • Refugo: ${apt.quantidade_refugada} un`}
              </p>
              {apt.observacoes && <p className="text-xs text-slate-500 mt-1 italic">{apt.observacoes}</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
