import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';
import { useUser } from '@/components/lib/UserContext';
import { toast } from 'sonner';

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

export default function usePedidosRetirada(options = {}) {
  const { filterInContext, createInContext, updateInContext, empresaAtual, grupoAtual } =
    useContextoVisual();
  const { canEdit, isLoading: loadingPerm } = usePermissions();
  const { user } = useUser();

  const [busca, setBusca] = useState('');
  const [statusFiltro, setStatusFiltro] = useState('todos');
  const [detalhesOpen, setDetalhesOpen] = useState(false);
  const [pedidoSelecionado, setPedidoSelecionado] = useState(null);
  const [nomeRecebedor, setNomeRecebedor] = useState('');
  const [docRecebedor, setDocRecebedor] = useState('');
  const [observacoes, setObservacoes] = useState('');

  const queryClient = useQueryClient();
  const groupId = options.groupIdOverride || grupoAtual?.id || null;
  const empresaId = options.empresaIdOverride || empresaAtual?.id || null;
  const contextoValido = Boolean(groupId && empresaId);

  const permitido =
    typeof options.permitidoOverride === 'boolean'
      ? options.permitidoOverride
      : !loadingPerm && canEdit('Comercial');

  const { data: pedidosRaw = [] } = useQuery({
    queryKey: ['pedidos-retirada', groupId, empresaId],
    queryFn: () =>
      filterInContext(
        'Pedido',
        { group_id: groupId, empresa_id: empresaId },
        '-created_date'
      ),
    enabled: Boolean(permitido && contextoValido),
  });

  const pedidos = useMemo(
    () =>
      permitido && contextoValido
        ? (Array.isArray(pedidosRaw) ? pedidosRaw : []).filter((p) =>
            registroPertenceAoEscopo(p, { empresaId, groupId })
          )
        : [],
    [permitido, contextoValido, pedidosRaw, empresaId, groupId]
  );

  const pedidosParaRetirada = useMemo(
    () =>
      pedidos.filter(
        (p) =>
          p.tipo_frete === 'Retirada' &&
          ['Aprovado', 'Pronto para Faturar', 'Faturado', 'Pronto para Retirada'].includes(
            p.status
          )
      ),
    [pedidos]
  );

  const pedidosFiltrados = useMemo(() => {
    let resultado = pedidosParaRetirada;
    const termo = busca.trim().toLowerCase();
    if (termo) {
      resultado = resultado.filter(
        (p) =>
          String(p.numero_pedido || '').toLowerCase().includes(termo) ||
          String(p.cliente_nome || '').toLowerCase().includes(termo)
      );
    }
    if (statusFiltro !== 'todos') {
      resultado = resultado.filter((p) => p.status === statusFiltro);
    }
    return resultado;
  }, [pedidosParaRetirada, busca, statusFiltro]);

  const prontoParaRetirada = useMemo(
    () => pedidos.filter((p) => p.status === 'Pronto para Retirada').length,
    [pedidos]
  );
  const retirados = useMemo(
    () => pedidos.filter((p) => p.status === 'Entregue' && p.tipo_frete === 'Retirada').length,
    [pedidos]
  );

  const atualizarStatusMutation = useMutation({
    mutationFn: async ({ pedidoId, novoStatus }) => {
      if (!permitido) throw new Error('Sem permissão para alterar o status do pedido.');
      if (!contextoValido) throw new Error('Contexto Grupo/Empresa obrigatório.');
      return updateInContext('Pedido', pedidoId, { status: novoStatus });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pedidos-retirada'] });
      toast.success('✅ Status atualizado!');
    },
    onError: (e) => toast.error(e?.message || 'Erro ao atualizar status'),
  });

  const confirmarRetiradaMutation = useMutation({
    mutationFn: async ({ pedido }) => {
      if (!permitido) throw new Error('Sem permissão para confirmar retirada.');
      if (!contextoValido) throw new Error('Contexto Grupo/Empresa obrigatório.');
      if (!pedido?.id || !registroPertenceAoEscopo(pedido, { empresaId, groupId })) {
        throw new Error('Pedido inválido ou fora do escopo Grupo/Empresa ativo.');
      }
      if (pedido.status === 'Entregue') {
        throw new Error('Retirada já confirmada anteriormente para este pedido.');
      }

      const recebedorTrim = String(nomeRecebedor || '').trim();
      const docTrim = String(docRecebedor || '').trim();
      const obsTrim = String(observacoes || '').trim();
      if (!recebedorTrim) throw new Error('Informe o nome de quem retirou o pedido.');

      const ctx = { empresa_id: pedido.empresa_id || empresaId, group_id: pedido.group_id || groupId };
      const itensSemEstoque = [];

      if (Array.isArray(pedido.itens_revenda) && pedido.itens_revenda.length > 0) {
        for (const item of pedido.itens_revenda) {
          if (item.produto_id) {
            const produtos = await filterInContext('Produto', { id: item.produto_id });
            const produto = produtos[0];
            const qtd = Number(item.quantidade) || 0;
            const estoqueAtual = Number(produto?.estoque_atual) || 0;
            if (produto && estoqueAtual >= qtd) {
              const novoEstoque = estoqueAtual - qtd;
              await createInContext('MovimentacaoEstoque', {
                ...ctx,
                tipo_movimento: 'saida',
                origem_movimento: 'pedido',
                origem_documento_id: pedido.id,
                produto_id: item.produto_id,
                produto_descricao: item.descricao || item.produto_descricao,
                quantidade: qtd,
                unidade_medida: item.unidade,
                estoque_anterior: estoqueAtual,
                estoque_atual: novoEstoque,
                data_movimentacao: new Date().toISOString(),
                documento: pedido.numero_pedido,
                motivo: `Retirada confirmada - ${recebedorTrim}`,
                responsavel: user?.full_name || 'Sistema',
                aprovado: true,
              });
              await updateInContext('Produto', item.produto_id, { estoque_atual: novoEstoque });
            } else {
              itensSemEstoque.push(item.descricao || produto?.descricao || item.produto_id);
            }
          }
        }
      }

      if (itensSemEstoque.length > 0) {
        toast.warning(
          `⚠️ Retirada concluída, mas sem baixa de estoque para: ${itensSemEstoque.join(', ')}`
        );
      }

      await updateInContext('Pedido', pedido.id, {
        status: 'Entregue',
        data_entrega_real: new Date().toISOString(),
      });

      await createInContext('Entrega', {
        ...ctx,
        pedido_id: pedido.id,
        numero_pedido: pedido.numero_pedido,
        cliente_id: pedido.cliente_id,
        cliente_nome: pedido.cliente_nome,
        tipo_frete: 'Retirada',
        status: 'Entregue',
        data_entrega: new Date().toISOString(),
        comprovante_entrega: {
          nome_recebedor: recebedorTrim,
          documento_recebedor: docTrim,
          data_hora_recebimento: new Date().toISOString(),
          observacoes_recebimento: obsTrim,
        },
      });

      await base44.entities.AuditLog.create({
        ...ctx,
        usuario: user?.full_name || user?.email || 'Sistema',
        usuario_id: user?.id,
        acao: 'Edição',
        modulo: 'Comercial',
        tipo_auditoria: 'entidade',
        entidade: 'Pedido',
        registro_id: pedido.id,
        descricao: `Retirada confirmada - ${pedido.numero_pedido}`,
        dados_novos: { status: 'Entregue', recebedor: recebedorTrim, itens_sem_estoque: itensSemEstoque },
        data_hora: new Date().toISOString(),
        sucesso: true,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pedidos-retirada'] });
      queryClient.invalidateQueries({ queryKey: ['entregas'] });
      queryClient.invalidateQueries({ queryKey: ['produtos'] });
      queryClient.invalidateQueries({ queryKey: ['movimentacoes'] });
      toast.success('✅ Retirada confirmada e estoque baixado!');
      setDetalhesOpen(false);
      setPedidoSelecionado(null);
      setNomeRecebedor('');
      setDocRecebedor('');
      setObservacoes('');
    },
    onError: (e) => toast.error(e?.message || 'Erro ao confirmar retirada'),
  });

  const handleConfirmarRetirada = () => {
    if (!permitido) {
      toast.error('Sem permissão para confirmar retirada.');
      return;
    }
    if (!String(nomeRecebedor || '').trim()) {
      toast.error('⚠️ Informe quem retirou o pedido');
      return;
    }
    confirmarRetiradaMutation.mutate({ pedido: pedidoSelecionado });
  };

  return {
    busca,
    setBusca,
    statusFiltro,
    setStatusFiltro,
    detalhesOpen,
    setDetalhesOpen,
    pedidoSelecionado,
    setPedidoSelecionado,
    nomeRecebedor,
    setNomeRecebedor,
    docRecebedor,
    setDocRecebedor,
    observacoes,
    setObservacoes,
    pedidosFiltrados,
    pedidosParaRetirada,
    prontoParaRetirada,
    retirados,
    permitido,
    contextoValido,
    atualizarStatusMutation,
    confirmarRetiradaMutation,
    handleConfirmarRetirada,
  };
}
