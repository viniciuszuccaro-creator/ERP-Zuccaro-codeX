import React, { useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import usePermissions from '@/components/lib/usePermissions';
import BadgeOrigemPedido from '../BadgeOrigemPedido';
import {
  Edit2,
  FileText,
  Truck,
  Factory,
  Eye,
  Trash2,
  ShieldCheck,
  CheckCircle2,
  Clock,
  XCircle,
  Printer,
} from 'lucide-react';
import { ImprimirPedido } from '@/components/lib/impressao';
import AutomacaoFluxoPedido from '../AutomacaoFluxoPedido';
import CentralAprovacoesManager from '../CentralAprovacoesManager';

const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

const spDateFormatter = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
});

export function formatarDataPedido(valor) {
  if (!valor) return '—';
  const txt = String(valor).trim();
  const civilMatch = txt.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (civilMatch) {
    return `${civilMatch[3]}/${civilMatch[2]}/${civilMatch[1]}`;
  }
  const dt = new Date(txt);
  if (Number.isNaN(dt.getTime())) return '—';
  return spDateFormatter.format(dt);
}

export function formatarValorPedidoBRL(valor) {
  const n = typeof valor === 'string' && valor.trim() !== '' ? Number(valor) : valor;
  if (typeof n !== 'number' || !Number.isFinite(n) || n < 0) return '—';
  return brlFormatter.format(n);
}

async function registrarAuditoriaPedido({ acao, pedido, descricao }) {
  try {
    await base44.entities.AuditLog.create({
      acao,
      modulo: 'Comercial',
      entidade: 'Pedido',
      registro_id: pedido?.id ?? null,
      group_id: pedido?.group_id ?? pedido?.groupId ?? null,
      empresa_id: pedido?.empresa_id ?? pedido?.empresaId ?? null,
      descricao,
      data_hora: new Date().toISOString(),
    });
  } catch (auditErr) {
    console.error('[pedidosColumns] Falha ao registrar auditoria:', auditErr);
  }
}

const BTN_ACTION =
  'inline-flex items-center h-8 px-2 rounded text-xs font-medium hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed';

function statusBadgeClass(status) {
  if (status === 'Entregue') return 'bg-green-600 text-white';
  if (status === 'Em Trânsito') return 'bg-purple-600 text-white';
  if (status === 'Em Expedição') return 'bg-orange-600 text-white';
  if (status === 'Faturado') return 'bg-blue-600 text-white';
  if (status === 'Pronto para Faturar') return 'bg-indigo-600 text-white';
  if (status === 'Aprovado') return 'bg-green-500 text-white';
  if (status === 'Aguardando Aprovação') return 'bg-yellow-500 text-white';
  if (status === 'Cancelado') return 'bg-red-600 text-white';
  return 'bg-slate-500 text-white';
}

/**
 * Constrói as colunas da tabela de PedidosTab com RBAC fail-closed,
 * formatação BRL/SP e auditoria explícita.
 */
