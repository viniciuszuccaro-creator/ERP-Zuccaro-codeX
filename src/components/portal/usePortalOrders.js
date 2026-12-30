import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useUser } from '@/components/lib/UserContext';
import { portalOrdersScope, selectPortalScopeRows } from './portalOrdersScope';

export function usePortalOrders(cliente) {
  const { user, isLoading, error } = useUser();
  const scope = !isLoading && !error ? portalOrdersScope(cliente, user?.id) : null;
  const queryKey = ['portal-compras-cliente', user?.id, scope];
  const query = useQuery({
    queryKey,
    enabled: Boolean(scope),
    queryFn: async () => {
      if (!scope) return [];
      const rows = await base44.entities.Pedido.filter({ ...scope, pode_ver_no_portal: true }, '-data_pedido', 100);
      return selectPortalScopeRows(rows, scope).filter(row => row.pode_ver_no_portal === true);
    },
  });
  return {
    pedidos: scope ? query.data ?? [] : [],
    scope,
    scopeKey: JSON.stringify(queryKey),
    pending: Boolean(scope && query.isPending),
    failed: Boolean(scope && query.isError),
  };
}
