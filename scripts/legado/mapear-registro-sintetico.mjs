#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
export { preverCondicoesClienteLegado } from './cliente-condicao-previa.mjs';
export { mapLegadoClienteMasterFields } from './cliente-master-field-mapping.mjs';
import { resolveProdutoTipoImportacao } from '../../src/components/cadastros/produto/produtoTipoPolicy.js';
/**
 * Mapeia um registro sintético legado → campos canônicos de migração.
 * Não lê HD real. Não grava staging. Reutiliza migracaoErpPolicy (Regra-Mãe).
 */
import {
  buildReconciliacaoMigracao,
  MIGRACAO_DESTINO_STAGING,
  MIGRACAO_STATUS_PENDING_MANUAL_RECONCILIATION,
  stampMigracaoRecord,
  stripSegredosMigracao,
} from '../../src/components/lib/migracaoErpPolicy.js';

/** Aliases comuns de planilhas/ERP antigo → campo canônico (hipótese até inventário). */
export const LEGADO_FIELD_ALIASES = Object.freeze({
  cliente: {
    codigo: ['codigo', 'cod_cliente', 'codigo_cliente', 'codigocliente', 'id_cliente', 'codigo_legado'],
    nome: ['nome', 'razao_social', 'razaosocial', 'nome_cliente', 'descricao'],
    nome_fantasia: ['nome_fantasia', 'nomefantasia', 'nomeguerra'],
    documento: ['documento', 'cpf_cnpj', 'cnpj', 'cpf', 'cgc'],
  },
  fornecedor: {
    codigo: ['codigo', 'cod_fornecedor', 'codigo_fornecedor', 'codigofornec', 'id_fornecedor', 'codigo_legado'],
    nome: ['nome', 'razao_social', 'razaosocial', 'nome_fornecedor', 'descricao'],
    nome_fantasia: ['nome_fantasia', 'nomefantasia'],
    documento: ['documento', 'cpf_cnpj', 'cnpj', 'cpf', 'cgc', 'cgcfornec'],
  },
  produto: {
    codigo: ['codigo', 'cod_produto', 'codigomaterial', 'sku', 'codigo_legado'],
    descricao: ['descricao', 'nome', 'produto'],
    classe: ['classe', 'classe_produto', 'codigoclasse', 'tipo_produto'],
    unidade: ['unidade', 'unidade_medida', 'um'],
  },
  empresa: {
    codigo: ['codigo', 'cod_empresa', 'codigo_empresa', 'codigoempresa', 'codigo_legado'],
    nome: ['nome', 'razao_social', 'nome_empresa', 'descricao'],
    documento: ['documento', 'cnpj', 'cgc', 'cpf_cnpj'],
  },
  obra: {
    codigo: ['codigo', 'cod_obra', 'codigo_obra', 'obra_id', 'codigo_legado'],
    nome: ['nome', 'nome_obra', 'descricao', 'titulo'],
  },
  pedido: {
    codigo: ['codigo_legado', 'id_antigo'],
    nome: [],
    numero: ['numero_pedido', 'pedido_numero'],
    nota: ['numero_nf', 'numero_nota'],
  },
  condicao_pagamento: {
    codigo: ['codigo', 'cod_condicao', 'codigo_condicao', 'condicao_id', 'codigo_legado'],
    nome: ['nome', 'descricao', 'condicao', 'titulo'],
  },
});

export const LEGADO_MESTRES_COMPARTILHADOS = Object.freeze(['cliente', 'fornecedor', 'produto']);

/** Códigos empresariais legados válidos conhecidos (Gate 18); `0` = quarentena. */
export const LEGADO_EMPRESA_CODIGOS_VALIDOS = Object.freeze(['1', '2', '3', '4', '5']);

/**
 * Rótulos públicos já documentados no STATUS (Gate 18) — sem CNPJ/PII.
 * Uso: staging sintético / conciliação; não autoriza importação.
 */
export const LEGADO_EMPRESA_CODIGO_MAP = Object.freeze({
  1: { label: 'CPA_Central_Paulista', ativo: true },
  2: { label: '3Z_Armacao', ativo: true },
  3: { label: 'Grupo_CPA', ativo: true },
  4: { label: 'Belgo_Cercas', ativo: false },
  5: { label: 'Zuccaro_Comercio_Ferragens', ativo: true },
});

