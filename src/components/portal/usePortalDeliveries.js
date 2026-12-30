import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useUser } from '@/components/lib/UserContext';
import { portalOrdersScope, selectPortalScopeRows } from './portalOrdersScope';

/** @param {unknown} cliente @param {{refreshInterval?: number | false}} [options] */
export function usePortalDeliveries(cliente, { refreshInterval = false } = {}) {
  const { user, isLoading, error } = useUser();
  const scope = !isLoading && !error ? portalOrdersScope(cliente, user?.id) : null;
  const query = useQuery({
    queryKey: ['portal-entregas-pedidos', user?.id, scope],
    enabled: Boolean(scope),
    refetchInterval: refreshInterval,
    queryFn: async () => {
      if (!scope) return [];
      const rows = await base44.entities.Entrega.filter(scope, '-data_previsao', 50);
      return selectPortalScopeRows(rows, scope);
    },
  });
  return { scope, query, entregas: scope && query.isSuccess ? query.data : [] };
}
