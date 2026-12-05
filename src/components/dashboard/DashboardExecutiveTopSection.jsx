import React from "react";
import { ArrowUpRight, CheckCircle2, DollarSign, FileText, Lock, AlertCircle, Loader2 } from "lucide-react";
import DashboardMultiempresaBanner from "@/components/dashboard/DashboardMultiempresaBanner";
import DashboardAlertsBar from "@/components/dashboard/DashboardAlertsBar";
import DashboardKPIStrip from "@/components/dashboard/DashboardKPIStrip";
import DashboardAcoesRapidas from "@/components/dashboard/DashboardAcoesRapidas";

const CORE_SEPARATION_KEYS = ["valor_pedidos", "faturamento_nfe", "recebimentos"];

const SEPARATION_VISUAL = {
  valor_pedidos: { icon: DollarSign, bg: "bg-emerald-50", text: "text-emerald-700" },
  faturamento_nfe: { icon: FileText, bg: "bg-indigo-50", text: "text-indigo-700" },
  recebimentos: { icon: CheckCircle2, bg: "bg-sky-50", text: "text-sky-700" },
};

const SEPARATION_STATE_BADGE = {
  carregando: { label: "Carregando", cls: "bg-sky-50 text-sky-700 border-sky-200" },
  parcial: { label: "Parcial", cls: "bg-amber-50 text-amber-800 border-amber-200" },
  erro: { label: "Indisponível", cls: "bg-red-50 text-red-700 border-red-200" },
  sem_acesso: { label: "Sem acesso", cls: "bg-slate-100 text-slate-600 border-slate-200" },
  sem_contexto: { label: "Sem contexto", cls: "bg-amber-50 text-amber-800 border-amber-200" },
  zero_confirmado: { label: "Zero confirmado", cls: "bg-slate-100 text-slate-700 border-slate-200" },
  ok: { label: "Confirmado", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
};

/**
 * DashboardExecutiveTopSection — bloco superior modular do Dashboard (ref. erp-integra-novo),
 * reunindo contexto multiempresa, alertas confirmados, faixa executiva de 8 KPIs,
 * separação explícita Valor de Pedidos ≠ Faturamento (NF-e) ≠ Recebimentos e atalhos rápidos.
 */
export default function DashboardExecutiveTopSection({
  estaNoGrupo = false,
  hasContextoAtivo = false,
  isLoadingContexto = false,
  groupId = null,
  empresaId = null,
  grupoAtual = null,
  empresaAtual = null,
  empresasDoGrupo = [],
  alternarContexto,
  canSeeDashboard = true,
  canSeeComercial = false,
  canSeeFinanceiro = false,
  canSeeEstoque = false,
  canSeeExpedicao = false,
  canSeeProducao = false,
  canSeeCadastros = false,
  canSeeRelatorios = false,
  viewModel,
  anomaliasCount = null,
  onRetryAll,
  onNavigate,
}) {
  const effective = viewModel?.effectiveValues || {};
  const states = viewModel?.states || {};

  // Só repassa alertas se a fonte correspondente não estiver em erro/carregando/sem acesso
  const confirmedEstoqueBaixo =
    states.estoqueBaixo?.state === "ok" || states.estoqueBaixo?.state === "zero_confirmado"
      ? effective.produtosBaixoEstoque
      : null;
  const confirmedInadimplencia =
    states.inadimplencia?.state === "ok" || states.inadimplencia?.state === "zero_confirmado"
      ? effective.taxaInadimplencia
      : null;
  const confirmedPedidosAguardando =
    states.pedidosPeriodo?.state === "ok" || states.pedidosPeriodo?.state === "zero_confirmado"
      ? effective.pedidosAguardando
      : null;

  const coreSeparationItems = Array.isArray(viewModel?.financialSeparation)
    ? CORE_SEPARATION_KEYS.map((key) => viewModel.financialSeparation.find((item) => item.key === key)).filter(Boolean)
    : [];

  return (
    <div className="w-full space-y-3" data-block="dashboard-executive-top">
      <DashboardMultiempresaBanner
        estaNoGrupo={estaNoGrupo}
        hasContextoAtivo={hasContextoAtivo}
        isLoadingContexto={isLoadingContexto}
        grupoAtual={grupoAtual}
        empresaAtual={empresaAtual}
        empresasDoGrupo={empresasDoGrupo}
        alternarContexto={alternarContexto}
        canSeeDashboard={canSeeDashboard}
        officialAggregateActive={Boolean(viewModel?.officialAggregateActive)}
        officialPedidosActive={Boolean(viewModel?.officialPedidosActive)}
        officialPedidosEmpresas={viewModel?.officialPedidosEmpresas || []}
        officialPedidosModo={viewModel?.officialPedidosModo || null}
        hasPartialOperational={Boolean(viewModel?.hasPartialOperational)}
        hasQueryError={(viewModel?.failedSources || []).length > 0}
      />

      <DashboardAlertsBar
        groupId={groupId}
        empresaId={estaNoGrupo ? null : empresaId}
        produtosBaixoEstoque={confirmedEstoqueBaixo}
        taxaInadimplencia={confirmedInadimplencia}
        pedidosAguardando={confirmedPedidosAguardando}
        anomaliasCount={anomaliasCount}
        hasContextoAtivo={hasContextoAtivo}
        canSeeEstoque={canSeeEstoque}
        canSeeFinanceiro={canSeeFinanceiro}
        canSeeComercial={canSeeComercial}
        failedSources={viewModel?.failedSources || []}
        onRetryAll={onRetryAll}
        drillDownUrls={{
          estoque: viewModel?.drillDownUrls?.estoque,
          inadimplencia: viewModel?.drillDownUrls?.inadimplencia,
          pedidos: viewModel?.drillDownUrls?.pedidosAprovacao,
          anomalia: viewModel?.drillDownUrls?.anomalia,
        }}
        onNavigate={onNavigate}
      />

      <DashboardKPIStrip
        items={viewModel?.stripItems || []}
        onNavigate={onNavigate}
      />

      {coreSeparationItems.length > 0 && (
        <section
          aria-label="Separação executiva entre pedidos, faturamento e recebimentos"
          data-block="dashboard-executive-separation"
          data-scope-mode={estaNoGrupo ? "grupo" : "empresa"}
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <span className="text-xs font-semibold text-slate-800">
                Pedidos × Faturamento (NF-e) × Recebimentos
              </span>
              <span
                className={`px-1.5 py-0.5 rounded border text-[10px] font-medium ${
                  estaNoGrupo
                    ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                    : "bg-sky-50 text-sky-700 border-sky-200"
                }`}
                data-executive-scope-chip={estaNoGrupo ? "grupo" : "empresa"}
              >
                {estaNoGrupo
                  ? `Grupo • ${grupoAtual?.nome_do_grupo || grupoAtual?.nome || "Consolidado"}`
                  : `Empresa • ${empresaAtual?.nome_fantasia || empresaAtual?.razao_social || "Isolado"}`}
              </span>
            </div>
            <span className="text-[11px] text-slate-500">
              Indicadores distintos por natureza (sem misturar comercial, fiscal e caixa)
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {coreSeparationItems.map((item) => {
              const state = item.indicatorState?.state || "ok";
              const visual = SEPARATION_VISUAL[item.key] || SEPARATION_VISUAL.valor_pedidos;
              const Icon = visual.icon;
              const badge = SEPARATION_STATE_BADGE[state] || SEPARATION_STATE_BADGE.ok;
              const interactive = Boolean(item.drillDownUrl && typeof onNavigate === "function")
                && state !== "sem_acesso"
                && state !== "sem_contexto";

              const activate = () => {
                if (interactive) onNavigate(item.drillDownUrl);
              };

              return (
                <div
                  key={item.key}
                  role={interactive ? "button" : undefined}
                  tabIndex={interactive ? 0 : undefined}
                  onClick={activate}
                  onKeyDown={(e) => {
                    if (!interactive) return;
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      activate();
                    }
                  }}
                  data-executive-domain={item.key}
                  data-indicator-state={state}
                  data-indicator-source={item.source || "derived"}
                  data-drilldown-url={item.drillDownUrl || ""}
                  className={`flex items-center justify-between gap-2 rounded-md border px-3 py-2 transition-all ${
                    interactive
                      ? "cursor-pointer border-slate-200 bg-slate-50/50 hover:border-sky-300 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                      : "border-slate-200 bg-slate-50/70 opacity-90"
                  }`}
                  title={
                    interactive
                      ? `${item.label}: abrir relatório oficial com o mesmo período e contexto`
                      : `${item.label}: ${badge.label}`
                  }
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`p-1.5 rounded-md shrink-0 ${visual.bg}`}>
                      {state === "sem_acesso" ? (
                        <Lock className="w-3.5 h-3.5 text-slate-500" aria-hidden />
                      ) : state === "erro" ? (
                        <AlertCircle className="w-3.5 h-3.5 text-red-600" aria-hidden />
                      ) : state === "carregando" ? (
                        <Loader2 className="w-3.5 h-3.5 text-sky-600 animate-spin" aria-hidden />
                      ) : (
                        <Icon className={`w-3.5 h-3.5 ${visual.text}`} aria-hidden />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-slate-600 truncate">{item.label}</div>
                      <div className="text-sm font-bold text-slate-900 tabular-nums truncate">
                        {item.formattedValue}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className={`px-1.5 py-0.5 rounded border text-[10px] font-medium ${badge.cls}`}>
                      {state === "ok" && item.source === "official" ? "Oficial" : badge.label}
                    </span>
                    {interactive && (
                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" aria-hidden />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <DashboardAcoesRapidas
        hasContextoAtivo={hasContextoAtivo}
        canSeeComercial={canSeeComercial}
        canSeeFinanceiro={canSeeFinanceiro}
        canSeeEstoque={canSeeEstoque}
        canSeeExpedicao={canSeeExpedicao}
        canSeeProducao={canSeeProducao}
        canSeeCadastros={canSeeCadastros}
        canSeeRelatorios={canSeeRelatorios}
        relatoriosUrl={viewModel?.drillDownUrls?.relatoriosGeral || ""}
        shortcutUrls={viewModel?.shortcutUrls || null}
        onNavigate={onNavigate}
      />
    </div>
  );
}
