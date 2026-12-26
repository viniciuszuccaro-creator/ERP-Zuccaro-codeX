// Faixa de atendimento da Central 360 (recuperado do Base44: FaixaAtendimento.jsx + proximaAcao).
// Recolhível, com tema azul-claro e acessibilidade por teclado (aria-expanded/aria-controls).
import React, { useId } from 'react';
import { ChevronDown, ChevronUp, Flag, Radio, User } from 'lucide-react';

export function proximaAcaoNegociacao(negociacao) {
  if (!negociacao) return '—';
  if (negociacao.origem === 'orcamento') {
    if (negociacao.grupo === 'aberto') return 'Concluir orçamento e enviar ao cliente';
    if (negociacao.grupo === 'aguardando') return 'Aguardando cliente aceitar a proposta';
    if (negociacao.grupo === 'fechado') return 'Convertido em pedido';
    return 'Proposta encerrada';
  }
  if (negociacao.grupo === 'aprovacao') return 'Aguardando aprovação comercial';
  if (negociacao.grupo === 'acompanhamento') return `Execução: ${negociacao.situacao || 'Em andamento'}`;
  if (negociacao.grupo === 'aberto') return 'Rascunho do pedido';
  return negociacao.situacao || '—';
}

export default function FaixaAtendimento({
  negociacao = null,
  aberta = false,
  onToggle,
}) {
  const painelId = useId();
  const resumo = negociacao?.registro?.observacoes_internas
    || negociacao?.registro?.observacoes
    || 'Sem resumo registrado nesta negociação.';
  const acao = proximaAcaoNegociacao(negociacao);

  return (
    <div
      data-testid="faixa-atendimento"
      className="w-full rounded-lg border border-sky-200 bg-white"
    >
      <button
        type="button"
        data-testid="faixa-atendimento-toggle"
        onClick={onToggle}
        aria-expanded={Boolean(aberta)}
        aria-controls={painelId}
        className="w-full flex items-center gap-2 px-3 py-2 text-left rounded-lg hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
      >
        <Radio className="w-4 h-4 text-sky-600 shrink-0" aria-hidden />
        <span className="text-sm font-semibold text-slate-800">Atendimento</span>
        <span className="text-xs text-slate-500 truncate">{negociacao?.canal || '—'}</span>
        <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-slate-600">
          <Flag className="w-3.5 h-3.5 text-amber-500 shrink-0" aria-hidden />
          {acao}
        </span>
        {aberta
          ? <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" aria-hidden />
          : <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" aria-hidden />}
      </button>

      {aberta && (
        <div
          id={painelId}
          data-testid="faixa-atendimento-detalhes"
          className="border-t border-sky-100 bg-sky-50/30 px-3 py-2 grid grid-cols-1 md:grid-cols-3 gap-2 text-xs"
        >
          <div className="flex items-center gap-1.5 text-slate-600">
            <User className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden />
            Responsável: <span className="font-medium text-slate-800">{negociacao?.vendedor || '—'}</span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-600">
            <Radio className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden />
            Canal: <span className="font-medium text-slate-800">{negociacao?.canal || '—'}</span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-600">
            <Flag className="w-3.5 h-3.5 text-amber-500 shrink-0" aria-hidden />
            Próxima ação: <span className="font-medium text-slate-800">{acao}</span>
          </div>
          <p className="md:col-span-3 text-slate-600 leading-relaxed">{resumo}</p>
        </div>
      )}
    </div>
  );
}
