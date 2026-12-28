import {
  isDateInCalendarRange,
  resolveDashboardPeriodRange,
} from '../lib/dashboardKpiPolicy.js';
import { canUsePedidoAction, nextPedidoStatus, PEDIDO_STATUS_LABELS } from './pedidoUiPolicy.js';
import { canUseOrcamentoAction } from './orcamentoUiPolicy.js';

export const CENTRAL_PERIOD_OPTIONS = Object.freeze([
  { id: 'todos', label: 'Todo período' },
  { id: 'dia', label: 'Hoje' },
  { id: 'semana', label: 'Últimos 7 dias' },
  { id: 'mes', label: 'Mês atual' },
  { id: 'trimestre', label: 'Trimestre' },
  { id: 'ano', label: 'Ano atual' },
]);

const checkModuleViewPermission = (hasPermission, moduleNames) => {
  if (typeof hasPermission !== 'function') return false;
  for (const mod of moduleNames) {
    if (
      hasPermission(mod, null, 'visualizar')
      || hasPermission(mod, null, 'ver')
      || hasPermission(mod, 'visualizar')
    ) {
      return true;
    }
  }
  return false;
};

/**
 * Filtra uma linha de Pedido/Orçamento pelo período selecionado na Central 360.
 * Usa o mesmo contrato de datas locais de `dashboardKpiPolicy.js`.
 */
export function matchesCentralPeriodFilter(row, periodo = 'todos', referenceDate = new Date()) {
  if (!periodo || periodo === 'todos') return true;
  if (!row || typeof row !== 'object') return false;
  const civilDate = row.data_pedido || row.data || row.data_entrega_solicitada;
  const rawDate = civilDate || row.created_at || row.created_date;
  if (!rawDate) return false;
  const range = resolveDashboardPeriodRange(periodo, referenceDate);
  return isDateInCalendarRange(rawDate, range.data_inicio, range.data_fim, {
    fieldKind: civilDate ? 'date' : 'timestamp',
  });
}

/**
 * Filtra uma linha de Pedido/Orçamento pelo responsável/vendedor informado na Central 360.
 */
export function matchesCentralResponsavelFilter(row, responsavelQuery = '') {
  const q = normSearch(responsavelQuery);
  if (!q) return true;
  if (!row || typeof row !== 'object') return false;
  const haystack = normSearch([
    row.vendedor_nome,
    row.nome_vendedor,
    row.responsavel_nome,
    row.created_by_name,
    row.created_by,
  ].filter(Boolean).join(' '));
  return haystack.includes(q);
}

/**
 * Normalização simples para busca por código e nome na Central 360.
 */
const normSearch = (v) =>
  String(v || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export function matchesCentralCodeOrNameSearch(row, query, { clientLabel = '', clientCode = '' } = {}) {
  const q = normSearch(query);
  if (!q) return true;
  if (!row || typeof row !== 'object') return false;
  const haystack = normSearch([
    row.numero,
    row.numero_pedido,
    row.codigo,
    row.id,
    clientCode,
    clientLabel,
    row.cliente_nome,
    row.cliente_documento,
    row.vendedor_nome,
  ].filter(Boolean).join(' '));
  return haystack.includes(q);
}

const buildOfficialStageHref = (path, { document = null, groupId = null, empresaId = null, scopeType = null, extra = {} } = {}) => {
  const pairs = [];
  const add = (k, v) => {
    if (v !== null && v !== undefined && v !== '') {
      pairs.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
    }
  };
  add('pedido_id', document?.id);
  add('numero', document?.numero || document?.numero_pedido);
  add('orcamento_id', document?.orcamento_id);
  add('group_id', groupId);
  if (scopeType === 'grupo') {
    add('scope_type', 'grupo');
  } else {
    add('scope_type', 'empresa');
    add('empresa_id', empresaId);
  }
  for (const [k, v] of Object.entries(extra)) {
    add(k, v);
  }
  return pairs.length > 0 ? `${path}?${pairs.join('&')}` : path;
};

const MICRO_SCALE = 1000000n;

/**
 * Converte valor decimal oficial (string/number >= 0) em microunidades BigInt exatas.
 * Retorna null para nulos, vazios, NaN, negativos ou formato inválido (fail-closed: nunca fabrica zero).
 */
export function parseOfficialMoneyMicros(raw) {
  if (raw === null || raw === undefined || raw === '') return null;
  const text = typeof raw === 'number'
    ? (Number.isFinite(raw) ? String(raw) : '')
    : String(raw).trim();
  if (!text || !/^\d+(?:\.\d{1,6})?$/.test(text)) return null;
  const [intPart, fracPart = ''] = text.split('.');
  const paddedFrac = (fracPart + '000000').slice(0, 6);
  try {
    return BigInt(intPart) * MICRO_SCALE + BigInt(paddedFrac);
  } catch {
    return null;
  }
}

const formatMicrosBrl = (micros) => {
  if (typeof micros !== 'bigint') return null;
  const cents = Number(micros / 10000n) / 100;
  if (!Number.isFinite(cents)) return null;
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents);
};

/**
 * Resolve a modalidade oficial de um título (Boleto, Cartão, PIX, etc.) somente
 * quando presente no payload oficial; nunca inventa modalidade ausente.
 */
export function resolveTituloModalidade(row) {
  const raw = [
    row?.modalidade,
    row?.forma_pagamento,
    row?.forma_cobranca,
    row?.meio_pagamento,
    row?.tipo_cobranca,
    row?.tipo_titulo,
  ].find((v) => typeof v === 'string' && v.trim() !== '');
  if (!raw) return { kind: 'indisponivel', label: null };
  const text = raw.trim();
  if (/boleto/i.test(text)) return { kind: 'boleto', label: 'Boleto' };
  if (/cart[aã]o|cr[eé]dito|d[eé]bito/i.test(text)) {
    if (/d[eé]bito/i.test(text)) return { kind: 'cartao', label: 'Cartão de débito' };
    if (/cr[eé]dito/i.test(text)) return { kind: 'cartao', label: 'Cartão de crédito' };
    return { kind: 'cartao', label: 'Cartão' };
  }
  if (/pix/i.test(text)) return { kind: 'pix', label: 'PIX' };
  return { kind: 'outro', label: text };
}

/**
 * Classifica uma linha individual de título oficial de forma fail-closed usando BigInt exato.
 * Estados possíveis: estornado | indisponivel | quitado | baixa_parcial | boleto_aberto | cartao_aberto | titulo_aberto.
 */
