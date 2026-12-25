import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import usePersistedSort from '@/components/lib/usePersistedSort';
import useBackendPagination from '@/components/lib/useBackendPagination';
import usePermissions from '@/components/lib/usePermissions';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import { useToast } from '@/components/ui/use-toast';
import { useConfirm } from '@/components/ui/confirm-dialog';

export function filtrarPedidosEscopo(pedidos = [], { groupId, empresaId } = {}) {
  const lista = Array.isArray(pedidos) ? pedidos : [];
  return lista.filter((p) => {
    if (!p) return false;
    if (groupId && (p.group_id ?? p.groupId) !== groupId) return false;
    if (empresaId && (p.empresa_id ?? p.empresaId) !== empresaId) return false;
    return true;
  });
}

export function filtrarPedidosBusca(
  pedidos = [],
  { groupId, empresaId, statusFilter = 'todos', searchTerm = '' } = {}
) {
  const noEscopo = filtrarPedidosEscopo(pedidos, { groupId, empresaId });
  const searchLower = String(searchTerm || '').trim().toLowerCase();

  return noEscopo.filter((p) => {
    const matchStatus = statusFilter === 'todos' || p.status === statusFilter;
    if (!matchStatus) return false;
    if (!searchLower) return true;
    return [
      p.numero_pedido,
      p.cliente_nome,
      p.vendedor,
      p.tipo_pedido,
      p.origem_pedido,
      p.status,
      p.observacoes_publicas,
      p.observacoes_internas,
      p.indicador_nome,
      p.obra_destino_nome,
    ].some((v) => String(v ?? '').toLowerCase().includes(searchLower));
  });
}

