import { useState, useEffect, useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';

export function validarEstoqueMateriaPrima(itens = [], produtosProducao = []) {
  const insuficientes = [];
  const listaItens = Array.isArray(itens) ? itens : [];
  const listaProds = Array.isArray(produtosProducao) ? produtosProducao : [];

  for (const item of listaItens) {
    const produto = listaProds.find((p) => p.id === item.produto_id);
    if (!produto) continue;
    const disponivel = Number(produto.estoque_disponivel ?? produto.estoque_atual ?? 0);
    const necessario = Number(item.quantidade) || 0;
    if (disponivel < necessario) {
      insuficientes.push({
        produto: produto.descricao,
        necessario,
        disponivel,
        faltante: Math.round((necessario - disponivel) * 100) / 100,
      });
    }
  }
  return { valido: insuficientes.length === 0, insuficientes };
}

export default function useFormularioOP(op, onClose) {
  const queryClient = useQueryClient();
  const {
    filterInContext,
    empresaAtual,
    grupoAtual,
    contexto,
    carimbarContexto,
    createInContext,
    updateInContext,
  } = useContextoVisual();
  const { canCreate, canEdit, isLoading: loadingPerms, user } = usePermissions();

  const groupId = grupoAtual?.id || empresaAtual?.group_id || null;
  const empresaId = empresaAtual?.id || null;
  const podeEditar =
    !loadingPerms &&
    Boolean(op?.id ? canEdit('Produção') || canEdit('Producao') : canCreate('Produção') || canCreate('Producao'));

  const [formData, setFormData] = useState(
    op || {
      numero_op: '',
      tipo_producao: 'Armado Padrão',
      pedido_id: '',
      cliente_nome: '',
      peso_total_kg: 0,
      prioridade: 'Normal',
      status: 'Planejada',
      observacoes: '',
      itens: [],
    }
  );
  const [seletorProdutoAberto, setSeletorProdutoAberto] = useState(false);
  const [produtosInsuficientes, setProdutosInsuficientes] = useState([]);

  const { data: pedidos = [] } = useQuery({
    queryKey: ['op-pedidos', groupId, empresaId],
    queryFn: () => filterInContext('Pedido', {}, '-created_date', 999),
    enabled: Boolean(contexto),
  });

  const { data: empresas = [] } = useQuery({
    queryKey: ['op-empresas', groupId, empresaId],
    queryFn: () => filterInContext('Empresa', {}, 'nome_fantasia', 999),
    enabled: Boolean(contexto),
  });

  const { data: produtosProducaoRaw = [] } = useQuery({
    queryKey: ['op-produtos-mp', groupId, empresaId],
    queryFn: () => filterInContext('Produto', {}, 'descricao', 999),
    enabled: Boolean(contexto),
  });

  const produtosProducao = useMemo(
    () =>
      (Array.isArray(produtosProducaoRaw) ? produtosProducaoRaw : []).filter(
        (p) => p.tipo_item === 'Matéria-Prima Produção' && p.status === 'Ativo'
      ),
    [produtosProducaoRaw]
  );

  useEffect(() => {
    if (!op?.id || formData.itens?.length || !produtosProducao.length) return;
    const itensHidratados = (op.materia_prima_prevista || []).map((mp) => {
      const produto = produtosProducao.find((p) => p.id === mp.produto_id);
      return {
        produto_id: mp.produto_id,
        descricao: mp.produto_descricao || produto?.descricao || '',
        codigo: produto?.codigo || '',
        quantidade: mp.quantidade_prevista ?? 0,
        unidade: mp.unidade || produto?.unidade_principal || 'KG',
        estoque_disponivel: produto?.estoque_disponivel ?? produto?.estoque_atual ?? 0,
      };
    });
    if (itensHidratados.length) {
      setFormData((prev) => ({ ...prev, itens: itensHidratados }));
    }
  }, [op, formData.itens?.length, produtosProducao]);

  const saveMutation = useMutation({
    mutationFn: async (data) => {
      if (!podeEditar) {
        throw new Error('Sem permissão para salvar Ordem de Produção.');
      }
      if (!groupId && !empresaId) {
        throw new Error('Contexto de Grupo/Empresa obrigatório.');
      }
      const stamped = carimbarContexto(data, 'empresa_id');
      const result = op?.id
        ? await updateInContext('OrdemProducao', op.id, stamped)
        : await createInContext('OrdemProducao', stamped);

      try {
        await createInContext('AuditLog', {
          acao: op?.id ? 'Edição' : 'Criação',
          modulo: 'Produção',
          entidade: 'OrdemProducao',
          registro_id: result?.id || op?.id || null,
          descricao: `OP ${data.numero_op || ''} ${op?.id ? 'atualizada' : 'criada'}`,
          data_hora: new Date().toISOString(),
          usuario_email: user?.email || '',
        });
      } catch (auditErr) {
        console.error('[useFormularioOP] falha ao auditar:', auditErr);
      }
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ordens-producao'] });
      toast.success(op?.id ? 'OP atualizada!' : 'OP criada!');
      onClose?.();
    },
    onError: (err) => {
      toast.error(err?.message || 'Erro ao salvar Ordem de Produção');
    },
  });

  const handleGerarIA = async () => {
    if (!podeEditar) {
      toast.error('Sem permissão para otimizar OP');
      return;
    }
    const pedido = pedidos.find((p) => p.id === formData.pedido_id);
    if (!pedido) {
      toast.error('Selecione um pedido primeiro');
      return;
    }
    toast.info('IA analisando pedido...');
    try {
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `Analise este pedido e sugira otimização de produção:\nPedido: ${pedido.numero_pedido}\nCliente: ${pedido.cliente_nome}\nItens Armado: ${JSON.stringify(
          pedido.itens_armado_padrao || []
        )}\nItens Corte/Dobra: ${JSON.stringify(
          pedido.itens_corte_dobra || []
        )}\nRetorne: sequenciamento, otimização de corte, tempo previsto, riscos e gargalos.`,
        response_json_schema: {
          type: 'object',
          properties: {
            sequenciamento_sugerido: { type: 'string' },
            otimizacao_corte: { type: 'string' },
            tempo_previsto_horas: { type: 'number' },
            riscos_identificados: { type: 'array', items: { type: 'string' } },
            gargalos: { type: 'array', items: { type: 'string' } },
          },
        },
      });
      setFormData((prev) => ({
        ...prev,
        gargalos_detectados:
          result?.gargalos?.map((g) => ({
            tipo: 'Gargalo Produtivo',
            descricao: g,
            impacto: 'Médio',
            sugestao_ia: result.otimizacao_corte,
          })) || [],
        observacoes: `${prev.observacoes || ''}\n\nAnálise IA:\n${result?.sequenciamento_sugerido || ''}\n\nOtimização: ${result?.otimizacao_corte || ''}`,
      }));
      toast.success('IA gerou sugestões!');
    } catch (error) {
      console.error('[useFormularioOP] falha IA:', error);
      toast.error('Erro ao gerar sugestões IA');
    }
  };

  const validarEstoque = () => {
    const check = validarEstoqueMateriaPrima(formData.itens, produtosProducao);
    setProdutosInsuficientes(check.insuficientes);
    return check.valido;
  };

  const adicionarProduto = (produto) => {
    if (!podeEditar || !produto?.id) return;
    if (formData.itens?.some((i) => i.produto_id === produto.id)) {
      toast.info('Produto já adicionado. Ajuste a quantidade.');
      return;
    }
    setFormData((prev) => ({
      ...prev,
      itens: [
        ...(prev.itens || []),
        {
          produto_id: produto.id,
          descricao: produto.descricao,
          codigo: produto.codigo,
          quantidade: 0,
          unidade: produto.unidade_principal,
          peso_teorico_kg_m: Number(produto.peso_teorico_kg_m) || 0,
          estoque_disponivel: produto.estoque_disponivel ?? produto.estoque_atual ?? 0,
        },
      ],
    }));
    setSeletorProdutoAberto(false);
    toast.success(`${produto.descricao} adicionado`);
  };

  const atualizarQuantidadeItem = (index, quantidade) => {
    const val = Number(quantidade);
    const qtdSegura = Number.isFinite(val) && val >= 0 ? val : 0;
    setFormData((prev) => ({
      ...prev,
      itens: (prev.itens || []).map((it, i) => (i === index ? { ...it, quantidade: qtdSegura } : it)),
    }));
  };

  const removerItem = (index) => {
    setFormData((prev) => ({
      ...prev,
      itens: (prev.itens || []).filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = (e) => {
    e?.preventDefault?.();
    if (!podeEditar) {
      toast.error('Sem permissão para salvar Ordem de Produção.');
      return;
    }
    if (!validarEstoque()) {
      toast.error('Estoque insuficiente de matéria-prima!');
      return;
    }
    const { itens, ...resto } = formData;
    const mpDoForm = (itens || []).map((i) => ({
      produto_id: i.produto_id,
      produto_descricao: i.descricao,
      quantidade_prevista: Number(i.quantidade || 0),
      quantidade_consumida:
        (formData.materia_prima_prevista || []).find((mp) => mp.produto_id === i.produto_id)
          ?.quantidade_consumida || 0,
      unidade: i.unidade,
    }));
    const mpExistente = (formData.materia_prima_prevista || []).filter(
      (mp) => !mpDoForm.some((m) => m.produto_id === mp.produto_id)
    );
    saveMutation.mutate({ ...resto, materia_prima_prevista: [...mpExistente, ...mpDoForm] });
  };

  return {
    formData,
    setFormData,
    pedidos,
    empresas,
    produtosProducao,
    seletorProdutoAberto,
    setSeletorProdutoAberto,
    produtosInsuficientes,
    saveMutation,
    podeEditar,
    handleGerarIA,
    adicionarProduto,
    atualizarQuantidadeItem,
    removerItem,
    handleSubmit,
  };
}
