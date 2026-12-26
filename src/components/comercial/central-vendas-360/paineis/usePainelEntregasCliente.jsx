// §25/§26/§27 do dossiê — contadores reais de entregas do cliente no Cliente 360°
import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';

const EM_ROTA = ['Saiu para Entrega', 'Em Trânsito'];
const CONCLUIDAS = ['Entregue', 'Devolvido', 'Cancelado'];

const hojeISO = () => new Date().toISOString().slice(0, 10);

export function contarEntregas(entregas = []) {
  const hoje = hojeISO();
  return (entregas || []).reduce((acc, entrega) => {
    const previsao = String(entrega.data_previsao || '').slice(0, 10);
    acc.total += 1;
    if (previsao === hoje && !CONCLUIDAS.includes(entrega.status)) acc.hoje += 1;
    if (EM_ROTA.includes(entrega.status)) acc.emRota += 1;
    if (entrega.status === 'Pronto para Expedir') acc.prontas += 1;
    if (entrega.status === 'Entrega Frustrada') acc.rejeitadas += 1;
    if (entrega.entrega_frustrada?.reagendamento) acc.reagendadas += 1;
    if ((entrega.ocorrencias || []).length > 0) acc.comOcorrencia += 1;
    if (previsao && previsao < hoje && !CONCLUIDAS.includes(entrega.status)) acc.atrasadas += 1;
    return acc;
  }, { total: 0, hoje: 0, emRota: 0, prontas: 0, rejeitadas: 0, reagendadas: 0, comOcorrencia: 0, atrasadas: 0 });
}

export default function usePainelEntregasCliente({ clienteId, pedidoId, ativo = false }) {
  const { hasPermission, isLoading: carregandoPermissao } = usePermissions();
  const { filterInContext, grupoAtual, empresaAtual } = useContextoVisual();
  const permitido = !carregandoPermissao && hasPermission('Expedicao', null, 'ver');
  const queryClient = useQueryClient();
  const contextoKey = `${grupoAtual?.id || 'sem-grupo'}-${empresaAtual?.id || 'sem-empresa'}`;

  const filtro = pedidoId ? { pedido_id: pedidoId } : { cliente_id: clienteId };

  const { data: entregas = [], isLoading } = useQuery({
    queryKey: ['Entrega-painel360', contextoKey, pedidoId || null, clienteId || null],
    queryFn: () => filterInContext('Entrega', filtro, '-data_previsao', 100),
    enabled: ativo && permitido && Boolean(pedidoId || clienteId),
    staleTime: 30000,
  });

  useEffect(() => {
    if (!ativo || !permitido || (!pedidoId && !clienteId)) return undefined;
    const cancelar = base44.entities.Entrega.subscribe(() => {
      queryClient.invalidateQueries({
        predicate: (consulta) => Array.isArray(consulta.queryKey) && (consulta.queryKey.includes('Entrega') || consulta.queryKey.includes('Entrega-painel360')),
      });
    });
    return cancelar;
  }, [ativo, permitido, clienteId, pedidoId, queryClient]);

  return {
    entregas,
    totais: contarEntregas(entregas),
    isLoading: isLoading || carregandoPermissao,
    permitido,
  };
}
