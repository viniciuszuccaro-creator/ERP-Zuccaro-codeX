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

const buildOfficialStageHref = (path, { document, groupId, empresaId, scopeType, extra = {} }) => {
  const pairs = [];
  const add = (k, v) => {
    if (v !== null && v !== undefined && v !== '') {
      pairs.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
    }
  };
  add('pedido_id', document?.id);
  add('numero', document?.numero);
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

/**
 * Monta a linha do tempo oficial de 7 etapas ligando:
 * Orçamento -> Pedido -> Estoque -> Produção -> Expedição -> Faturamento -> Financeiro.
 * Respeita RBAC (fail-closed) e regra multiempresa (NF-e somente em escopo de empresa).
 */
export function buildPedidoFluxoTimeline({
  document = null,
  kind = 'pedido',
  groupId = null,
  empresaId = null,
  scopeType = 'empresa',
  hasPermission = null,
} = {}) {
  const status = String(document?.status || '').toUpperCase();
  const isCancelado = status === 'CANCELADO';
  const isOrcamento = kind === 'orcamento';
  const hasOrcamentoOrigem = Boolean(isOrcamento || document?.orcamento_id);
  const requerProducao = Array.isArray(document?.itens)
    ? document.itens.some((it) => Boolean(it?.requer_producao) || /corte|dobra|armado/i.test(String(it?.tipo || '')))
    : status === 'EM_PRODUCAO';
  const isRetirada = String(document?.tipo_operacao || '').toUpperCase() === 'RETIRADA';
  const hasNotaFiscal = Boolean(document?.nota_fiscal_id || document?.numero_nfe);
  const hasTitulos = Array.isArray(document?.parcelas) && document.parcelas.length > 0;

  const hasContext = Boolean(groupId && (scopeType === 'grupo' || empresaId));

  const permOrcamento = canUseOrcamentoAction(hasPermission, 'visualizar');
  const permPedido = canUsePedidoAction(hasPermission, 'visualizar');
  const permEstoque = checkModuleViewPermission(hasPermission, ['Estoque']);
  const permProducao = checkModuleViewPermission(hasPermission, ['Producao', 'Produção']);
  const permExpedicao = checkModuleViewPermission(hasPermission, ['Expedicao', 'Expedição']);
  const permFiscal = checkModuleViewPermission(hasPermission, ['Fiscal']);
  const permFinanceiro = checkModuleViewPermission(hasPermission, ['Financeiro']);

  const statusRank = {
    EM_ABERTO: 1,
    RASCUNHO: 1,
    APROVADO: 2,
    EM_PRODUCAO: 3,
    PRONTO_ENTREGA: 4,
    PRONTO_RETIRADA: 4,
    FINALIZADO: 6,
    CANCELADO: -1,
  };
  const rank = isOrcamento ? 0 : (statusRank[status] ?? 1);

  const stageStatus = (stepRank, doneCondition = false, naCondition = false) => {
    if (isCancelado) return stepRank <= 1 ? 'cancelado' : 'pendente';
    if (naCondition) return 'nao_aplicavel';
    if (doneCondition || rank > stepRank) return 'concluido';
    if (rank === stepRank) return 'atual';
    return 'pendente';
  };

  const baseCtx = { document, groupId, empresaId, scopeType };
  const fiscalBlockedByGroup = scopeType === 'grupo';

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
      status: isOrcamento ? 'pendente' : stageStatus(1, rank >= 2),
      allowed: hasContext && permPedido,
      href: buildOfficialStageHref('/Comercial', { ...baseCtx, extra: { aba: 'pedidos' } }),
      hint: isOrcamento
        ? 'Aguarda fechamento/conversão do orçamento'
        : `Etapa atual: ${PEDIDO_STATUS_LABELS[status] || status || 'Em aberto'}`,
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
      status: isOrcamento
        ? (requerProducao ? 'pendente' : 'nao_aplicavel')
        : stageStatus(3, rank >= 4 && requerProducao, !requerProducao),
      allowed: hasContext && permProducao,
      href: buildOfficialStageHref('/Producao', baseCtx),
      hint: requerProducao
        ? 'Itens com corte/dobra ou fabricação (OP oficial)'
        : 'Revenda (sem OP) — segue direto para Expedição/Faturamento',
    },
    {
      key: 'expedicao',
      label: isRetirada ? 'Retirada' : 'Expedição',
      moduleLabel: 'Expedição',
      status: isOrcamento ? 'pendente' : stageStatus(4, rank >= 5),
      allowed: hasContext && permExpedicao,
      href: buildOfficialStageHref('/Expedicao', baseCtx),
      hint: isRetirada ? 'Retirada no balcão/pátio' : 'Romaneio e entrega oficial',
    },
    {
      key: 'faturamento',
      label: 'Faturamento (NF-e)',
      moduleLabel: 'Fiscal',
      status: isOrcamento ? 'pendente' : stageStatus(5, hasNotaFiscal || rank >= 6),
      allowed: hasContext && permFiscal && !fiscalBlockedByGroup,
      href: buildOfficialStageHref('/Fiscal', baseCtx),
      hint: fiscalBlockedByGroup
        ? 'Emissão de NF-e exige escopo de Empresa (bloqueado no Grupo)'
        : hasNotaFiscal
          ? `NF-e vinculada${document?.numero_nfe ? ` #${document.numero_nfe}` : ''}`
          : 'Abrir módulo Fiscal da empresa ativa',
    },
    {
      key: 'financeiro',
      label: 'Títulos / Recebimentos',
      moduleLabel: 'Financeiro',
      status: isOrcamento ? 'pendente' : stageStatus(6, hasTitulos && rank >= 6),
      allowed: hasContext && permFinanceiro,
      href: buildOfficialStageHref('/Financeiro', baseCtx),
      hint: hasTitulos ? 'Títulos e recebimentos vinculados ao pedido' : 'Consultar títulos e recebimentos no Financeiro',
    },
  ];
}

