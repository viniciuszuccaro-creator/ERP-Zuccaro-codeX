import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';

function eventoPertenceAoEscopo(evento, { empresaId, groupId }) {
  if (!evento || typeof evento !== 'object') return false;
  const evEmp = evento.empresa_id ?? evento.empresaId;
  const evGrp = evento.group_id ?? evento.groupId ?? evento.grupo_id ?? evento.grupoId;
  if (evEmp !== undefined && evEmp !== null && String(evEmp) !== String(empresaId)) {
    return false;
  }
  if (evGrp !== undefined && evGrp !== null && String(evGrp) !== String(groupId)) {
    return false;
  }
  return true;
}

/**
 * Hook extraído de TimelineCliente.jsx
 * Gerencia filtros e busca de eventos do histórico do cliente com isolamento multiempresa e RBAC fail-closed.
 */
export function useTimelineCliente({
  clienteId,
  limitarModulo,
  limitarReferencia,
  limite,
  hasPermissionOverride,
  contextoOverride,
} = {}) {
  const [filtroModulo, setFiltroModulo] = useState('todos');
  const [filtroTipo, setFiltroTipo] = useState('todos');
  const [busca, setBusca] = useState('');
  const [limiteState, setLimite] = useState(
    Number.isSafeInteger(limite) && limite > 0 ? limite : 20
  );

  const { hasPermission, isLoading: loadingPerm } = usePermissions();
  const contextoHook = useContextoVisual();
  const contexto = contextoOverride || contextoHook;

  const empresaId = contexto?.empresaAtual?.id || null;
  const groupId = contexto?.grupoAtual?.id || null;
  const contextoValido = Boolean(empresaId && groupId);

  const permitido =
    typeof hasPermissionOverride === 'boolean'
      ? hasPermissionOverride
      : !loadingPerm &&
        (hasPermission('Clientes', 'historico', 'visualizar') ||
          hasPermission('Comercial', 'cliente', 'visualizar'));

  const { data: eventos = [], isLoading, error } = useQuery({
    queryKey: [
      'historico-cliente',
      clienteId || null,
      groupId,
      empresaId,
      limitarModulo || null,
      limitarReferencia || null,
      limiteState,
    ],
    queryFn: async () => {
      const query = {
        cliente_id: clienteId,
        group_id: groupId,
        empresa_id: empresaId,
      };
      if (limitarModulo) query.modulo_origem = limitarModulo;
      if (limitarReferencia) query.referencia_id = limitarReferencia;
      return await base44.entities.HistoricoCliente.filter(
        query,
        '-data_evento',
        limiteState
      );
    },
    enabled: Boolean(permitido && contextoValido && clienteId),
  });

  const eventosFiltrados = useMemo(() => {
    if (!permitido || !contextoValido) return [];
    const termo = busca.trim().toLowerCase();
    return (Array.isArray(eventos) ? eventos : []).filter((evento) => {
      if (!eventoPertenceAoEscopo(evento, { empresaId, groupId })) return false;
      const matchModulo =
        filtroModulo === 'todos' || evento.modulo_origem === filtroModulo;
      const matchTipo =
        filtroTipo === 'todos' || evento.tipo_evento === filtroTipo;
      const matchBusca =
        termo === '' ||
        String(evento.titulo_evento || '').toLowerCase().includes(termo) ||
        String(evento.descricao_detalhada || '').toLowerCase().includes(termo) ||
        String(evento.referencia_numero || '').toLowerCase().includes(termo);
      return matchModulo && matchTipo && matchBusca;
    });
  }, [permitido, contextoValido, eventos, empresaId, groupId, filtroModulo, filtroTipo, busca]);

  return {
    filtroModulo,
    setFiltroModulo,
    filtroTipo,
    setFiltroTipo,
    busca,
    setBusca,
    limite: limiteState,
    setLimite,
    eventosFiltrados,
    isLoading: loadingPerm || isLoading,
    permitido,
    contextoValido,
    error,
  };
}

/**
 * Hook para registrar evento no histórico do cliente (fail-closed, sem catch silencioso)
 */
export function useRegistrarEvento() {
  const { empresaAtual, grupoAtual, createInContext } = useContextoVisual();
  const { hasPermission, isLoading: loadingPerm } = usePermissions();

  return async (evento) => {
    if (loadingPerm || !hasPermission('Clientes', 'historico', 'criar')) {
      throw new Error('Permissão insuficiente para registrar evento no histórico do cliente.');
    }
    const groupId = evento?.group_id || grupoAtual?.id || empresaAtual?.group_id || null;
    const empresaId = evento?.empresa_id || empresaAtual?.id || null;
    if (!groupId || !empresaId) {
      throw new Error('Contexto Grupo/Empresa obrigatório para registrar evento.');
    }
    return await createInContext('HistoricoCliente', {
      ...evento,
      group_id: groupId,
      empresa_id: empresaId,
      data_evento: evento?.data_evento || new Date().toISOString(),
    });
  };
}
