// Pesos oficiais dos Produtos usados nas negociações da Central 360° — carga sob demanda, só os IDs necessários
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useContextoVisual } from '@/components/lib/useContextoVisual';

const LIMITE_PRODUTOS = 300;

export default function usePesosProdutos(negociacoes = []) {
  const { filterInContext, grupoAtual, empresaAtual } = useContextoVisual();
  const contextoKey = `${grupoAtual?.id || 'sem-grupo'}-${empresaAtual?.id || 'sem-empresa'}`;

  const ids = useMemo(() => {
    const conjunto = new Set();
    (negociacoes || []).forEach((negociacao) => {
      (negociacao.itens || []).forEach((item) => {
        if (item.produto_id) conjunto.add(item.produto_id);
      });
    });
    return Array.from(conjunto).slice(0, LIMITE_PRODUTOS);
  }, [negociacoes]);

  const { data: produtos = [] } = useQuery({
    queryKey: ['Produto-pesos-central360', contextoKey, ids],
    queryFn: () => filterInContext('Produto', { id: { $in: ids } }, undefined, ids.length || 1),
    enabled: ids.length > 0,
    staleTime: 120000,
  });

  return useMemo(
    () => (produtos || []).reduce((acc, produto) => { acc[produto.id] = produto; return acc; }, {}),
    [produtos]
  );
}