/**
 * Resume etapa atual, pendência (incluindo parametrização) e próxima ação permitida ao perfil.
 * Usado por Comercial, Produção, Expedição e Financeiro para identificar o próximo passo oficial.
 */
export function resolvePedidoFluxoSummary({
  document = null,
  kind = 'pedido',
  groupId = null,
  empresaId = null,
  scopeType = 'empresa',
  hasPermission = null,
} = {}) {
  const stages = buildPedidoFluxoTimeline({
    document,
    kind,
    groupId,
    empresaId,
    scopeType,
    hasPermission,
  });
  const status = String(document?.status || '').toUpperCase();
  const isCancelado = status === 'CANCELADO';
  const requerProducao = Array.isArray(document?.itens)
    ? document.itens.some((it) => Boolean(it?.requer_producao) || /corte|dobra|armado/i.test(String(it?.tipo || '')))
    : status === 'EM_PRODUCAO';
  const fluxoTipo = requerProducao ? 'producao' : 'revenda';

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

  const etapaAtual = stages.find((s) => s.status === 'atual')
    || (isCancelado ? stages.find((s) => s.status === 'cancelado') : null)
    || stages[stages.length - 1]
    || null;

  const nextCandidate = isCancelado
    ? null
    : stages.find((s) => s.status === 'atual')
      || stages.find((s) => s.status === 'pendente')
      || null;

  let estadoOperacional = 'em_andamento';
  if (isCancelado) {
    estadoOperacional = 'cancelado';
  } else if (pendenciasParametrizacao.length > 0) {
    estadoOperacional = 'pendencia_parametrizacao';
  } else if (!nextCandidate && stages.every((s) => s.status === 'concluido' || s.status === 'nao_aplicavel')) {
    estadoOperacional = 'concluido';
  } else if (nextCandidate && !nextCandidate.allowed) {
    estadoOperacional = 'acesso_negado';
  }

  // Parametrização pendente: próxima ação oficial é revisar Pedido/Orçamento
  // (não "Abrir Produção" bloqueado / etapa atual). Etapa atual na timeline permanece.
  // mode=revisar_documento: UI abre o detalhe/edição existente (Comercial.jsx não consome deep-link).
  let actionStage = nextCandidate;
  let actionLabelPrefix = 'Abrir';
  let actionMode = 'navegar_etapa';
  if (pendenciasParametrizacao.length > 0 && !isCancelado) {
    const docStage = stages.find((s) => s.key === (kind === 'orcamento' ? 'orcamento' : 'pedido')) || null;
    if (docStage) {
      actionStage = docStage;
      actionLabelPrefix = 'Revisar';
      actionMode = 'revisar_documento';
    }
  }

  const proximaAcao = actionStage
    ? {
      stageKey: actionStage.key,
      label: `${actionLabelPrefix} ${actionStage.label}`,
      moduleLabel: actionStage.moduleLabel,
      href: actionStage.href,
      mode: actionMode,
      allowed: actionStage.allowed,
      blockedReason: actionStage.allowed
        ? null
        : (actionStage.key === 'faturamento' && scopeType === 'grupo'
          ? 'Selecione a Empresa responsável para faturar (NF-e bloqueada no Grupo).'
          : `Sem permissão para acessar ${actionStage.moduleLabel}.`),
    }
    : null;

  return {
    stages,
    fluxoTipo,
    etapaAtual,
    estadoOperacional,
    pendencia: pendenciasParametrizacao.length > 0 ? pendenciasParametrizacao.join(' · ') : null,
    proximaAcao,
  };
}

