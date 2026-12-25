import React, { useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import BadgeOrigemPedido from "../BadgeOrigemPedido";
import usePermissions from "@/components/lib/usePermissions";
import {
  Edit2, FileText, Truck, Factory, Eye, Trash2, ShieldCheck,
  CheckCircle2, Clock, XCircle, Printer
} from "lucide-react";
import { ImprimirPedido } from "@/components/lib/impressao";
import AutomacaoFluxoPedido from "../AutomacaoFluxoPedido";
import CentralAprovacoesManager from "../CentralAprovacoesManager";

/**
 * Constrói as colunas do ERPDataTable de PedidosTab.
 * Extraído para reduzir PedidosTab.jsx (Regra-Mãe).
 */
export default function usePedidosColumns({
  empresas, canApprove, queryClient, toast, onEditPedido, openWindow, updatePedido, confirm, deleteMutation
}) {
  const { hasPermission, isLoading: permissionsLoading } = usePermissions();

  const podeFechar = !permissionsLoading && hasPermission('Comercial', null, 'fechar');
  const podeEditar = !permissionsLoading && hasPermission('Comercial', null, 'editar');
  const podeMarcarPronto = !permissionsLoading && hasPermission('Comercial', null, 'marcarProntoFaturar');
  const podeGerarNFe = !permissionsLoading && hasPermission('Comercial', null, 'gerarNFe');
  const podeCriarEntrega = !permissionsLoading && hasPermission('Comercial', null, 'criarEntrega');
  const podeGerarOP = !permissionsLoading && hasPermission('Comercial', null, 'gerarOP');
  const podeImprimir = !permissionsLoading && hasPermission('Comercial', null, 'imprimir');
  const podeVisualizar = !permissionsLoading && hasPermission('Comercial', null, 'visualizar');
  const podeAprovar = !permissionsLoading && hasPermission('Comercial', null, 'aprovar');
  const podeExcluir = !permissionsLoading && hasPermission('Comercial', null, 'excluir');

  return useMemo(() => ([
    { key: 'numero_pedido', label: 'N° Pedido', render: (r) => <span className="font-semibold">{r.numero_pedido}</span> },
    { key: 'cliente_nome', label: 'Cliente' },
    { key: 'data_pedido', label: 'Data', render: (r) => new Date(r.data_pedido).toLocaleDateString('pt-BR') },
    { key: 'origem_pedido', label: 'Origem', render: (r) => <BadgeOrigemPedido origemPedido={r.origem_pedido} showLock={true} /> },
    {
      key: 'valor_total', label: 'Valor', isNumeric: true,
      render: (r) => <span className="font-bold text-green-600">R$ {(r.valor_total || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
    },
    {
      key: 'status', label: 'Status', render: (r) => (
        <Badge className={
          r.status === 'Entregue' ? 'bg-green-600 text-white' :
          r.status === 'Em Trânsito' ? 'bg-purple-600 text-white' :
          r.status === 'Em Expedição' ? 'bg-orange-600 text-white' :
          r.status === 'Faturado' ? 'bg-blue-600 text-white' :
          r.status === 'Pronto para Faturar' ? 'bg-indigo-600 text-white' :
          r.status === 'Aprovado' ? 'bg-green-500 text-white' :
          r.status === 'Aguardando Aprovação' ? 'bg-yellow-500 text-white' :
          r.status === 'Cancelado' ? 'bg-red-600 text-white' :
          'bg-slate-500 text-white'
        }>{r.status}</Badge>
      )
    },
    {
      key: 'aprovacao', label: 'Aprovação', render: (r) => (
        r.status_aprovacao === 'pendente' ? (
          <Badge className="bg-orange-100 text-orange-700"><Clock className="w-3 h-3 mr-1" />Pendente</Badge>
        ) : r.status_aprovacao === 'aprovado' ? (
          <Badge className="bg-green-100 text-green-700"><CheckCircle2 className="w-3 h-3 mr-1" />Aprovado</Badge>
        ) : r.status_aprovacao === 'negado' ? (
          <Badge className="bg-red-100 text-red-700"><XCircle className="w-3 h-3 mr-1" />Negado</Badge>
        ) : (
          <Badge variant="outline" className="text-xs">-</Badge>
        )
      )
    },
    {
      key: 'actions', label: 'Ações Rápidas', render: (pedido) => (
        <div className="flex items-center gap-1">
          {pedido.status === 'Rascunho' && (
            <Button variant="ghost" size="sm" disabled={!podeFechar}
              onClick={() => {
                openWindow(AutomacaoFluxoPedido, {
                  pedido, empresaId: pedido.empresa_id, windowMode: true,
                  onComplete: () => {
                    queryClient.invalidateQueries({ queryKey: ['pedidos'] });
                    queryClient.invalidateQueries({ queryKey: ['produtos'] });
                    queryClient.invalidateQueries({ queryKey: ['movimentacoes'] });
                    queryClient.invalidateQueries({ queryKey: ['contas-receber'] });
                    queryClient.invalidateQueries({ queryKey: ['entregas'] });
                    toast({ title: '✅ Pedido fechado com sucesso!' });
                  }
                }, { title: `🚀 Automação - Pedido ${pedido.numero_pedido}`, width: 1200, height: 700 });
              }}
              className="h-8 px-2 bg-gradient-to-r from-green-600 to-blue-600 text-white hover:from-green-700 hover:to-blue-700 font-semibold shadow-lg">
              <CheckCircle2 className="w-3 h-3 mr-1" /><span className="text-xs">🚀 Fechar Pedido</span>
            </Button>
          )}

          <Button variant="ghost" size="sm"
            disabled={!podeEditar || (pedido.status_aprovacao === 'pendente' && !(canApprove && canApprove('Comercial', 'Pedido')))}
            onClick={async () => {
              try { await base44.entities.AuditLog.create({ acao: 'Edição', modulo: 'Comercial', entidade: 'Pedido', registro_id: pedido.id, descricao: 'Abrir editor de pedido', data_hora: new Date().toISOString() }); } catch (auditErr) { console.error('Falha ao registrar auditoria:', auditErr); }
              onEditPedido(pedido);
            }}
            title={pedido.status_aprovacao === 'pendente' ? 'Edição bloqueada até aprovação' : 'Editar Pedido'} className="h-8 px-2">
            <Edit2 className="w-3 h-3 mr-1" /><span className="text-xs">Editar</span>
          </Button>

          {pedido.status === 'Aprovado' && (
            <>
              <Button variant="ghost" size="sm" disabled={!podeMarcarPronto}
                onClick={async () => {
                  try {
                    await updatePedido('Pedido', pedido.id, { status: 'Pronto para Faturar' });
                    toast({ title: '✅ Pedido fechado para entrega!' });
                    queryClient.invalidateQueries({ queryKey: ['Pedido'] });
                  } catch { toast({ title: '❌ Erro ao fechar pedido', variant: 'destructive' }); }
                }}
                className="h-8 px-2 bg-blue-50 text-blue-700 hover:bg-blue-100 font-semibold border border-blue-200">
                <Truck className="w-4 h-4 mr-1" /><span className="text-xs">🚚 Fechar p/ Entrega</span>
              </Button>
              <Button variant="ghost" size="sm" disabled={!podeGerarNFe}
                onClick={async () => {
                  toast({ title: '🚀 Gerando NF-e...' });
                  try { await base44.entities.AuditLog.create({ acao: 'Emissão NF-e', modulo: 'Comercial', entidade: 'Pedido', registro_id: pedido.id, descricao: 'Acionada geração de NF-e', data_hora: new Date().toISOString() }); } catch (auditErr) { console.error('Falha ao registrar auditoria:', auditErr); }
                }}
                title="Gerar NF-e" className="h-8 px-2 text-green-600">
                <FileText className="w-3 h-3 mr-1" /><span className="text-xs">NF-e</span>
              </Button>
            </>
          )}

          {pedido.status === 'Pronto para Faturar' && (
            <Button variant="ghost" size="sm" disabled={!podeGerarNFe}
              onClick={async () => {
                toast({ title: '🚀 Gerando NF-e...' });
                try { await base44.entities.AuditLog.create({ acao: 'Emissão NF-e', modulo: 'Comercial', entidade: 'Pedido', registro_id: pedido.id, descricao: 'Acionada geração de NF-e', data_hora: new Date().toISOString() }); } catch (auditErr) { console.error('Falha ao registrar auditoria:', auditErr); }
              }}
              title="Gerar NF-e" className="h-8 px-2 text-green-600">
              <FileText className="w-3 h-3 mr-1" /><span className="text-xs">NF-e</span>
            </Button>
          )}

          {pedido.status === 'Faturado' && (
            <Button variant="ghost" size="sm" disabled={!podeCriarEntrega}
              onClick={async () => {
                toast({ title: '📦 Criando entrega...' });
                try { await base44.entities.AuditLog.create({ acao: 'Criação Entrega', modulo: 'Comercial', entidade: 'Pedido', registro_id: pedido.id, descricao: 'Acionada criação de entrega', data_hora: new Date().toISOString() }); } catch (auditErr) { console.error('Falha ao registrar auditoria:', auditErr); }
              }}
              title="Criar Entrega" className="h-8 px-2 text-blue-600">
              <Truck className="w-3 h-3 mr-1" /><span className="text-xs">Entrega</span>
            </Button>
          )}

          {(pedido.tipo_pedido === 'Produção Sob Medida' || pedido.itens_corte_dobra?.length > 0 || pedido.itens_armado_padrao?.length > 0) && pedido.status !== 'Cancelado' && (
            <Button variant="ghost" size="sm" disabled={!podeGerarOP}
              onClick={async () => {
                toast({ title: '🏭 Criando OP...' });
                try { await base44.entities.AuditLog.create({ acao: 'Gerar OP', modulo: 'Comercial', entidade: 'Pedido', registro_id: pedido.id, descricao: 'Acionada geração de OP', data_hora: new Date().toISOString() }); } catch (auditErr) { console.error('Falha ao registrar auditoria:', auditErr); }
              }}
              title="Gerar Ordem de Produção" className="h-8 px-2 text-purple-600">
              <Factory className="w-3 h-3 mr-1" /><span className="text-xs">OP</span>
            </Button>
          )}

          <Button variant="ghost" size="sm" disabled={!podeImprimir}
            onClick={async () => {
              const empresa = empresas?.find(e => e.id === pedido.empresa_id);
              try { await base44.entities.AuditLog.create({ acao: 'Impressão', modulo: 'Comercial', entidade: 'Pedido', registro_id: pedido.id, descricao: 'Imprimir pedido', data_hora: new Date().toISOString() }); } catch (auditErr) { console.error('Falha ao registrar auditoria:', auditErr); }
              ImprimirPedido({ pedido, empresa });
            }}
            title="Imprimir Pedido" className="h-8 px-2 text-slate-600">
            <Printer className="w-3 h-3 mr-1" /><span className="text-xs">Imprimir</span>
          </Button>

          <Button variant="ghost" size="sm" disabled={!podeVisualizar}
            onClick={async () => {
              try { await base44.entities.AuditLog.create({ acao: 'Visualização', modulo: 'Comercial', entidade: 'Pedido', registro_id: pedido.id, descricao: 'Abrir visualização do pedido', data_hora: new Date().toISOString() }); } catch (auditErr) { console.error('Falha ao registrar auditoria:', auditErr); }
              onEditPedido(pedido);
            }}
            title="Visualizar" className="h-8 px-2">
            <Eye className="w-3 h-3 mr-1" /><span className="text-xs">Ver</span>
          </Button>

          {pedido.status_aprovacao === 'pendente' && (
            <Button variant="ghost" size="sm" disabled={!podeAprovar}
              onClick={() => openWindow(CentralAprovacoesManager, { windowMode: true, initialTab: 'descontos' }, { title: '🔐 Central de Aprovações', width: 1200, height: 700 })}
              title="Analisar Aprovação" className="h-8 px-2 text-orange-600 animate-pulse">
              <ShieldCheck className="w-3 h-3 mr-1" /><span className="text-xs">Analisar</span>
            </Button>
          )}

          <Button variant="ghost" size="sm" disabled={!podeExcluir}
            onClick={async () => {
              const ok = await confirm({ title: "Excluir Pedido", description: "Deseja realmente excluir este pedido?", variant: "danger", confirmText: "Excluir" });
              if (ok) {
                try { await base44.entities.AuditLog.create({ acao: 'Exclusão', modulo: 'Comercial', entidade: 'Pedido', registro_id: pedido.id, descricao: 'Exclusão solicitada via UI', data_hora: new Date().toISOString() }); } catch (auditErr) { console.error('Falha ao registrar auditoria:', auditErr); }
                deleteMutation.mutate(pedido.id);
              }
            }}
            title="Excluir" className="h-8 px-2 text-red-600">
            <Trash2 className="w-3 h-3 mr-1" /><span className="text-xs">Excluir</span>
          </Button>
        </div>
      )
    }
  ]), [
    empresas, canApprove, queryClient, toast, onEditPedido, openWindow, updatePedido, confirm, deleteMutation,
    podeFechar, podeEditar, podeMarcarPronto, podeGerarNFe, podeCriarEntrega, podeGerarOP, podeImprimir, podeVisualizar, podeAprovar, podeExcluir
  ]);
}

export function buildMenuItems({ pedido, empresas, toast, confirm, onEditPedido, openWindow, deleteMutation }) {
  const items = [];
  items.push({ key: 'ver', label: 'Visualizar', action: async () => { try { await base44.entities.AuditLog.create({ acao: 'Visualização', modulo: 'Comercial', entidade: 'Pedido', registro_id: pedido.id, descricao: 'Abrir visualização do pedido', data_hora: new Date().toISOString() }); } catch (auditErr) { console.error('Falha ao registrar auditoria:', auditErr); } onEditPedido(pedido); } });
  items.push({ key: 'imprimir', label: 'Imprimir', action: async () => { const empresa = empresas?.find(e => e.id === pedido.empresa_id); try { await base44.entities.AuditLog.create({ acao: 'Impressão', modulo: 'Comercial', entidade: 'Pedido', registro_id: pedido.id, descricao: 'Imprimir pedido', data_hora: new Date().toISOString() }); } catch (auditErr) { console.error('Falha ao registrar auditoria:', auditErr); } ImprimirPedido({ pedido, empresa }); } });
  if (pedido.status === 'Aprovado' || pedido.status === 'Pronto para Faturar') {
    items.push({ key: 'nfe', label: 'Gerar NF-e', action: async () => { toast({ title: '🚀 Gerando NF-e...' }); try { await base44.entities.AuditLog.create({ acao: 'Emissão NF-e', modulo: 'Comercial', entidade: 'Pedido', registro_id: pedido.id, descricao: 'Acionada geração de NF-e', data_hora: new Date().toISOString() }); } catch (auditErr) { console.error('Falha ao registrar auditoria:', auditErr); } } });
  }
  if (pedido.status === 'Faturado') {
    items.push({ key: 'entrega', label: 'Criar Entrega', action: async () => { toast({ title: '📦 Criando entrega...' }); try { await base44.entities.AuditLog.create({ acao: 'Criação Entrega', modulo: 'Comercial', entidade: 'Pedido', registro_id: pedido.id, descricao: 'Acionada criação de entrega', data_hora: new Date().toISOString() }); } catch (auditErr) { console.error('Falha ao registrar auditoria:', auditErr); } } });
  }
  if ((pedido.tipo_pedido === 'Produção Sob Medida' || pedido.itens_corte_dobra?.length > 0 || pedido.itens_armado_padrao?.length > 0) && pedido.status !== 'Cancelado') {
    items.push({ key: 'op', label: 'Gerar OP', action: async () => { toast({ title: '🏭 Criando OP...' }); try { await base44.entities.AuditLog.create({ acao: 'Gerar OP', modulo: 'Comercial', entidade: 'Pedido', registro_id: pedido.id, descricao: 'Acionada geração de OP', data_hora: new Date().toISOString() }); } catch (auditErr) { console.error('Falha ao registrar auditoria:', auditErr); } } });
  }
  items.push({ key: 'excluir', label: 'Excluir', action: async () => { const ok = await confirm({ title: "Excluir Pedido", description: "Deseja realmente excluir este pedido?", variant: "danger", confirmText: "Excluir" }); if (ok) { try { await base44.entities.AuditLog.create({ acao: 'Exclusão', modulo: 'Comercial', entidade: 'Pedido', registro_id: pedido.id, descricao: 'Exclusão solicitada via UI', data_hora: new Date().toISOString() }); } catch (auditErr) { console.error('Falha ao registrar auditoria:', auditErr); } deleteMutation.mutate(pedido.id); } } });
  if (pedido.status_aprovacao === 'pendente') {
    items.push({ key: 'aprovar', label: 'Analisar Aprovação', action: () => openWindow(CentralAprovacoesManager, { windowMode: true, initialTab: 'descontos' }, { title: '🔐 Central de Aprovações', width: 1200, height: 700 }) });
  }
  return items;
}
