/** @jsxRuntime classic */
/** @jsx React.createElement */
/** @jsxFrag React.Fragment */
import React from 'react';
import { Badge } from '@/components/ui/badge';
import { resolvePedidoFluxoSummary } from './centralVendas360Flow';

function StageGlyph({ kind, className = 'w-3 h-3 shrink-0' }) {
  if (kind === 'lock') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden>
        <rect x="3" y="11" width="18" height="11" rx="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
    );
  }
  if (kind === 'concluido') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden>
        <circle cx="12" cy="12" r="10" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    );
  }
  if (kind === 'cancelado') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden>
        <circle cx="12" cy="12" r="10" />
        <path d="m15 9-6 6M9 9l6 6" />
      </svg>
    );
  }
  if (kind === 'indisponivel') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden>
        <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
      </svg>
    );
  }
  if (kind === 'estornado') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden>
        <path d="M3 7v6h6" />
        <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
      </svg>
    );
  }
  if (kind === 'arrow') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden>
        <path d="M7 17 17 7M7 7h10v10" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </svg>
  );
}

const STAGE_STYLE = {
  concluido: {
    card: 'border-emerald-200 bg-emerald-50/70 text-emerald-900',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    label: 'Concluído',
  },
  atual: {
    card: 'border-sky-300 bg-sky-50 text-sky-950 ring-1 ring-sky-200',
    badge: 'bg-sky-600 text-white border-sky-600',
    label: 'Etapa atual',
  },
  parcial: {
    card: 'border-amber-300 bg-amber-50/80 text-amber-950 ring-1 ring-amber-200',
    badge: 'bg-amber-500 text-white border-amber-500',
    label: 'Entrega parcial',
  },
  pendente: {
    card: 'border-slate-200 bg-white text-slate-700',
    badge: 'bg-slate-100 text-slate-600 border-slate-200',
    label: 'Pendente',
  },
  indisponivel: {
    card: 'border-amber-300 bg-amber-50/70 text-amber-950 ring-1 ring-amber-200',
    badge: 'bg-amber-100 text-amber-900 border-amber-300',
    label: 'Indisponível',
  },
  estornado: {
    card: 'border-orange-300 bg-orange-50/80 text-orange-950 ring-1 ring-orange-200',
    badge: 'bg-orange-100 text-orange-900 border-orange-300',
    label: 'Estornado',
  },
  cancelado: {
    card: 'border-red-200 bg-red-50/60 text-red-800',
    badge: 'bg-red-100 text-red-700 border-red-200',
    label: 'Cancelado',
  },
  nao_aplicavel: {
    card: 'border-slate-200 bg-slate-50/70 text-slate-500',
    badge: 'bg-slate-100 text-slate-500 border-slate-200',
    label: 'N/A',
  },
};

/**
 * PedidoTimelineFluxo — linha do tempo oficial ligando Orçamento -> Pedido -> Estoque
 * -> Produção -> Expedição -> Faturamento (NF-e) -> Financeiro às telas oficiais do ERP,
 * respeitando RBAC e escopo Grupo/Empresa (fail-closed).
 */
