import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Clock, Package, Truck, CheckCircle2, AlertTriangle } from 'lucide-react';
import {
  computeKPIsExpedicao,
  EXPEDICAO_FETCH_LIMIT,
  EXPEDICAO_TRUNCATION_THRESHOLD,
} from '@/components/lib/expedicaoKpiPolicy';

export { computeKPIsExpedicao, EXPEDICAO_FETCH_LIMIT, EXPEDICAO_TRUNCATION_THRESHOLD };

function KpiValue({ value, unavailable, state }) {
  if (state === 'loading') {
    return (
      <span aria-label="Carregando contagem" className="text-2xl font-bold tabular-nums text-slate-500">
        ...
      </span>
    );
  }
  if (unavailable || value == null) {
    return (
      <span aria-label="Contagem indisponível" className="text-2xl font-bold tabular-nums text-amber-800">
        —
      </span>
    );
  }
  return <span className="text-2xl font-bold tabular-nums">{value}</span>;
}

export default function KPIsExpedicao({ statusCounts }) {
  const unavailable = Boolean(statusCounts?.unavailable);
  const state = statusCounts?.state || (unavailable ? 'error' : 'ready');
  const amostraTruncada = Boolean(statusCounts?.amostraTruncada);

  const items = [
    { key: 'aguardando', label: 'Aguardando', tone: 'text-yellow-600', valueTone: 'text-yellow-700', Icon: Clock, iconTone: 'text-yellow-500' },
    { key: 'separacao', label: 'Separando', tone: 'text-blue-600', valueTone: 'text-blue-700', Icon: Package, iconTone: 'text-blue-500' },
    { key: 'pronto', label: 'Pronto', tone: 'text-sky-600', valueTone: 'text-sky-700', Icon: CheckCircle2, iconTone: 'text-sky-500' },
    { key: 'transito', label: 'Trânsito', tone: 'text-orange-600', valueTone: 'text-orange-700', Icon: Truck, iconTone: 'text-orange-500' },
    { key: 'entregue', label: 'Entregue', tone: 'text-green-600', valueTone: 'text-green-700', Icon: CheckCircle2, iconTone: 'text-green-500' },
  ];

  return (
    <div className="w-full space-y-2">
      <div
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2"
        data-kpis-unavailable={unavailable ? 'true' : 'false'}
        data-kpis-state={state}
        data-kpis-truncated={amostraTruncada ? 'true' : 'false'}
        role="status"
      >
        {items.map(({ key, label, tone, valueTone, Icon, iconTone }) => (
          <Card key={key} className="border-0 shadow-sm">
            <CardContent className="p-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className={`text-xs ${tone}`}>{label}</p>
                  <p className={valueTone} data-kpi-key={key}>
                    <KpiValue value={statusCounts?.[key]} unavailable={unavailable} state={state} />
                  </p>
                </div>
                <Icon className={`w-7 h-7 ${iconTone} opacity-30`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      {amostraTruncada && (
        <div
          className="flex items-center gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs text-amber-900"
          data-kpis-truncation-banner="true"
          role="status"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
          <span>
            Amostra limitada a {statusCounts?.loadedCount ?? 0} entregas
            {typeof statusCounts?.totalOficial === 'number' ? ` de ${statusCounts.totalOficial} oficiais` : ''} — os
            contadores por status refletem apenas a amostra carregada.
          </span>
        </div>
      )}
    </div>
  );
}