/**
 * @param {unknown} codigo
 * @returns {{ codigo: string, label?: string, ativo?: boolean, conhecido: boolean } | { codigo: string, conhecido: false, quarentena: true }}
 */
const EMP03_CODIGOS = Object.freeze({
  0: { label: 'Grupo_CPA_historico', ativo: true },
  1: LEGADO_EMPRESA_CODIGO_MAP[1],
  2: LEGADO_EMPRESA_CODIGO_MAP[2],
  3: { label: 'EMP03_codigo_3_excluido', ativo: false },
});

export const resolverEmpresaLegadoCodigo = (codigo, origemEmpresa) => {
  const c = String(codigo ?? '').trim();
  if (!c) return { codigo: '', conhecido: false };
  if (origemEmpresa === 'EMP03') {
    const hit = Object.hasOwn(EMP03_CODIGOS, c) ? EMP03_CODIGOS[c] : null;
    return hit ? { codigo: c, ...hit, conhecido: true } : { codigo: c, conhecido: false };
  }
  if (c === '0') return { codigo: '0', conhecido: false, quarentena: true };
  if (!Object.hasOwn(LEGADO_EMPRESA_CODIGO_MAP, c)) return { codigo: c, conhecido: false };
  const hit = LEGADO_EMPRESA_CODIGO_MAP[c];
  return { codigo: c, label: hit.label, ativo: hit.ativo, conhecido: true };
};
const first = (...vals) => {
  for (const v of vals) {
    const t = String(v ?? '').trim();
    if (t) return t;
  }
  return '';
};

const pickAlias = (row, aliases = []) => {
  const lower = Object.fromEntries(
    Object.entries(row || {}).map(([k, v]) => [String(k).toLowerCase(), v]),
  );
  for (const key of aliases) {
    if (lower[key] != null && String(lower[key]).trim() !== '') {
      return lower[key];
    }
  }
  return '';
};

/**
 * Chave idempotente canônica (Gate 18 / rascunho legado):
 * group_id|empresa_id|origem|entidade|codigo_legado
 * @param {Record<string, unknown>} record
 * @param {{ entidade?: string }} opts
 */
export const buildChaveIdempotenteMigracaoLegado = (record = {}, opts = {}) => {
  const groupId = first(record.group_id, record.grupo_id);
  const empresaId = first(record.empresa_id);
  const origem = first(record.origem_migracao, record.origem, 'erp_antigo') || 'erp_antigo';
  const entidade = first(opts.entidade, record.entidade_migracao, 'registro') || 'registro';
  const legado = first(record.codigo_legado, record.id_antigo);
  if (!groupId || !legado) {
    throw new Error('Chave idempotente exige group_id e codigo_legado.');
  }
  return [groupId, empresaId || 'grupo', origem, entidade, legado].join('|');
};

/**
 * Avalia quarentena sem importar (código empresa 0, entidade sem nome, etc.).
 * @param {Record<string, unknown>} row
 * @param {{ entidade?: string }} opts
 * @returns {{ quarentena: boolean, motivos: string[] }}
 */
