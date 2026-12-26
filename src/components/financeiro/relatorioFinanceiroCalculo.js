/** Lote da leitura paginada. O teto canônico da API é 200; o leitor local aceita até 500. */
export const RELATORIO_FINANCEIRO_BATCH = 200;

const DECIMAL_RE = /^(-?)(\d+)(?:\.(\d+))?$/;
const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;
const ZONED_TIMESTAMP_RE = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})$/;
const SQL_UTC_MIDNIGHT_RE = /^(\d{4}-\d{2}-\d{2})T00:00:00(?:\.0+)?Z$/;

export function hojeCivilSaoPaulo(agora = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(agora);
}

export function somarDiasCivis(isoDate, dias) {
  const [year, month, day] = String(isoDate || '').split('-').map(Number);
  if (!year || !month || !day) return null;
  return new Date(Date.UTC(year, month - 1, day + dias)).toISOString().slice(0, 10);
}

export function dataCivilTitulo(raw) {
  const texto = String(raw || '').trim();
  const dia = /^(\d{4}-\d{2}-\d{2})(?:$|[T ])/.exec(texto)?.[1];
  if (!dia) return null;
  const meiaNoite = new Date(`${dia}T00:00:00Z`);
  if (Number.isNaN(meiaNoite.getTime()) || meiaNoite.toISOString().slice(0, 10) !== dia) return null;
  if (DATE_ONLY_RE.test(texto)) return dia;
  const sqlDate = SQL_UTC_MIDNIGHT_RE.exec(texto);
  if (sqlDate) return sqlDate[1];
  if (!ZONED_TIMESTAMP_RE.test(texto)) return null;
  const instante = new Date(texto.replace(' ', 'T'));
  if (Number.isNaN(instante.getTime())) return null;
  return hojeCivilSaoPaulo(instante);
}

export function valorEmCentavos(valor) {
  if (valor === null || valor === undefined || valor === '') return 0n;
  const texto = String(valor).trim().replace(',', '.');
  const match = DECIMAL_RE.exec(texto);
  if (!match) return 0n;
  const negativo = match[1] === '-';
  const inteiro = BigInt(match[2]);
  const fracao = `${match[3] || ''}00`;
  let centavos = inteiro * 100n + BigInt(fracao.slice(0, 2));
  if (fracao.length > 2 && fracao[2] >= '5') centavos += 1n;
  return negativo ? -centavos : centavos;
}