/**
 * Monta lista prática de pendências operacionais para o documento/contexto na Central 360.
 */
export function buildCentralPendencias({
  selectedDocument = null,
  kind = 'pedido',
  hasPermission = null,
} = {}) {
  const items = [];
  if (selectedDocument && selectedDocument.id) {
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
        severity: 'warning',
        label: 'Condição de pagamento pendente no documento selecionado',
        motivo: 'Condição de pagamento não informada no documento selecionado',
        etapa: etapaDoc,
        responsavel: responsavelDoc,
        actionLabel: kind === 'orcamento' ? 'Revisar orçamento' : 'Revisar pedido',
        targetSituacao: null,
      });
    }
    if (
      String(selectedDocument.tipo_operacao || '').toUpperCase() === 'ENTREGA'
      && !selectedDocument.cliente_local_id
      && kind === 'pedido'
    ) {
      items.push({
        id: 'local_entrega',
        severity: 'warning',
        label: 'Local operacional de ENTREGA ainda não vinculado',
        motivo: 'Pedido de ENTREGA sem local operacional vinculado',
        etapa: etapaDoc,
        responsavel: responsavelDoc,
        actionLabel: 'Editar pedido',
        targetSituacao: null,
      });
    }
    // Sem inventar "próxima etapa" da máquina de status enquanto parametrização
    // bloqueia o avanço oficial (alinha com resolvePedidoFluxoSummary).
    const temPendenciaParam = items.some((p) => p.id === 'condicao_pagamento' || p.id === 'local_entrega');
    if (kind === 'pedido' && !temPendenciaParam) {
      const next = nextPedidoStatus(selectedDocument);
      if (next && canUsePedidoAction(hasPermission, 'alterar-status')) {
        items.push({
          id: 'proximo_passo',
          severity: 'info',
          label: `Próxima etapa disponível: ${PEDIDO_STATUS_LABELS[next] || next}`,
          motivo: `Avançar pedido da etapa ${etapaDoc} para ${PEDIDO_STATUS_LABELS[next] || next}`,
          etapa: etapaDoc,
          responsavel: responsavelDoc,
          actionLabel: 'Abrir detalhe',
          targetSituacao: null,
        });
      }
    }
  }
  if (canUseOrcamentoAction(hasPermission, 'visualizar')) {
    items.push({
      id: 'fila_vencidos',
      severity: 'neutral',
      label: 'Conferir orçamentos vencidos',
      motivo: 'Orçamentos com validade vencida na fila comercial',
      etapa: 'Orçamento',
      responsavel: null,
      actionLabel: 'Ver Vencidos',
      targetSituacao: 'VENCIDOS',
    });
  }
  if (canUsePedidoAction(hasPermission, 'visualizar')) {
    items.push({
      id: 'fila_producao',
      severity: 'neutral',
      label: 'Acompanhar fila em produção',
      motivo: 'Pedidos aguardando conclusão ou apontamento em Produção',
      etapa: 'Produção',
      responsavel: null,
      actionLabel: 'Ver Produção',
      targetSituacao: 'PRODUCAO',
    });
    items.push({
      id: 'fila_entrega',
      severity: 'neutral',
      label: 'Pedidos prontos para entrega',
      motivo: 'Pedidos aguardando separação, conferência ou saída na Expedição',
      etapa: 'Expedição',
      responsavel: null,
      actionLabel: 'Ver Entrega',
      targetSituacao: 'ENTREGA',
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
