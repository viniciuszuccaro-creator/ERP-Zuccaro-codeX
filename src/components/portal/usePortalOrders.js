import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useUser } from '@/components/lib/UserContext';
import { portalOrdersScope, selectPortalOrders } from './portalOrdersScope';

export function usePortalOrders(cliente) {
  const { user, isLoading, error } = useUser();
  const scope = !isLoading && !error ? portalOrdersScope(cliente, user?.id) : null;
  const query = useQuery({
    queryKey: ['portal-compras-cliente', user?.id, scope],
    enabled: Boolean(scope),
    queryFn: async () => {
      if (!scope) return [];
      const rows = await base44.entities.Pedido.filter(scope, '-data_pedido', 100);
      return selectPortalOrders(rows, scope);
    },
  });
  return {
    pedidos: scope ? query.data ?? [] : [],
    scope,
    pending: Boolean(scope && query.isPending),
    failed: Boolean(scope && query.isError),
  };
}
