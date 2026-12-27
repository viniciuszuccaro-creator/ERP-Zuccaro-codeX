import React, { Suspense } from "react";
import { createPageUrl } from "@/utils";
import { AlertCircle } from "lucide-react";
import ErrorBoundary from "@/components/lib/ErrorBoundary";

const StatsSection = React.lazy(() => import("@/components/dashboard/StatsSection"));
const KPIsOperacionaisSection = React.lazy(() =>
  import("@/components/dashboard/KPIsOperacionaisSection")
);
const SecondaryKPIsSection = React.lazy(() =>
  import("@/components/dashboard/SecondaryKPIsSection")
);
const ChartsSection = React.lazy(() => import("@/components/dashboard/ChartsSection"));
const PedidosResumoPanel = React.lazy(() =>
  import("@/components/dashboard/PedidosResumoPanel")
);
const FinancialSummary = React.lazy(() =>
  import("@/components/dashboard/FinancialSummary")
);
const WidgetEstoqueCritico = React.lazy(() =>
  import("@/components/estoque/WidgetEstoqueCritico")
);
const DashboardAcoesRapidas = React.lazy(() =>
  import("@/components/dashboard/DashboardAcoesRapidas")
);
const DashboardIAInsightsStrip = React.lazy(() =>
  import("@/components/dashboard/DashboardIAInsightsStrip")
);
const DashboardMetasProgress = React.lazy(() =>
  import("@/components/dashboard/DashboardMetasProgress")
);

const Skel = ({ h = 32 }) => (
  <div
    style={{ height: `${h * 4}px` }}
    className="rounded bg-slate-100 animate-pulse w-full"
  />
);

function Slot({ Component, fallbackH = 32, componentProps = {} }) {
  return (
    <div className="w-full">
      <ErrorBoundary>
        <Suspense fallback={<Skel h={fallbackH} />}>
          <Component {...componentProps} />
        </Suspense>
      </ErrorBoundary>
    </div>
  );
}

export default function DashboardResumoTab({
  statsCards = [],
  kpisOperacionais = [],
  kpiCards = [],
  pedidosRecentes = [],
  pedidosPendentes = [],
  pedidosAguardandoAprovacao = [],
  produtosBaixoEstoque = 0,
  receitasPendentes = 0,
  despesasPendentes = 0,
  fluxoCaixa = 0,
  fluxo7Dias = [],
  anomaliasIA = {},
  previsoesIA = {},
  canSeeComercial = false,
  canSeeExpedicao = false,
  canSeeFinanceiro = false,
  metas,
  entregasPendentes,
  canSeeEstoque = false,
  onDrillDown,
  empresaId,
}) {
  const preds14 = (previsoesIA?.previsoes || []).filter(
    (p) => p.risco_ruptura && p.risco_ruptura !== "baixo"
  ).length;
  const anomList = anomaliasIA?.details || [];
  const anomResumo = anomList.reduce((acc, i) => {
    const key = i.severity || "baixo";
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="w-full h-full space-y-6 mt-4">
      {(canSeeFinanceiro || canSeeEstoque) && (
        <Slot
          Component={DashboardIAInsightsStrip}
          fallbackH={8}
          componentProps={{
            anomaliasIA: canSeeFinanceiro ? anomaliasIA : undefined,
            previsoesIA: canSeeEstoque ? previsoesIA : undefined,
          }}
        />
      )}

      <Slot
        Component={StatsSection}
        fallbackH={24}
        componentProps={{ statsCards, empresaId }}
      />

      <Slot
        Component={KPIsOperacionaisSection}
        fallbackH={20}
        componentProps={{ kpis: kpisOperacionais }}
      />

      {kpiCards && kpiCards.length > 0 && (
        <Slot
          Component={SecondaryKPIsSection}
          fallbackH={16}
          componentProps={{ kpis: kpiCards }}
        />
      )}

      <Slot
        Component={DashboardAcoesRapidas}
        fallbackH={20}
        componentProps={{
          pedidosAguardandoAprovacao,
          produtosBaixoEstoque,
          entregasPendentes,
          receitasPendentes,
          despesasPendentes,
          canSeeComercial,
          canSeeEstoque,
          canSeeFinanceiro,
          canSeeExpedicao,
          onDrillDown,
        }}
      />

      {canSeeComercial && (
        <Slot
          Component={PedidosResumoPanel}
          fallbackH={24}
          componentProps={{
            pedidosRecentes,
            pedidosPendentes,
            pedidosAguardandoAprovacao,
            onVerTodos: () => onDrillDown?.(createPageUrl("Comercial")),
          }}
        />
      )}

      {canSeeFinanceiro && (
        <Slot
          Component={FinancialSummary}
          fallbackH={20}
          componentProps={{
            receitasPendentes,
            despesasPendentes,
            fluxoCaixa,
          }}
        />
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {canSeeEstoque && (
          <Slot
            Component={WidgetEstoqueCritico}
            fallbackH={20}
            componentProps={{
              preds14Count: preds14,
              count: produtosBaixoEstoque,
              onNavigate: () => onDrillDown?.(createPageUrl("Estoque")),
            }}
          />
        )}
        {canSeeFinanceiro && metas && (
          <Slot
            Component={DashboardMetasProgress}
            fallbackH={20}
            componentProps={{
              totalVendas: metas.totalVendas,
              metaVendasMensal: metas.metaVendasMensal,
              entregasConcluidas: canSeeExpedicao ? metas.entregasConcluidas : undefined,
              metaEntregasMensal: canSeeExpedicao ? metas.metaEntregasMensal : undefined,
              taxaInadimplencia: metas.taxaInadimplencia,
              metaInadimplenciaMax: metas.metaInadimplenciaMax,
            }}
          />
        )}
      </div>

      {canSeeFinanceiro && anomResumo.alto > 0 && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-semibold flex items-center gap-2 text-red-800">
            <AlertCircle className="w-4 h-4 text-red-600" />
            {anomResumo.alto} anomalias críticas detectadas
          </p>
        </div>
      )}

      {fluxo7Dias && fluxo7Dias.length > 0 && (
        <Slot
          Component={ChartsSection}
          fallbackH={32}
          componentProps={{
            vendasUltimos30Dias: [],
            fluxo7Dias,
          }}
        />
      )}
    </div>
  );
}