export function resolveTituloRowSummary(row) {
  const modalidade = resolveTituloModalidade(row);
  if (!row || typeof row !== 'object') {
    return { estado: 'indisponivel', label: 'Indisponível', tone: 'amber', modalidade };
  }
  const tStatus = String(row.status || row.estado || '').trim().toUpperCase();
  const estornadoFlag = Boolean(row.estornado)
    || ['ESTORNADO', 'ESTORNO', 'REVERTIDO'].includes(tStatus)
    || (parseOfficialMoneyMicros(row.valor_estornado) ?? 0n) > 0n;
  if (estornadoFlag) {
    return { estado: 'estornado', label: 'Estornado', tone: 'rose', modalidade };
  }
  const valor = parseOfficialMoneyMicros(row.valor);
  const recebido = parseOfficialMoneyMicros(row.valor_recebido);
  const saldo = parseOfficialMoneyMicros(row.saldo);
  if (valor === null || valor <= 0n || recebido === null || saldo === null || recebido + saldo !== valor) {
    return { estado: 'indisponivel', label: 'Indisponível', tone: 'amber', modalidade };
  }
  if (saldo === 0n && recebido >= valor) {
    return { estado: 'quitado', label: 'Quitado', tone: 'emerald', modalidade };
  }
  if (recebido > 0n && saldo > 0n) {
    return { estado: 'baixa_parcial', label: 'Baixa parcial', tone: 'indigo', modalidade };
  }
  if (modalidade.kind === 'boleto') {
    return { estado: 'boleto_aberto', label: 'Boleto em aberto', tone: 'sky', modalidade };
  }
  if (modalidade.kind === 'cartao') {
    return { estado: 'cartao_aberto', label: 'Cartão em aberto', tone: 'violet', modalidade };
  }
  return { estado: 'titulo_aberto', label: 'Título em aberto', tone: 'blue', modalidade };
}

const uniqueNonEmptyStrings = (values) => {
  const out = [];
  const seen = new Set();
  for (const v of values) {
    if (v === null || v === undefined) continue;
    const s = String(v).trim();
    if (!s || seen.has(s)) continue;
    seen.add(s);
    out.push(s);
  }
  return out;
};

/**
 * Resolve o estágio financeiro oficial do Pedido sem jamais confundir parcela planejada
 * ou conta_receber_id isolado com quitação.
 *
 * Estados oficiais retornados em `financeiroEstado`:
 * - 'nao_iniciado' | 'cancelado'
 * - 'faturamento_pendente'
 * - 'parcela_planejada'
 * - 'titulo_aberto'
 * - 'baixa_parcial'
 * - 'quitado'
 * - 'estornado'
 * - 'indisponivel'
 */