export default function usePedidosColumns({
  empresas = [],
  canApprove: canApproveProp,
  queryClient,
  toast,
  onEditPedido,
  openWindow,
  updatePedido,
  confirm,
  deleteMutation,
} = {}) {
  const {
    hasPermission,
    canEdit,
    canCreate,
    canApprove: canApproveHook,
    canDelete,
    isLoading: loadingPerms,
  } = usePermissions();

  const perms = useMemo(() => {
    if (loadingPerms) {
      return {
        podeFechar: false,
        podeEditar: false,
        podeAprovar: false,
        podeEmitirNFe: false,
        podeCriarEntrega: false,
        podeGerarOP: false,
        podeImprimir: false,
        podeVisualizar: false,
        podeExcluir: false,
      };
    }
    const podeAprovar = Boolean(
      canApproveProp ? canApproveProp('Comercial', 'Pedido') : canApproveHook('Comercial', 'Pedido')
    );
    return {
      podeFechar: Boolean(hasPermission('Comercial', 'Pedido', 'fechar') || canEdit('Comercial', 'Pedido')),
      podeEditar: Boolean(canEdit('Comercial', 'Pedido')),
      podeAprovar,
      podeEmitirNFe: Boolean(hasPermission('Fiscal', 'nfe', 'emitir') || canCreate('Fiscal', 'nfe')),
      podeCriarEntrega: Boolean(hasPermission('Expedição', 'entregas', 'criar') || canCreate('Expedição')),
      podeGerarOP: Boolean(hasPermission('Produção', 'op', 'criar') || canCreate('Produção')),
      podeImprimir: Boolean(
        hasPermission('Comercial', 'Pedido', 'imprimir') || hasPermission('Comercial', 'Pedido', 'visualizar')
      ),
      podeVisualizar: Boolean(hasPermission('Comercial', 'Pedido', 'visualizar')),
      podeExcluir: Boolean(canDelete('Comercial', 'Pedido')),
    };
  }, [loadingPerms, canApproveProp, canApproveHook, hasPermission, canEdit, canCreate, canDelete]);

  return useMemo(
    () => [
      {
        key: 'numero_pedido',
        label: 'N° Pedido',
        render: (r) => <span className="font-semibold">{r.numero_pedido}</span>,
      },
      { key: 'cliente_nome', label: 'Cliente' },
      {
        key: 'data_pedido',
        label: 'Data',
        render: (r) => <span>{formatarDataPedido(r.data_pedido)}</span>,
      },
      {
        key: 'origem_pedido',
        label: 'Origem',
        render: (r) => <BadgeOrigemPedido origemPedido={r.origem_pedido} showLock={true} />,
      },
      {
        key: 'valor_total',
        label: 'Valor',
        isNumeric: true,
        render: (r) => <span className="font-bold text-green-600">{formatarValorPedidoBRL(r.valor_total)}</span>,
      },
      {
        key: 'status',
        label: 'Status',
        render: (r) => (
          <span className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium ${statusBadgeClass(r.status)}`}>
            {r.status}
          </span>
        ),
      },
      {
        key: 'aprovacao',
        label: 'Aprovação',
        render: (r) =>
          r.status_aprovacao === 'pendente' ? (
            <span className="inline-flex items-center rounded bg-orange-100 px-2 py-0.5 text-xs text-orange-700">
              <Clock className="w-3 h-3 mr-1" />Pendente
            </span>
          ) : r.status_aprovacao === 'aprovado' ? (
            <span className="inline-flex items-center rounded bg-green-100 px-2 py-0.5 text-xs text-green-700">
              <CheckCircle2 className="w-3 h-3 mr-1" />Aprovado
            </span>
          ) : r.status_aprovacao === 'negado' ? (
            <span className="inline-flex items-center rounded bg-red-100 px-2 py-0.5 text-xs text-red-700">
              <XCircle className="w-3 h-3 mr-1" />Negado
            </span>
          ) : (
            <span className="inline-flex items-center rounded border px-2 py-0.5 text-xs">-</span>
          ),
      },
      {
        key: 'actions',
        label: 'Ações Rápidas',
        render: (pedido) => {
          const editarBloqueado =
            !perms.podeEditar || (pedido.status_aprovacao === 'pendente' && !perms.podeAprovar);
          return (
            <div className="flex items-center gap-1">
              {pedido.status === 'Rascunho' && (
                <button
                  type="button"
                  data-testid={`btn-fechar-${pedido.id}`}
                  disabled={!perms.podeFechar}
                  onClick={() => {
                    if (!perms.podeFechar) return;
                    openWindow?.(
                      AutomacaoFluxoPedido,
                      {
                        pedido,
                        empresaId: pedido.empresa_id,
                        windowMode: true,
                        onComplete: () => {
                          queryClient?.invalidateQueries({ queryKey: ['pedidos'] });
                          queryClient?.invalidateQueries({ queryKey: ['produtos'] });
                          queryClient?.invalidateQueries({ queryKey: ['movimentacoes'] });
                          queryClient?.invalidateQueries({ queryKey: ['contas-receber'] });
                          queryClient?.invalidateQueries({ queryKey: ['entregas'] });
                          toast?.({ title: 'Pedido fechado com sucesso!' });
                        },
                      },
                      { title: `Automação - Pedido ${pedido.numero_pedido}`, width: 1200, height: 700 }
                    );
                  }}
                  className={`${BTN_ACTION} bg-gradient-to-r from-green-600 to-blue-600 text-white font-semibold shadow-lg`}
                >
                  <CheckCircle2 className="w-3 h-3 mr-1" />
                  <span>Fechar Pedido</span>
                </button>
              )}

              <button
                type="button"
                data-testid={`btn-editar-${pedido.id}`}
                disabled={editarBloqueado}
                onClick={async () => {
                  if (editarBloqueado) return;
                  await registrarAuditoriaPedido({
                    acao: 'Edição',
                    pedido,
                    descricao: 'Abrir editor de pedido',
                  });
                  onEditPedido?.(pedido);
                }}
                title={
                  pedido.status_aprovacao === 'pendente' && !perms.podeAprovar
                    ? 'Edição bloqueada até aprovação'
                    : 'Editar Pedido'
                }
                className={BTN_ACTION}
              >
                <Edit2 className="w-3 h-3 mr-1" />
                <span>Editar</span>
              </button>

              {pedido.status === 'Aprovado' && (
                <>
                  <button
                    type="button"
                    data-testid={`btn-pronto-entrega-${pedido.id}`}
                    disabled={!perms.podeEditar}
                    onClick={async () => {
                      if (!perms.podeEditar) return;
                      try {
                        await updatePedido?.(pedido.id, { status: 'Pronto para Faturar' });
                        toast?.({ title: 'Pedido fechado para entrega!' });
                        queryClient?.invalidateQueries({ queryKey: ['Pedido'] });
                      } catch (err) {
                        console.error('[pedidosColumns] erro ao fechar p/ entrega:', err);
                        toast?.({ title: 'Erro ao fechar pedido', variant: 'destructive' });
                      }
                    }}
                    className={`${BTN_ACTION} bg-blue-50 text-blue-700 border border-blue-200 font-semibold`}
                  >
                    <Truck className="w-4 h-4 mr-1" />
                    <span>Fechar p/ Entrega</span>
                  </button>
                  <button
                    type="button"
                    data-testid={`btn-nfe-${pedido.id}`}
                    disabled={!perms.podeEmitirNFe}
                    onClick={async () => {
                      if (!perms.podeEmitirNFe) return;
                      toast?.({ title: 'Gerando NF-e...' });
                      await registrarAuditoriaPedido({
                        acao: 'Emissão NF-e',
                        pedido,
                        descricao: 'Acionada geração de NF-e',
                      });
                    }}
                    title="Gerar NF-e"
                    className={`${BTN_ACTION} text-green-600`}
                  >
                    <FileText className="w-3 h-3 mr-1" />
                    <span>NF-e</span>
                  </button>
                </>
              )}

              {pedido.status === 'Pronto para Faturar' && (
                <button
                  type="button"
                  data-testid={`btn-nfe-${pedido.id}`}
                  disabled={!perms.podeEmitirNFe}
                  onClick={async () => {
                    if (!perms.podeEmitirNFe) return;
                    toast?.({ title: 'Gerando NF-e...' });
                    await registrarAuditoriaPedido({
                      acao: 'Emissão NF-e',
                      pedido,
                      descricao: 'Acionada geração de NF-e',
                    });
                  }}
                  title="Gerar NF-e"
                  className={`${BTN_ACTION} text-green-600`}
                >
                  <FileText className="w-3 h-3 mr-1" />
                  <span>NF-e</span>
                </button>
              )}

              {pedido.status === 'Faturado' && (
                <button
                  type="button"
                  data-testid={`btn-entrega-${pedido.id}`}
                  disabled={!perms.podeCriarEntrega}
                  onClick={async () => {
                    if (!perms.podeCriarEntrega) return;
                    toast?.({ title: 'Criando entrega...' });
                    await registrarAuditoriaPedido({
                      acao: 'Criação Entrega',
                      pedido,
                      descricao: 'Acionada criação de entrega',
                    });
                  }}
                  title="Criar Entrega"
                  className={`${BTN_ACTION} text-blue-600`}
                >
                  <Truck className="w-3 h-3 mr-1" />
                  <span>Entrega</span>
                </button>
              )}

              {(pedido.tipo_pedido === 'Produção Sob Medida' ||
                pedido.itens_corte_dobra?.length > 0 ||
                pedido.itens_armado_padrao?.length > 0) &&
                pedido.status !== 'Cancelado' && (
                  <button
                    type="button"
                    data-testid={`btn-op-${pedido.id}`}
                    disabled={!perms.podeGerarOP}
                    onClick={async () => {
                      if (!perms.podeGerarOP) return;
                      toast?.({ title: 'Criando OP...' });
                      await registrarAuditoriaPedido({
                        acao: 'Gerar OP',
                        pedido,
                        descricao: 'Acionada geração de OP',
                      });
                    }}
                    title="Gerar Ordem de Produção"
                    className={`${BTN_ACTION} text-purple-600`}
                  >
                    <Factory className="w-3 h-3 mr-1" />
                    <span>OP</span>
                  </button>
                )}

              <button
                type="button"
                data-testid={`btn-imprimir-${pedido.id}`}
                disabled={!perms.podeImprimir}
                onClick={async () => {
                  if (!perms.podeImprimir) return;
                  const empresa = empresas?.find((e) => e.id === pedido.empresa_id);
                  await registrarAuditoriaPedido({
                    acao: 'Impressão',
                    pedido,
                    descricao: 'Imprimir pedido',
                  });
                  ImprimirPedido({ pedido, empresa });
                }}
                title="Imprimir Pedido"
                className={`${BTN_ACTION} text-slate-600`}
              >
                <Printer className="w-3 h-3 mr-1" />
                <span>Imprimir</span>
              </button>

              <button
                type="button"
                data-testid={`btn-ver-${pedido.id}`}
                disabled={!perms.podeVisualizar}
                onClick={async () => {
                  if (!perms.podeVisualizar) return;
                  await registrarAuditoriaPedido({
                    acao: 'Visualização',
                    pedido,
                    descricao: 'Abrir visualização do pedido',
                  });
                  onEditPedido?.(pedido);
                }}
                title="Visualizar"
                className={BTN_ACTION}
              >
                <Eye className="w-3 h-3 mr-1" />
                <span>Ver</span>
              </button>

              {pedido.status_aprovacao === 'pendente' && (
                <button
                  type="button"
                  data-testid={`btn-analisar-${pedido.id}`}
                  disabled={!perms.podeAprovar}
                  onClick={() => {
                    if (!perms.podeAprovar) return;
                    openWindow?.(
                      CentralAprovacoesManager,
                      { windowMode: true, initialTab: 'descontos' },
                      { title: 'Central de Aprovações', width: 1200, height: 700 }
                    );
                  }}
                  title="Analisar Aprovação"
                  className={`${BTN_ACTION} text-orange-600`}
                >
                  <ShieldCheck className="w-3 h-3 mr-1" />
                  <span>Analisar</span>
                </button>
              )}

              <button
                type="button"
                data-testid={`btn-excluir-${pedido.id}`}
                disabled={!perms.podeExcluir}
                onClick={async () => {
                  if (!perms.podeExcluir) return;
                  const ok = await confirm?.({
                    title: 'Excluir Pedido',
                    description: 'Deseja realmente excluir este pedido?',
                    variant: 'danger',
                    confirmText: 'Excluir',
                  });
                  if (ok) {
                    await registrarAuditoriaPedido({
                      acao: 'Exclusão',
                      pedido,
                      descricao: 'Exclusão solicitada via UI',
                    });
                    deleteMutation?.mutate(pedido.id);
                  }
                }}
                title="Excluir"
                className={`${BTN_ACTION} text-red-600`}
              >
                <Trash2 className="w-3 h-3 mr-1" />
                <span>Excluir</span>
              </button>
            </div>
          );
        },
      },
    ],
    [perms, empresas, queryClient, toast, onEditPedido, openWindow, updatePedido, confirm, deleteMutation]
  );
}

export function buildMenuItems({
  pedido,
  empresas,
  toast,
  confirm,
  onEditPedido,
  openWindow,
  deleteMutation,
  permissoes = {},
}) {
  const items = [];
  if (permissoes.podeVisualizar) {
    items.push({
      key: 'ver',
      label: 'Visualizar',
      action: async () => {
        await registrarAuditoriaPedido({ acao: 'Visualização', pedido, descricao: 'Abrir visualização do pedido' });
        onEditPedido?.(pedido);
      },
    });
  }
  if (permissoes.podeImprimir) {
    items.push({
      key: 'imprimir',
      label: 'Imprimir',
      action: async () => {
        const empresa = empresas?.find((e) => e.id === pedido.empresa_id);
        await registrarAuditoriaPedido({ acao: 'Impressão', pedido, descricao: 'Imprimir pedido' });
        ImprimirPedido({ pedido, empresa });
      },
    });
  }
  if ((pedido.status === 'Aprovado' || pedido.status === 'Pronto para Faturar') && permissoes.podeEmitirNFe) {
    items.push({
      key: 'nfe',
      label: 'Gerar NF-e',
      action: async () => {
        toast?.({ title: 'Gerando NF-e...' });
        await registrarAuditoriaPedido({ acao: 'Emissão NF-e', pedido, descricao: 'Acionada geração de NF-e' });
      },
    });
  }
  if (pedido.status === 'Faturado' && permissoes.podeCriarEntrega) {
    items.push({
      key: 'entrega',
      label: 'Criar Entrega',
      action: async () => {
        toast?.({ title: 'Criando entrega...' });
        await registrarAuditoriaPedido({ acao: 'Criação Entrega', pedido, descricao: 'Acionada criação de entrega' });
      },
    });
  }
  if (
    (pedido.tipo_pedido === 'Produção Sob Medida' ||
      pedido.itens_corte_dobra?.length > 0 ||
      pedido.itens_armado_padrao?.length > 0) &&
    pedido.status !== 'Cancelado' &&
    permissoes.podeGerarOP
  ) {
    items.push({
      key: 'op',
      label: 'Gerar OP',
      action: async () => {
        toast?.({ title: 'Criando OP...' });
        await registrarAuditoriaPedido({ acao: 'Gerar OP', pedido, descricao: 'Acionada geração de OP' });
      },
    });
  }
  if (permissoes.podeExcluir) {
    items.push({
      key: 'excluir',
      label: 'Excluir',
      action: async () => {
        const ok = await confirm?.({
          title: 'Excluir Pedido',
          description: 'Deseja realmente excluir este pedido?',
          variant: 'danger',
          confirmText: 'Excluir',
        });
        if (ok) {
          await registrarAuditoriaPedido({ acao: 'Exclusão', pedido, descricao: 'Exclusão solicitada via UI' });
          deleteMutation?.mutate(pedido.id);
        }
      },
    });
  }
  if (pedido.status_aprovacao === 'pendente' && permissoes.podeAprovar) {
    items.push({
      key: 'aprovar',
      label: 'Analisar Aprovação',
      action: () =>
        openWindow?.(
          CentralAprovacoesManager,
          { windowMode: true, initialTab: 'descontos' },
          { title: 'Central de Aprovações', width: 1200, height: 700 }
        ),
    });
  }
  return items;
}
