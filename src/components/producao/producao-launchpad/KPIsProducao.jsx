import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, Clock, CheckCircle, TrendingUp } from "lucide-react";
import { fromCadastroStatusValue, kpiCardInteractionProps } from "@/components/lib/kpiCardState";

export default function KPIsProducao({
  totalOPs,
  opsLiberadas,
  opsEmProducao,
  opsFinalizadas,
  onCardClick = null,
}) {
  const totalKpi = fromCadastroStatusValue(totalOPs, { readySubtitle: 'no sistema', zeroSubtitle: '0 OPs (confirmado)' });
  const liberadasKpi = fromCadastroStatusValue(opsLiberadas, { readySubtitle: 'liberadas', zeroSubtitle: '0 liberadas (confirmado)' });
  const producaoKpi = fromCadastroStatusValue(opsEmProducao, { readySubtitle: 'em andamento', zeroSubtitle: '0 em produção (confirmado)' });
  const finalizadasKpi = fromCadastroStatusValue(opsFinalizadas, { readySubtitle: 'concluídas', zeroSubtitle: '0 finalizadas (confirmado)' });

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
      <Card
        className="border-0 shadow-sm"
        data-kpi-card="ops-total"
        data-kpi-state={totalKpi.status}
        {...kpiCardInteractionProps('ops-total', onCardClick)}
      >
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium">Total OPs</CardTitle>
          <Package className="w-4 h-4 text-orange-600" />
        </CardHeader>
        <CardContent className="px-3 pb-2">
          <div className="text-2xl font-bold text-orange-600">{totalKpi.displayValue}</div>
          <p className="text-xs text-slate-500">{totalKpi.subtitle}</p>
        </CardContent>
      </Card>

      <Card
        className="border-0 shadow-sm bg-yellow-50"
        data-kpi-card="ops-liberadas"
        data-kpi-state={liberadasKpi.status}
        {...kpiCardInteractionProps('ops-liberadas', onCardClick)}
      >
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium">Liberadas</CardTitle>
          <Clock className="w-4 h-4 text-yellow-600" />
        </CardHeader>
        <CardContent className="px-3 pb-2">
          <div className="text-2xl font-bold text-yellow-700">{liberadasKpi.displayValue}</div>
          <p className="text-xs text-slate-500">{liberadasKpi.subtitle}</p>
        </CardContent>
      </Card>

      <Card
        className="border-0 shadow-sm bg-sky-50"
        data-kpi-card="ops-producao"
        data-kpi-state={producaoKpi.status}
        {...kpiCardInteractionProps('ops-producao', onCardClick)}
      >
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium">Produção</CardTitle>
          <TrendingUp className="w-4 h-4 text-sky-600" />
        </CardHeader>
        <CardContent className="px-3 pb-2">
          <div className="text-2xl font-bold text-sky-700">{producaoKpi.displayValue}</div>
          <p className="text-xs text-slate-500">{producaoKpi.subtitle}</p>
        </CardContent>
      </Card>

      <Card
        className="border-0 shadow-sm bg-green-50"
        data-kpi-card="ops-finalizadas"
        data-kpi-state={finalizadasKpi.status}
        {...kpiCardInteractionProps('ops-finalizadas', onCardClick)}
      >
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium">Finalizadas</CardTitle>
          <CheckCircle className="w-4 h-4 text-green-600" />
        </CardHeader>
        <CardContent className="px-3 pb-2">
          <div className="text-2xl font-bold text-green-700">{finalizadasKpi.displayValue}</div>
          <p className="text-xs text-slate-500">{finalizadasKpi.subtitle}</p>
        </CardContent>
      </Card>
    </div>
  );
}