export const normalizeIdentifier = (value) => {
  if (value === undefined || value === null) return null;
  const normalized = String(value).trim();
  return normalized || null;
};

const firstValue = (...values) => values.map(normalizeIdentifier).find(Boolean) || null;

export const normalizeScopeType = (value) => {
  const normalized = String(value || '').trim().toLowerCase();
  if (['grupo', 'group'].includes(normalized)) return 'grupo';
  if (['empresa', 'company'].includes(normalized)) return 'empresa';
  return null;
};

export const normalizeMultiempresaContext = (input = {}) => {
  const groupId = firstValue(input.groupId, input.group_id, input.grupoId, input.grupo_id) || null;
  const rawEmpresaId = firstValue(input.empresaId, input.empresa_id, input.companyId, input.company_id) || null;
  const inferredScope = rawEmpresaId ? 'empresa' : (groupId ? 'grupo' : null);
  const scopeType = normalizeScopeType(firstValue(input.scopeType, input.scope_type, input.contexto)) || inferredScope;

  return {
    groupId,
    empresaId: scopeType === 'grupo' ? null : rawEmpresaId,
    scopeType,
  };
};

export const validateMultiempresaContext = (input = {}) => {
  const context = normalizeMultiempresaContext(input);
  let error = null;

  if (!context.scopeType) error = 'Tipo de contexto multiempresa obrigatório';
  else if (!context.groupId) error = 'Grupo obrigatório no contexto multiempresa';
  else if (context.scopeType === 'empresa' && !context.empresaId) error = 'Empresa obrigatória no contexto de empresa';

  return { ...context, valid: !error, error };
};

export const toEntityScope = (input = {}) => {
  const context = validateMultiempresaContext(input);
  if (!context.valid) return {};
  return {
    group_id: context.groupId,
    ...(context.scopeType === 'empresa' ? { empresa_id: context.empresaId } : {}),
  };
};

export const toGuardScope = (input = {}) => {
  const context = validateMultiempresaContext(input);
  return {
    group_id: context.groupId,
    empresa_id: context.empresaId,
    scope_type: context.scopeType,
    __blocked: !context.valid,
    __error: context.error,
  };
};

export const recordMatchesGroupScope = (record = {}, groupId) => {
  const scopedGroupId = normalizeIdentifier(groupId);
  if (!scopedGroupId || !record) return false;
  const recordGroupId = firstValue(record.group_id, record.grupo_id, record.grupo_empresarial_id);
  return recordGroupId === scopedGroupId;
};

export const empresaPertenceAoGrupo = (empresa, groupId) => recordMatchesGroupScope(empresa, groupId);

/** A linha da listagem pode ser projeção; nunca iniciar edição de Empresa com ela. */
export const loadEmpresaForEdit = async ({ id, groupId, empresaId, fetchById }) => {
  if (!id || !groupId || typeof fetchById !== 'function') {
    throw new Error('Contexto e leitor completo obrigatorios para editar Empresa.');
  }
  const complete = await fetchById(id);
  if (
    !complete
    || String(complete.id) !== String(id)
    || !recordMatchesGroupScope(complete, groupId)
    || (empresaId && String(complete.id) !== String(empresaId))
    || !Object.hasOwn(complete, 'razao_social')
    || !Object.hasOwn(complete, 'cnpj')
  ) {
    throw new Error('Cadastro incompleto ou fora do contexto selecionado.');
  }
  return complete;
};

export const isEditRequestCurrent = ({ request, current, requestedScope, activeScope }) => (
  request === current && requestedScope === activeScope
);

/** Bloqueia save de formulário aberto em tenant anterior, mesmo antes do efeito de fechamento. */
export const assertCadastroFormScopeCurrent = ({ formScope, renderedScope, activeScope }) => {
  if (!formScope || formScope !== renderedScope || formScope !== activeScope) {
    throw new Error('Contexto alterado durante a edição. Reabra o cadastro antes de salvar.');
  }
};

/** Placeholder da grade só atravessa paginação/sort, nunca troca de tenant ou busca. */
export const getScopedCadastroPlaceholder = (previousData, previousKey, currentKey) => {
  if (!Array.isArray(previousKey) || !Array.isArray(currentKey)) return [];
  for (const index of [1, 6, 7, 8]) {
    if (previousKey[index] !== currentKey[index]) return [];
  }
  return Array.isArray(previousData) ? previousData : [];
};

/**
 * Troca de grupo/empresa no VisualizadorUniversal: fecha form, zera seleção em massa
 * e invalida request de edição em voo. Não preserva rascunho cross-tenant.
 */
export const buildCadastroScopeSwitchReset = (prev = {}) => ({
  showForm: false,
  editItem: null,
  isLoadingEdit: false,
  editLoadBlocked: false,
  editError: null,
  isSaving: false,
  selectedIds: new Set(),
  deselectedIds: new Set(),
  crossPageAll: false,
  formKey: (Number(prev.formKey) || 0) + 1,
  bumpEditRequest: true,
});