export function gerarCsvPedidos(lista = []) {
  const headers = [
    'numero_pedido',
    'cliente_nome',
    'empresa_id',
    'data_pedido',
    'valor_total',
    'status',
    'status_aprovacao',
  ];
  const rows = (Array.isArray(lista) ? lista : []).map((p) =>
    headers.map((h) => JSON.stringify(p?.[h] ?? '')).join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

/**
 * Hook de estado, filtros, seleção, mutations e aprovações de PedidosTab.
 * Substitui useRLS/useRLSQuery por useQuery + useContextoVisual e aplica RBAC fail-closed.
 */
export default function usePedidosTab({ pedidos, empresaId: empresaIdProp, groupId: groupIdProp } = {}) {
  const {
    canEdit,
    canCreate,
    canApprove,
    canDelete,
    canExport,
    hasPermission,
    isLoading: loadingPerms,
  } = usePermissions();
  const {
    empresaAtual,
    grupoAtual,
    filterInContext,
    updateInContext,
    deleteInContext,
  } = useContextoVisual();

  const empresaId = empresaIdProp || empresaAtual?.id || null;
  const groupId = groupIdProp || grupoAtual?.id || null;

  const podeEditar = !loadingPerms && Boolean(canEdit('Comercial'));
  const podeCriar = !loadingPerms && Boolean(canCreate('Comercial'));
  const podeAprovar = !loadingPerms && Boolean(canApprove('Comercial'));
  const podeExcluir = !loadingPerms && Boolean(canDelete('Comercial'));
  const podeExportar = !loadingPerms && Boolean(canExport('Comercial'));
  const podeNotificar =
    !loadingPerms && Boolean(hasPermission('Comercial', 'pedidos', 'notificar') || podeAprovar);

  const { page, setPage, pageSize, setPageSize } = useBackendPagination('Pedido', 20);
  const [sortField, setSortField, sortDirection, setSortDirection] = usePersistedSort('Pedido', 'data_pedido', 'desc');

  const { data: pedidosBackend = [] } = useQuery({
    queryKey: ['Pedido', groupId, empresaId, sortField, pageSize],
    queryFn: () => filterInContext('Pedido', {}, `-${sortField}`, pageSize),
    enabled: Boolean(groupId || empresaId),
    staleTime: 120000,
  });

  const pedidosList = Array.isArray(pedidos) && pedidos.length ? pedidos : pedidosBackend;
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('todos');
  const { toast } = useToast();
  const { confirm, ConfirmDialog } = useConfirm();
  const queryClient = useQueryClient();
  const [selectedPedidos, setSelectedPedidos] = useState([]);

  const togglePedido = (id) =>
    setSelectedPedidos((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const toggleAllPedidos = (checked, lista) =>
    setSelectedPedidos(checked ? (Array.isArray(lista) ? lista.map((p) => p.id) : []) : []);

  const exportarPedidosCSV = (lista) => {
    if (!podeExportar) {
      toast({ title: 'Sem permissão para exportar pedidos', variant: 'destructive' });
      return;
    }
    const csv = gerarCsvPedidos(lista);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const dataSp = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
    const a = document.createElement('a');
    a.href = url;
    a.download = `pedidos_${dataSp}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      if (!podeExcluir) {
        throw new Error('Sem permissão para excluir pedido.');
      }
      return deleteInContext('Pedido', id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['Pedido'] });
      queryClient.invalidateQueries({ queryKey: ['pedidos'] });
      toast({ title: 'Pedido excluído!' });
    },
    onError: (err) => {
      toast({
        title: 'Erro ao excluir pedido',
        description: err?.message || 'Tente novamente.',
        variant: 'destructive',
      });
    },
  });

  const pedidosNoEscopo = filtrarPedidosEscopo(pedidosList, { groupId, empresaId });
  const filteredPedidos = filtrarPedidosBusca(pedidosList, {
    groupId,
    empresaId,
    statusFilter,
    searchTerm,
  });

  const pedidosPendentesAprovacao = pedidosNoEscopo.filter((p) => p.status_aprovacao === 'pendente');
  const pedidosAprovados = pedidosNoEscopo.filter((p) => p.status_aprovacao === 'aprovado');
  const pedidosNegados = pedidosNoEscopo.filter((p) => p.status_aprovacao === 'negado');

  const allSelected = selectedPedidos.length === filteredPedidos.length && filteredPedidos.length > 0;
  const onToggleSelectAll = () => {
    if (!allSelected) setSelectedPedidos(filteredPedidos.map((p) => p.id));
    else setSelectedPedidos([]);
  };

  const notifyWhatsAppPendentes = async (ids) => {
    if (!podeNotificar) {
      toast({ title: 'Sem permissão para notificar pendências', variant: 'destructive' });
      return;
    }
    const alvo = (Array.isArray(ids) && ids.length ? ids : pedidosPendentesAprovacao.map((p) => p.id)).slice(0, 50);
    if (!alvo.length) {
      toast({ title: 'Sem pendentes selecionados' });
      return;
    }
    try {
      await base44.functions.invoke('whatsappSend', { template: 'aprovacao_pendente', pedido_ids: alvo });
      toast({ title: 'WhatsApp enviado', description: `${alvo.length} pedido(s)` });
      try {
        await base44.entities.AuditLog.create({
          acao: 'Notificação',
          modulo: 'Comercial',
          entidade: 'Pedido',
          descricao: `WhatsApp aprovação pendente (${alvo.length})`,
          data_hora: new Date().toISOString(),
          group_id: groupId,
          empresa_id: empresaId,
        });
      } catch (auditErr) {
        console.error('[pedidos-tab] falha ao auditar WhatsApp:', auditErr);
      }
    } catch (err) {
      console.error('[pedidos-tab] falha WhatsApp:', err);
      toast({ title: 'Falha ao notificar WhatsApp', variant: 'destructive' });
    }
  };

  const notifyEmailPendentes = async (ids) => {
    if (!podeNotificar) {
      toast({ title: 'Sem permissão para notificar pendências', variant: 'destructive' });
      return;
    }
    const alvo = (Array.isArray(ids) && ids.length ? ids : pedidosPendentesAprovacao.map((p) => p.id)).slice(0, 50);
    if (!alvo.length) {
      toast({ title: 'Sem pendentes selecionados' });
      return;
    }
    try {
      await base44.functions.invoke('sendEmailProvider', { tipo: 'aprovacao_pendente', pedido_ids: alvo });
      toast({ title: 'E-mails enviados', description: `${alvo.length} pedido(s)` });
      try {
        await base44.entities.AuditLog.create({
          acao: 'Notificação',
          modulo: 'Comercial',
          entidade: 'Pedido',
          descricao: `Email aprovação pendente (${alvo.length})`,
          data_hora: new Date().toISOString(),
          group_id: groupId,
          empresa_id: empresaId,
        });
      } catch (auditErr) {
        console.error('[pedidos-tab] falha ao auditar email:', auditErr);
      }
    } catch (err) {
      console.error('[pedidos-tab] falha email:', err);
      toast({ title: 'Falha ao notificar por email', variant: 'destructive' });
    }
  };

  const updatePedido = (id, data) => updateInContext('Pedido', id, data);

  return {
    canEdit,
    canCreate,
    canApprove,
    canDelete,
    podeEditar,
    podeCriar,
    podeAprovar,
    podeExcluir,
    podeExportar,
    podeNotificar,
    page,
    setPage,
    pageSize,
    setPageSize,
    sortField,
    setSortField,
    sortDirection,
    setSortDirection,
    pedidosBackend,
    updatePedido,
    pedidosList,
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    toast,
    confirm,
    ConfirmDialog,
    queryClient,
    selectedPedidos,
    setSelectedPedidos,
    togglePedido,
    toggleAllPedidos,
    exportarPedidosCSV,
    deleteMutation,
    filteredPedidos,
    pedidosPendentesAprovacao,
    pedidosAprovados,
    pedidosNegados,
    allSelected,
    onToggleSelectAll,
    notifyWhatsAppPendentes,
    notifyEmailPendentes,
  };
}
