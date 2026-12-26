import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';
import { toast } from 'sonner';

const STATUS_COLORS = {
  Pendente: 'bg-yellow-100 text-yellow-700',
  Conferido: 'bg-blue-100 text-blue-700',
  Aprovado: 'bg-green-100 text-green-700',
  Divergente: 'bg-red-100 text-red-700',
};

export function filtrarRecebimentosEscopoEBusca(
  recebimentos = [],
  { groupId, empresaId, searchTerm = '' } = {}
) {
  const lista = Array.isArray(recebimentos) ? recebimentos : [];
  const s = String(searchTerm || '').trim().toLowerCase();

  return lista.filter((r) => {
    if (!r) return false;
    if (groupId && (r.group_id ?? r.groupId) !== groupId) return false;
    if (empresaId && (r.empresa_id ?? r.empresaId) !== empresaId) return false;
    if (!s) return true;

    return (
      String(r.numero_recebimento || '').toLowerCase().includes(s) ||
      String(r.documento || '').toLowerCase().includes(s) ||
      String(r.fornecedor || '').toLowerCase().includes(s) ||
      String(r.numero_nf || '').includes(s) ||
      String(r.responsavel_recebimento || '').toLowerCase().includes(s) ||
      String(r.responsavel || '').toLowerCase().includes(s) ||
      String(r.status || '').toLowerCase().includes(s) ||
      String(r.observacoes || '').toLowerCase().includes(s) ||
      (Array.isArray(r.itens_recebidos) &&
        r.itens_recebidos.some((i) => String(i?.produto_descricao || '').toLowerCase().includes(s)))
    );
  });
}

export default function useRecebimentoTab(recebimentos = [], _ordensCompra = [], produtos = []) {
  const [searchTerm, setSearchTerm] = useState('');
  const [viewingRecebimento, setViewingRecebimento] = useState(null);
  const { empresaAtual, grupoAtual, createInContext, updateInContext } = useContextoVisual();
  const { canCreate, isLoading: loadingPerms, user } = usePermissions();
  const queryClient = useQueryClient();

  const empresaId = empresaAtual?.id || null;
  const groupId = grupoAtual?.id || empresaAtual?.group_id || null;
  const podeRegistrarRecebimento = !loadingPerms && Boolean(canCreate('Estoque'));

  const createMutation = useMutation({
    mutationFn: async (data) => {
      if (!podeRegistrarRecebimento) {
        throw new Error('Sem permissão para registrar recebimento no estoque.');
      }
      if (!empresaId && !groupId) {
        throw new Error('Contexto de Grupo/Empresa obrigatório.');
      }

      const ctx = { empresa_id: empresaId, group_id: groupId };
      const responsavelNome =
        data.responsavel_recebimento || data.conferente || user?.full_name || user?.email || 'Sistema';

      await createInContext('MovimentacaoEstoque', {
        ...ctx,
        tipo_movimentacao: 'Entrada',
        data_movimentacao: data.data_recebimento,
        documento: data.numero_nf || data.numero_recebimento,
        responsavel: responsavelNome,
        observacoes: `Recebimento: ${data.numero_recebimento}`,
        itens_recebidos: data.itens,
      });

      const listaProdutos = Array.isArray(produtos) ? produtos : [];
      for (const item of Array.isArray(data.itens) ? data.itens : []) {
        const qtd = Number(item?.quantidade_recebida) || 0;
        if (qtd > 0) {
          const produto = listaProdutos.find((p) => p.id === item.produto_id);
          if (produto) {
            await updateInContext('Produto', produto.id, {
              estoque_atual: (Number(produto.estoque_atual) || 0) + qtd,
            });
            await createInContext('MovimentacaoEstoque', {
              ...ctx,
              produto_id: item.produto_id,
              produto_descricao: item.produto_descricao,
              tipo_movimentacao: 'Entrada',
              quantidade: qtd,
              data_movimentacao: data.data_recebimento,
              documento: data.numero_nf || data.numero_recebimento,
              motivo: 'Recebimento de compra',
              responsavel: responsavelNome,
              observacoes: data.observacoes,
            });
          }
        }
      }

      if (data.ordem_compra_id) {
        await updateInContext('OrdemCompra', data.ordem_compra_id, { status: 'Recebida' });
      }

      try {
        await base44.entities.AuditLog.create({
          ...ctx,
          usuario: user?.full_name || user?.email || 'Sistema',
          usuario_id: user?.id || null,
          acao: 'Criação',
          modulo: 'Estoque',
          tipo_auditoria: 'entidade',
          entidade: 'MovimentacaoEstoque',
          descricao: `Recebimento ${data.numero_recebimento} registrado`,
          dados_novos: { numero: data.numero_recebimento, itens: data.itens?.length || 0 },
          data_hora: new Date().toISOString(),
          sucesso: true,
        });
      } catch (auditErr) {
        console.error('[recebimento-tab] falha ao auditar:', auditErr);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['movimentacoes'] });
      queryClient.invalidateQueries({ queryKey: ['produtos'] });
      queryClient.invalidateQueries({ queryKey: ['ordensCompra'] });
      toast.success('Recebimento registrado!');
    },
    onError: (err) => toast.error(err?.message || 'Erro ao registrar recebimento'),
  });

  const filteredRecebimentos = filtrarRecebimentosEscopoEBusca(recebimentos, {
    groupId,
    empresaId,
    searchTerm,
  });

  return {
    searchTerm,
    setSearchTerm,
    viewingRecebimento,
    setViewingRecebimento,
    createMutation,
    filteredRecebimentos,
    statusColors: STATUS_COLORS,
    podeRegistrarRecebimento,
  };
}
