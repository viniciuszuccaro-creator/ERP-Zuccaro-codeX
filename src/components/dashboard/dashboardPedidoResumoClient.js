import { resolveErpApiBaseUrl } from '@/api/runtimeBackend.js';
import { readErpHttpSession } from '@/api/erpHttpSession.js';
import {
  buildIsoPeriodBoundsWithOffset,
  normalizePedidoResumoContract,
} from '@/components/lib/dashboardKpiPolicy';

/**
 * Consulta somente-leitura do agregado oficial de Pedidos no backend Codex:
 * GET /api/v1/pedidos?incluir_resumo=true&periodo_inicio=...&periodo_fim=...&excluir_cancelados=true&limit=1
 *
 * Fail-closed:
 * - Ativo somente em escopo de empresa (`scopeType === 'empresa'` com `groupId` e `empresaId`).
 * - Em escopo de Grupo ou sem sessão HTTP válida, retorna null (sem fabricar zero).
 * - Em 401/403/503/erro de rede, retorna null (Dashboard preserva estado derivado/parcial/indisponível).
 */
/**
 * @param {object} [params]
 * @param {string|null} [params.groupId]
 * @param {string|null} [params.empresaId]
 * @param {string} [params.scopeType]
 * @param {string} [params.periodo]
 * @param {AbortSignal} [params.signal]
 * @param {typeof fetch} [params.fetchImpl]
 */
export async function fetchOfficialPedidoResumo({
  groupId = null,
  empresaId = null,
  scopeType = 'empresa',
  periodo = 'mes',
  signal = undefined,
  fetchImpl = undefined,
} = {}) {
  if (scopeType === 'grupo' || !groupId || !empresaId) {
    return null;
  }

  const session = readErpHttpSession();
  const bearerToken = session?.token ? String(session.token).trim() : '';
  if (!bearerToken) {
    return null;
  }

  const fetchFn = fetchImpl || (typeof fetch === 'function' ? fetch : null);
  if (!fetchFn) {
    return null;
  }

  const bounds = buildIsoPeriodBoundsWithOffset(periodo);
  const qs = new URLSearchParams({
    incluir_resumo: 'true',
    excluir_cancelados: 'true',
    limit: '1',
    offset: '0',
    group_id: String(groupId),
    empresa_id: String(empresaId),
    periodo_inicio: bounds.periodo_inicio,
    periodo_fim: bounds.periodo_fim,
  });

  const baseUrl = String(resolveErpApiBaseUrl() || '').replace(/\/+$/, '');
  const url = `${baseUrl}/api/v1/pedidos?${qs.toString()}`;

  const res = await fetchFn(url, {
    method: 'GET',
    signal,
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${bearerToken}`,
      'X-Group-Id': String(groupId),
      'X-Empresa-Id': String(empresaId),
    },
  });

  if (!res || !res.ok) {
    return null;
  }

  const body = await res.json().catch(() => null);
  const normalized = normalizePedidoResumoContract(body, {
    scopeType: 'empresa',
    empresaId,
  });
  if (!normalized) {
    return null;
  }

  return body;
}