export const avaliarQuarentenaLegado = (row = {}, opts = {}) => {
  const motivos = [];
  const entidade = opts.entidade || 'cliente';
  const codigoEmpresa = first(
    row.codigo_empresa,
    row.codigoempresa,
    row.cod_empresa,
    row.empresa_codigo,
  );
  if (!codigoEmpresa && opts.origemEmpresa === 'EMP03' && entidade === 'pedido') {
    motivos.push('codigo_empresa_legado_ausente');
  }
  if (codigoEmpresa) {
    const empresa = resolverEmpresaLegadoCodigo(codigoEmpresa, opts.origemEmpresa);
    if (opts.origemEmpresa === 'EMP03' && codigoEmpresa === '0') {
      const cpa = first(opts.crosswalkEmpresas?.['1']);
      const destino = first(opts.empresaId, row.empresa_id);
      if (!cpa || first(opts.crosswalkEmpresas?.['0']) !== cpa) {
        motivos.push('vinculo_grupo_cpa_historico_nao_comprovado');
      } else if (!LEGADO_MESTRES_COMPARTILHADOS.includes(entidade) && destino && destino !== cpa) {
        motivos.push('destino_incompativel_com_vinculo_grupo_cpa_historico');
      }
    }
    if (opts.origemEmpresa === 'EMP03' && entidade === 'pedido' && ['1', '2'].includes(codigoEmpresa)) {
      const esperado = first(opts.crosswalkEmpresas?.[codigoEmpresa]);
      const destino = first(opts.empresaId, row.empresa_id);
      if (!esperado) motivos.push('vinculo_pedido_emp03_nao_comprovado');
      else if (destino && destino !== esperado) motivos.push('destino_incompativel_com_vinculo_pedido_emp03');
    }
    if (empresa.quarentena) motivos.push('codigo_empresa_legado_0');
    else if (!empresa.conhecido) motivos.push('codigo_empresa_legado_desconhecido');
    else if (!empresa.ativo) motivos.push('codigo_empresa_legado_inativa');
  }
  if (entidade === 'empresa') {
    const aliases = LEGADO_FIELD_ALIASES.empresa;
    const doc = pickAlias(row, aliases.documento);
    if (!doc) motivos.push('empresa_sem_documento');
  }
  return { quarentena: motivos.length > 0, motivos };
};

/**
 * @param {Record<string, unknown>} row
 * @param {{ entidade?: keyof typeof LEGADO_FIELD_ALIASES, groupId?: string, empresaId?: string, arquivoNome?: string }} opts
 */
