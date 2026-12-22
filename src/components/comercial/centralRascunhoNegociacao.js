// Política pura de rascunho local da Central 360 (recuperada do Base44: useRascunhoNegociacao.jsx).
// Isola rascunhos por (userId, groupId, empresaId, negociacaoChave), detecta divergência
// de versão do servidor e nunca confirma ou fecha vendas offline.

export const RASCUNHO_TTL_MS = 7 * 86400000;

const norm = (v) => String(v ?? '').trim();

/** Gera chave única isolada por usuário, grupo, empresa e negociação. */
export function chaveRascunhoEscopo({
  userId = null,
  groupId = null,
  empresaId = null,
  negociacaoChave = null,
} = {}) {
  if (!norm(userId) || !norm(groupId) || !norm(empresaId) || !norm(negociacaoChave)) {
    return null;
  }
  return `c360:rascunho:${norm(userId)}:${norm(groupId)}:${norm(empresaId)}:${norm(negociacaoChave)}`;
}

/** Valida se o snapshot recuperado pertence ao escopo atual e tem estrutura íntegra. */
export function validarRascunhoRecuperado(salvo, {
  userId = null,
  groupId = null,
  empresaId = null,
  negociacaoChave = null,
  versaoAtual = null,
} = {}) {
  if (!salvo || !Array.isArray(salvo.itens)) {
    return { valido: false, motivo: 'snapshot_invalido', conflitoVersao: false };
  }
  if (
    norm(salvo.userId) !== norm(userId)
    || norm(salvo.groupId) !== norm(groupId)
    || norm(salvo.empresaId) !== norm(empresaId)
    || norm(salvo.negociacaoChave) !== norm(negociacaoChave)
  ) {
    return { valido: false, motivo: 'escopo_divergente', conflitoVersao: false };
  }
  const conflitoVersao = Boolean(versaoAtual && salvo.versao && norm(salvo.versao) !== norm(versaoAtual));
  return { valido: true, motivo: null, conflitoVersao };
}

export function montarSnapshotRascunho({
  userId = null,
  groupId = null,
  empresaId = null,
  negociacaoChave = null,
  itens = [],
  dados = {},
  versao = null,
  agora = new Date(),
} = {}) {
  return {
    userId: norm(userId),
    groupId: norm(groupId),
    empresaId: norm(empresaId),
    negociacaoChave: norm(negociacaoChave),
    itens: Array.isArray(itens) ? itens : [],
    dados: dados && typeof dados === 'object' ? dados : {},
    versao: versao ?? null,
    salvo_em: (agora instanceof Date ? agora : new Date(agora)).toISOString(),
  };
}
