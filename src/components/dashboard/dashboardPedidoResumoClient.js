import { httpApiClient } from '@/api/httpApiClient.js';
import { readErpHttpSession } from '@/api/erpHttpSession.js';
import {
  buildIsoPeriodBoundsWithOffset,
  normalizePedidoResumoContract,
} from '@/components/lib/dashboardKpiPolicy';

/**
 * Consumidor somente-leitura do contrato canônico `httpApiClient.pedidos.list` (Codex):
 * - Empresa: `incluirResumo: true, limit: 1, offset: 0, periodoInicio, periodoFim, excluirCancelados: true`
 * - Grupo:   `incluirResumo: true, limit: 0, offset: 0, periodoInicio, periodoFim, excluirCancelados: true`
 *            (`meta.modo === 'somente_resumo'`, `data: []` significa página suprimida, nunca zero)
 *
 * Reutiliza integralmente o ciclo de sessão e cancelamento por `HTTP_CONTEXT_CHANGED` / `AbortSignal`
 * (inclusive A→B→A) já implementado no SDK canônico `httpApiClient.js`, sem criar store ou fetch paralelo.
 *
 * Fail-closed:
 * - Sem contexto válido ou sem sessão HTTP ativa, retorna null (sem fabricar zero).
 * - Em 401/403/409/503/erro de contrato, retorna null (Dashboard preserva estado derivado/parcial/indisponível).
 */
/**
 * @param {object} [params]
 * @param {string|null} [params.groupId]
 * @param {string|null} [params.empresaId]
 * @param {string} [params.scopeType]
 * @param {string} [params.periodo]
 * @param {AbortSignal} [params.signal]
 * @param {{ pedidos?: { list?: Function } }} [params.apiClient]
 */
export async function fetchOfficialPedidoResumo({
  groupId = null,
  empresaId = null,
  scopeType = 'empresa',
  periodo = 'mes',
  signal = undefined,
  apiClient = undefined,
} = {}) {
  const isGrupo = scopeType === 'grupo';
  if (!groupId || (!isGrupo && !empresaId)) {
    return null;
  }

  const session = readErpHttpSession();
  const bearerToken = session?.token ? String(session.token).trim() : '';
  if (!bearerToken) {
    return null;
  }

  const client = apiClient || httpApiClient;
  const listFn = client?.pedidos?.list;
  if (typeof listFn !== 'function') {
    return null;
  }

  const bounds = buildIsoPeriodBoundsWithOffset(periodo);
  try {
    const page = await listFn({
      incluirResumo: true,
      limit: isGrupo ? 0 : 1,
      offset: 0,
      periodoInicio: bounds.periodo_inicio,
      periodoFim: bounds.periodo_fim,
      excluirCancelados: true,
      signal,
    });
    const normalized = normalizePedidoResumoContract(page, {
      scopeType: isGrupo ? 'grupo' : 'empresa',
      empresaId: isGrupo ? null : empresaId,
      periodoInicio: bounds.periodo_inicio,
      periodoFim: bounds.periodo_fim,
      excluirCancelados: true,
    });
    if (!normalized) {
      return null;
    }
    return page;
  } catch (error) {
    if (error?.name === 'AbortError' || error?.status === 409) {
      throw error;
    }
    console.warn('[Dashboard] Resumo oficial de pedidos indisponível (fail-closed):', {
      scopeType: isGrupo ? 'grupo' : 'empresa',
      status: error?.status || null,
      code: error?.body?.error?.code || error?.code || 'UNKNOWN',
    });
    return null;
  }
}