export const mapLegadoRowToCanonicalStub = (row = {}, opts = {}) => {
  if (opts.groupId && [row.group_id, row.grupo_id].some((id) => first(id) && first(id) !== first(opts.groupId))) {
    throw new Error('LEGACY_GROUP_MISMATCH');
  }
  const entidade = opts.entidade || 'cliente';
  if (!LEGADO_MESTRES_COMPARTILHADOS.includes(entidade) && opts.empresaId
    && first(row.empresa_id) && first(row.empresa_id) !== first(opts.empresaId)) {
    throw new Error('LEGACY_COMPANY_MISMATCH');
  }
  const aliases = LEGADO_FIELD_ALIASES[entidade];
  if (!aliases) {
    throw new Error(`Entidade de mapeamento nao suportada: ${entidade}`);
  }

  const codigo = pickAlias(row, aliases.codigo);
  const nomeOuDesc = entidade === 'produto'
    ? pickAlias(row, aliases.descricao)
    : pickAlias(row, aliases.nome);
  const documento = (entidade === 'cliente' || entidade === 'fornecedor' || entidade === 'empresa')
    ? pickAlias(row, aliases.documento)
    : '';
  const nomeFantasia = aliases.nome_fantasia ? pickAlias(row, aliases.nome_fantasia) : '';

  if (!codigo && !nomeOuDesc) {
    throw new Error('Registro sintetico sem codigo nem nome/descricao mapeavel.');
  }

  const q = avaliarQuarentenaLegado(row, { ...opts, entidade });
  const codigoEmpresaLegado = first(
    row.codigo_empresa,
    row.codigoempresa,
    row.cod_empresa,
    row.empresa_codigo,
  );
  const empresaLegado = codigoEmpresaLegado
    ? resolverEmpresaLegadoCodigo(codigoEmpresaLegado, opts.origemEmpresa)
    : null;
  const compartilhado = LEGADO_MESTRES_COMPARTILHADOS.includes(entidade);
  const classeLegado = entidade === 'produto' ? String(pickAlias(row, aliases.classe)).trim() : '';
  const unidadeLegado = entidade === 'produto' ? String(pickAlias(row, aliases.unidade)).trim() : '';
  const chaveClasseUnidade = `${classeLegado}|${unidadeLegado}`;
  const classificacao = entidade === 'produto'
    ? opts.produtoClassUnitMap?.[chaveClasseUnidade]
    : null;
  const tipoExplicito = first(classificacao?.tipo_item, classificacao?.tipo_produto);
  const tipoResolvido = tipoExplicito ? resolveProdutoTipoImportacao(tipoExplicito) : null;
  const classificacaoValida = Boolean(tipoResolvido && !tipoResolvido.requiresReview && !tipoResolvido.usedDefault
    && typeof classificacao.unidade_medida_id === 'string' && first(classificacao.unidade_medida_id));
  const motivos = [...q.motivos];
  let pedido;
  if (entidade === 'pedido') {
    const numero = first(pickAlias(row, aliases.numero));
    const nota = first(pickAlias(row, aliases.nota));
    const semNfEmitida = nota === '999.999' || nota === '999999';
    if (!/^\d{1,6}$/.test(numero)) motivos.push('pedido_numero_invalido');
    if (nota && !semNfEmitida && !/^\d{1,6}$/.test(nota)) motivos.push('nota_numero_invalido');
    if (!first(opts.empresaId, row.empresa_id)) motivos.push('pedido_estabelecimento_ausente');
    pedido = {
      numero_pedido: /^\d{1,6}$/.test(numero) ? numero.padStart(6, '0') : null,
      numero_nf: !semNfEmitida && /^\d{1,6}$/.test(nota) ? nota.padStart(6, '0') : null,
      sem_nf_emitida: semNfEmitida,
      numero_nf_origem: nota || null,
      numero_pedido_origem: numero || null,
    };
  }
  if (entidade === 'produto' && (!classeLegado || !unidadeLegado || !classificacaoValida)) {
    motivos.push('produto_classe_unidade_sem_mapeamento');
  }

  const base = stripSegredosMigracao({
    group_id: first(opts.groupId, row.group_id, row.grupo_id),
    // Cadastros mestres pertencem ao Grupo. A empresa legada e somente procedencia.
    empresa_id: compartilhado ? undefined : first(opts.empresaId, row.empresa_id),
    scopeType: compartilhado ? 'group' : 'empresa',
    codigo_legado: codigo,
    id_antigo: codigo,
    ...(empresaLegado
      ? {
        codigo_empresa_legado: empresaLegado.codigo,
        empresa_legado_label: empresaLegado.label,
        empresa_legado_conhecida: empresaLegado.conhecido === true,
      }
      : {}),
    ...(entidade === 'produto'
      ? {
        descricao: nomeOuDesc,
        classe_legado: classeLegado || undefined,
        unidade_legado: unidadeLegado || undefined,
        ...(classificacaoValida
          ? { tipo_item: tipoResolvido.value, unidade_medida_id: classificacao.unidade_medida_id }
          : {}),
      }
      : { nome: nomeOuDesc, ...(nomeFantasia ? { nome_fantasia: nomeFantasia } : {}),
        ...(documento ? { documento } : {}) }),
    ...pedido,
    origem: 'erp_antigo',
    ...(motivos.length
      ? {
        status_migracao: MIGRACAO_STATUS_PENDING_MANUAL_RECONCILIATION,
        requer_conciliacao_manual: true,
        quarentena_motivos: motivos,
      }
      : {}),
  });

  const stamped = stampMigracaoRecord(base, {
    arquivoNome: opts.arquivoNome || 'sintetico.csv',
    entidade,
    confirmado: false,
    destino: MIGRACAO_DESTINO_STAGING,
  });

  const fingerprint = createHash('sha256').update(JSON.stringify([
    entidade, first(stamped.group_id), first(stamped.empresa_id),
    first(stamped.codigo_legado), first(stamped.nome).toLowerCase(),
    first(stamped.descricao).toLowerCase(), first(stamped.documento), first(stamped.nome_fantasia).toLowerCase(),
    first(stamped.classe_legado).toLowerCase(), first(stamped.unidade_legado).toLowerCase(),
    first(stamped.tipo_item), first(stamped.unidade_medida_id),
    ...(pedido ? [pedido.numero_pedido_origem, pedido.numero_nf_origem] : []),
  ])).digest('hex');

  return {
    ...stamped,
    entidade_migracao: entidade,
    fingerprint_migracao: fingerprint,
    origens_empresa_legado: empresaLegado?.codigo ? [empresaLegado.codigo] : [],
    quarentena: motivos.length > 0,
    quarentena_motivos: motivos,
    chave_idempotente_migracao: buildChaveIdempotenteMigracaoLegado(stamped, { entidade }),
  };
};

/**
 * Mapeia lote sintético: carimba staging, detecta duplicata e monta reconciliação.
 * Não grava. Não lê HD.
 * @param {Array<Record<string, unknown>>} rows
 * @param {{ entidade?: keyof typeof LEGADO_FIELD_ALIASES, groupId?: string, empresaId?: string, arquivoNome?: string }} opts
 */