export function resolvePedidoFinanceiroStage({
  document = null,
  isOrcamento = false,
  isCancelado = false,
  rank = 1,
  hasNotaFiscal = false,
  hasContext = false,
  permFinanceiro = false,
  baseCtx = {},
  financeiroSnapshot = null,
} = {}) {
  const buildFinHref = (extra = {}) => buildOfficialStageHref('/Financeiro', { ...baseCtx, extra });
  const allowed = hasContext && permFinanceiro;

  if (isOrcamento || isCancelado) {
    return {
      key: 'financeiro',
      label: 'Títulos / Recebimentos',
      moduleLabel: 'Financeiro',
      status: 'pendente',
      financeiroEstado: isCancelado ? 'cancelado' : 'nao_iniciado',
      badgeLabel: isCancelado ? 'Cancelado' : 'Pendente',
      allowed,
      href: buildFinHref({ aba: 'contas_receber' }),
      hint: isCancelado
        ? 'Pedido cancelado — sem movimentação financeira ativa'
        : 'Aguarda conversão do orçamento e faturamento oficial',
      officialIds: { tituloIds: [], recebimentoIds: [], parcelas: [] },
    };
  }

  const snapStatus = String(financeiroSnapshot?.status || '').toLowerCase();
  const docFin = document?.financeiro && typeof document.financeiro === 'object' ? document.financeiro : null;

  const rawTitulos = Array.isArray(financeiroSnapshot?.titulos)
    ? financeiroSnapshot.titulos
    : Array.isArray(document?.titulos)
      ? document.titulos
      : Array.isArray(document?.contas_receber)
        ? document.contas_receber
        : Array.isArray(docFin?.titulos)
          ? docFin.titulos
          : null;

  const rawRecebimentos = [
    ...(Array.isArray(financeiroSnapshot?.recebimentos) ? financeiroSnapshot.recebimentos : []),
    ...(Array.isArray(document?.recebimentos) ? document.recebimentos : []),
    ...(Array.isArray(docFin?.recebimentos) ? docFin.recebimentos : []),
    ...(Array.isArray(rawTitulos)
      ? rawTitulos.flatMap((t) => (Array.isArray(t?.recebimentos) ? t.recebimentos : []))
      : []),
  ];

  const rawEstornos = [
    ...(Array.isArray(financeiroSnapshot?.estornos) ? financeiroSnapshot.estornos : []),
    ...(Array.isArray(document?.estornos) ? document.estornos : []),
    ...(Array.isArray(docFin?.estornos) ? docFin.estornos : []),
  ];

  const plannedParcelas = Array.isArray(document?.parcelas)
    ? document.parcelas
    : Array.isArray(document?.parcelas_planejadas)
      ? document.parcelas_planejadas
      : [];

  const tituloIds = uniqueNonEmptyStrings([
    document?.conta_receber_id,
    document?.titulo_id,
    ...(Array.isArray(document?.conta_receber_ids) ? document.conta_receber_ids : []),
    ...(Array.isArray(document?.titulo_ids) ? document.titulo_ids : []),
    ...(Array.isArray(docFin?.conta_receber_ids) ? docFin.conta_receber_ids : []),
    ...(Array.isArray(rawTitulos)
      ? rawTitulos.flatMap((t) => [t?.id, t?.conta_receber_id, t?.titulo_id])
      : []),
  ]);

  const recebimentoIds = uniqueNonEmptyStrings([
    document?.recebimento_id,
    ...(Array.isArray(document?.recebimento_ids) ? document.recebimento_ids : []),
    ...(Array.isArray(docFin?.recebimento_ids) ? docFin.recebimento_ids : []),
    ...rawRecebimentos.flatMap((r) => [r?.id, r?.recebimento_id, r?.evento]),
  ]);

  const officialParcelaNums = uniqueNonEmptyStrings(
    Array.isArray(rawTitulos) ? rawTitulos.map((t) => t?.parcela) : [],
  );

  const linkExtraBase = {};
  if (tituloIds.length === 1) {
    linkExtraBase.conta_receber_id = tituloIds[0];
  } else if (tituloIds.length > 1) {
    linkExtraBase.conta_receber_id = tituloIds[0];
    linkExtraBase.conta_receber_ids = tituloIds.join(',');
  }
  if (officialParcelaNums.length === 1) {
    linkExtraBase.parcela = officialParcelaNums[0];
  } else if (officialParcelaNums.length > 1) {
    linkExtraBase.parcelas = officialParcelaNums.join(',');
  }
  if (recebimentoIds.length === 1) {
    linkExtraBase.recebimento_id = recebimentoIds[0];
  } else if (recebimentoIds.length > 1) {
    linkExtraBase.recebimento_id = recebimentoIds[0];
    linkExtraBase.recebimento_ids = recebimentoIds.join(',');
  }

  const officialIds = {
    tituloIds,
    recebimentoIds,
    parcelas: officialParcelaNums,
  };

  const explicitStateRaw = String(
    financeiroSnapshot?.estado
    || docFin?.estado
    || docFin?.status
    || document?.financeiro_estado
    || document?.status_financeiro
    || '',
  ).trim().toUpperCase();

  // 1) Falha explícita / estado indisponível na consulta oficial
  if (
    snapStatus === 'error'
    || snapStatus === 'indisponivel'
    || ['INDISPONIVEL', 'ERRO', 'DESCONHECIDO', 'UNAVAILABLE'].includes(explicitStateRaw)
  ) {
    return {
      key: 'financeiro',
      label: 'Títulos / Recebimentos',
      moduleLabel: 'Financeiro',
      status: 'indisponivel',
      financeiroEstado: 'indisponivel',
      badgeLabel: 'Indisponível',
      allowed,
      href: buildFinHref({ aba: 'contas_receber', ...linkExtraBase }),
      hint: financeiroSnapshot?.errorMessage
        || 'Dados financeiros indisponíveis — consulte os títulos oficiais diretamente no Financeiro (sem presumir quitação ou zero)',
      officialIds,
    };
  }

  // 2) Análise rigorosa de títulos oficiais carregados (contrato GET /api/v1/pedidos/:id/titulos)
  const expectedPedidoId = document?.id != null && String(document.id).trim() !== ''
    ? String(document.id).trim()
    : null;
  const parseOfficialParcela = (raw) => {
    if (typeof raw === 'number') return Number.isInteger(raw) && raw >= 1 ? raw : null;
    if (typeof raw === 'string' && /^[1-9]\d*$/.test(raw.trim())) {
      const n = Number(raw.trim());
      return Number.isSafeInteger(n) && n >= 1 ? n : null;
    }
    return null;
  };
  const hasOfficialTitulosArray = Array.isArray(rawTitulos) && rawTitulos.length > 0;
  if (hasOfficialTitulosArray) {
    let totalValor = 0n;
    let totalRecebido = 0n;
    let totalSaldo = 0n;
    let invalidData = false;
    let invalidReason = null;
    let hasEstornoTitulo = rawEstornos.length > 0 || ['ESTORNADO', 'ESTORNO', 'REVERTIDO'].includes(explicitStateRaw);
    const seenCompositeKeys = new Set();
    const availableInfoParts = [];

    for (const titulo of rawTitulos) {
      const tStatus = String(titulo?.status || titulo?.estado || '').trim().toUpperCase();
      const estornadoFlag = Boolean(titulo?.estornado)
        || ['ESTORNADO', 'ESTORNO', 'REVERTIDO'].includes(tStatus)
        || (parseOfficialMoneyMicros(titulo?.valor_estornado) ?? 0n) > 0n;
      if (estornadoFlag) hasEstornoTitulo = true;

      // Validação estrita de pedido_id e chave composta (pedido_id + parcela)
      const tituloPedidoId = titulo?.pedido_id != null ? String(titulo.pedido_id).trim() : '';
      if (expectedPedidoId && (!tituloPedidoId || tituloPedidoId !== expectedPedidoId)) {
        invalidData = true;
        invalidReason = tituloPedidoId
          ? `Título oficial divergente do pedido selecionado (pedido_id ${tituloPedidoId} ≠ ${expectedPedidoId}) — dados descartados (sem inferir quitação)`
          : 'Título oficial sem pedido_id vinculável ao pedido selecionado — verificar no Financeiro (sem inferir quitação)';
        break;
      }

      const parcelaNum = parseOfficialParcela(titulo?.parcela);
      if (parcelaNum === null) {
        invalidData = true;
        invalidReason = 'Título oficial sem número de parcela válido (chave Pedido + parcela incompleta) — verificar no Financeiro';
        break;
      }
      const compositeKey = `${tituloPedidoId || expectedPedidoId || ''}:${parcelaNum}`;
      if (seenCompositeKeys.has(compositeKey)) {
        invalidData = true;
        invalidReason = `Parcela #${parcelaNum} duplicada na resposta oficial de títulos (chave Pedido + parcela violada) — verificar no Financeiro`;
        break;
      }
      seenCompositeKeys.add(compositeKey);

      const valor = parseOfficialMoneyMicros(titulo?.valor);
      const recebido = parseOfficialMoneyMicros(titulo?.valor_recebido);
      const saldo = parseOfficialMoneyMicros(titulo?.saldo);

      if (valor === null || valor <= 0n || recebido === null || saldo === null) {
        invalidData = true;
        const missingFields = [];
        if (valor === null || valor <= 0n) missingFields.push('valor');
        if (recebido === null) missingFields.push('valor_recebido');
        if (saldo === null) missingFields.push('saldo');
        const infoParts = [`Parcela ${parcelaNum}`];
        if (valor !== null && valor > 0n) infoParts.push(`valor ${formatMicrosBrl(valor)}`);
        if (recebido !== null) infoParts.push(`recebido ${formatMicrosBrl(recebido)}`);
        if (saldo !== null) infoParts.push(`saldo ${formatMicrosBrl(saldo)}`);
        if (titulo?.data_vencimento) infoParts.push(`venc. ${titulo.data_vencimento}`);
        availableInfoParts.push(infoParts.join(' · '));
        invalidReason = `Campos financeiros oficiais ausentes (${missingFields.join(', ')}) em ${availableInfoParts.join('; ')} — sem inferir quitação`;
        break;
      }

      if (recebido + saldo !== valor && !(estornadoFlag && recebido === 0n && saldo === 0n)) {
        invalidData = true;
        invalidReason = `Valores financeiros oficiais inconsistentes na parcela ${parcelaNum} — verificar no Financeiro (sem inferir quitação)`;
        break;
      }
      totalValor += valor;
      totalRecebido += recebido;
      totalSaldo += saldo;
    }

    if (!hasEstornoTitulo) {
      hasEstornoTitulo = rawRecebimentos.some((r) => {
        const rs = String(r?.status || r?.estado || '').trim().toUpperCase();
        return Boolean(r?.estornado) || ['ESTORNADO', 'ESTORNO', 'REVERTIDO'].includes(rs);
      });
    }

    if (invalidData || totalValor <= 0n) {
      return {
        key: 'financeiro',
        label: 'Títulos / Recebimentos',
        moduleLabel: 'Financeiro',
        status: 'indisponivel',
        financeiroEstado: 'indisponivel',
        badgeLabel: 'Indisponível',
        allowed,
        href: buildFinHref({ aba: 'contas_receber', ...linkExtraBase }),
        hint: invalidReason
          || 'Títulos oficiais com valores ou saldos incompletos/inconsistentes — verificar no Financeiro (sem inferir quitação)',
        officialIds,
      };
    }

    if (hasEstornoTitulo) {
      const saldoFmt = totalSaldo > 0n ? formatMicrosBrl(totalSaldo) : null;
      return {
        key: 'financeiro',
        label: 'Títulos / Recebimentos',
        moduleLabel: 'Financeiro',
        status: 'estornado',
        financeiroEstado: 'estornado',
        badgeLabel: 'Estornado',
        allowed,
        href: buildFinHref({ aba: 'recebimentos', ...linkExtraBase }),
        hint: saldoFmt
          ? `Estorno registrado · Saldo em aberto: ${saldoFmt} — regularizar no Financeiro`
          : 'Estorno registrado — regularizar/conferir lançamento no Financeiro',
        officialIds,
      };
    }

    if (totalSaldo === 0n && totalRecebido >= totalValor && !hasEstornoTitulo) {
      const totalFmt = formatMicrosBrl(totalRecebido);
      return {
        key: 'financeiro',
        label: 'Títulos / Recebimentos',
        moduleLabel: 'Financeiro',
        status: 'concluido',
        financeiroEstado: 'quitado',
        badgeLabel: 'Quitado',
        allowed,
        href: buildFinHref({ aba: 'recebimentos', ...linkExtraBase }),
        hint: `Quitação confirmada (${rawTitulos.length} título${rawTitulos.length > 1 ? 's' : ''}${totalFmt ? ` · ${totalFmt} recebido` : ''})`,
        officialIds,
      };
    }

    if (totalRecebido > 0n && totalSaldo > 0n) {
      const recFmt = formatMicrosBrl(totalRecebido);
      const saldoFmt = formatMicrosBrl(totalSaldo);
      return {
        key: 'financeiro',
        label: 'Títulos / Recebimentos',
        moduleLabel: 'Financeiro',
        status: 'atual',
        financeiroEstado: 'baixa_parcial',
        badgeLabel: 'Baixa parcial',
        allowed,
        href: buildFinHref({ aba: 'recebimentos', ...linkExtraBase }),
        hint: `Baixa parcial registrada (${recFmt || 'recebido'} · saldo ${saldoFmt || 'em aberto'}) — concluir quitação no Financeiro`,
        officialIds,
      };
    }

    // totalRecebido === 0n && totalSaldo > 0n
    const saldoFmt = formatMicrosBrl(totalSaldo);
    const openKinds = new Set(rawTitulos.map((t) => resolveTituloModalidade(t).kind));
    const allBoleto = openKinds.size === 1 && openKinds.has('boleto');
    const allCartao = openKinds.size === 1 && openKinds.has('cartao');
    const openBadgeLabel = allBoleto
      ? 'Boleto em aberto'
      : allCartao
        ? 'Cartão em aberto'
        : 'Título aberto';
    const openHintPrefix = allBoleto
      ? `${rawTitulos.length} boleto${rawTitulos.length > 1 ? 's' : ''} oficial${rawTitulos.length > 1 ? 'is' : ''} em aberto`
      : allCartao
        ? `${rawTitulos.length} lançamento${rawTitulos.length > 1 ? 's' : ''} em cartão em aberto`
        : `${rawTitulos.length} título${rawTitulos.length > 1 ? 's' : ''} oficial${rawTitulos.length > 1 ? 'is' : ''} em aberto`;
    return {
      key: 'financeiro',
      label: 'Títulos / Recebimentos',
      moduleLabel: 'Financeiro',
      status: 'atual',
      financeiroEstado: 'titulo_aberto',
      badgeLabel: openBadgeLabel,
      allowed,
      href: buildFinHref({ aba: 'contas_receber', ...linkExtraBase }),
      hint: `${openHintPrefix}${saldoFmt ? ` (${saldoFmt})` : ''} — aguardando recebimento/baixa`,
      officialIds,
    };
  }

  // 3) Sem array de títulos, mas com estado explícito oficial do contrato backend
  const hasAnyOfficialRef = tituloIds.length > 0 || recebimentoIds.length > 0;
  if (['ESTORNADO', 'ESTORNO', 'REVERTIDO'].includes(explicitStateRaw) || rawEstornos.length > 0) {
    return {
      key: 'financeiro',
      label: 'Títulos / Recebimentos',
      moduleLabel: 'Financeiro',
      status: 'estornado',
      financeiroEstado: 'estornado',
      badgeLabel: 'Estornado',
      allowed,
      href: buildFinHref({ aba: 'recebimentos', ...linkExtraBase }),
      hint: 'Recebimento ou título estornado — regularizar cobrança no Financeiro',
      officialIds,
    };
  }

  if (['QUITADO', 'PAGO', 'LIQUIDADO'].includes(explicitStateRaw) && hasAnyOfficialRef) {
    return {
      key: 'financeiro',
      label: 'Títulos / Recebimentos',
      moduleLabel: 'Financeiro',
      status: 'concluido',
      financeiroEstado: 'quitado',
      badgeLabel: 'Quitado',
      allowed,
      href: buildFinHref({ aba: 'recebimentos', ...linkExtraBase }),
      hint: 'Quitação confirmada pelo estado oficial do Financeiro',
      officialIds,
    };
  }

  if (['PARCIAL', 'BAIXA_PARCIAL', 'RECEBIDO_PARCIAL', 'PAGO_PARCIAL'].includes(explicitStateRaw) && hasAnyOfficialRef) {
    return {
      key: 'financeiro',
      label: 'Títulos / Recebimentos',
      moduleLabel: 'Financeiro',
      status: 'atual',
      financeiroEstado: 'baixa_parcial',
      badgeLabel: 'Baixa parcial',
      allowed,
      href: buildFinHref({ aba: 'recebimentos', ...linkExtraBase }),
      hint: 'Baixa parcial confirmada — saldo restante aguardando quitação no Financeiro',
      officialIds,
    };
  }

  if (['ABERTO', 'TITULO_ABERTO', 'EM_ABERTO', 'VENCIDO', 'PENDENTE_RECEBIMENTO'].includes(explicitStateRaw) && hasAnyOfficialRef) {
    return {
      key: 'financeiro',
      label: 'Títulos / Recebimentos',
      moduleLabel: 'Financeiro',
      status: 'atual',
      financeiroEstado: 'titulo_aberto',
      badgeLabel: 'Título aberto',
      allowed,
      href: buildFinHref({ aba: 'contas_receber', ...linkExtraBase }),
      hint: 'Título oficial em aberto — aguardando recebimento/baixa no Financeiro',
      officialIds,
    };
  }

  // 4) conta_receber_id / titulo_id isolado SEM valores nem estado oficial (fail-closed: nunca conclui!)
  if (hasAnyOfficialRef) {
    return {
      key: 'financeiro',
      label: 'Títulos / Recebimentos',
      moduleLabel: 'Financeiro',
      status: 'indisponivel',
      financeiroEstado: 'indisponivel',
      badgeLabel: 'Indisponível',
      allowed,
      href: buildFinHref({ aba: 'contas_receber', ...linkExtraBase }),
      hint: 'Referência financeira vinculada sem confirmação de saldo ou baixa — consultar títulos oficiais no Financeiro',
      officialIds,
    };
  }

  // 5) Sem NF-e vinculada: faturamento pendente (mesmo que existam parcelas planejadas no pedido)
  if (!hasNotaFiscal) {
    const hasPlanned = plannedParcelas.length > 0;
    return {
      key: 'financeiro',
      label: 'Títulos / Recebimentos',
      moduleLabel: 'Financeiro',
      status: 'pendente',
      financeiroEstado: 'faturamento_pendente',
      badgeLabel: 'Faturamento pendente',
      allowed,
      href: buildFinHref({ aba: 'contas_receber' }),
      hint: hasPlanned
        ? `Faturamento pendente (${plannedParcelas.length} parcela${plannedParcelas.length > 1 ? 's' : ''} planejada${plannedParcelas.length > 1 ? 's' : ''}) — sem NF-e nem título oficial`
        : 'Faturamento pendente — emita a NF-e antes de gerar títulos e recebimentos',
      officialIds,
    };
  }

  // 6) Com NF-e vinculada, sem títulos oficiais, com parcelas planejadas (NUNCA concluído!)
  if (plannedParcelas.length > 0 || ['PARCELA_PLANEJADA', 'PLANEJADO'].includes(explicitStateRaw)) {
    const count = plannedParcelas.length;
    return {
      key: 'financeiro',
      label: 'Títulos / Recebimentos',
      moduleLabel: 'Financeiro',
      status: rank >= 6 || hasNotaFiscal ? 'atual' : 'pendente',
      financeiroEstado: 'parcela_planejada',
      badgeLabel: 'Parcela planejada',
      allowed,
      href: buildFinHref({ aba: 'contas_receber' }),
      hint: count > 0
        ? `Apenas ${count} parcela${count > 1 ? 's' : ''} planejada${count > 1 ? 's' : ''} — sem título oficial emitido nem recebimento real`
        : 'Apenas parcela planejada — sem título oficial emitido nem recebimento real',
      officialIds,
    };
  }

  // 7) Com NF-e vinculada e consulta oficial confirmou ausência de títulos (404 TITULO_NAO_ENCONTRADO / array vazio)
  if (snapStatus === 'empty' || (Array.isArray(rawTitulos) && rawTitulos.length === 0)) {
    return {
      key: 'financeiro',
      label: 'Títulos / Recebimentos',
      moduleLabel: 'Financeiro',
      status: 'atual',
      financeiroEstado: 'faturamento_pendente',
      badgeLabel: 'Sem título',
      allowed,
      href: buildFinHref({ aba: 'contas_receber' }),
      hint: 'NF-e vinculada, mas nenhum título oficial foi gerado no Financeiro',
      officialIds,
    };
  }

  // 8) Com NF-e vinculada, mas sem dados financeiros carregados no payload (ausência de dados -> indisponível)
  return {
    key: 'financeiro',
    label: 'Títulos / Recebimentos',
    moduleLabel: 'Financeiro',
    status: 'indisponivel',
    financeiroEstado: 'indisponivel',
    badgeLabel: 'Indisponível',
    allowed,
    href: buildFinHref({ aba: 'contas_receber' }),
    hint: 'Dados financeiros indisponíveis neste resumo — consulte títulos e recebimentos oficiais no Financeiro',
    officialIds,
  };
}

