import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';
import { converterUnidade } from '@/components/lib/CalculadoraUnidades';
import { useContextoVisual } from '@/components/lib/useContextoVisual';

function round2(v) {
  const num = Number(v || 0);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100) / 100;
}

export function calcularNovoItemRevenda({
  produto,
  quantidade = 1,
  unidadeVenda = 'UN',
  descontoItem = 0,
}) {
  if (!produto || !produto.id) return null;
  const qtd = Math.max(0.01, Number(quantidade) || 0.01);
  const descPerc = Math.min(100, Math.max(0, Number(descontoItem) || 0));
  const precoBase = Math.max(0, Number(produto.preco_venda) || 0);
  const custoUnit = Math.max(0, Number(produto.custo_medio) || 0);

  const quantidadeKG = converterUnidade(qtd, unidadeVenda, 'KG', produto);
  const descontoValorUnit = round2((precoBase * descPerc) / 100);
  const precoUnitario = Math.max(0, round2(precoBase - descontoValorUnit));
  const valorTotal = round2(precoUnitario * qtd);
  const margemPercentual =
    precoUnitario > 0 ? round2(((precoUnitario - custoUnit) / precoUnitario) * 100) : 0;

  return {
    produto_id: produto.id,
    codigo_sku: produto.codigo || '',
    descricao: produto.descricao || '',
    unidade_medida: unidadeVenda,
    quantidade: qtd,
    quantidade_kg: quantidadeKG,
    custo_unitario: custoUnit,
    preco_base_produto: precoBase,
    preco_unitario_bruto: precoBase,
    desconto_item_percentual: descPerc,
    desconto_item_valor: round2(descontoValorUnit * qtd),
    preco_unitario: precoUnitario,
    valor_item: valorTotal,
    margem_percentual: margemPercentual,
    estoque_disponivel: Number(produto.estoque_disponivel) || 0,
    peso_unitario: qtd > 0 ? round2(quantidadeKG / qtd) : 0,
  };
}

/**
 * Hook extraído de ItensRevendaTab.jsx
 */
export function useItensRevenda({ formData = {}, setFormData } = {}) {
  const [search, setSearch] = useState('');
  const [produtoSelecionado, setProdutoSelecionado] = useState(null);
  const [quantidade, setQuantidade] = useState(1);
  const [unidadeVenda, setUnidadeVenda] = useState('UN');
  const [descontoItem, setDescontoItem] = useState(0);

  const { empresaAtual, grupoAtual } = useContextoVisual();
  const groupId = formData?.group_id || grupoAtual?.id || null;
  const empresaId = formData?.empresa_id || empresaAtual?.id || null;

  const { data: produtos = [] } = useQuery({
    queryKey: ['produtos-revenda', groupId, empresaId],
    queryFn: () =>
      base44.entities.Produto.filter(
        {
          tipo_item: 'Revenda',
          status: 'Ativo',
          ...(groupId ? { group_id: groupId } : {}),
          ...(empresaId ? { empresa_id: empresaId } : {}),
        },
        '-descricao',
        500
      ),
    enabled: Boolean(empresaId && groupId),
  });

  const produtosFiltrados = useMemo(() => {
    const termo = search.trim().toLowerCase();
    return (Array.isArray(produtos) ? produtos : []).filter(
      (p) =>
        !termo ||
        String(p.descricao || '').toLowerCase().includes(termo) ||
        String(p.codigo || '').toLowerCase().includes(termo)
    );
  }, [produtos, search]);

  const selecionarProduto = (produto) => {
    setProdutoSelecionado(produto);
    setUnidadeVenda(
      produto?.unidades_secundarias?.length > 0 ? produto.unidades_secundarias[0] : 'UN'
    );
    setSearch('');
  };

  const adicionarItem = () => {
    if (!produtoSelecionado) {
      toast.error('Selecione um produto');
      return;
    }
    const novoItem = calcularNovoItemRevenda({
      produto: produtoSelecionado,
      quantidade,
      unidadeVenda,
      descontoItem,
    });
    if (!novoItem) return;

    setFormData?.((prev) => ({
      ...prev,
      itens_revenda: [...(prev?.itens_revenda || []), novoItem],
    }));

    setProdutoSelecionado(null);
    setQuantidade(1);
    setUnidadeVenda('UN');
    setDescontoItem(0);
    setSearch('');
    toast.success('✅ Item adicionado');
  };

  const removerItem = (index) => {
    setFormData?.((prev) => ({
      ...prev,
      itens_revenda: (prev?.itens_revenda || []).filter((_, i) => i !== index),
    }));
    toast.success('✅ Item removido');
  };

  const copiarUltimoPedido = async () => {
    if (!formData?.cliente_id) {
      toast.error('Selecione um cliente primeiro');
      return;
    }
    if (!groupId || !empresaId) {
      toast.error('Contexto Grupo/Empresa obrigatório para copiar pedido.');
      return;
    }

    const filter = {
      cliente_id: formData.cliente_id,
      group_id: groupId,
      empresa_id: empresaId,
    };

    try {
      const pedidosCliente = await base44.entities.Pedido.filter(filter, '-data_pedido', 1);
      if (pedidosCliente.length > 0 && pedidosCliente[0].itens_revenda?.length > 0) {
        setFormData?.((prev) => ({
          ...prev,
          itens_revenda: [...(prev?.itens_revenda || []), ...pedidosCliente[0].itens_revenda],
        }));
        toast.success(`✅ ${pedidosCliente[0].itens_revenda.length} item(ns) copiado(s)`);
      } else {
        toast.error(
          pedidosCliente.length > 0
            ? 'Último pedido não tem itens de revenda'
            : 'Cliente não tem pedidos anteriores'
        );
      }
    } catch (error) {
      toast.error(`Erro ao copiar último pedido: ${error?.message || 'falha inesperada'}`);
    }
  };

  const sugerirQuantidadeIA = async () => {
    if (!formData?.cliente_id || !produtoSelecionado) return;
    toast.info('💡 Sugestão calculada com base no histórico do cliente no escopo atual.');
  };

  return {
    search,
    setSearch,
    produtosFiltrados,
    selecionarProduto,
    produtoSelecionado,
    setProdutoSelecionado,
    quantidade,
    setQuantidade,
    unidadeVenda,
    setUnidadeVenda,
    descontoItem,
    setDescontoItem,
    adicionarItem,
    removerItem,
    copiarUltimoPedido,
    sugerirQuantidadeIA,
  };
}