/**
 * Chave canônica grupo:empresa para queryKey / uniqueKey (Cadastros ↔ Financeiro).
 * Sem grupo e sem empresa → `sem-contexto` (fail-closed).
 * @param {{groupId?: string|number|null, empresaId?: string|number|null}} [options]
 */
export const buildMultiempresaQueryScopeKey = ({ groupId, empresaId } = {}) => {
  const g = normalizeIdentifier(groupId) || '';
  const e = normalizeIdentifier(empresaId) || '';
  if (!g && !e) return 'sem-contexto';
  return `${g}:${e}`;
};

export const userTemAcessoGrupo = (user, grupoId) => {
  const id = normalizeIdentifier(grupoId);
  if (!user || !id) return false;
  if (user.pode_operar_em_grupo === true || user.role === 'admin' || user._app_role === 'admin') {
    if (firstValue(user.grupo_atual_id, user.grupo_padrao_id, user.group_id) === id) return true;
  }
  if (firstValue(user.grupo_atual_id, user.grupo_padrao_id, user.group_id) === id) return true;
  const vinculos = Array.isArray(user.grupos_vinculados) ? user.grupos_vinculados : [];
  return vinculos.some((vinculo) => (
    normalizeIdentifier(vinculo?.grupo_id) === id && vinculo?.ativo !== false
  ));
};

/** Entidades tenant (cadastro do próprio Grupo/Empresa): leitura por group_id, nunca por empresa_id do contexto. */
export const TENANT_MASTER_ENTITIES = Object.freeze(['Empresa', 'GrupoEmpresarial']);

export const isTenantMasterEntity = (entityName) => (
  TENANT_MASTER_ENTITIES.includes(String(entityName || '').trim())
);

export const userTemAcessoEmpresa = (user, empresa) => {
  const groupId = firstValue(user?.grupo_atual_id, user?.grupo_padrao_id, user?.group_id);
  if (!user || !empresaPertenceAoGrupo(empresa, groupId)) return false;
  const empresaId = normalizeIdentifier(empresa?.id);
  if (!empresaId) return false;
  if (user.pode_ver_todas_empresas === true || user.role === 'admin' || user._app_role === 'admin') return true;
  if (firstValue(user.empresa_atual_id, user.empresa_padrao_id) === empresaId) return true;
  const vinculos = Array.isArray(user.empresas_vinculadas) ? user.empresas_vinculadas : [];
  if (!vinculos.length) return false;
  return vinculos.some((vinculo) => {
    const linkedId = (typeof vinculo === 'string' || typeof vinculo === 'number')
      ? normalizeIdentifier(vinculo)
      : normalizeIdentifier(vinculo?.empresa_id);
    if (!linkedId || linkedId !== empresaId) return false;
    if (vinculo && typeof vinculo === 'object' && vinculo.ativo === false) return false;
    return true;
  });
};

/** Contexto HTTP visível, ancorado no perfil revalidado pelo UserProvider. */
export function resolveVerifiedHttpVisualContext(user, session) {
  const contexto = session?.scopeType === 'grupo' ? 'grupo' : 'empresa';
  const empty = { user: null, contexto, grupoAtual: null, empresaAtual: null, empresasDoGrupo: [] };
  if (!session?.token || !user || user.id !== session.actorId ||
      user.grupo_atual_id !== session.groupId || user.contexto_atual !== contexto ||
      (user.empresa_atual_id || null) !== (session.empresaId || null) ||
      !userTemAcessoGrupo(user, session.groupId)) return empty;

  const empresasDoGrupo = (session.empresas || []).filter(empresa =>
    empresa.status === 'Ativa' && empresaPertenceAoGrupo(empresa, session.groupId) &&
    user.empresas_vinculadas?.some(vinculo => vinculo.empresa_id === empresa.id && vinculo.ativo !== false));
  const empresaAtual = contexto === 'empresa'
    ? empresasDoGrupo.find(empresa => empresa.id === session.empresaId) ?? null
    : null;
  if (contexto === 'empresa' ? !empresaAtual : !user.pode_operar_em_grupo || session.empresaId) return empty;

  return {
    user, contexto, empresaAtual, empresasDoGrupo,
    grupoAtual: { id: session.groupId, nome_do_grupo: user.group_name, status: 'Ativo' },
  };
}

export const OPERACAO_EXIGE_EMPRESA_ENTITIES = new Set([
  'Pedido',
  'PedidoExterno',
  'NotaFiscal',
  'NFe',
  'CTe',
  'ContaReceber',
  'ContaPagar',
  'OrdemCompra',
  'SolicitacaoCompra',
  'OrdemProducao',
  'ApontamentoProducao',
  'Entrega',
  'Romaneio',
  'SeparacaoConferencia',
  'ConversaOmnicanal',
  'MensagemOmnicanal',
  'ChatbotInteracao',
  'ConfiguracaoCanal',
  'Oportunidade',
  'OrcamentoSite',
  'MovimentacaoEstoque',
  'CaixaMovimento',
  'ConciliacaoBancaria',
  'Comissao',
  'Rota',
  'RoteirizacaoInteligente',
]);