const resolvePedidoProducaoState = (document, status) => {
  if (Array.isArray(document?.itens)) {
    const hasProd = document.itens.some(
      (it) => Boolean(it?.requer_producao) || /corte|dobra|armado/i.test(String(it?.tipo || '')),
    );
    return hasProd ? 'producao' : 'revenda';
  }
  if (
    status === 'EM_PRODUCAO'
    || document?.requer_producao === true
    || document?.tem_producao === true
    || document?.possui_producao === true
    || Boolean(document?.ordem_producao_id)
    || (Array.isArray(document?.ordens_producao) && document.ordens_producao.length > 0)
  ) {
    return 'producao';
  }
  if (
    document?.requer_producao === false
    || document?.tem_producao === false
    || document?.possui_producao === false
  ) {
    return 'revenda';
  }
  return 'indefinido';
};

/**
 * Lê evidência oficial de entrega parcial no Pedido (contrato Expedição).
 * Aceita `entrega_parcial` no próprio documento ou na primeira entrega vinculada.
 * Não inventa parcialidade a partir de status genéricos sem evidência.
 */
export function resolvePedidoEntregaParcial(document = null) {
  if (!document || typeof document !== 'object') return null;
  const fromEntregas = Array.isArray(document.entregas)
    ? document.entregas.find((row) => row && typeof row === 'object' && (
      row.entrega_parcial
      || /parcial/i.test(String(row.status || ''))
    ))
    : null;
  const source = fromEntregas || document;
  const parcialObj = source.entrega_parcial && typeof source.entrega_parcial === 'object'
    ? source.entrega_parcial
    : null;
  const statusText = String(source.status || document.status_entrega || document.situacao_entrega || '');
  const statusParcial = /parcial/i.test(statusText);
  const ativada = Boolean(parcialObj?.ativada) || statusParcial;
  if (!ativada && !parcialObj) return null;

  const pedida = Number(parcialObj?.quantidade_pedida || source.quantidade_total || source.volumes || 0);
  const entregue = Number(parcialObj?.quantidade_entregue || 0);
  const pedidaSafe = Number.isFinite(pedida) && pedida > 0 ? pedida : null;
  const entregueSafe = Number.isFinite(entregue) && entregue > 0 ? entregue : 0;
  const pendente = pedidaSafe != null ? Math.max(0, pedidaSafe - entregueSafe) : null;
  const concluida = pedidaSafe != null && pendente === 0 && entregueSafe > 0;
  if (!ativada && !(entregueSafe > 0)) return null;

  return {
    ativada: true,
    concluida,
    quantidade_pedida: pedidaSafe,
    quantidade_entregue: entregueSafe,
    quantidade_pendente: pendente,
    status_text: statusText || null,
  };
}

