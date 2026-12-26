// Central de Vendas 360 — orçamentos e pedidos do contexto (grupo/empresa) via useQuery + filterInContext
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useContextoVisual } from '@/components/lib/useContextoVisual';

const ESPERA_BUSCA_MS = 400;

export default function useCentral360Data({ enabled = true, busca = '' } = {}) {
  const { filterInContext, empresaAtual, grupoAtual } = useContextoVisual();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const contextoValido = !!(empresaAtual?.id || groupId);
  const contextoKey = `${groupId || 'sem-grupo'}-${empresaAtual?.id || 'sem-empresa'}`;

  const [termo, setTermo] = useState('');
  useEffect(() => {
    const id = setTimeout(() => setTermo(String(busca || '').trim()), ESPERA_BUSCA_MS);
    return () => clearTimeout(id);
  }, [busca]);

  const { data: orcamentos = [], isLoading, refetch } = useQuery({
    queryKey: ['OrcamentoCliente-central360', contextoKey, termo],
    queryFn: () => filterInContext('OrcamentoCliente', termo ? { $search: termo } : {}, '-created_date', 100),
    staleTime: 30000,
    enabled: enabled && contextoValido,
  });

  const { data: pedidosBusca = [], isLoading: buscandoPedidos, refetch: refetchPedidosBusca } = useQuery({
    queryKey: ['Pedido-central360-busca', contextoKey, termo],
    queryFn: () => filterInContext('Pedido', termo ? { $search: termo } : {}, '-created_date', 100),
    staleTime: 30000,
    enabled: enabled && contextoValido && termo.length > 0,
  });

  const refetchTudo = async () => {
    await refetch();
    await refetchPedidosBusca?.();
  };

  return {
    orcamentos: Array.isArray(orcamentos) ? orcamentos : [],
    pedidosBusca: Array.isArray(pedidosBusca) ? pedidosBusca : [],
    buscando: termo.length > 0,
    isLoading: isLoading || (termo.length > 0 && buscandoPedidos),
    refetch: refetchTudo,
    empresaAtual,
    grupoAtual,
    contextoValido,
  };
}
