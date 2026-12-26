import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useContextoVisual } from '@/components/lib/useContextoVisual';

function round2(v) {
  const num = Number(v || 0);
  if (!Number.isFinite(num)) return 0;
  const sign = num < 0 ? -1 : 1;
  return (sign * Math.round(Math.abs(num) * 100)) / 100;
}

export function parseValorNaoNegativoEstrito(valor) {
  if (typeof valor === 'number') {
    return Number.isFinite(valor) && valor >= 0 ? round2(valor) : null;
  }
  const trimmed = String(valor ?? '').trim();
  if (trimmed === '') return 0;
  if (!/^\d+(?:\.\d{1,2})?$/.test(trimmed)) return null;
  const num = Number(trimmed);
  return Number.isFinite(num) && num >= 0 ? round2(num) : null;
}

export function calcularValoresItemPuro(item = {}, descontoItem = {}, estoqueInfo = { disponivel: true, estoque: 0 }) {
  const precoUnitario = Math.max(0, Number(item.preco_unitario ?? item.valor_unitario ?? 0) || 0);
  const quantidade = Math.max(1, Number(item.quantidade ?? 1) || 1);
  const custoUnitario = Math.max(0, Number(item.custo_unitario ?? item.custo_medio ?? 0) || 0);
  const valorBruto = round2(precoUnitario * quantidade);

  const descValor = Math.max(0, Number(descontoItem?.valor ?? item.desconto_valor ?? 0) || 0);
  const descPerc = Math.min(100, Math.max(0, Number(descontoItem?.percentual ?? item.desconto_percentual ?? 0) || 0));

  let valorDesconto = 0;
  if (descValor > 0) valorDesconto = Math.min(valorBruto, round2(descValor));
  else if (descPerc > 0) valorDesconto = round2((valorBruto * descPerc) / 100);

  const valorLiquido = Math.max(0, round2(valorBruto - valorDesconto));
  const precoUnitarioComDesconto = round2(valorLiquido / quantidade);
  const markup =
    custoUnitario > 0
      ? round2(((precoUnitarioComDesconto - custoUnitario) / custoUnitario) * 100)
      : 0;

  return {
    valorBruto,
    valorDesconto,
    valorLiquido,
    precoUnitarioComDesconto,
    markup,
    custoUnitario,
    estoque: estoqueInfo,
  };
}

export function calcularTotaisPedidoPuro({
  todosItens = [],
  descontosItens = {},
  descontoGeralPercentual = 0,
  descontoGeralValor = 0,
  valorFrete = 0,
  verificarEstoqueItem = () => ({ disponivel: true, estoque: 0 }),
}) {
  let subtotal = 0;
  let descontoItensTotal = 0;
  let margemMedia = 0;

  todosItens.forEach((item) => {
    const valores = calcularValoresItemPuro(
      item,
      descontosItens[item.id_interno],
      verificarEstoqueItem(item)
    );
    subtotal = round2(subtotal + valores.valorBruto);
    descontoItensTotal = round2(descontoItensTotal + valores.valorDesconto);
    margemMedia += valores.markup;
  });

  margemMedia = todosItens.length > 0 ? round2(margemMedia / todosItens.length) : 0;

  const baseAposItens = Math.max(0, round2(subtotal - descontoItensTotal));
  const dgValor = Math.max(0, Number(descontoGeralValor) || 0);
  const dgPerc = Math.min(100, Math.max(0, Number(descontoGeralPercentual) || 0));

  let descontoGeral = 0;
  if (dgValor > 0) descontoGeral = Math.min(baseAposItens, round2(dgValor));
  else if (dgPerc > 0) descontoGeral = round2((baseAposItens * dgPerc) / 100);

  const frete = Math.max(0, round2(Number(valorFrete) || 0));
  const valorFinal = Math.max(0, round2(baseAposItens - descontoGeral + frete));

  return { subtotal, descontoItensTotal, descontoGeral, valorFinal, margemMedia };
}

/**
 * Hook: lógica de cálculo de itens, descontos, totais e estoque
 */