/**
 * Monta a linha do tempo oficial de 8 etapas ligando:
 * Orçamento -> Pedido -> Aprovação -> Estoque -> Produção -> Expedição -> Faturamento -> Financeiro.
 * Respeita RBAC (fail-closed), regra multiempresa (NF-e somente em escopo de empresa)
 * e estados oficiais de títulos/recebimentos (sem fabricar quitação a partir de parcelas planejadas).
 */
export function buildPedidoFluxoTimeline({
  document = null,
  kind = 'pedido',
  groupId = null,
  empresaId = null,
  scopeType = 'empresa',
  hasPermission = null,
  financeiroSnapshot = null,
} = {}) {
  const status = String(document?.status || '').toUpperCase();
  const isCancelado = status === 'CANCELADO';
  const isOrcamento = kind === 'orcamento';
  const hasOrcamentoOrigem = Boolean(isOrcamento || document?.orcamento_id);
  const producaoState = resolvePedidoProducaoState(document, status);
  const requerProducao = producaoState === 'producao';
  const isRetirada = String(document?.tipo_operacao || '').toUpperCase() === 'RETIRADA';
  const hasNotaFiscal = Boolean(document?.nota_fiscal_id || document?.numero_nfe);

  const hasContext = Boolean(groupId && (scopeType === 'grupo' || empresaId));

  const permOrcamento = canUseOrcamentoAction(hasPermission, 'visualizar');
  const permPedido = canUsePedidoAction(hasPermission, 'visualizar');
  const permAprovacao = canUsePedidoAction(hasPermission, 'aprovar') || permPedido;
  const permEstoque = checkModuleViewPermission(hasPermission, ['Estoque']);
  const permProducao = checkModuleViewPermission(hasPermission, ['Producao', 'Produção']);
  const permExpedicao = checkModuleViewPermission(hasPermission, ['Expedicao', 'Expedição']);
  const permFiscal = checkModuleViewPermission(hasPermission, ['Fiscal']);
  const permFinanceiro = checkModuleViewPermission(hasPermission, ['Financeiro']);

  const statusRank = {
    EM_ABERTO: 1,
    RASCUNHO: 1,
    AGUARDANDO_APROVACAO: 1.5,
    APROVADO: 2,
    EM_PRODUCAO: 3,
    PRONTO_ENTREGA: 4,
    PRONTO_RETIRADA: 4,
    FINALIZADO: 6,
    CANCELADO: -1,
  };
  const rank = isOrcamento ? 0 : (statusRank[status] ?? 1);

  const stageStatus = (stepRank, doneCondition = false, naCondition = false) => {
    if (isCancelado) return stepRank <= 1.5 ? 'cancelado' : 'pendente';
    if (naCondition) return 'nao_aplicavel';
    if (doneCondition || rank > stepRank) return 'concluido';
    if (rank === stepRank) return 'atual';
    return 'pendente';
  };

  const baseCtx = { document, groupId, empresaId, scopeType };
  const fiscalBlockedByGroup = scopeType === 'grupo';

  const financeiroStage = resolvePedidoFinanceiroStage({
    document,
    isOrcamento,
    isCancelado,
    rank,
    hasNotaFiscal,
    hasContext,
    permFinanceiro,
    baseCtx,
    financeiroSnapshot,
  });

  return [
    {
      key: 'orcamento',
      label: 'Orçamento',
      moduleLabel: 'Comercial',
      status: isOrcamento
        ? (isCancelado ? 'cancelado' : 'atual')
        : (hasOrcamentoOrigem ? 'concluido' : 'nao_aplicavel'),
      allowed: hasContext && permOrcamento,
      href: buildOfficialStageHref('/Comercial', { ...baseCtx, extra: { situacao: 'ORCAMENTOS_ABERTOS' } }),
      hint: isOrcamento
        ? 'Documento atual em negociação'
        : hasOrcamentoOrigem
          ? 'Convertido a partir do orçamento oficial'
          : 'Pedido criado diretamente',
    },
    {
      key: 'pedido',
      label: 'Pedido',
      moduleLabel: 'Comercial',
      status: isOrcamento ? 'pendente' : stageStatus(1, rank >= 1.5),
      allowed: hasContext && permPedido,
      href: buildOfficialStageHref('/Comercial', { ...baseCtx, extra: { aba: 'pedidos' } }),
      hint: isOrcamento
        ? 'Aguarda fechamento/conversão do orçamento'
        : `Etapa atual: ${PEDIDO_STATUS_LABELS[status] || status || 'Em aberto'}`,
    },
    {
      key: 'aprovacao',
      label: 'Aprovação',
      moduleLabel: 'Comercial',
      status: isOrcamento ? 'pendente' : stageStatus(1.5, rank >= 2),
      allowed: hasContext && permAprovacao,
      href: buildOfficialStageHref('/Comercial', { ...baseCtx, extra: { aba: 'aprovacoes' } }),
      hint: isOrcamento
        ? 'Aguarda conversão do orçamento para aprovação do pedido'
        : rank >= 2
          ? 'Aprovação comercial confirmada no pedido'
          : status === 'AGUARDANDO_APROVACAO'
            ? 'Aguardando aprovação comercial/gerencial'
            : 'Aguarda submissão/aprovação do pedido',
    },
    {
      key: 'estoque',
      label: 'Estoque',
      moduleLabel: 'Estoque',
      status: isOrcamento ? 'pendente' : stageStatus(2, rank >= 3),
      allowed: hasContext && permEstoque,
      href: buildOfficialStageHref('/Estoque', baseCtx),
      hint: rank >= 2 ? 'Reserva/baixa vinculada aos itens do pedido' : 'Aguarda aprovação do pedido',
    },
    {
      key: 'producao',
      label: 'Produção',
      moduleLabel: 'Produção',
      status: producaoState === 'indefinido'
        ? (isOrcamento ? 'pendente' : stageStatus(3, rank >= 4, false))
        : isOrcamento
          ? (requerProducao ? 'pendente' : 'nao_aplicavel')
          : stageStatus(3, rank >= 4 && requerProducao, !requerProducao),
      badgeLabel: producaoState === 'indefinido'
        ? (rank >= 4 ? 'Itens não carregados' : 'Itens pendentes')
        : undefined,
      allowed: hasContext && permProducao,
      href: buildOfficialStageHref('/Producao', baseCtx),
      hint: producaoState === 'indefinido'
        ? (rank >= 4
          ? 'Etapa superada sem itens hidratados neste resumo — abra o documento para confirmar se houve OP ou Revenda'
          : 'Itens não hidratados neste resumo — abra o documento para confirmar se requer Produção ou Revenda')
        : requerProducao
          ? 'Itens com corte/dobra ou fabricação (OP oficial)'
          : 'Revenda (sem OP) — segue direto para Expedição/Faturamento',
    },
    (() => {
      const entregaParcial = !isOrcamento && !isCancelado && !isRetirada
        ? resolvePedidoEntregaParcial(document)
        : null;
      const baseExpedicaoStatus = isOrcamento ? 'pendente' : stageStatus(4, rank >= 5);
      const parcialAtiva = Boolean(entregaParcial?.ativada && !entregaParcial?.concluida);
      let expedicaoStatus = baseExpedicaoStatus;
      if (parcialAtiva) {
        // Parcial em curso mantém Expedição como etapa atual (mesmo após PRONTO_ENTREGA).
        expedicaoStatus = 'parcial';
      } else if (entregaParcial?.concluida && baseExpedicaoStatus === 'atual') {
        expedicaoStatus = 'concluido';
      }
      const qtyHint = entregaParcial
        ? [
          entregaParcial.quantidade_entregue != null ? `${entregaParcial.quantidade_entregue} entregue` : null,
          entregaParcial.quantidade_pendente != null ? `${entregaParcial.quantidade_pendente} pendente` : null,
          entregaParcial.quantidade_pedida != null ? `de ${entregaParcial.quantidade_pedida}` : null,
        ].filter(Boolean).join(' · ')
        : null;
      return {
        key: 'expedicao',
        label: isRetirada ? 'Retirada' : 'Expedição',
        moduleLabel: 'Expedição',
        status: expedicaoStatus,
        badgeLabel: parcialAtiva ? 'Entrega parcial' : undefined,
        entregaParcial: entregaParcial || undefined,
        allowed: hasContext && permExpedicao,
        href: buildOfficialStageHref('/Expedicao', baseCtx),
        hint: isRetirada
          ? 'Retirada no balcão/pátio'
          : parcialAtiva
            ? `Entrega parcial em curso${qtyHint ? ` (${qtyHint})` : ''} — continuar na Expedição da empresa`
            : entregaParcial?.concluida
              ? `Entrega concluída${qtyHint ? ` (${qtyHint})` : ''}`
              : 'Romaneio e entrega oficial',
      };
    })(),
    {
      key: 'faturamento',
      label: 'Faturamento (NF-e)',
      moduleLabel: 'Fiscal',
      status: isOrcamento || isCancelado
        ? 'pendente'
        : hasNotaFiscal
          ? 'concluido'
          : rank >= 6
            ? 'atual'
            : 'pendente',
      allowed: hasContext && permFiscal && !fiscalBlockedByGroup,
      href: buildOfficialStageHref('/Fiscal', baseCtx),
      hint: fiscalBlockedByGroup
        ? 'Emissão de NF-e exige escopo de Empresa (bloqueado no Grupo)'
        : hasNotaFiscal
          ? `NF-e vinculada${document?.numero_nfe ? ` #${document.numero_nfe}` : ''}`
          : rank >= 6
            ? 'Pedido finalizado sem NF-e vinculada — emitir no módulo Fiscal da empresa'
            : 'Abrir módulo Fiscal da empresa ativa',
    },
    financeiroStage,
  ];
}

