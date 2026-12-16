import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Clock, Package, Truck, CheckCircle2 } from 'lucide-react';
import { kpiCardInteractionProps, resolveKpiCardState } from '@/components/lib/kpiCardState';

export default function KPIsExpedicao({ statusCounts, onCardClick = null }) {
  const unavailable = Boolean(statusCounts?.unavailable);
  const isLoading = Boolean(statusCounts?.loading);
  const denied = Boolean(statusCounts?.denied);
  const missingContext = Boolean(statusCounts?.missingContext);

  const items = [
    { key: 'aguardando', label: 'Aguardando', tone: 'text-yellow-700', valueTone: 'text-yellow-800', Icon: Clock, iconTone: 'text-yellow-500' },
    { key: 'separacao', label: 'Separando', tone: 'text-sky-700', valueTone: 'text-sky-800', Icon: Package, iconTone: 'text-sky-500' },
    { key: 'pronto', label: 'Pronto', tone: 'text-blue-700', valueTone: 'text-blue-800', Icon: CheckCircle2, iconTone: 'text-blue-500' },
    { key: 'transito', label: 'Trânsito', tone: 'text-orange-700', valueTone: 'text-orange-800', Icon: Truck, iconTone: 'text-orange-500' },
    { key: 'entregue', label: 'Entregue', tone: 'text-green-700', valueTone: 'text-green-800', Icon: CheckCircle2, iconTone: 'text-green-500' },
  ];

  return (
    <div
      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 min-h-[90px]"
      data-kpis-unavailable={unavailable ? 'true' : 'false'}
      role="status"
    >
      {items.map(({ key, label, tone, valueTone, Icon, iconTone }) => {
        const raw = statusCounts?.[key];
        const kpi = resolveKpiCardState({
          hasContext: !missingContext,
          hasPermission: !denied,
          isLoading,
          value: unavailable ? null : (typeof raw === 'number' ? raw : null),
          readySubtitle: 'entregas',
          zeroSubtitle: '0 entregas (confirmado)',
          unavailableSubtitle: 'Contagem indisponível',
        });
        return (
          <Card
            key={key}
            className="border-0 shadow-sm"
            data-kpi-card={key}
            data-kpi-state={kpi.status}
            {...kpiCardInteractionProps(key, onCardClick)}
          >
            <CardContent className="p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className={`text-xs font-medium ${tone}`}>{label}</p>
                  <p className={`text-2xl font-bold tabular-nums ${kpi.isUnavailable ? 'text-amber-800' : valueTone}`}>
                    {kpi.displayValue}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">{kpi.subtitle}</p>
                </div>
                <Icon className={`w-7 h-7 ${iconTone} opacity-30 shrink-0`} />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
