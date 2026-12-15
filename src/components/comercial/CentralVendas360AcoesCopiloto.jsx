import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bot,
  ChevronRight,
  ExternalLink,
  LayoutDashboard,
  MapPinned,
  MessageCircle,
  ShieldCheck,
  ShoppingCart,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { canUseOrcamentoAction } from './orcamentoUiPolicy';
import { canUsePedidoAction } from './pedidoUiPolicy';

const money = (value) => {
  if (value === null || value === undefined || value === '') return '—';
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(n);
};

function resolveSugestaoCopiloto({ selected, situacao }) {
  if (!selected) {
    return {
      titulo: 'Selecione um orçamento ou pedido na grade',
      proximaAcao: 'Escolha um registro à esquerda para gerar o resumo do Cliente 360°, próxima ação e rascunho de atendimento.',
      rascunho: '',
    };
  }
  const numero = selected.numero || selected.codigo || String(selected.id || '').slice(0, 8);
  const clienteNome = selected.cliente_nome || selected.nome_cliente || 'Cliente';
  const valor = money(selected.valor_total ?? selected.total ?? selected.valor);

  if (situacao?.id === 'ORCAMENTOS_ABERTOS') {
    return {
      titulo: `Orçamento ${numero} em aberto (${valor})`,
      proximaAcao: 'Confirmar condições comerciais/entrega com o cliente e acionar "Fechar Orçamento" para gerar Pedido.',
      rascunho: `Olá ${clienteNome}, seguimos à disposição sobre o orçamento ${numero} (${valor}). Podemos confirmar os itens e a previsão de entrega para fechar seu pedido?`,
    };
  }
  if (situacao?.id === 'PRODUCAO') {
    return {
      titulo: `Pedido ${numero} em produção`,
      proximaAcao: 'Acompanhar avanço da produção (corte/dobra) e alinhar janela de expedição ou retirada.',
      rascunho: `Olá ${clienteNome}, seu pedido ${numero} está em produção. Assim que finalizar o corte/dobra avisaremos a disponibilidade para entrega/retira.`,
    };
  }
  if (situacao?.id === 'ENTREGA' || situacao?.id === 'RETIRA') {
    return {
      titulo: `Pedido ${numero} em ${situacao.label}`,
      proximaAcao: 'Conferir romaneio, mapa de entregas ou liberar retirada/baixa financeira.',
      rascunho: `Olá ${clienteNome}, seu pedido ${numero} encontra-se em ${situacao.label.toLowerCase()}. Confirme por favor o recebimento ou horário de retirada.`,
    };
  }
  return {
    titulo: `Documento ${numero} — ${situacao?.label || 'Acompanhamento'}`,
    proximaAcao: 'Consultar histórico financeiro, NF/boleto ou iniciar novo orçamento reaproveitando itens anteriores.',
    rascunho: `Olá ${clienteNome}, referente ao pedido ${numero} (${valor}), estamos à disposição no atendimento.`,
  };
}

/**
 * Ações rápidas contextuais e Copiloto IA posicionados abaixo do Cliente 360°.
 * Nunca executa envio ou mutação automática sem aprovação explícita do operador
 * e respeita estritamente as permissões RBAC do perfil.
 * @param {{
 *   selected?: any,
 *   situacao?: any,
 *   clienteId?: string | null,
 *   hasPermission?: (module: string, section?: string | null, action?: string) => boolean,
 *   proposalMode?: boolean,
 *   openHub?: ((handoff?: Record<string, any>) => void) | null,
 *   openEntregas?: () => void,
 *   onNavigate?: ((page: string) => void) | null,
 *   onFocusMainPanel?: ((action: string) => void) | null,
 * }} props
 */
