export const CATEGORIAS_RETORNO = [
  'Negociação',
  'Pós-venda',
  'Cobrança',
  'Entrega',
  'Outros',
];

export const ESTILOS_SITUACAO_RETORNO = {
  Atrasado: 'bg-red-50 text-red-700 border-red-200',
  Hoje: 'bg-amber-50 text-amber-800 border-amber-200',
  Agendado: 'bg-sky-50 text-sky-800 border-sky-200',
  'Sem data': 'bg-slate-100 text-slate-600 border-slate-200',
};

/**
 * Valida uma data ISO (YYYY-MM-DD ou timestamp ISO) no calendário real.
 * Rejeita datas impossíveis como 2026-02-31 e retorna null.
 *
 * @param {unknown} valor
 * @returns {string|null} YYYY-MM-DD válido ou null
 */
export function extrairDiaIsoValido(valor) {
  if (!valor) return null;
  const texto = String(valor).trim();

  // DATE literal (YYYY-MM-DD): preserva o dia civil literal após validação de calendário.
  const matchData = texto.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (matchData) {
    const ano = Number(matchData[1]);
    const mes = Number(matchData[2]);
    const dia = Number(matchData[3]);
    const dt = new Date(Date.UTC(ano, mes - 1, dia));
    if (
      dt.getUTCFullYear() === ano &&
      dt.getUTCMonth() === mes - 1 &&
      dt.getUTCDate() === dia
    ) {
      return `${matchData[1]}-${matchData[2]}-${matchData[3]}`;
    }
    return null;
  }

  // Timestamp ISO completo com fuso explícito (Z ou ±HH:MM): valida e converte para dia civil de São Paulo.
  const matchTs = texto.match(
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,9})?(Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/
  );
  if (!matchTs) return null;

  const ano = Number(matchTs[1]);
  const mes = Number(matchTs[2]);
  const dia = Number(matchTs[3]);
  const hora = Number(matchTs[4]);
  const min = Number(matchTs[5]);
  const seg = Number(matchTs[6]);

  if (hora > 23 || min > 59 || seg > 59) return null;

  const dtCalendario = new Date(Date.UTC(ano, mes - 1, dia));
  if (
    dtCalendario.getUTCFullYear() !== ano ||
    dtCalendario.getUTCMonth() !== mes - 1 ||
    dtCalendario.getUTCDate() !== dia
  ) {
    return null;
  }

  const instante = new Date(texto);
  if (!Number.isFinite(instante.getTime())) return null;

  return hojeCivilSaoPaulo(instante);
}

export function formatarDataRetornoSegura(valor) {
  const diaIso = extrairDiaIsoValido(valor);
  if (!diaIso) return '—';
  const [ano, mes, dia] = diaIso.split('-');
  return `${dia}/${mes}/${ano}`;
}

export function hojeCivilSaoPaulo(agora = new Date()) {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(agora);
  const mapa = Object.fromEntries(partes.map((p) => [p.type, p.value]));
  return `${mapa.year}-${mapa.month}-${mapa.day}`;
}

export function situacaoRetorno(dataProxima, hojeReferencia = hojeCivilSaoPaulo()) {
  const dia = extrairDiaIsoValido(dataProxima);
  if (!dia) return 'Sem data';
  if (dia < hojeReferencia) return 'Atrasado';
  if (dia === hojeReferencia) return 'Hoje';
  return 'Agendado';
}

export function categoriaDoRetorno(interacao = {}) {
  if (CATEGORIAS_RETORNO.includes(interacao?.categoria_retorno)) {
    return interacao.categoria_retorno;
  }
  const texto = `${interacao?.titulo || ''} ${interacao?.proxima_acao || ''}`.toLowerCase();
  if (/cobran|t[ií]tulo|boleto|inadimpl/.test(texto)) return 'Cobrança';
  if (/entrega|log[ií]stica|romaneio|expedi/.test(texto)) return 'Entrega';
  if (/p[oó]s-venda|satisfa|avalia|suporte/.test(texto)) return 'Pós-venda';
  return 'Negociação';
}

export function retornosPendentes(interacoes, hojeReferencia = hojeCivilSaoPaulo()) {
  if (!Array.isArray(interacoes)) return null;
  return interacoes
    .filter((interacao) => Boolean(interacao && interacao.data_proxima_acao))
    .map((interacao) => ({
      ...interacao,
      categoria: categoriaDoRetorno(interacao),
      situacao: situacaoRetorno(interacao.data_proxima_acao, hojeReferencia),
      diaIsoValido: extrairDiaIsoValido(interacao.data_proxima_acao),
    }))
    .sort((a, b) =>
      String(a.diaIsoValido || '9999-99-99').localeCompare(String(b.diaIsoValido || '9999-99-99'))
    );
}

export function totaisRetornos(retornos) {
  if (!Array.isArray(retornos)) return null;
  return retornos.reduce(
    (acc, retorno) => {
      acc.total += 1;
      if (retorno.situacao === 'Atrasado') acc.atrasados += 1;
      if (retorno.situacao === 'Hoje') acc.hoje += 1;
      if (retorno.situacao === 'Agendado') acc.agendados += 1;
      acc.porCategoria[retorno.categoria] = (acc.porCategoria[retorno.categoria] || 0) + 1;
      return acc;
    },
    { total: 0, atrasados: 0, hoje: 0, agendados: 0, porCategoria: {} }
  );
}

export function encerraRetorno(resultado) {
  return resultado === 'Positivo' || resultado === 'Negativo';
}