const resolveProximaAcaoLabel = (stage) => {
  if (!stage) return null;
  if (stage.key === 'expedicao' && stage.status === 'parcial') {
    return 'Continuar Entrega Parcial na Expedição';
  }
  if (stage.key === 'financeiro') {
    switch (stage.financeiroEstado) {
      case 'parcela_planejada':
        return 'Gerar/Consultar Títulos no Financeiro';
      case 'titulo_aberto':
        return 'Registrar Recebimento no Financeiro';
      case 'baixa_parcial':
        return 'Concluir Quitação no Financeiro';
      case 'estornado':
        return 'Regularizar Estorno no Financeiro';
      case 'indisponivel':
        return 'Consultar Títulos / Recebimentos';
      default:
        return `Abrir ${stage.label}`;
    }
  }
  return `Abrir ${stage.label}`;
};

/**
 * Resume etapa atual, pendência (incluindo parametrização e pendência financeira oficial)
 * e próxima ação permitida ao perfil.
 * Usado por Comercial, Produção, Expedição e Financeiro para identificar o próximo passo oficial.
 */
export function resolvePedidoFluxoSummary({
  document = null,
  kind = 'pedido',
  groupId = null,
  empresaId = null,
  scopeType = 'empresa',
  hasPermission = null,
  financeiroSnapshot = null,
} = {}) {
  const stages = buildPedidoFluxoTimeline({
    document,
    kind,
    groupId,
    empresaId,
    scopeType,
    hasPermission,
    financeiroSnapshot,
  });
  const status = String(document?.status || '').toUpperCase();
  const isCancelado = status === 'CANCELADO';
  const fluxoTipo = resolvePedidoProducaoState(document, status);

  const pendenciasParametrizacao = [];
  if (document?.id && !document.condicao_pagamento_id) {
    pendenciasParametrizacao.push('Condição de pagamento pendente');
  }
  if (
    kind === 'pedido'
    && document?.id
    && String(document.tipo_operacao || '').toUpperCase() === 'ENTREGA'
    && !document.cliente_local_id
  ) {
    pendenciasParametrizacao.push('Local operacional de entrega pendente');
  }

  const isActiveStageStatus = (st) => st === 'atual' || st === 'parcial' || st === 'indisponivel' || st === 'estornado';

  const etapaAtual = stages.find((s) => isActiveStageStatus(s.status))
    || (isCancelado ? stages.find((s) => s.status === 'cancelado') : null)
    || stages[stages.length - 1]
    || null;

  const nextCandidate = isCancelado
    ? null
    : stages.find((s) => isActiveStageStatus(s.status))
      || stages.find((s) => s.status === 'pendente')
      || null;

  const financeiroStage = stages.find((s) => s.key === 'financeiro') || null;
  const financeiroEstado = financeiroStage?.financeiroEstado || null;

  let estadoOperacional = 'em_andamento';
  if (isCancelado) {
    estadoOperacional = 'cancelado';
  } else if (pendenciasParametrizacao.length > 0) {
    estadoOperacional = 'pendencia_parametrizacao';
  } else if (!nextCandidate && stages.every((s) => s.status === 'concluido' || s.status === 'nao_aplicavel')) {
    estadoOperacional = 'concluido';
  } else if (nextCandidate && !nextCandidate.allowed) {
    estadoOperacional = 'acesso_negado';
  } else if (etapaAtual?.status === 'parcial') {
    estadoOperacional = 'entrega_parcial';
  } else if (etapaAtual?.status === 'estornado') {
    estadoOperacional = 'estornado';
  } else if (etapaAtual?.status === 'indisponivel') {
    estadoOperacional = 'dados_indisponiveis';
  }

  const proximaAcao = nextCandidate
    ? {
      stageKey: nextCandidate.key,
      label: resolveProximaAcaoLabel(nextCandidate),
      moduleLabel: nextCandidate.moduleLabel,
      href: nextCandidate.href,
      allowed: nextCandidate.allowed,
      financeiroEstado: nextCandidate.key === 'financeiro' ? financeiroEstado : null,
      blockedReason: nextCandidate.allowed
        ? null
        : (nextCandidate.key === 'faturamento' && scopeType === 'grupo'
          ? 'Selecione a Empresa responsável para faturar (NF-e bloqueada no Grupo).'
          : `Sem permissão para acessar ${nextCandidate.moduleLabel}.`),
    }
    : null;

  const responsavel = String(
    document?.responsavel_nome
    || document?.vendedor_nome
    || document?.vendedor
    || document?.responsavel
    || '',
  ).trim() || null;

  const motivo = proximaAcao && !proximaAcao.allowed
    ? proximaAcao.blockedReason
    : (pendenciasParametrizacao.length > 0
      ? pendenciasParametrizacao.join(' · ')
      : (etapaAtual?.hint || null));

  return {
    stages,
    fluxoTipo,
    etapaAtual,
    financeiroEstado,
    estadoOperacional,
    responsavel,
    motivo,
    pendencia: pendenciasParametrizacao.length > 0 ? pendenciasParametrizacao.join(' · ') : null,
    proximaAcao,
  };
}