export const mapLegadoLoteSintetico = (rows = [], opts = {}) => {
  const list = Array.isArray(rows) ? rows : [];
  if (list.length === 0) {
    throw new Error('Lote sintetico vazio.');
  }

  const mapped = [];
  const reusos = [];
  const conflitos = [];
  const erros = [];
  const quarentenas = [];

  for (let i = 0; i < list.length; i += 1) {
    try {
      const out = mapLegadoRowToCanonicalStub(list[i], opts);
      const dup = !out.quarentena && mapped.find((item) => !item.quarentena
        && item.chave_idempotente_migracao === out.chave_idempotente_migracao);
      if (dup) {
        const same = dup.fingerprint_migracao === out.fingerprint_migracao;
        if (!same) {
          conflitos.push({ indice: i, codigo_legado: out.codigo_legado,
            chave_idempotente_migracao: out.chave_idempotente_migracao,
            motivo: 'mestre_compartilhado_divergente' });
          continue;
        }
        reusos.push({
          indice: i,
          codigo_legado: out.codigo_legado,
          chave_idempotente_migracao: out.chave_idempotente_migracao,
          reuso_de: dup.chave_idempotente_migracao,
        });
        if (out.codigo_empresa_legado && !dup.origens_empresa_legado.includes(out.codigo_empresa_legado)) {
          dup.origens_empresa_legado.push(out.codigo_empresa_legado);
          dup.origens_empresa_legado.sort();
        }
        continue;
      }
      if (out.quarentena) {
        quarentenas.push({
          indice: i,
          codigo_legado: out.codigo_legado,
          motivos: out.quarentena_motivos,
          chave_idempotente_migracao: out.chave_idempotente_migracao,
        });
      }
      mapped.push(out);
    } catch (err) {
      erros.push({ indice: i, erro: String(err?.message || err) });
    }
  }

  const reconciliacao = buildReconciliacaoMigracao({
    origem: list,
    gravados: mapped,
    reusos,
    campoValor: 'valor',
  });

  return {
    entidade: opts.entidade || 'cliente',
    destino_migracao: MIGRACAO_DESTINO_STAGING,
    importacao_erp: true,
    gravados: mapped,
    reusos,
    conflitos,
    erros,
    quarentenas,
    reconciliacao,
    chaves: mapped.map((r) => r.chave_idempotente_migracao),
  };
};

/** Inventory for the explicit class/unit crosswalk. Never infers a unit or enables company use.
 * Only aggregated class/unit counts leave this function; source rows/IDs remain private.
 * Existing mapper remains the sole transformation implementation.
 */
export const catalogarProdutoClasseUnidadeLegado = (rows = [], opts = {}) => {
  if (!Array.isArray(rows)) throw new Error('LEGACY_ROWS_REQUIRED');
  const catalogo = new Map();
  for (const row of rows) {
    const mapped = mapLegadoRowToCanonicalStub(row, { ...opts, entidade: 'produto' });
    const classe = mapped.classe_legado || '';
    const unidade = mapped.unidade_legado || '';
    // JSON tuple prevents collisions when original codes contain delimiters.
    const chave = JSON.stringify([classe, unidade]);
    let entry = catalogo.get(chave);
    if (!entry) {
      const reasons = new Set();
      if (!classe || !unidade) reasons.add('classe_unidade_ausente');
      if (classe.includes('|') || unidade.includes('|')) reasons.add('chave_mapeamento_ambigua');
      if (!mapped.tipo_item || !mapped.unidade_medida_id) reasons.add('mapeamento_explicito_ausente');
      const target = opts.unidadesCanonicas?.find((u) => u.id === mapped.unidade_medida_id);
      if (!target) reasons.add('unidade_destino_nao_comprovada');
      else {
        if (target.ativo !== true) reasons.add('unidade_destino_inativa');
        if (!opts.groupId || target.group_id !== opts.groupId) reasons.add('unidade_destino_outro_grupo');
      }
      entry = { classe_legado: classe, unidade_legado: unidade, quantidade: 0,
        motivos: [...reasons].sort(), mapeamento_comprovado: reasons.size === 0 };
      catalogo.set(chave, entry);
    }
    entry.quantidade += 1;
  }
  const grupos = [...catalogo.values()].sort((a, b) =>
    a.classe_legado.localeCompare(b.classe_legado) || a.unidade_legado.localeCompare(b.unidade_legado));
  return { quantidade_origem: rows.length, quantidade_catalogada: grupos.reduce((n, g) => n + g.quantidade, 0),
    quantidade_sem_mapa: grupos.filter((g) => !g.mapeamento_comprovado).reduce((n, g) => n + g.quantidade, 0),
    grupos, importado_operacional: false };
};
/** Pure proposal only. The private collector owns document/crosswalk/full-row SHA/cohort proof.
 * nativeKey is the original string or safe integer CODIGOCLIENTE (never a normalized alias).
 * validateContact must delegate to the canonical clienteContatoSchema.safeParse.
 */