export default function useAnalisePedidoCalculo(pedidoProp = {}) {
  const [comentarios, setComentarios] = useState('');
  const [descontoGeralPercentual, setDescontoGeralPercentual] = useState(
    Math.min(100, Math.max(0, Number(pedidoProp.desconto_solicitado_percentual) || 0))
  );
  const [descontoGeralValor, setDescontoGeralValor] = useState(
    Math.max(0, Number(pedidoProp.desconto_geral_pedido_valor) || 0)
  );
  const [fecharAutomatico, setFecharAutomatico] = useState(false);
  const [descontosItens, setDescontosItens] = useState({});

  const { filterInContext, empresaAtual, grupoAtual } = useContextoVisual();
  const groupId = pedidoProp.group_id || grupoAtual?.id || null;
  const empresaId = pedidoProp.empresa_id || empresaAtual?.id || null;

  const { data: produtos = [] } = useQuery({
    queryKey: ['produtos-analise', groupId, empresaId],
    queryFn: () =>
      filterInContext(
        'Produto',
        { group_id: groupId, empresa_id: empresaId },
        '-updated_date',
        200
      ),
    enabled: Boolean(groupId && empresaId),
  });

  const todosItens = useMemo(() => {
    const itens = [];
    if (Array.isArray(pedidoProp.itens_revenda)) {
      pedidoProp.itens_revenda.forEach((item, idx) => {
        itens.push({
          ...item,
          tipo: 'Revenda',
          id_interno: `revenda_${idx}`,
          desconto_percentual: item.desconto_percentual || 0,
          desconto_valor: item.desconto_valor || 0,
        });
      });
    }
    if (Array.isArray(pedidoProp.itens_armado_padrao)) {
      pedidoProp.itens_armado_padrao.forEach((item, idx) => {
        itens.push({
          ...item,
          tipo: 'Armado Padrão',
          id_interno: `armado_${idx}`,
          desconto_percentual: item.desconto_percentual || 0,
          desconto_valor: item.desconto_valor || 0,
        });
      });
    }
    if (Array.isArray(pedidoProp.itens_corte_dobra)) {
      pedidoProp.itens_corte_dobra.forEach((item, idx) => {
        itens.push({
          ...item,
          tipo: 'Corte e Dobra',
          id_interno: `corte_${idx}`,
          desconto_percentual: item.desconto_percentual || 0,
          desconto_valor: item.desconto_valor || 0,
        });
      });
    }
    return itens;
  }, [pedidoProp]);

  const verificarEstoqueItem = (item) => {
    if (!item.produto_id) return { disponivel: true, estoque: 0 };
    const produto = produtos.find(
      (p) => p.id === item.produto_id && (!empresaId || !p.empresa_id || String(p.empresa_id) === String(empresaId))
    );
    if (!produto) return { disponivel: false, estoque: 0 };
    const estoqueAtual = Number(produto.estoque_atual) || 0;
    const quantidadeNecessaria = Number(item.quantidade) || 0;
    return {
      disponivel: estoqueAtual >= quantidadeNecessaria,
      estoque: estoqueAtual,
      necessario: quantidadeNecessaria,
      falta: Math.max(0, quantidadeNecessaria - estoqueAtual),
    };
  };

  const calcularValoresItem = (item) =>
    calcularValoresItemPuro(
      item,
      descontosItens[item.id_interno],
      verificarEstoqueItem(item)
    );

  const totaisPedido = useMemo(
    () =>
      calcularTotaisPedidoPuro({
        todosItens,
        descontosItens,
        descontoGeralPercentual,
        descontoGeralValor,
        valorFrete: pedidoProp.valor_frete,
        verificarEstoqueItem,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [todosItens, descontosItens, descontoGeralPercentual, descontoGeralValor, pedidoProp.valor_frete, produtos]
  );

  const handleDescontoItemChange = (itemId, tipo, valor) => {
    const parsed = parseValorNaoNegativoEstrito(valor);
    if (parsed === null) return;
    if (tipo === 'percentual' && parsed > 100) return;
    setDescontosItens((prev) => ({
      ...prev,
      [itemId]: {
        ...prev[itemId],
        [tipo]: parsed,
        [tipo === 'percentual' ? 'valor' : 'percentual']: 0,
      },
    }));
  };

  const temEstoqueInsuficiente = todosItens.some((item) => {
    if (item.tipo !== 'Revenda') return false;
    return !calcularValoresItem(item).estoque.disponivel;
  });

  return {
    comentarios,
    setComentarios,
    descontoGeralPercentual,
    setDescontoGeralPercentual,
    descontoGeralValor,
    setDescontoGeralValor,
    fecharAutomatico,
    setFecharAutomatico,
    descontosItens,
    todosItens,
    calcularValoresItem,
    totaisPedido,
    handleDescontoItemChange,
    temEstoqueInsuficiente,
  };
}
