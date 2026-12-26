import { useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import useComercialDerivedData from '@/components/comercial/hooks/useComercialDerivedData';

const COMERCIAL_LIST_LIMIT = 100;
const COMERCIAL_SHORT_LIMIT = 50;
const COMERCIAL_EXTERNAL_LIMIT = 30;
const COMERCIAL_COMPANY_LIMIT = 9999;

/**
 * Consultas multiempresa, assinaturas realtime e métricas derivadas do módulo Comercial.
 * Substitui useRLSQuery/useCountEntitiesOptimized inexistentes por useQuery + filterInContext.
 */
export default function useComercialPageData({ canSeeComercial = false } = {}) {
  const { empresaAtual, grupoAtual, estaNoGrupo, filterInContext } = useContextoVisual();
  const queryClient = useQueryClient();

  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = empresaAtual?.id || null;
  const contextoValido = Boolean(empresaId || groupId);
  const bloqueadoSemEmpresa = !contextoValido;
  const enabled = Boolean(contextoValido && canSeeComercial);

  const { data: clientes = [] } = useQuery({
    queryKey: ['comercial-clientes', groupId, empresaId, COMERCIAL_LIST_LIMIT],
    queryFn: () => filterInContext('Cliente', {}, '-created_date', COMERCIAL_LIST_LIMIT),
    staleTime: 30000,
    enabled,
  });

  const { data: pedidos = [], refetch: refetchPedidos } = useQuery({
    queryKey: ['comercial-pedidos', groupId, empresaId, COMERCIAL_LIST_LIMIT],
    queryFn: () => filterInContext('Pedido', {}, '-created_date', COMERCIAL_LIST_LIMIT),
    staleTime: 30000,
    enabled,
  });

  useEffect(() => {
    if (!(empresaId || estaNoGrupo) || !canSeeComercial) return undefined;
    if (!base44.entities?.Pedido?.subscribe) return undefined;
    const un = base44.entities.Pedido.subscribe(() => {
      try {
        queryClient.invalidateQueries({ queryKey: ['comercial-pedidos'] });
        queryClient.invalidateQueries({ queryKey: ['Pedido'] });
      } catch (err) {
        console.error('[useComercialPageData] falha ao invalidar Pedido realtime:', err);
      }
    });
    return () => {
      try {
        un?.();
      } catch (err) {
        console.error('[useComercialPageData] falha ao desinscrever Pedido:', err);
      }
    };
  }, [empresaId, groupId, estaNoGrupo, canSeeComercial, queryClient]);

  useEffect(() => {
    if (!(empresaId || estaNoGrupo) || !canSeeComercial) return undefined;
    const unsubs = [];
    if (base44.entities?.Comissao?.subscribe) {
      unsubs.push(
        base44.entities.Comissao.subscribe(() => {
          try {
            queryClient.invalidateQueries({ queryKey: ['comissoes'] });
          } catch (err) {
            console.error('[useComercialPageData] falha ao invalidar Comissao:', err);
          }
        })
      );
    }
    if (base44.entities?.NotaFiscal?.subscribe) {
      unsubs.push(
        base44.entities.NotaFiscal.subscribe(() => {
          try {
            queryClient.invalidateQueries({ queryKey: ['NotaFiscal'] });
            queryClient.invalidateQueries({ queryKey: ['notasFiscais'] });
          } catch (err) {
            console.error('[useComercialPageData] falha ao invalidar NotaFiscal:', err);
          }
        })
      );
    }
    return () => {
      unsubs.forEach((u) => {
        try {
          u?.();
        } catch (err) {
          console.error('[useComercialPageData] falha ao desinscrever realtime:', err);
        }
      });
    };
  }, [empresaId, groupId, estaNoGrupo, canSeeComercial, queryClient]);

  const { data: comissoes = [] } = useQuery({
    queryKey: ['comissoes', groupId, empresaId, COMERCIAL_SHORT_LIMIT],
    queryFn: () => filterInContext('Comissao', {}, '-created_date', COMERCIAL_SHORT_LIMIT),
    staleTime: 30000,
    enabled,
  });

  const { data: notasFiscais = [] } = useQuery({
    queryKey: ['NotaFiscal', groupId, empresaId, COMERCIAL_SHORT_LIMIT],
    queryFn: () => filterInContext('NotaFiscal', {}, '-created_date', COMERCIAL_SHORT_LIMIT),
    staleTime: 30000,
    enabled,
  });

  const { data: tabelasPreco = [] } = useQuery({
    queryKey: ['tabelas-preco', groupId, empresaId, COMERCIAL_SHORT_LIMIT],
    queryFn: () => filterInContext('TabelaPreco', {}, '-updated_date', COMERCIAL_SHORT_LIMIT),
    staleTime: 30000,
    enabled,
  });

  const { data: empresas = [] } = useQuery({
    queryKey: ['comercial-empresas', groupId, empresaId, COMERCIAL_COMPANY_LIMIT],
    queryFn: () => filterInContext('Empresa', {}, '-created_date', COMERCIAL_COMPANY_LIMIT),
    staleTime: 30000,
    enabled,
  });

  const { data: pedidosExternos = [] } = useQuery({
    queryKey: ['pedidos-externos', groupId, empresaId, COMERCIAL_EXTERNAL_LIMIT],
    queryFn: () => filterInContext('PedidoExterno', {}, '-created_date', COMERCIAL_EXTERNAL_LIMIT),
    staleTime: 30000,
    enabled,
  });

  const derived = useComercialDerivedData({ pedidos, clientes, pedidosExternos });
  const totalPedidosServer = Array.isArray(pedidos) ? pedidos.length : 0;
  const totalClientesServer = Array.isArray(clientes) ? clientes.length : 0;

  return {
    empresaAtual,
    grupoAtual,
    groupId,
    contextoValido,
    bloqueadoSemEmpresa,
    clientes,
    pedidos,
    refetchPedidos,
    comissoes,
    notasFiscais,
    tabelasPreco,
    empresas,
    pedidosExternos,
    derived,
    totalPedidosServer,
    totalClientesServer,
  };
}