export const mapLegadoClienteContatos = (verifiedRecord, { batchUUID, validateContact } = {}) => {
  if (typeof validateContact !== 'function') throw new Error('CONTACT_VALIDATOR_REQUIRED');
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuid.test(batchUUID || '')) throw new Error('CONTACT_BATCH_UUID_REQUIRED');
  const { nativeParent, contacts34, sourceSystem, nativeKey, canonical } = verifiedRecord || {};
  const scalar = v => (typeof v === 'string' && v.length > 0) || (typeof v === 'number' && Number.isSafeInteger(v));
  const typed = v => [typeof v, v];
  if (!nativeParent || !Array.isArray(contacts34) || !scalar(nativeKey)
    || typeof nativeParent.CODIGOCLIENTE !== typeof nativeKey || nativeParent.CODIGOCLIENTE !== nativeKey
    || !canonical || !uuid.test(canonical.id || '') || !uuid.test(canonical.group_id || '')
    || canonical.empresa_id !== null || typeof sourceSystem !== 'string' || !sourceSystem
    || canonical.source_system !== sourceSystem || canonical.codigo_legado !== String(nativeKey)) {
    throw new Error('CONTACT_NATIVE_CANONICAL_BINDING_REQUIRED');
  }
  if (!Object.hasOwn(canonical, 'contatos') || (canonical.contatos !== null && !Array.isArray(canonical.contatos))) {
    throw new Error('CONTACT_COMPLETE_BASELINE_REQUIRED');
  }
  const valid = value => validateContact(structuredClone(value))?.success === true;
  const existing = structuredClone(canonical.contatos || []);
  if (existing.some(c => !valid(c)) || existing.filter(c => c.principal === true).length > 1
    || new Set(existing.filter(c => c.id).map(c => c.id)).size !== existing.filter(c => c.id).length) {
    throw new Error('CONTACT_CANONICAL_BASELINE_INVALID');
  }
  const quarentena = [], reasons = new Set(), seen = new Set(), proposed = new Map(), provenance = [];
  const quarantine = (table, pk, field, reason) => {
    if (!quarentena.some(q => q.table === table && JSON.stringify(q.pk) === JSON.stringify(pk) && q.field === field && q.reason === reason)) {
      quarentena.push({ table, pk: structuredClone(pk), field, reason });
    }
  };
  const add = (row, table, pk, field, tipo, metadata = false) => {
    const value = row[field];
    if (value === undefined || value === null || value === '') return;
    const nativeIdentity = JSON.stringify(pk.map(typed));
    const id = createHash('sha256').update(JSON.stringify([sourceSystem, table, pk.map(typed), field])).digest('hex');
    const prior = existing.find(c => c.id === id);
    if (prior && (prior.source_system !== sourceSystem || prior.legacy_id !== nativeIdentity
      || prior.codigo_legado !== String(nativeKey) || prior.tipo !== tipo)) {
      reasons.add('CONTACT_IDENTITY_CONFLICT'); return;
    }
    // No defaults for preference/status/type, and no merging by equal phone/email value.
    const candidate = { ...(prior || {}), id, tipo, valor: value, legacy_id: nativeIdentity,
      codigo_legado: String(nativeKey), source_system: sourceSystem,
      ...(!prior ? { migration_batch: batchUUID } : {}) };
    if (typeof value !== 'string' || !value.trim() || !valid(candidate)) {
      quarantine(table, pk, field, 'CONTACT_CHANNEL_INVALID'); return;
    }
    if (metadata) for (const [nativeField, target] of [['NOMECONTATO', 'nome'], ['CARGOSETOR', 'cargo']]) {
      if (row[nativeField] === undefined || row[nativeField] === null || row[nativeField] === '') continue;
      const enriched = { ...candidate, [target]: row[nativeField] };
      if (valid(enriched)) candidate[target] = row[nativeField];
      else quarantine(table, pk, nativeField, 'CONTACT_METADATA_INVALID');
    }
    if (prior && !isDeepStrictEqual(candidate, prior)) quarantine(table, pk, field, 'CONTACT_EXISTING_CHANNEL_CONFLICT');
    proposed.set(id, prior || candidate);
    provenance.push({ id, table, pk: structuredClone(pk), field });
  };
  for (const row of contacts34) {
    if (!row || typeof row.CODIGOCLIENTE !== typeof nativeKey || row.CODIGOCLIENTE !== nativeKey || !scalar(row.SEQUENCIA)) {
      reasons.add('CONTACT_NATIVE_PK_MISMATCH'); continue;
    }
    const pk = [row.CODIGOCLIENTE, row.SEQUENCIA], identity = JSON.stringify(pk.map(typed));
    if (seen.has(identity)) { reasons.add('CONTACT_NATIVE_PK_DUPLICATE'); continue; }
    seen.add(identity);
    const before = proposed.size;
    add(row, 'ClientesTelefones', pk, 'TELEFCLIENTE', 'Telefone', true);
    add(row, 'ClientesTelefones', pk, 'EMAIL', 'E-mail', true);
    if (proposed.size === before) for (const field of ['NOMECONTATO', 'CARGOSETOR']) {
      if (row[field] !== undefined && row[field] !== null && row[field] !== '') quarantine('ClientesTelefones', pk, field, 'CONTACT_WITHOUT_VALID_CHANNEL');
    }
  }
  add(nativeParent, 'Clientes', [nativeKey], 'EMAIL', 'E-mail');
  const additions = [...proposed.values()].filter(c => !existing.some(e => e.id === c.id))
    .sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const contatos = existing.map(c => proposed.get(c.id) || c).concat(additions);
  if (contatos.length > 200) reasons.add('CONTACT_LIMIT_EXCEEDED');
  if (!proposed.size) reasons.add('CONTACT_NO_VALID_SOURCE_CHANNEL');
  const pending = reasons.size > 0;
  return { status: pending ? 'pending' : quarentena.length ? 'partial' : 'ready',
    ...(pending ? {} : { contatos }), proposedCount: contatos.length,
    reasons: [...reasons].sort(), quarentena, provenance, operationalImport: false };
};

