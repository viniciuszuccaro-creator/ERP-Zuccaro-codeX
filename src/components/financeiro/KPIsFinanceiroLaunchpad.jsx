import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, TrendingDown, DollarSign, AlertCircle } from 'lucide-react';
import { fromCadastroStatusValue, kpiCardInteractionProps } from '@/components/lib/kpiCardState';

export default function KPIsFinanceiroLaunchpad({
  receberPendente,
  pagarPendente,
  saldo,
  contasReceberVencidas,
  contasPagarVencidas,
  onCardClick = null,
}) {
  const receberKpi = fromCadastroStatusValue(receberPendente, {
    format: 'currency',
    readySubtitle: typeof contasReceberVencidas === 'number' && contasReceberVencidas > 0
      ? `${contasReceberVencidas} venc.`
      : 'em aberto',
    zeroSubtitle: 'R$ 0,00 (confirmado)',
  });
  const pagarKpi = fromCadastroStatusValue(pagarPendente, {
    format: 'currency',
    readySubtitle: typeof contasPagarVencidas === 'number' && contasPagarVencidas > 0
      ? `${contasPagarVencidas} venc.`
      : 'em aberto',
    zeroSubtitle: 'R$ 0,00 (confirmado)',
  });
  const saldoKpi = fromCadastroStatusValue(saldo, {
    format: 'currency',
    readySubtitle: 'previsto',
    zeroSubtitle: 'R$ 0,00 (confirmado)',
  });
  const totalVencidas = (typeof contasReceberVencidas === 'number' && typeof contasPagarVencidas === 'number')
    ? contasReceberVencidas + contasPagarVencidas
    : null;
  const alertasKpi = fromCadastroStatusValue(totalVencidas, {
    readySubtitle: 'Vencidas',
    zeroSubtitle: '0 vencidas (confirmado)',
  });

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
      <Card
        className="border-0 shadow-sm min-h-[90px] transition-shadow hover:shadow-md"
        data-kpi-card="receber"
        data-kpi-state={receberKpi.status}
        {...kpiCardInteractionProps('receber', onCardClick)}
      >
        <CardHeader className="flex flex-row items-center justify-between pb-1 px-3 pt-2">
          <CardTitle className="text-xs font-medium text-slate-600 truncate">A Receber</CardTitle>
          <TrendingUp className="w-3.5 h-3.5 text-green-600 flex-shrink-0" />
        </CardHeader>
        <CardContent className="px-3 pb-2">
          <div className="text-base font-bold text-green-700 truncate">{receberKpi.displayValue}</div>
          <p className={`text-xs ${contasReceberVencidas > 0 ? 'text-red-600' : 'text-slate-500'}`}>{receberKpi.subtitle}</p>
        </CardContent>
      </Card>

      <Card
        className="border-0 shadow-sm min-h-[90px] transition-shadow hover:shadow-md"
        data-kpi-card="pagar"
        data-kpi-state={pagarKpi.status}
        {...kpiCardInteractionProps('pagar', onCardClick)}
      >
        <CardHeader className="flex flex-row items-center justify-between pb-1 px-3 pt-2">
          <CardTitle className="text-xs font-medium text-slate-600 truncate">A Pagar</CardTitle>
          <TrendingDown className="w-3.5 h-3.5 text-red-600 flex-shrink-0" />
        </CardHeader>
        <CardContent className="px-3 pb-2">
          <div className="text-base font-bold text-red-600 truncate">{pagarKpi.displayValue}</div>
          <p className={`text-xs ${contasPagarVencidas > 0 ? 'text-red-600' : 'text-slate-500'}`}>{pagarKpi.subtitle}</p>
        </CardContent>
      </Card>

      <Card
        className="border-0 shadow-sm min-h-[90px] transition-shadow hover:shadow-md"
        data-kpi-card="saldo"
        data-kpi-state={saldoKpi.status}
        {...kpiCardInteractionProps('saldo', onCardClick)}
      >
        <CardHeader className="flex flex-row items-center justify-between pb-1 px-3 pt-2">
          <CardTitle className="text-xs font-medium text-slate-600 truncate">Saldo Prev.</CardTitle>
          <DollarSign className={`w-3.5 h-3.5 flex-shrink-0 ${saldo >= 0 ? 'text-emerald-600' : 'text-orange-600'}`} />
        </CardHeader>
        <CardContent className="px-3 pb-2">
          <div className={`text-base font-bold truncate ${saldo >= 0 ? 'text-emerald-700' : 'text-orange-600'}`}>
            {saldoKpi.displayValue}
          </div>
          <p className="text-xs text-slate-500">{saldoKpi.subtitle}</p>
        </CardContent>
      </Card>

      <Card
        className="border-0 shadow-sm min-h-[90px] transition-shadow hover:shadow-md"
        data-kpi-card="alertas"
        data-kpi-state={alertasKpi.status}
        {...kpiCardInteractionProps('alertas', onCardClick)}
      >
        <CardHeader className="flex flex-row items-center justify-between pb-1 px-3 pt-2">
          <CardTitle className="text-xs font-medium text-slate-600 truncate">Alertas</CardTitle>
          <AlertCircle className="w-3.5 h-3.5 text-orange-600 flex-shrink-0" />
        </CardHeader>
        <CardContent className="px-3 pb-2">
          <div className="text-base font-bold text-orange-600">{alertasKpi.displayValue}</div>
          <p className="text-xs text-slate-500">{alertasKpi.subtitle}</p>
        </CardContent>
      </Card>
    </div>
  );
}