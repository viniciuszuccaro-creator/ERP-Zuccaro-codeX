import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, Clock, CheckCircle, TrendingUp } from "lucide-react";
import { resolveProducaoKpiLabel } from "@/components/producao/producao-launchpad/producaoLaunchpadKpis";

function KpiValue({ value, displayState }) {
  const shown = resolveProducaoKpiLabel({ displayState, value });
  if (shown === '…') {
    return (
      <span aria-label="Carregando contagem" className="text-2xl font-bold text-slate-500">
        …
      </span>
    );
  }
  if (shown === 'Erro') {
    return (
      <span aria-label="Erro ao carregar contagem" className="text-2xl font-bold text-red-700">
        Erro
      </span>
    );
  }
  if (shown === '—') {
    return (
      <span aria-label="Contagem indisponível" className="text-2xl font-bold text-amber-800">
        —
      </span>
    );
  }
  return <div className="text-2xl font-bold">{shown}</div>;
}

/**
 * @param {{
 *   totalOPs?: number|null,
 *   opsLiberadas?: number|null,
 *   opsEmProducao?: number|null,
 *   opsFinalizadas?: number|null,
 *   amostraLimitada?: boolean,
 *   totalIsSample?: boolean,
 *   unavailable?: boolean,
 *   displayState?: 'loading'|'error'|'unavailable'|'amostra'|'ready',
 * }} [props]
 */
export default function KPIsProducao(props = {}) {
  const {
    totalOPs,
    opsLiberadas,
    opsEmProducao,
    opsFinalizadas,
    amostraLimitada = false,
    totalIsSample = false,
    unavailable = false,
    displayState: displayStateProp,
  } = props;
  const partial = Boolean(amostraLimitada);
  const totalSample = Boolean(totalIsSample);
  const blocked = Boolean(unavailable);
  const displayState = displayStateProp
    || (blocked ? 'unavailable' : partial ? 'amostra' : 'ready');

  const cards = [
    { key: 'total', label: 'Total OPs', value: totalOPs, Icon: Package, tone: 'text-orange-600', bg: '' },
    { key: 'liberadas', label: 'Liberadas', value: opsLiberadas, Icon: Clock, tone: 'text-yellow-700', iconTone: 'text-yellow-600', bg: 'bg-yellow-50' },
    { key: 'producao', label: 'Produção', value: opsEmProducao, Icon: TrendingUp, tone: 'text-blue-700', iconTone: 'text-blue-600', bg: 'bg-blue-50' },
    { key: 'finalizadas', label: 'Finalizadas', value: opsFinalizadas, Icon: CheckCircle, tone: 'text-green-700', iconTone: 'text-green-600', bg: 'bg-green-50' },
  ];

  return (
    <div
      className="grid grid-cols-2 md:grid-cols-4 gap-1.5"
      data-kpis-amostra-limitada={partial ? 'true' : 'false'}
      data-kpis-unavailable={blocked || displayState === 'unavailable' ? 'true' : 'false'}
      data-kpis-display={displayState}
      title={partial ? 'Cobertura parcial: amostra da listagem; zeros não confirmados' : undefined}
      role="status"
    >
      {cards.map(({ key, label, value, Icon, tone, iconTone, bg }) => (
        <Card key={key} className={`border-0 shadow-sm ${bg || ''}`.trim()}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
            <CardTitle className="text-xs font-medium">
              {label}
              {partial && displayState === 'amostra' && key !== 'total' ? (
                <span className="ml-1 text-[10px] font-normal text-amber-700">amostra</span>
              ) : null}
              {totalSample && displayState === 'amostra' && key === 'total' && value != null ? (
                <span className="ml-1 text-[10px] font-normal text-amber-700">amostra</span>
              ) : null}
            </CardTitle>
            <Icon className={`w-4 h-4 ${iconTone || tone}`} />
          </CardHeader>
          <CardContent className="px-3 pb-2">
            <div className={tone}>
              <KpiValue value={value} displayState={displayState} />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}