// Regra-Mãe 3: Extraído de src/pages/Comercial.jsx — consultas em contexto, assinaturas realtime e métricas derivadas do módulo Comercial
import { useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import { useUser } from "@/components/lib/UserContext";
import useComercialDerivedData from "@/components/comercial/hooks/useComercialDerivedData";
import {
  COMERCIAL_COMPANY_LIMIT,
  COMERCIAL_EXTERNAL_LIMIT,
  COMERCIAL_LIST_LIMIT,
  COMERCIAL_SHORT_LIMIT,
} from "@/components/comercial/config/comercialQueryConfig";

export default function useComercialPageData({ canSeeComercial }) {
  const { empresaAtual, grupoAtual, estaNoGrupo, filterInContext, contextoKey } = useContextoVisual();
  const { user } = useUser();
  const queryClient = useQueryClient();

  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const contextoValido = !!(empresaAtual?.id || groupId);
  const bloqueadoSemEmpresa = !contextoValido;

  const { data: clientes = [] } = useQuery({
    queryKey: ['Cliente', contextoKey, user?.id],
    queryFn: () => filterInContext('Cliente', {}, '-created_date', COMERCIAL_LIST_LIMIT),
    staleTime: 30000,
    enabled: contextoValido && canSeeComercial,
  });

  const { data: pedidos = [], refetch: refetchPedidos } = useQuery({
    queryKey: ['Pedido', contextoKey, user?.id],
    queryFn: () => filterInContext('Pedido', {}, '-created_date', COMERCIAL_LIST_LIMIT),
    staleTime: 30000,
    enabled: contextoValido && canSeeComercial,
  });

  useEffect(() => {
    if (!(empresaAtual?.id || estaNoGrupo)) return;
    if (!base44.entities?.Pedido?.subscribe) return;
    const un = base44.entities.Pedido.subscribe(() => {
      try { queryClient.invalidateQueries({ queryKey: ['Pedido'] }); } catch { /* noop */ }
    });
    return () => { try { un?.(); } catch { /* noop */ } };
  }, [empresaAtual?.id, grupoAtual?.id, estaNoGrupo, queryClient]);

  useEffect(() => {
    if (!(empresaAtual?.id || estaNoGrupo)) return;
    const unsubs = [];
    if (base44.entities?.Comissao?.subscribe) {
      unsubs.push(base44.entities.Comissao.subscribe(() => {
        try { queryClient.invalidateQueries({ queryKey: ['Comissao'] }); } catch { /* noop */ }
        try { queryClient.invalidateQueries({ queryKey: ['comissoes'] }); } catch { /* noop */ }
      }));
    }
    if (base44.entities?.NotaFiscal?.subscribe) {
      unsubs.push(base44.entities.NotaFiscal.subscribe(() => {
        try { queryClient.invalidateQueries({ queryKey: ['NotaFiscal'] }); } catch { /* noop */ }
        try { queryClient.invalidateQueries({ queryKey: ['notasFiscais'] }); } catch { /* noop */ }
      }));
    }
    return () => { unsubs.forEach(u => { try { u && u(); } catch { /* noop */ } }); };
  }, [empresaAtual?.id, grupoAtual?.id, estaNoGrupo, queryClient]);

  const { data: comissoes = [] } = useQuery({
    queryKey: ['Comissao', contextoKey, user?.id],
    queryFn: () => filterInContext('Comissao', {}, '-created_date', COMERCIAL_SHORT_LIMIT),
    staleTime: 30000,
    enabled: contextoValido && canSeeComercial,
  });

  const { data: notasFiscais = [] } = useQuery({
    queryKey: ['NotaFiscal', contextoKey, user?.id],
    queryFn: () => filterInContext('NotaFiscal', {}, '-created_date', COMERCIAL_SHORT_LIMIT),
    staleTime: 30000,
    enabled: contextoValido && canSeeComercial,
  });

  const { data: tabelasPreco = [] } = useQuery({
    queryKey: ['TabelaPreco', contextoKey, user?.id],
    queryFn: () => filterInContext('TabelaPreco', {}, '-updated_date', COMERCIAL_SHORT_LIMIT),
    staleTime: 30000,
    enabled: contextoValido && canSeeComercial,
  });

  const { data: empresas = [] } = useQuery({
    queryKey: ['Empresa', contextoKey, user?.id],
    queryFn: () => filterInContext('Empresa', {}, '-created_date', COMERCIAL_COMPANY_LIMIT),
    staleTime: 30000,
    enabled: Boolean(canSeeComercial && contextoValido),
  });

  const { data: pedidosExternos = [] } = useQuery({
    queryKey: ['PedidoExterno', contextoKey, user?.id],
    queryFn: () => filterInContext('PedidoExterno', {}, '-created_date', COMERCIAL_EXTERNAL_LIMIT),
    staleTime: 30000,
    enabled: contextoValido && canSeeComercial,
  });

  const derived = useComercialDerivedData({ pedidos, clientes, pedidosExternos });

  const { data: serverCounts } = useQuery({
    queryKey: ['comercial-server-counts', contextoKey, user?.id],
    staleTime: 30000,
    enabled: contextoValido && canSeeComercial,
    queryFn: async () => {
      const [pedidoCount, clienteCount] = await Promise.all([
        typeof base44.entities?.Pedido?.count === 'function'
          ? base44.entities.Pedido.count().catch(() => null)
          : Promise.resolve(null),
        typeof base44.entities?.Cliente?.count === 'function'
          ? base44.entities.Cliente.count().catch(() => null)
          : Promise.resolve(null),
      ]);
      return { Pedido: pedidoCount, Cliente: clienteCount };
    },
  });

  const totalPedidosServer = typeof serverCounts?.Pedido === 'number' ? serverCounts.Pedido : pedidos.length;
  const totalClientesServer = typeof serverCounts?.Cliente === 'number' ? serverCounts.Cliente : clientes.length;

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
