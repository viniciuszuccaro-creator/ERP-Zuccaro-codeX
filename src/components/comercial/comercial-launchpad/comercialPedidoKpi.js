import { central360SessionKey } from '../../../api/httpApiClient.js';
import { fetchOfficialPedidoResumo, isErpSessionAlignedWithDashboardContext } from '../../dashboard/dashboardPedidoResumoClient.js';
import { resolveDashboardPeriodRange } from '../../lib/dashboardKpiPolicy.js';
import { canUsePedidoAction } from '../pedidoUiPolicy.js';

export function periodoComercial() {
  let periodo;
  try {
    periodo = window.localStorage.getItem('dashboard_periodo');
  } catch {
    // Mesmo padrão do Dashboard quando o armazenamento está indisponível.
  }
  return resolveDashboardPeriodRange(periodo || 'mes');
}

export function comercialPedidoKpi({ groupId, empresaId, scopeType, hasPermission, loadingPermissions,
  http, session, range, generation }) {
  const scope = { groupId, empresaId, scopeType };
  let status = null;
  if (loadingPermissions) status = 'Carregando…';
  else if (!canUsePedidoAction(hasPermission, 'visualizar')) status = 'Acesso restrito';
  else if (!http) status = 'Indisponível';
  else if (!groupId || (scopeType === 'empresa' && !empresaId)) status = 'Selecione o contexto';
  else if (!session?.token) status = 'Sem sessão';
  else if (!isErpSessionAlignedWithDashboardContext(session, scope)) status = 'Contexto alterado';

  return {
    status,
    options: {
      // O painel canônico invalida esse prefixo após gravar ou cancelar um pedido.
      queryKey: ['pedidos-http', groupId, empresaId, session?.actorId, 'resumo-comercial', scopeType,
        central360SessionKey(session?.token), generation, range.data_inicio, range.data_fim],
      enabled: !status,
      retry: false,
      gcTime: 0,
      refetchOnWindowFocus: true,
      queryFn: async ({ signal }) => {
        if (status) return null;
        const page = await fetchOfficialPedidoResumo({ ...scope, range, signal });
        return page?.meta.resumo ?? null;
      },
    },
  };
}

export function apresentarPedidoKpi(status, query) {
  if (status) return { status };
  if (query.error) {
    const code = query.error.status;
    if (code === 403) return { status: 'Acesso restrito' };
    if (code === 401) return { status: 'Sem sessão' };
    if (code === 409 || query.error.name === 'AbortError') return { status: 'Contexto alterado' };
    return { status: 'Indisponível' };
  }
  if (query.isPending || query.isPlaceholderData) return { status: 'Carregando…' };
  if (!query.data) return { status: 'Indisponível' };
  return { resumo: query.data };
}