export default function CentralVendas360AcoesCopiloto({
  selected,
  situacao,
  clienteId,
  hasPermission = () => false,
  proposalMode = false,
  openHub,
  openEntregas,
  onNavigate,
  onFocusMainPanel = null,
}) {
  const isOrcamento = situacao?.kind === 'orcamento';
  const canConvert = canUseOrcamentoAction(hasPermission, 'converter');
  const canCreateOrc = canUseOrcamentoAction(hasPermission, 'criar');
  const canEditDoc = isOrcamento
    ? canUseOrcamentoAction(hasPermission, 'editar')
    : canUsePedidoAction(hasPermission, 'editar');
  const canFaturar = canUsePedidoAction(hasPermission, 'faturar');
  const canEntregas = Boolean(
    hasPermission('Expedicao', null, 'visualizar')
    || hasPermission('Expedição', null, 'visualizar')
    || hasPermission('Comercial', 'Pedidos', 'visualizar'),
  );
  const canProducao = Boolean(
    hasPermission('Producao', null, 'visualizar')
    || hasPermission('Produção', null, 'visualizar')
    || canUsePedidoAction(hasPermission, 'visualizar'),
  );

  const selectionContextKey = `${situacao?.id || ''}|${selected?.id || ''}|${clienteId || ''}|${proposalMode ? '1' : '0'}`;
  const sugestao = useMemo(
    () => resolveSugestaoCopiloto({ selected, situacao }),
    [selected, situacao],
  );
  const [rascunhoEditado, setRascunhoEditado] = useState('');
  const [aprovacaoPendente, setAprovacaoPendente] = useState(false);

  useEffect(() => {
    setRascunhoEditado('');
    setAprovacaoPendente(false);
  }, [selectionContextKey]);

  const textoRascunho = rascunhoEditado || sugestao.rascunho;
  const hasSelection = Boolean(selected && clienteId);
  const hasMainPanelFocus = typeof onFocusMainPanel === 'function';

  const acoes = [
    {
      id: 'fechar-orcamento',
      label: 'Fechar Orçamento',
      icon: ShieldCheck,
      visible: isOrcamento,
      enabled: hasSelection && canConvert && !proposalMode && hasMainPanelFocus,
      reason: proposalMode ? 'Indisponível em modo proposta' : (!canConvert ? 'Sem permissão para converter orçamento' : 'Selecione um orçamento em aberto'),
      onClick: () => onFocusMainPanel?.('converter'),
    },
    {
      id: 'duplicar-orcamento',
      label: 'Duplicar',
      icon: ExternalLink,
      visible: isOrcamento,
      enabled: hasSelection && canCreateOrc && !proposalMode && hasMainPanelFocus,
      reason: !canCreateOrc ? 'Sem permissão para criar orçamento' : 'Selecione um registro',
      onClick: () => onFocusMainPanel?.('duplicar'),
    },
    {
      id: 'reaproveitar-itens',
      label: 'Reaproveitar Item',
      icon: ShoppingCart,
      visible: isOrcamento,
      enabled: hasSelection && canEditDoc && !proposalMode && hasMainPanelFocus,
      reason: !canEditDoc ? 'Sem permissão de edição no estágio' : 'Selecione um registro',
      onClick: () => onFocusMainPanel?.('reaproveitar'),
    },
    {
      id: 'enviar-pdf',
      label: 'Enviar PDF',
      icon: MessageCircle,
      visible: true,
      enabled: hasSelection && !proposalMode && hasMainPanelFocus,
      reason: 'Selecione um orçamento ou pedido',
      onClick: () => onFocusMainPanel?.('pdf'),
    },
    {
      id: 'nota-boleto',
      label: 'Nota / Boleto',
      icon: LayoutDashboard,
      visible: !isOrcamento,
      enabled: hasSelection && canFaturar && !proposalMode && hasMainPanelFocus,
      reason: !canFaturar ? 'Sem permissão de faturamento/títulos' : 'Selecione um pedido',
      onClick: () => onFocusMainPanel?.('titulos'),
    },
    {
      id: 'ajustar-entrega-pagamento',
      label: 'Entrega / Pgto',
      icon: ChevronRight,
      visible: !isOrcamento,
      enabled: hasSelection && canEditDoc && !proposalMode && hasMainPanelFocus,
      reason: !canEditDoc ? 'Estágio ou perfil sem permissão de ajuste' : 'Selecione um pedido',
      onClick: () => onFocusMainPanel?.('ajuste'),
    },
    {
      id: 'avanco-producao',
      label: 'Avanço Produção',
      icon: AlertCircle,
      visible: !isOrcamento,
      enabled: hasSelection && canProducao && !proposalMode,
      reason: !canProducao ? 'Sem permissão para Produção' : 'Selecione um pedido',
      onClick: () => (onNavigate ? onNavigate('Producao') : onFocusMainPanel?.('producao')),
    },
    {
      id: 'reagendar-romaneio',
      label: 'Reagendar Romaneio',
      icon: MapPinned,
      visible: !isOrcamento,
      enabled: hasSelection && canEntregas && !proposalMode,
      reason: !canEntregas ? 'Sem permissão para Expedição' : 'Selecione um pedido',
      onClick: () => openEntregas?.(),
    },
  ].filter((a) => a.visible);

  return (
    <div className="border-t border-sky-100 bg-sky-50/40 p-2 space-y-2" data-block="central360-acoes-rapidas-e-ia">
      {/* Ações rápidas abaixo do Cliente 360° */}
      <section data-block="central360-acoes-rapidas" aria-label="Ações rápidas do Cliente 360">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-sky-900">
            Ações Rápidas
          </span>
          {selected?.numero && (
            <Badge variant="outline" className="text-[10px] border-sky-200 text-sky-800 bg-white">
              #{selected.numero}
            </Badge>
          )}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {acoes.map((acao) => {
            const Icon = acao.icon;
            return (
              <Button
                key={acao.id}
                type="button"
                size="sm"
                variant="outline"
                disabled={!acao.enabled}
                title={acao.enabled ? acao.label : acao.reason}
                onClick={acao.onClick}
                data-action={`central360-acao-${acao.id}`}
                className="justify-start text-xs h-8 bg-white border-sky-200 hover:bg-sky-100/70 text-slate-800"
              >
                <Icon className="w-3.5 h-3.5 mr-1.5 text-sky-700 shrink-0" />
                <span className="truncate">{acao.label}</span>
              </Button>
            );
          })}
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!canEntregas || proposalMode}
            title={canEntregas ? 'Abrir mapa e entregas do dia' : 'Sem permissão para Expedição'}
            onClick={() => openEntregas?.()}
            data-action="central360-acao-mapa-entregas"
            className="justify-start text-xs h-8 bg-white border-sky-200 hover:bg-sky-100/70 text-slate-800 col-span-2"
          >
            <MapPinned className="w-3.5 h-3.5 mr-1.5 text-sky-700 shrink-0" />
            <span>Abrir Mapa e Detalhes de Entregas</span>
          </Button>
        </div>
      </section>

      {/* Copiloto IA (somente sugestão + aprovação humana explícita) */}
      <section
        className="rounded-md border border-sky-200 bg-white p-2 space-y-1.5"
        data-block="central360-copiloto-ia"
        aria-label="Copiloto IA do Cliente 360"
      >
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-sky-900">
            <Bot className="w-3.5 h-3.5 text-sky-600" />
            Copiloto 360° (IA Assistida)
          </span>
          <Badge variant="secondary" className="text-[10px] bg-sky-100 text-sky-800">
            Requer aprovação
          </Badge>
        </div>
        <p className="text-xs font-medium text-slate-800" data-testid="copiloto-resumo-titulo">
          {sugestao.titulo}
        </p>
        <p className="text-[11px] text-slate-600" data-testid="copiloto-proxima-acao">
          <strong>Próxima ação:</strong> {sugestao.proximaAcao}
        </p>
        {hasSelection && (
          <>
            <textarea
              value={textoRascunho}
              onChange={(e) => {
                setRascunhoEditado(e.target.value);
                setAprovacaoPendente(false);
              }}
              rows={3}
              aria-label="Rascunho de atendimento sugerido pela IA"
              className="w-full rounded-md border border-sky-200 bg-sky-50/40 p-2 text-xs text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              placeholder="Rascunho de mensagem para revisão humana…"
            />
            <div className="flex flex-wrap gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="default"
                className="text-xs h-7 flex-1"
                disabled={proposalMode}
                onClick={() => setAprovacaoPendente(true)}
                data-action="central360-copiloto-aprovar"
              >
                <MessageCircle className="w-3 h-3 mr-1" />
                Aprovar rascunho
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="text-xs h-7 border-sky-200"
                disabled={proposalMode}
                onClick={() => openHub?.({
                  clienteId,
                  clienteNome: selected?.cliente_nome || selected?.cliente_razao_social || '',
                  documentoId: selected?.id || null,
                  documentoNumero: selected?.numero || selected?.codigo || '',
                  situacaoLabel: situacao?.label || '',
                  origem: 'bot-para-humano',
                })}
                data-action="central360-copiloto-transferir-humano"
              >
                <ShieldCheck className="w-3 h-3 mr-1 text-sky-700" />
                Bot → Humano
              </Button>
            </div>
            {aprovacaoPendente && (
              <div
                className="rounded border border-sky-200 bg-sky-50 p-2 text-[11px] text-sky-950 flex items-center justify-between gap-2"
                role="status"
                data-testid="copiloto-confirmacao-envio"
              >
                <span>Rascunho aprovado pelo operador. Deseja abrir o Hub para enviar?</span>
                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    type="button"
                    size="sm"
                    className="h-6 text-[11px] px-2"
                    onClick={() => {
                      const handoff = {
                        textoRascunho,
                        clienteId,
                        clienteNome: selected?.cliente_nome || selected?.cliente_razao_social || '',
                        documentoId: selected?.id || null,
                        documentoNumero: selected?.numero || selected?.codigo || '',
                        situacaoLabel: situacao?.label || '',
                        origem: 'copiloto-aprovado',
                      };
                      setAprovacaoPendente(false);
                      openHub?.(handoff);
                    }}
                  >
                    <Bot className="w-3 h-3 mr-1" />
                    Abrir Hub
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-6 text-[11px] px-1.5"
                    onClick={() => setAprovacaoPendente(false)}
                  >
                    Cancelar
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
