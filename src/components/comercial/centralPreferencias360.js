// Preferências da Central 360 (recuperado do Base44: usePreferenciasCentral360.jsx).
// Isola larguras de colunas, ordenação, filtros e largura do painel por (userId, groupId, empresaId),
// garantindo que filtros/larguras de uma empresa não vazem para outra.

export const PREFERENCIAS_PADRAO_360 = Object.freeze({
  larguras: Object.freeze({}),
  ordenacao: Object.freeze({ campo: 'data', direcao: 'desc' }),
  filtros: Object.freeze({ vendedor: 'todos', cidade: 'todos', origem: 'todos' }),
  larguraPainel: 360,
});

const norm = (v) => String(v ?? '').trim();

export function chavePreferencias360({ userId = null, groupId = null, empresaId = null } = {}) {
  if (!norm(userId) || !norm(groupId)) return null;
  const escopoEmpresa = norm(empresaId) || 'grupo';
  return `central360:pref:${norm(userId)}:${norm(groupId)}:${escopoEmpresa}`;
}

export function normalizarPreferencias360(salvo) {
  if (!salvo || typeof salvo !== 'object') {
    return {
      larguras: {},
      ordenacao: { ...PREFERENCIAS_PADRAO_360.ordenacao },
      filtros: { ...PREFERENCIAS_PADRAO_360.filtros },
      larguraPainel: PREFERENCIAS_PADRAO_360.larguraPainel,
    };
  }
  const larguras = {};
  if (salvo.larguras && typeof salvo.larguras === 'object') {
    for (const [k, v] of Object.entries(salvo.larguras)) {
      const n = Number(v);
      if (Number.isFinite(n) && n >= 40 && n <= 800) larguras[k] = n;
    }
  }
  const direcao = salvo.ordenacao?.direcao === 'asc' ? 'asc' : 'desc';
  const campo = norm(salvo.ordenacao?.campo) || PREFERENCIAS_PADRAO_360.ordenacao.campo;
  const larguraPainelBruta = Number(salvo.larguraPainel);
  const larguraPainel = Number.isFinite(larguraPainelBruta)
    ? Math.min(720, Math.max(240, larguraPainelBruta))
    : PREFERENCIAS_PADRAO_360.larguraPainel;

  return {
    larguras,
    ordenacao: { campo, direcao },
    filtros: {
      vendedor: norm(salvo.filtros?.vendedor) || 'todos',
      cidade: norm(salvo.filtros?.cidade) || 'todos',
      origem: norm(salvo.filtros?.origem) || 'todos',
    },
    larguraPainel,
  };
}

export function lerPreferencias360(escopo, { remoto = null, storage = globalThis.localStorage } = {}) {
  const chave = chavePreferencias360(escopo);
  if (remoto && typeof remoto === 'object' && chave && remoto[chave]) {
    return normalizarPreferencias360(remoto[chave]);
  }
  if (!chave || !storage?.getItem) return normalizarPreferencias360(null);
  try {
    const raw = storage.getItem(chave);
    return normalizarPreferencias360(raw ? JSON.parse(raw) : null);
  } catch {
    return normalizarPreferencias360(null);
  }
}

export function salvarPreferencias360(escopo, preferencias, { storage = globalThis.localStorage } = {}) {
  const chave = chavePreferencias360(escopo);
  if (!chave) return { ok: false, motivo: 'escopo_incompleto', dados: normalizarPreferencias360(preferencias) };
  const dados = normalizarPreferencias360(preferencias);
  if (!storage?.setItem) return { ok: false, motivo: 'storage_indisponivel', dados };
  try {
    storage.setItem(chave, JSON.stringify(dados));
    return { ok: true, motivo: null, dados };
  } catch {
    return { ok: false, motivo: 'erro_persistencia', dados };
  }
}
