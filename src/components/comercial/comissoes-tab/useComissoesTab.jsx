import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';
import { useUser } from '@/components/lib/UserContext';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { useToast } from '@/components/ui/use-toast';

function dataCivilSP(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function registroPertenceAoEscopo(reg, { empresaId, groupId }) {
  if (!reg || typeof reg !== 'object') return false;
  const regEmp = reg.empresa_id ?? reg.empresaId;
  const regGrp = reg.group_id ?? reg.groupId ?? reg.grupo_id ?? reg.grupoId;
  if (empresaId && regEmp !== undefined && regEmp !== null && String(regEmp) !== String(empresaId)) {
    return false;
  }
  if (groupId && regGrp !== undefined && regGrp !== null && String(regGrp) !== String(groupId)) {
    return false;
  }
  return true;
}

export function calcularMetricasComissoes(comissoes = [], { empresaId, groupId } = {}) {
  const lista = (Array.isArray(comissoes) ? comissoes : []).filter((c) =>
    registroPertenceAoEscopo(c, { empresaId, groupId })
  );
  const comissoesPendentes = lista.filter((c) => c.status === 'Pendente').length;
  const comissoesAprovadas = lista.filter((c) => c.status === 'Aprovada').length;

  const pendenteCents = lista
    .filter((c) => c.status === 'Pendente')
    .reduce((s, c) => s + Math.round((Number(c.valor_comissao) || 0) * 100), 0);
  const pagoCents = lista
    .filter((c) => c.status === 'Paga')
    .reduce((s, c) => s + Math.round((Number(c.valor_comissao) || 0) * 100), 0);

  return {
    listaEscopo: lista,
    comissoesPendentes,
    comissoesAprovadas,
    totalPendente: pendenteCents / 100,
    totalPago: pagoCents / 100,
  };
}

/**
 * Hook extraído de ComissoesTab.jsx (Regra-Mãe)
 */
export default function useComissoesTab({ comissoes } = {}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('todas');
  const { toast } = useToast();

  const queryClient = useQueryClient();
  const { updateInContext, createInContext, empresaAtual, grupoAtual } = useContextoVisual();
  const { canApprove, hasPermission, isLoading: loadingPerm } = usePermissions();
  const { user, isLoading: loadingUser } = useUser();
  const { confirm, ConfirmDialog } = useConfirm();

  const empresaId = empresaAtual?.id || null;
  const groupId = grupoAtual?.id || null;
  const contextoValido = Boolean(empresaId && groupId);
  const permitido = !loadingPerm && !loadingUser && Boolean(user);

  const { data: comissoesBackend = [] } = useQuery({
    queryKey: ['comissoes', groupId, empresaId],
    queryFn: () =>
      base44.entities.Comissao.filter(
        { group_id: groupId, empresa_id: empresaId },
        '-data_venda',
        200
      ),
    enabled: Boolean(permitido && contextoValido && !(Array.isArray(comissoes) && comissoes.length > 0)),
  });

  const comissoesOrigem =
    Array.isArray(comissoes) && comissoes.length > 0 ? comissoes : comissoesBackend;

  const metricas = useMemo(
    () => calcularMetricasComissoes(comissoesOrigem, { empresaId, groupId }),
    [comissoesOrigem, empresaId, groupId]
  );

  const aprovarComissaoMutation = useMutation({
    mutationFn: async ({ id, comissao, aprovador }) => {
      if (loadingPerm || !canApprove('Comercial')) {
        throw new Error('Sem permissão para aprovar comissões.');
      }
      if (!contextoValido || !registroPertenceAoEscopo(comissao, { empresaId, groupId })) {
        throw new Error('Comissão fora do escopo Grupo/Empresa ativo.');
      }
      if (comissao?.vendedor_id && user?.id && String(comissao.vendedor_id) === String(user.id)) {
        throw new Error('Segregação de funções: o vendedor não pode aprovar a própria comissão.');
      }
      if (comissao?.status !== 'Pendente') {
        throw new Error('Somente comissões pendentes podem ser aprovadas.');
      }
      return updateInContext('Comissao', id, {
        status: 'Aprovada',
        aprovador,
        data_aprovacao: dataCivilSP(),
      });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['comissoes'] }),
    onError: (err) =>
      toast({
        title: 'Erro ao aprovar comissão',
        description: err?.message || 'Tente novamente.',
        variant: 'destructive',
      }),
  });

  const recusarComissaoMutation = useMutation({
    mutationFn: async ({ id, comissao, motivo, obs }) => {
      if (loadingPerm || !canApprove('Comercial')) {
        throw new Error('Sem permissão para recusar comissões.');
      }
      if (!contextoValido || !registroPertenceAoEscopo(comissao, { empresaId, groupId })) {
        throw new Error('Comissão fora do escopo Grupo/Empresa ativo.');
      }
      if (comissao?.status !== 'Pendente') {
        throw new Error('Somente comissões pendentes podem ser recusadas.');
      }
      return updateInContext('Comissao', id, {
        status: 'Cancelada',
        observacoes: `${obs || ''}\n\nRecusada: ${motivo}`.trim(),
      });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['comissoes'] }),
    onError: (err) =>
      toast({
        title: 'Erro ao recusar comissão',
        description: err?.message || 'Tente novamente.',
        variant: 'destructive',
      }),
  });

  const pagarComissaoMutation = useMutation({
    mutationFn: async ({ id, comissao }) => {
      if (
        loadingPerm ||
        (!hasPermission('Financeiro', 'contas-pagar', 'criar') && !canApprove('Comercial'))
      ) {
        throw new Error('Sem permissão para gerar pagamento de comissão.');
      }
      if (!contextoValido || !registroPertenceAoEscopo(comissao, { empresaId, groupId })) {
        throw new Error('Comissão fora do escopo Grupo/Empresa ativo.');
      }
      if (comissao?.status !== 'Aprovada') {
        throw new Error('Somente comissões aprovadas podem gerar pagamento.');
      }
      const hojeSP = dataCivilSP();
      const vencimentoSP = dataCivilSP(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));
      await updateInContext('Comissao', id, {
        status: 'Paga',
        data_pagamento: hojeSP,
      });
      await createInContext('ContaPagar', {
        group_id: comissao.group_id || groupId,
        empresa_id: comissao.empresa_id || empresaId,
        descricao: `Comissão - ${comissao.vendedor}`,
        fornecedor: comissao.vendedor,
        categoria: 'Comissões',
        valor: comissao.valor_comissao,
        data_emissao: hojeSP,
        data_vencimento: vencimentoSP,
        status: 'Pendente',
        forma_pagamento: 'Transferência',
        observacoes: `Referente à comissão de vendas. Pedidos: ${comissao.numero_pedido}`,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comissoes'] });
      queryClient.invalidateQueries({ queryKey: ['ContaPagar'] });
    },
    onError: (err) =>
      toast({
        title: 'Erro ao gerar pagamento',
        description: err?.message || 'Tente novamente.',
        variant: 'destructive',
      }),
  });

  const handleAprovar = async (comissao) => {
    const ok = await confirm({
      title: 'Aprovar Comissão',
      description: `Deseja aprovar a comissão de ${comissao.vendedor}?\nValor: R$ ${(
        Number(comissao.valor_comissao) || 0
      ).toFixed(2)}\n\nVocê está aprovando como: ${user?.full_name || 'Sistema'}`,
      confirmText: 'Aprovar',
      variant: 'success',
    });
    if (ok) {
      aprovarComissaoMutation.mutate({
        id: comissao.id,
        comissao,
        aprovador: user?.full_name || 'Sistema',
      });
    }
  };

  const handleRecusar = async (comissao) => {
    const ok = await confirm({
      title: 'Recusar Comissão',
      description: `Deseja recusar a comissão de ${comissao.vendedor}?\nValor: R$ ${(
        Number(comissao.valor_comissao) || 0
      ).toFixed(2)}`,
      confirmText: 'Recusar',
      variant: 'destructive',
    });
    if (ok) {
      recusarComissaoMutation.mutate({
        id: comissao.id,
        comissao,
        motivo: 'Recusado pelo usuário',
        obs: comissao.observacoes,
      });
    }
  };

  const handlePagar = async (comissao) => {
    const ok = await confirm({
      title: 'Gerar Pagamento',
      description: `Deseja gerar o pagamento da comissão?\n\nVendedor: ${comissao.vendedor}\nValor: R$ ${(
        Number(comissao.valor_comissao) || 0
      ).toFixed(2)}\n\nSerá criado um título no Financeiro.`,
      confirmText: 'Gerar Pagamento',
      variant: 'success',
    });
    if (ok) pagarComissaoMutation.mutate({ id: comissao.id, comissao });
  };

  const comissoesFiltradas = useMemo(() => {
    const s = searchTerm.trim().toLowerCase();
    return metricas.listaEscopo.filter((c) => {
      const matchSearch =
        !s ||
        String(c.vendedor || '').toLowerCase().includes(s) ||
        String(c.numero_pedido || '').toLowerCase().includes(s) ||
        String(c.cliente || '').toLowerCase().includes(s) ||
        String(c.status || '').toLowerCase().includes(s) ||
        String(c.observacoes || '').toLowerCase().includes(s) ||
        String(c.aprovador || '').toLowerCase().includes(s);
      const matchStatus = statusFilter === 'todas' || c.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [metricas.listaEscopo, searchTerm, statusFilter]);

  const relatorioPorVendedor = () => {
    const porVendedor = {};
    metricas.listaEscopo.forEach((c) => {
      const v = c.vendedor || 'Sem Vendedor';
      if (!porVendedor[v]) {
        porVendedor[v] = {
          vendedor: v,
          total_vendas: 0,
          total_comissao: 0,
          pendentes: 0,
          aprovadas: 0,
          pagas: 0,
        };
      }
      porVendedor[v].total_vendas += Number(c.valor_venda) || 0;
      porVendedor[v].total_comissao += Number(c.valor_comissao) || 0;
      if (c.status === 'Pendente') porVendedor[v].pendentes++;
      if (c.status === 'Aprovada') porVendedor[v].aprovadas++;
      if (c.status === 'Paga') porVendedor[v].pagas++;
    });
    return Object.values(porVendedor);
  };

  return {
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    comissoesFiltradas,
    comissoesPendentes: metricas.comissoesPendentes,
    comissoesAprovadas: metricas.comissoesAprovadas,
    totalPendente: metricas.totalPendente,
    totalPago: metricas.totalPago,
    relatorioPorVendedor,
    handleAprovar,
    handleRecusar,
    handlePagar,
    confirm,
    ConfirmDialog,
  };
}