export const CENTRAL_PENDENCIA_AREAS = ['Comercial', 'Produção', 'Expedição', 'Financeiro'];

function resolvePendenciaAreaByStageKey(stageKey) {
  if (stageKey === 'producao') return 'Produção';
  if (stageKey === 'expedicao') return 'Expedição';
  if (stageKey === 'financeiro' || stageKey === 'faturamento') return 'Financeiro';
  return 'Comercial';
}

/**
 * Monta lista prática de pendências operacionais para o documento/contexto na Central 360.
 */
export function buildCentralPendencias({
  selectedDocument = null,
  kind = 'pedido',
  groupId = null,
  empresaId = null,
  scopeType = 'empresa',
  empresaResponsavelNome = null,
  hasPermission = null,
  financeiroSnapshot = null,
} = {}) {
  const items = [];
  const docEmpresaNome = empresaResponsavelNome || selectedDocument?.empresa_nome || null;
  if (selectedDocument && selectedDocument.id) {
    const codigoDoc = String(
      selectedDocument.numero
      || selectedDocument.numero_pedido
      || selectedDocument.codigo
      || selectedDocument.id
      || '',
    ).trim() || null;
    const clienteDoc = String(
      selectedDocument.cliente_nome
      || selectedDocument.cliente_razao_social
      || selectedDocument.cliente?.nome
      || selectedDocument.cliente?.razao_social
      || '',
    ).trim() || null;
    const responsavelDoc = String(
      selectedDocument.responsavel_nome
      || selectedDocument.vendedor_nome
      || selectedDocument.vendedor
      || selectedDocument.responsavel
      || '',
    ).trim() || null;
    const etapaDoc = kind === 'pedido'
      ? (PEDIDO_STATUS_LABELS[String(selectedDocument.status || '').toUpperCase()] || String(selectedDocument.status || '').trim() || 'Pedido')
      : 'Orçamento';

    if (!selectedDocument.condicao_pagamento_id) {
      items.push({
        id: 'condicao_pagamento',
        area: 'Comercial',
        severity: 'warning',
        codigo: codigoDoc,
        clienteNome: clienteDoc,
        label: 'Condição de pagamento pendente no documento selecionado',
        motivo: 'Condição de pagamento não informada no documento selecionado',
        etapa: etapaDoc,
        responsavel: responsavelDoc,
        empresaResponsavelNome: docEmpresaNome,
        actionLabel: kind === 'orcamento' ? 'Revisar orçamento' : 'Revisar pedido',
        targetSituacao: null,
        targetHref: null,
        allowed: false,
      });
    }
    if (
      String(selectedDocument.tipo_operacao || '').toUpperCase() === 'ENTREGA'
      && !selectedDocument.cliente_local_id
      && kind === 'pedido'
    ) {
      items.push({
        id: 'local_entrega',
        area: 'Comercial',
        severity: 'warning',
        codigo: codigoDoc,
        clienteNome: clienteDoc,
        label: 'Local operacional de ENTREGA ainda não vinculado',
        motivo: 'Pedido de ENTREGA sem local operacional vinculado',
        etapa: etapaDoc,
        responsavel: responsavelDoc,
        empresaResponsavelNome: docEmpresaNome,
        actionLabel: 'Editar pedido',
        targetSituacao: null,
        targetHref: null,
        allowed: false,
      });
    }
    if (kind === 'pedido') {
      const flowSummary = resolvePedidoFluxoSummary({
        document: selectedDocument,
        kind,
        groupId,
        empresaId,
        scopeType,
        hasPermission,
        financeiroSnapshot,
      });
      if (flowSummary.proximaAcao && flowSummary.estadoOperacional !== 'concluido') {
        const isWarningStage = !flowSummary.proximaAcao.allowed
          || flowSummary.etapaAtual?.status === 'indisponivel'
          || flowSummary.etapaAtual?.status === 'estornado'
          || flowSummary.financeiroEstado === 'parcela_planejada';
        const stageBadgeSuffix = flowSummary.etapaAtual?.key === 'financeiro' && flowSummary.etapaAtual?.badgeLabel
          ? ` (${flowSummary.etapaAtual.badgeLabel})`
          : '';
        items.push({
          id: 'etapa_parada',
          area: resolvePendenciaAreaByStageKey(flowSummary.etapaAtual?.key),
          severity: isWarningStage ? 'warning' : 'info',
          codigo: codigoDoc,
          clienteNome: clienteDoc,
          label: `Parado em ${flowSummary.etapaAtual?.label || etapaDoc}${stageBadgeSuffix}`,
          motivo: flowSummary.proximaAcao.allowed
            ? (flowSummary.etapaAtual?.hint || `Ação disponível em ${flowSummary.proximaAcao.moduleLabel}`)
            : flowSummary.proximaAcao.blockedReason,
          etapa: flowSummary.etapaAtual?.label || etapaDoc,
          financeiroEstado: flowSummary.etapaAtual?.key === 'financeiro' ? flowSummary.financeiroEstado : null,
          responsavel: responsavelDoc,
          empresaResponsavelNome: docEmpresaNome,
          actionLabel: flowSummary.proximaAcao.allowed
            ? flowSummary.proximaAcao.label
            : 'Bloqueado',
          targetSituacao: null,
          targetHref: flowSummary.proximaAcao.allowed ? flowSummary.proximaAcao.href : null,
          targetModule: flowSummary.proximaAcao.moduleLabel,
          allowed: flowSummary.proximaAcao.allowed,
        });
      }
      const next = nextPedidoStatus(selectedDocument);
      if (next && canUsePedidoAction(hasPermission, 'alterar-status')) {
        items.push({
          id: 'proximo_passo',
          area: next === 'EM_PRODUCAO' ? 'Produção' : (next === 'FINALIZADO' ? 'Expedição' : 'Comercial'),
          severity: 'info',
          codigo: codigoDoc,
          clienteNome: clienteDoc,
          label: `Próxima etapa disponível: ${PEDIDO_STATUS_LABELS[next] || next}`,
          motivo: `Avançar pedido da etapa ${etapaDoc} para ${PEDIDO_STATUS_LABELS[next] || next}`,
          etapa: etapaDoc,
          responsavel: responsavelDoc,
          empresaResponsavelNome: docEmpresaNome,
          actionLabel: 'Abrir detalhe',
          targetSituacao: null,
          targetHref: null,
          allowed: false,
        });
      }
    }
  }
  if (canUseOrcamentoAction(hasPermission, 'visualizar')) {
    items.push({
      id: 'fila_vencidos',
      area: 'Comercial',
      severity: 'neutral',
      label: 'Conferir orçamentos vencidos',
      motivo: 'Orçamentos com validade vencida na fila comercial',
      etapa: 'Orçamento',
      responsavel: null,
      empresaResponsavelNome: null,
      actionLabel: 'Ver Vencidos',
      targetSituacao: 'VENCIDOS',
      targetHref: null,
      allowed: true,
    });
  }
  if (canUsePedidoAction(hasPermission, 'visualizar') || checkModuleViewPermission(hasPermission, ['Producao'])) {
    items.push({
      id: 'fila_producao',
      area: 'Produção',
      severity: 'neutral',
      label: 'Acompanhar fila em produção',
      motivo: 'Pedidos aguardando conclusão ou apontamento em Produção',
      etapa: 'Produção',
      responsavel: null,
      empresaResponsavelNome: null,
      actionLabel: canUsePedidoAction(hasPermission, 'visualizar') ? 'Ver Produção' : 'Abrir Produção',
      targetSituacao: canUsePedidoAction(hasPermission, 'visualizar') ? 'PRODUCAO' : null,
      targetHref: !canUsePedidoAction(hasPermission, 'visualizar') && groupId
        ? buildOfficialStageHref('/Producao', { document: selectedDocument, groupId, empresaId, scopeType })
        : null,
      allowed: true,
    });
  }
  if (canUsePedidoAction(hasPermission, 'visualizar') || checkModuleViewPermission(hasPermission, ['Expedicao'])) {
    items.push({
      id: 'fila_entrega',
      area: 'Expedição',
      severity: 'neutral',
      label: 'Pedidos prontos para entrega',
      motivo: 'Pedidos aguardando separação, conferência ou saída na Expedição',
      etapa: 'Expedição',
      responsavel: null,
      empresaResponsavelNome: null,
      actionLabel: canUsePedidoAction(hasPermission, 'visualizar') ? 'Ver Entrega' : 'Abrir Expedição',
      targetSituacao: canUsePedidoAction(hasPermission, 'visualizar') ? 'ENTREGA' : null,
      targetHref: !canUsePedidoAction(hasPermission, 'visualizar') && groupId
        ? buildOfficialStageHref('/Expedicao', { document: selectedDocument, groupId, empresaId, scopeType })
        : null,
      allowed: true,
    });
  }
  if (checkModuleViewPermission(hasPermission, ['Financeiro']) && groupId) {
    const pedidoForFinanceiro = kind === 'pedido' ? selectedDocument : null;
    items.push({
      id: 'fila_financeiro',
      area: 'Financeiro',
      severity: 'neutral',
      label: 'Acompanhar títulos e recebimentos',
      motivo: 'Conferir títulos abertos, parcelas planejadas, baixas parciais e estornos no Financeiro',
      etapa: 'Financeiro',
      responsavel: null,
      empresaResponsavelNome: pedidoForFinanceiro ? docEmpresaNome : null,
      actionLabel: 'Abrir Financeiro',
      targetSituacao: null,
      targetHref: buildOfficialStageHref('/Financeiro', { document: pedidoForFinanceiro, groupId, empresaId, scopeType }),
      allowed: true,
    });
  }
  return items;
}

export function centralListStateStorageKey(scope = {}) {
  const { actorId, groupId, empresaId } = /** @type {any} */ (scope || {});
  if (!actorId || !groupId) return null;
  return `central360.list-state:${String(actorId)}:${String(groupId)}:${String(empresaId || 'grupo')}`;
}

export function readCentralListState(scope, storage) {
  const key = centralListStateStorageKey(scope);
  if (!key) return null;
  const store = storage || (typeof window !== 'undefined' ? window.sessionStorage : null);
  if (!store) return null;
  try {
    const raw = store.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeCentralListState(scope, state, storage) {
  const key = centralListStateStorageKey(scope);
  if (!key || !state || typeof state !== 'object') return false;
  const store = storage || (typeof window !== 'undefined' ? window.sessionStorage : null);
  if (!store) return false;
  try {
    store.setItem(key, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
