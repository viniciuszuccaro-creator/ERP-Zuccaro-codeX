/** @jsxRuntime classic */
/** @jsx React.createElement */
/** @jsxFrag React.Fragment */
import React from 'react';
import { Badge } from '@/components/ui/badge';
import { buildPedidoFluxoTimeline } from './centralVendas360Flow';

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
  pendente: {
    card: 'border-slate-200 bg-white text-slate-700',
    badge: 'bg-slate-100 text-slate-600 border-slate-200',
    label: 'Pendente',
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
  hasPermission = null,
  onNavigate = null,
  compact = false,
}) {
  if (!document || !document.id) return null;

  const stages = buildPedidoFluxoTimeline({
    document,
    kind,
    groupId,
    empresaId,
    scopeType,
    hasPermission,
  });

  const handleOpenStage = (stage) => {
    if (!stage.allowed || !stage.href) return;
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
      aria-label="Linha do tempo oficial do pedido"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="text-xs font-semibold text-sky-950">
          Linha do tempo oficial · {document.numero || document.id}
        </div>
        <span className="text-[11px] text-slate-500">
          Clique na etapa permitida para abrir a tela oficial no mesmo contexto
        </span>
      </div>
      <ol className={`grid gap-1.5 ${compact ? 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-7' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-7'}`}>
        {stages.map((stage, idx) => {
          const st = STAGE_STYLE[stage.status] || STAGE_STYLE.pendente;
          return (
            <li key={stage.key} className="min-w-0">
              <button
                type="button"
                disabled={!stage.allowed}
                onClick={() => handleOpenStage(stage)}
                data-timeline-stage={stage.key}
                data-timeline-status={stage.status}
                data-timeline-allowed={stage.allowed ? 'true' : 'false'}
                data-timeline-href={stage.href}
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
                    {stage.allowed ? st.label : 'Sem acesso'}
                  </Badge>
                </div>
                {!compact && (
                  <span className="text-[10px] text-slate-500 line-clamp-2">{stage.hint}</span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