export default function PedidoTimelineFluxo({
  document = null,
  kind = 'pedido',
  groupId = null,
  empresaId = null,
  scopeType = 'empresa',
  empresaResponsavelNome = null,
  hasPermission = null,
  financeiroSnapshot = null,
  onNavigate = null,
  onSelectEmpresaResponsavel = null,
  compact = false,
}) {
  if (!document || !document.id) return null;

  const summary = resolvePedidoFluxoSummary({
    document,
    kind,
    groupId,
    empresaId,
    scopeType,
    hasPermission,
    financeiroSnapshot,
  });
  const { stages, fluxoTipo, etapaAtual, financeiroEstado, estadoOperacional, responsavel, motivo, pendencia, proximaAcao } = summary;
  const canSwitchEmpresaForNfe = scopeType === 'grupo'
    && proximaAcao?.stageKey === 'faturamento'
    && !proximaAcao?.allowed
    && Boolean(document.empresa_id)
    && typeof onSelectEmpresaResponsavel === 'function';

  const handleOpenStage = (stage) => {
    if (!stage || !stage.allowed || !stage.href) return;
    if (typeof onNavigate === 'function') {
      onNavigate(stage.href, stage);
      return;
    }
    if (typeof window !== 'undefined' && window.location) {
      window.location.assign(stage.href);
    }
  };

  return (
    <section
      className="w-full rounded-md border border-sky-100 bg-white px-3 py-2"
      data-block="central360-timeline-fluxo"
      data-fluxo-tipo={fluxoTipo}
      data-estado-operacional={estadoOperacional}
      data-financeiro-estado={financeiroEstado || undefined}
      aria-label="Linha do tempo oficial do pedido"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-sky-950">
          <span>Linha do tempo oficial · {document.numero || document.id}</span>
          <Badge variant="outline" className="text-[10px] border-sky-200 bg-sky-50 text-sky-800">
            {fluxoTipo === 'producao'
              ? 'Com Produção'
              : fluxoTipo === 'revenda'
                ? 'Revenda'
                : 'Itens não carregados'}
          </Badge>
          {empresaResponsavelNome ? (
            <Badge
              variant="outline"
              data-block="central360-empresa-responsavel"
              data-empresa-contexto="nome"
              className="text-[10px] border-indigo-200 bg-indigo-50 text-indigo-800"
            >
              Empresa: {empresaResponsavelNome}
            </Badge>
          ) : (
            <Badge
              variant="outline"
              data-block="central360-empresa-responsavel"
              data-empresa-contexto={scopeType === 'grupo' ? 'grupo' : (empresaId ? 'id' : 'ausente')}
              className="text-[10px] border-slate-200 bg-slate-50 text-slate-700"
            >
              {scopeType === 'grupo'
                ? 'Contexto: Grupo (NF-e exige Empresa)'
                : empresaId
                  ? `Empresa id: ${empresaId}`
                  : 'Empresa não definida no contexto'}
            </Badge>
          )}
          {responsavel && (
            <Badge
              variant="outline"
              data-timeline-responsavel={responsavel}
              className="text-[10px] border-slate-200 bg-slate-50 text-slate-700"
            >
              Responsável: {responsavel}
            </Badge>
          )}
        </div>
        <span className="text-[11px] text-slate-500">
          Clique na etapa permitida para abrir a tela oficial no mesmo contexto
        </span>
      </div>
      <div
        className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-[11px]"
        data-block="central360-proxima-acao"
        data-estado-operacional={estadoOperacional}
        data-financeiro-estado={financeiroEstado || undefined}
        data-timeline-motivo={motivo || undefined}
        data-timeline-responsavel={responsavel || undefined}
      >
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="text-slate-600">
            Parado em: <strong className="text-slate-900">{etapaAtual?.label || '—'}</strong>
            {etapaAtual?.badgeLabel && (etapaAtual?.key === 'financeiro' || etapaAtual?.key === 'expedicao') ? (
              <span className="text-slate-700 font-medium"> ({etapaAtual.badgeLabel})</span>
            ) : null}
            {etapaAtual?.hint ? <span className="text-slate-500"> · {etapaAtual.hint}</span> : null}
          </span>
          {pendencia ? (
            <Badge variant="outline" className="text-[10px] border-amber-300 bg-amber-50 text-amber-900" data-state="pendencia_parametrizacao" role="status">
              Pendência de parametrização: {pendencia}
            </Badge>
          ) : estadoOperacional === 'entrega_parcial' ? (
            <Badge variant="outline" className="text-[10px] border-amber-300 bg-amber-50 text-amber-900" data-state="entrega_parcial" role="status">
              Entrega parcial em curso
            </Badge>
          ) : estadoOperacional === 'concluido' ? (
            <Badge variant="outline" className="text-[10px] border-emerald-300 bg-emerald-50 text-emerald-800" data-state="concluido" role="status">
              Fluxo concluído
            </Badge>
          ) : estadoOperacional === 'estornado' ? (
            <Badge variant="outline" className="text-[10px] border-orange-300 bg-orange-50 text-orange-900" data-state="estornado" role="status">
              Estorno financeiro registrado
            </Badge>
          ) : estadoOperacional === 'dados_indisponiveis' ? (
            <Badge variant="outline" className="text-[10px] border-amber-300 bg-amber-50 text-amber-900" data-state="dados_indisponiveis" role="status">
              Dados financeiros indisponíveis
            </Badge>
          ) : null}
        </div>
        {proximaAcao && (
          <div className="flex flex-wrap items-center gap-1.5">
            {proximaAcao.allowed ? (
              <button
                type="button"
                onClick={() => handleOpenStage(proximaAcao)}
                data-action="central360-proxima-acao-btn"
                data-target-stage={proximaAcao.stageKey}
                aria-label={`Próxima ação: ${proximaAcao.label}`}
                className="inline-flex items-center gap-1 rounded border border-sky-600 bg-sky-600 px-2 py-0.5 text-[11px] font-medium text-white hover:bg-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 transition"
              >
                <span>Próxima ação: {proximaAcao.label}</span>
                <StageGlyph kind="arrow" className="w-3 h-3 shrink-0" />
              </button>
            ) : (
              <>
                <span
                  className="inline-flex items-center gap-1 rounded border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] text-red-800"
                  data-state="acesso_negado"
                  role="status"
                >
                  <StageGlyph kind="lock" className="w-3 h-3 shrink-0" />
                  <span>{proximaAcao.blockedReason}</span>
                </span>
                {canSwitchEmpresaForNfe && (
                  <button
                    type="button"
                    onClick={() => onSelectEmpresaResponsavel(document.empresa_id)}
                    data-action="central360-ativar-empresa-responsavel"
                    data-empresa-id={document.empresa_id}
                    aria-label="Ativar Empresa responsável para emissão de NF-e"
                    className="inline-flex items-center gap-1 rounded border border-indigo-300 bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-900 hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition"
                  >
                    Ativar Empresa responsável
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>
      <ol className={`grid gap-1.5 ${compact ? 'grid-cols-2 sm:grid-cols-4 xl:grid-cols-8' : 'grid-cols-1 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-8'}`}>
        {stages.map((stage, idx) => {
          const st = STAGE_STYLE[stage.status] || STAGE_STYLE.pendente;
          const badgeText = stage.allowed ? (stage.badgeLabel || st.label) : 'Sem acesso';
          return (
            <li key={stage.key} className="min-w-0">
              <button
                type="button"
                disabled={!stage.allowed}
                onClick={() => handleOpenStage(stage)}
                data-timeline-stage={stage.key}
                data-timeline-status={stage.status}
                data-financeiro-estado={stage.financeiroEstado || undefined}
                data-timeline-allowed={stage.allowed ? 'true' : 'false'}
                data-timeline-href={stage.href}
                aria-label={stage.allowed ? `${stage.label}: ${stage.hint || badgeText}` : `${stage.label}: sem acesso (${stage.hint || badgeText})`}
                aria-disabled={!stage.allowed}
                title={stage.allowed ? `${stage.label}: ${stage.hint}` : `${stage.label}: sem acesso ou bloqueado no contexto (${stage.hint})`}
                className={`w-full h-full text-left rounded-md border px-2 py-1.5 transition flex flex-col justify-between gap-1 ${st.card} ${
                  stage.allowed
                    ? 'cursor-pointer hover:shadow-sm hover:border-sky-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500'
                    : 'opacity-65 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold truncate">
                    <span className="text-[10px] opacity-60">{idx + 1}.</span>
                    <StageGlyph kind={stage.allowed ? stage.status : 'lock'} />
                    <span className="truncate">{stage.label}</span>
                  </span>
                  <StageGlyph kind={stage.allowed ? 'arrow' : 'lock'} className="w-3 h-3 shrink-0 opacity-60" />
                </div>
                <div className="flex items-center justify-between gap-1">
                  <Badge variant="outline" className={`text-[10px] px-1 py-0 ${st.badge}`}>
                    {badgeText}
                  </Badge>
                </div>
                {/* Em compact (Central 360) o motivo da etapa bloqueada continua visível — não só no title. */}
                {(!compact || !stage.allowed) && stage.hint ? (
                  <span
                    className={`text-[10px] line-clamp-2 ${stage.allowed ? 'text-slate-500' : 'text-red-800'}`}
                    data-timeline-stage-motivo={stage.key}
                    data-timeline-stage-blocked={stage.allowed ? 'false' : 'true'}
                  >
                    {stage.hint}
                  </span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