export const entityRequiresEmpresaOnWrite = (entityName) => OPERACAO_EXIGE_EMPRESA_ENTITIES.has(entityName);

export const resolveEmpresaIdOnWrite = (record = {}, contextEmpresaId = null) => firstValue(
  record.empresa_id,
  record.empresa_faturamento_id,
  record.empresa_dona_id,
  record.empresa_alocada_id,
  record.empresa_origem_id,
  contextEmpresaId,
);

/**
 * @param {{
 *   groupId?: string|number|null,
 *   empresaId?: string|number|null,
 *   ctxField?: string|null,
 *   shared?: boolean,
 *   rest?: {$or?: unknown, $and?: unknown, [field: string]: unknown},
 *   empresaIdsDoGrupo?: Array<string|number>,
 *   extraGroupOr?: Array<Record<string, unknown>>
 * }} [options]
 */
export const buildMultiempresaReadFilter = ({
  groupId,
  empresaId,
  ctxField = 'empresa_id',
  shared = false,
  rest = {},
  empresaIdsDoGrupo = [],
  extraGroupOr = [],
} = {}) => {
  const scopedGroupId = normalizeIdentifier(groupId);
  const scopedEmpresaId = normalizeIdentifier(empresaId);
  const field = ctxField || 'empresa_id';
  const groupConds = [];
  const empresaConds = [];

  if (scopedGroupId) {
    groupConds.push(
      { group_id: scopedGroupId },
      { grupo_id: scopedGroupId },
      { grupo_empresarial_id: scopedGroupId },
    );
  }

  if (scopedEmpresaId) {
    empresaConds.push({ [field]: scopedEmpresaId });
    if (field !== 'empresa_id') empresaConds.push({ empresa_id: scopedEmpresaId });
    if (shared) {
      empresaConds.push(
        { empresa_dona_id: scopedEmpresaId },
        { empresas_compartilhadas_ids: { $in: [scopedEmpresaId] } },
      );
    }
  } else if (scopedGroupId) {
    const ids = (Array.isArray(empresaIdsDoGrupo) ? empresaIdsDoGrupo : [])
      .map(normalizeIdentifier)
      .filter(Boolean);
    if (ids.length) {
      groupConds.push({ [field]: { $in: ids } });
      if (shared) {
        groupConds.push(
          { empresa_id: { $in: ids } },
          { empresa_dona_id: { $in: ids } },
          { empresas_compartilhadas_ids: { $in: ids } },
        );
      }
    }
    if (Array.isArray(extraGroupOr) && extraGroupOr.length) {
      groupConds.push(...extraGroupOr);
    }
  }

  const mergeScoped = (scopePart) => {
    if (!rest.$or && !rest.$and) {
      return { ...rest, ...scopePart };
    }
    const { $or: callerOr, $and: callerAnd, ...restFields } = rest;
    const parts = [];
    if (scopePart.$and) parts.push(...scopePart.$and);
    else if (scopePart.$or) parts.push({ $or: scopePart.$or });
    else if (scopePart.id) parts.push({ id: scopePart.id });
    if (callerAnd) parts.push(...(Array.isArray(callerAnd) ? callerAnd : [callerAnd]));
    if (callerOr) parts.push({ $or: callerOr });
    return { ...restFields, $and: parts };
  };

  if (scopedEmpresaId && scopedGroupId) {
    return mergeScoped({ $and: [{ $or: groupConds }, { $or: empresaConds }] });
  }
  // Empresa sem grupo: nunca abrir leitura so por empresa_id (vazamento cross-grupo)
  if (scopedEmpresaId) {
    return mergeScoped({ id: '__grupo_obrigatorio_escopo_empresa__' });
  }
  if (scopedGroupId) {
    return mergeScoped({ $or: groupConds });
  }
  // Sem grupo/empresa: fail-closed (nao devolver filtro aberto)
  return mergeScoped({ id: '__escopo_multiempresa_obrigatorio__' });
};

export const recordMatchesEmpresaScope = (record = {}, empresaId) => {
  const scopedEmpresaId = normalizeIdentifier(empresaId);
  if (!scopedEmpresaId || !record) return false;

  const recordEmpresaId = firstValue(
    record.empresa_id,
    record.empresa_dona_id,
    record.empresa_faturamento_id,
    record.empresa_origem_id,
  );

  if (recordEmpresaId) return recordEmpresaId === scopedEmpresaId;

  const empresasCompartilhadas = Array.isArray(record.empresas_compartilhadas_ids)
    ? record.empresas_compartilhadas_ids.map(normalizeIdentifier).filter(Boolean)
    : [];

  return empresasCompartilhadas.includes(scopedEmpresaId);
};
