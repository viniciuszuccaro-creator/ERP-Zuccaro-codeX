/**
 * useRLSQuery — wrapper do TanStack Query com RLS automático
 *
 * Substitui o padrão:
 *   useQuery({ queryKey: [...], queryFn: () => base44.entities.X.filter({ empresa_id }) })
 * Por:
 *   useRLSQuery('Pedido', { status: 'Aberto' }, '-data_pedido', 50)
 *
 * - Escopo empresa_id / group_id injetado automaticamente
 * - queryKey inclui contexto (reativo a troca de empresa)
 * - staleTime padrão de 15 segundos
 *
 * Uso:
 *   const { data: pedidos, isLoading } = useRLSQuery('Pedido', { status: 'Aberto' });
 *   const { data: produtos } = useRLSQuery('Produto', {}, '-descricao', 200, { staleTime: 60000 });
 */
import { useQuery } from '@tanstack/react-query';
import { useContextoVisual } from './useContextoVisual';
import { useUser } from './UserContext';

/**
 * @param {string} entityName       Nome da entidade (ex: 'Pedido')
 * @param {object} criterios        Filtros adicionais (sem escopo — injetado automaticamente)
 * @param {string} order            Campo de ordenação (ex: '-data_pedido')
 * @param {number} limit            Máximo de registros (padrão: 100)
 * @param {object} queryOptions     Opções extras do useQuery (staleTime, enabled, etc.)
 */
export function useRLSQuery(
  entityName,
  criterios = {},
  order = undefined,
  limit = 100,
  queryOptions = {}
) {
  const { user } = useUser();
  const { filterInContext, contextoCanonico, contextoValido } = useContextoVisual();
  const { groupId, empresaId, scopeType } = contextoCanonico;
  const canRead = Boolean(user?.id && contextoValido);
  const scopeKey = JSON.stringify([user?.id ?? null, user?.perfil_acesso_id ?? null, groupId, empresaId, scopeType]);
  const criteriosKey = JSON.stringify(criterios);
  // Paginação real: skip repassado ao entityListSorted (6º parâmetro do filterInContext)
  const { skip: skipOpt, search, ...queryOptionsRest } = queryOptions;
  const skip = Math.max(0, Number(skipOpt ?? 0) || 0);
  const termoBusca = typeof search === 'string' && search.trim() ? search.trim() : '';

  return useQuery({
    staleTime: 15_000,
    gcTime: 300_000,
    retry: 1,
    refetchOnMount: true,
    refetchOnWindowFocus: false,
    ...queryOptionsRest,
    queryKey: [entityName, scopeKey, criteriosKey, order, limit, skip, termoBusca],
    queryFn: () => canRead
      ? filterInContext(entityName, criterios, order, limit, undefined, skip, termoBusca || null)
      : Promise.resolve([]),
    enabled: canRead && (queryOptions.enabled ?? true),
    placeholderData: (previousData, previousQuery) => {
      const previousKey = previousQuery?.queryKey;
      if (!canRead || previousKey?.[0] !== entityName || previousKey?.[1] !== scopeKey) return undefined;
      const placeholder = queryOptions.placeholderData;
      return typeof placeholder === 'function'
        ? placeholder(previousData, previousQuery)
        : placeholder === undefined ? previousData : placeholder;
    },
  });
}

export default useRLSQuery;
