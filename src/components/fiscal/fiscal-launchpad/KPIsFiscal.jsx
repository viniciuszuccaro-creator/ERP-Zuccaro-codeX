import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, CheckCircle, XCircle, Clock, AlertCircle } from "lucide-react";
import { resolveFiscalKpiLabel } from "@/components/fiscal/fiscal-launchpad/fiscalLaunchpadKpis";

function KpiValue({ value, displayState }) {
  const shown = resolveFiscalKpiLabel({ displayState, value });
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
 *   total?: number|null,
 *   autorizadas?: number|null,
 *   rascunho?: number|null,
 *   rejeitadas?: number|null,
 *   canceladas?: number|null,
 *   amostraLimitada?: boolean,
 *   unavailable?: boolean,
 *   displayState?: 'loading'|'error'|'unavailable'|'amostra'|'ready',
 * }} [props]
 */
export default function KPIsFiscal(props = {}) {
  const {
    total,
    autorizadas,
    rascunho,
    rejeitadas,
    canceladas,
    amostraLimitada = false,
    unavailable = false,
    displayState: displayStateProp,
  } = props;
  const partial = Boolean(amostraLimitada);
  const blocked = Boolean(unavailable);
  const displayState = displayStateProp
    || (blocked ? 'unavailable' : partial ? 'amostra' : 'ready');

  const cards = [
    { key: 'total', label: 'Total', value: total, Icon: FileText, tone: 'text-slate-900', sub: 'NF-e', bg: '' },
    { key: 'autorizadas', label: 'Autorizadas', value: autorizadas, Icon: CheckCircle, tone: 'text-green-700', iconTone: 'text-green-600', bg: 'bg-green-50' },
    { key: 'rascunho', label: 'Rascunho', value: rascunho, Icon: Clock, tone: 'text-yellow-700', iconTone: 'text-yellow-600', bg: 'bg-yellow-50' },
    { key: 'rejeitadas', label: 'Rejeitadas', value: rejeitadas, Icon: XCircle, tone: 'text-red-700', iconTone: 'text-red-600', bg: 'bg-red-50' },
    { key: 'canceladas', label: 'Canceladas', value: canceladas, Icon: AlertCircle, tone: 'text-slate-700', iconTone: 'text-slate-600', bg: 'bg-slate-100' },
  ];

  return (
    <div
      className="grid grid-cols-2 md:grid-cols-5 gap-1.5"
      data-kpis-amostra-limitada={partial ? 'true' : 'false'}
      data-kpis-unavailable={blocked || displayState === 'unavailable' ? 'true' : 'false'}
      data-kpis-display={displayState}
      title={partial ? 'Cobertura parcial: amostra da listagem; zeros não confirmados' : undefined}
      role="status"
    >
      {cards.map(({ key, label, value, Icon, tone, iconTone, bg, sub }) => (
        <Card key={key} className={`border-0 shadow-sm ${bg || ''}`.trim()}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
            <CardTitle className="text-xs font-medium">
              {label}
              {partial && displayState === 'amostra' ? (
                <span className="ml-1 text-[10px] font-normal text-amber-700">amostra</span>
              ) : null}
            </CardTitle>
            <Icon className={`w-4 h-4 ${iconTone || 'text-slate-600'}`} />
          </CardHeader>
          <CardContent className="px-3 pb-2">
            <div className={tone}>
              <KpiValue value={value} displayState={displayState} />
            </div>
            {sub ? <p className="text-xs text-slate-500">{sub}</p> : null}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