export function formatarReaisDeCentavos(centavos) {
  const valor = typeof centavos === 'bigint' ? centavos : BigInt(centavos || 0);
  const negativo = valor < 0n;
  const absoluto = negativo ? -valor : valor;
  const inteiro = absoluto / 100n;
  const fracao = String(absoluto % 100n).padStart(2, '0');
  const grupos = inteiro.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${negativo ? '-' : ''}${grupos},${fracao}`;
}

export function tituloNoPeriodo(conta, periodoInicio, periodoFim) {
  if (!periodoInicio && !periodoFim) return true;
  const civil = dataCivilTitulo(conta?.data_vencimento);
  if (!civil) return false;
  if (periodoInicio && civil < periodoInicio) return false;
  if (periodoFim && civil > periodoFim) return false;
  return true;
}

export function filtrarTitulosRelatorio(lista, {
  empresaId = null,
  groupId = null,
  periodoInicio = '',
  periodoFim = '',
  clienteId = 'todos',
} = {}) {
  return (Array.isArray(lista) ? lista : []).filter((conta) => {
    if (empresaId && conta.empresa_id && conta.empresa_id !== empresaId) return false;
    if (groupId && conta.group_id && conta.group_id !== groupId && conta.grupo_id !== groupId) return false;
    if (!tituloNoPeriodo(conta, periodoInicio, periodoFim)) return false;
    if (clienteId && clienteId !== 'todos' && conta.cliente_id !== clienteId) return false;
    return true;
  });
}

const monetarioValido = (valor) =>
  (typeof valor === 'number' || typeof valor === 'string')
  && DECIMAL_RE.test(String(valor).trim().replace(',', '.'));

const tituloValido = (titulo) =>
  titulo && typeof titulo.id === 'string' && titulo.id.trim()
  && monetarioValido(titulo.valor) && dataCivilTitulo(titulo.data_vencimento)
  && [titulo.valor_recebido, titulo.juros, titulo.multa, titulo.desconto]
    .every((valor) => valor == null || valor === '' || monetarioValido(valor));

export async function lerTitulosPaginados(lerPagina, filtro, order = '-data_vencimento') {
  const todos = [];
  const ids = new Set();
  let skip = 0;
  for (;;) {
    const batch = await lerPagina(filtro, order, RELATORIO_FINANCEIRO_BATCH, skip);
    if (!Array.isArray(batch) || batch.length > RELATORIO_FINANCEIRO_BATCH
      || batch.some((titulo) => !tituloValido(titulo))) {
      throw new Error('RELATORIO_FINANCEIRO_PAGINA_INVALIDA');
    }
    if (batch.length === 0) break;
    for (const titulo of batch) {
      if (ids.has(titulo.id)) throw new Error('RELATORIO_FINANCEIRO_PAGINA_SOBREPOSTA');
      ids.add(titulo.id);
    }
    todos.push(...batch);
    if (batch.length < RELATORIO_FINANCEIRO_BATCH) break;
    skip += batch.length;
  }
  return todos;
}

const centavosRecebidos = (conta) => {
  const recebido = conta?.valor_recebido;
  if (recebido === null || recebido === undefined || recebido === '') {
    return valorEmCentavos(conta?.valor);
  }
  const centavos = valorEmCentavos(recebido);
  if (centavos !== 0n) return centavos;
  const liquido = valorEmCentavos(conta?.valor)
    + valorEmCentavos(conta?.juros)
    + valorEmCentavos(conta?.multa)
    - valorEmCentavos(conta?.desconto);
  if (liquido <= 0n) return 0n;
  return valorEmCentavos(conta?.valor);
};

export function calcularRelatorioFinanceiro({
  receber = [],
  pagar = [],
  referencia = new Date(),
} = {}) {
  const hoje = hojeCivilSaoPaulo(referencia);
  const limite30 = somarDiasCivis(hoje, 30);
  const limite60 = somarDiasCivis(hoje, 60);
  const limite90 = somarDiasCivis(hoje, 90);
  const receberFiltradas = Array.isArray(receber) ? receber : [];
  const pagarFiltradas = Array.isArray(pagar) ? pagar : [];

  const porForma = new Map();
  receberFiltradas.filter((conta) => conta.status === 'Recebido').forEach((conta) => {
    const forma = conta.forma_recebimento || 'Outros';
    const atual = porForma.get(forma) || { forma, centavos: 0n, quantidade: 0 };
    atual.centavos += centavosRecebidos(conta);
    atual.quantidade += 1;
    porForma.set(forma, atual);
  });

  const cobrancasGeradas = receberFiltradas.filter((conta) => (
    conta.status_cobranca && conta.status_cobranca !== 'nao_gerada'
  )).length;
  const cobrancasPagas = receberFiltradas.filter((conta) => (
    conta.status_cobranca === 'paga' || conta.status === 'Recebido'
  )).length;

  const provisaoCentavos = { ate30: 0n, ate60: 0n, ate90: 0n };
  receberFiltradas.forEach((conta) => {
    if (conta.status !== 'Pendente') return;
    const vencimento = dataCivilTitulo(conta.data_vencimento);
    if (!vencimento || vencimento < hoje) return;
    const centavos = valorEmCentavos(conta.valor);
    if (vencimento <= limite30) provisaoCentavos.ate30 += centavos;
    else if (vencimento <= limite60) provisaoCentavos.ate60 += centavos;
    else if (vencimento <= limite90) provisaoCentavos.ate90 += centavos;
  });

  return {
    hoje,
    pagarFiltradas,
    dadosFormaPagamento: [...porForma.values()].map((forma) => ({
      ...forma,
      valor: Number(forma.centavos) / 100,
    })),
    cobrancasGeradas,
    cobrancasPagas,
    taxaEfetividade: cobrancasGeradas > 0
      ? ((cobrancasPagas / cobrancasGeradas) * 100).toFixed(1)
      : 0,
    baixasAutomaticas: receberFiltradas.filter((conta) => (
      conta.status === 'Recebido' && conta.webhook_status === 'pago'
    )).length,
    baixasManuais: receberFiltradas.filter((conta) => (
      conta.status === 'Recebido' && !conta.webhook_status
    )).length,
    provisaoCentavos,
    provisao: {
      ate30: Number(provisaoCentavos.ate30) / 100,
      ate60: Number(provisaoCentavos.ate60) / 100,
      ate90: Number(provisaoCentavos.ate90) / 100,
    },
  };
}