if (process.argv[1] && process.argv[1].includes('mapear-registro-sintetico')) {
  const sampleRows = [
    {
      cod_cliente: 'C-100',
      razao_social: 'Cliente Sintetico LTDA',
      cnpj: '00000000000191',
      senha: 'NAO_DEVE_SAIR',
      group_id: 'g-sint',
      empresa_id: 'e-sint',
      codigo_empresa: '1',
    },
    {
      cod_cliente: 'C-100',
      razao_social: 'Cliente Sintetico LTDA (dup)',
      group_id: 'g-sint',
      empresa_id: 'e-sint',
      codigo_empresa: '1',
    },
    {
      cod_cliente: 'C-0',
      nome: 'Quarentena',
      group_id: 'g-sint',
      empresa_id: 'e-sint',
      codigo_empresa: '0',
    },
  ];
  const lote = mapLegadoLoteSintetico(sampleRows, {
    entidade: 'cliente',
    arquivoNome: 'clientes_sintetico.csv',
  });
  if (lote.gravados.some((r) => r.senha)) {
    console.error('BLOCKED: segredo vazou no mapeamento');
    process.exit(1);
  }
  console.log(JSON.stringify({
    gravados: lote.gravados.length,
    reusos: lote.reusos.length,
    quarentenas: lote.quarentenas.length,
    divergencia: lote.reconciliacao.divergencia_quantidade,
    chave: lote.chaves[0],
    destino_migracao: lote.destino_migracao,
  }));
}
