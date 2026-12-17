const STATE_TEXT = {
  sem_contexto: 'Sem contexto',
  sem_acesso: 'Sem acesso',
  carregando: 'Carregando...',
  erro: 'Indisponível',
  parcial: 'Parcial',
};

/**
 * @param {unknown} value
 * @returns {string}
 */
export function formatResumoBRL(value) {
  if (value === null || value === undefined || value === '') return 'Indisponível';
  const num = Number(value);
  if (!Number.isFinite(num)) return 'Indisponível';
  return `R$ ${num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/**
 * Exibição de um indicador do Resumo Financeiro respeitando o estado oficial
 * (mesmo contrato de formatDisplayByState do Dashboard). Erro ≠ zero confirmado.
 * @param {{ state?: string } | null | undefined} indicatorState
 * @param {unknown} value
 * @returns {{ text: string, available: boolean, state: string }}
 */
export function resolveResumoDisplay(indicatorState, value) {
  const st = indicatorState?.state || 'ok';
  if (STATE_TEXT[st]) return { text: STATE_TEXT[st], available: false, state: st };
  const text = formatResumoBRL(value);
  return { text, available: text !== 'Indisponível', state: text === 'Indisponível' ? 'erro' : st };
}

/**
 * @param {{
 *   receitasPendentes?: unknown, despesasPendentes?: unknown, fluxoCaixa?: unknown,
 *   states?: { receber?: any, pagar?: any, fluxoCaixa?: any } | null,
 * }} [input]
 */
export function buildResumoFinanceiro(input = {}) {
  const { receitasPendentes, despesasPendentes, fluxoCaixa, states } = input || {};
  const receitas = resolveResumoDisplay(states?.receber, receitasPendentes);
  const despesas = resolveResumoDisplay(states?.pagar, despesasPendentes);
  const saldo = resolveResumoDisplay(states?.fluxoCaixa, fluxoCaixa);
  const saldoNum = Number(fluxoCaixa);
  const saldoPositivo = saldo.available && Number.isFinite(saldoNum) ? saldoNum >= 0 : null;
  return { receitas, despesas, saldo, saldoPositivo };
}
