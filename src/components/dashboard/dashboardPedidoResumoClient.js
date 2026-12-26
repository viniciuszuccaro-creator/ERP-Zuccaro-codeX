import { createHttpApiClient } from '../../api/httpApiClient.js';
import { readErpHttpSession } from '../../api/erpHttpSession.js';
import {
  buildIsoCivilRangeBounds,
  buildIsoPeriodBoundsWithOffset,
  normalizePedidoResumoContract,
} from '../lib/dashboardKpiPolicy.js';

/**
 * Cliente HTTP oficial vinculado à sessão canônica (`readErpHttpSession`), seguindo o mesmo
 * padrão das APIs restritas do SDK (`a1CertificateApi`, `clienteConferenciaApi`, `fornecedorReadApi`).
 * Não altera o singleton global `httpApiClient` nem o default de `createHttpApiClient`.
 */
const dashboardPedidosClient = createHttpApiClient({
  getScope: () => readErpHttpSession() || {},
  fetchImpl: (...args) => globalThis.fetch(...args),
});

/**
 * Verifica se a sessão HTTP canônica está ativa e alinhada ao contexto visual selecionado.
 * @param {ReturnType<typeof readErpHttpSession>} session
 * @param {{ groupId?: string|null, empresaId?: string|null, scopeType?: string }} context
 * @returns {boolean}
 */
export function isErpSessionAlignedWithDashboardContext(
  session,
  { groupId = null, empresaId = null, scopeType = 'empresa' } = {},
) {
  if (!session || typeof session !== 'object') return false;
  const token = typeof session.token === 'string' ? session.token.trim() : '';
  if (!token || !session.actorId || !session.groupId) return false;
  if (!groupId || String(session.groupId) !== String(groupId)) return false;

  const isGrupo = scopeType === 'grupo';
  const sessionEmpresaId = session.empresaId ? String(session.empresaId).trim() : null;
  const sessionScopeType = session.scopeType === 'grupo' || !sessionEmpresaId ? 'grupo' : 'empresa';
  if (isGrupo) {
    return sessionScopeType === 'grupo' && sessionEmpresaId === null;
  }
  return Boolean(empresaId) && sessionScopeType === 'empresa' && sessionEmpresaId === String(empresaId);
}

/**
 * Impressão digital não-secreta da sessão canônica para uso seguro em queryKeys (nunca expõe bearer).
 * @param {ReturnType<typeof readErpHttpSession>} session
 * @returns {string}
 */
export function buildErpSessionFingerprint(session) {
  if (!session || typeof session !== 'object' || !session.token || !session.actorId || !session.groupId) {
    return 'no-session';
  }
  const empresaPart = session.empresaId ? String(session.empresaId) : 'grupo';
  const scopePart = session.scopeType === 'grupo' ? 'grupo' : 'empresa';
  const rolePart = session.role || 'user';
  return `${session.actorId}:${session.groupId}:${scopePart}:${empresaPart}:${rolePart}`;
}

/**
 * Consumidor somente-leitura do contrato canônico `createHttpApiClient({ getScope }).pedidos.list` (Codex):
 * - Empresa: `incluirResumo: true, limit: 1, offset: 0, periodoInicio, periodoFim, excluirCancelados: true`
 * - Grupo:   `incluirResumo: true, limit: 0, offset: 0, periodoInicio, periodoFim, excluirCancelados: true`
 *            (`meta.modo === 'somente_resumo'`, `data: []` significa página suprimida, nunca zero)
 *
 * Reutiliza integralmente o ciclo de sessão e cancelamento por `HTTP_CONTEXT_CHANGED` / `AbortSignal`
 * (inclusive A→B→A) já implementado no SDK canônico `httpApiClient.js`, sem criar store ou fetch paralelo.
 *
 * Fail-closed:
 * - Sem contexto válido ou sem sessão HTTP alinhada, retorna null (sem chamar API nem fabricar zero).
 * - Em 403/401/503/contrato incompleto (campos nulos), propaga erro explícito para a UI exibir
 *   `sem_acesso` ou `Indisponível` (nunca deriva zero local sobre falha oficial).
 * - Em 409 / AbortError (troca de contexto A→B→A), propaga cancelamento para descarte seguro.
 */
/**
 * @param {object} [params]
 * @param {string|null} [params.groupId]
 * @param {string|null} [params.empresaId]
 * @param {string} [params.scopeType]
 * @param {string} [params.periodo]
 * @param {{ data_inicio: string, data_fim: string }} [params.range]
 * @param {AbortSignal} [params.signal]
 * @param {{ pedidos?: { list?: Function } }} [params.apiClient]
 */
export async function fetchOfficialPedidoResumo({
  groupId = null,
  empresaId = null,
  scopeType = 'empresa',
  periodo = 'mes',
  range = undefined,
  signal = undefined,
  apiClient = undefined,
} = {}) {
  const isGrupo = scopeType === 'grupo';
  if (!groupId || (!isGrupo && !empresaId)) {
    return null;
  }

  const sessionBefore = readErpHttpSession();
  if (!isErpSessionAlignedWithDashboardContext(sessionBefore, { groupId, empresaId, scopeType })) {
    return null;
  }

  const client = apiClient || dashboardPedidosClient;
  const listFn = client?.pedidos?.list;
  if (typeof listFn !== 'function') {
    return null;
  }

  const bounds = range === undefined
    ? buildIsoPeriodBoundsWithOffset(periodo)
    : buildIsoCivilRangeBounds(range?.data_inicio, range?.data_fim);
  if (!bounds) return null;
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

    const sessionAfter = readErpHttpSession();
    if (
      signal?.aborted
      || !isErpSessionAlignedWithDashboardContext(sessionAfter, { groupId, empresaId, scopeType })
      || sessionAfter?.token !== sessionBefore?.token
      || sessionAfter?.actorId !== sessionBefore?.actorId
    ) {
      throw Object.assign(new Error('Contexto HTTP alterado durante leitura do resumo oficial'), {
        status: 409,
        code: 'CONTEXT_CHANGED',
      });
    }

    const normalized = normalizePedidoResumoContract(page, {
      scopeType: isGrupo ? 'grupo' : 'empresa',
      empresaId: isGrupo ? null : empresaId,
      periodoInicio: bounds.periodo_inicio,
      periodoFim: bounds.periodo_fim,
      excluirCancelados: true,
    });
    if (!normalized) {
      throw Object.assign(new Error('Resumo oficial de pedidos incompleto ou inconsistente'), {
        status: 503,
        code: 'PEDIDO_RESUMO_UNAVAILABLE',
      });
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
    throw error;
  }
}
