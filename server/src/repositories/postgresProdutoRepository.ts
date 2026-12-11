import { AppError } from '../api/errors.js';
import type { DbClient, DbQueryExecutor } from '../db/client.js';
import type { ListOptions, Scope } from '../services/tenantCrudService.js';
import { buildProdutoCatalogProjection } from '../services/produtoCatalogProjection.js';
import {
  assertOutboxLeaseToken,
  computeOutboxRetryAt,
  type ProdutoPublicationEvent,
} from '../services/produtoOutboxClaim.js';
import { produtoMidiaCreateSchema } from './produtoTypes.js';
import type {ProdutoEmpresa} from './produtoTypes.js';
import type { Produto, ProdutoCreate, ProdutoEquivalente, ProdutoEquivalenteCreate, ProdutoEquivalenteUpdate, ProdutoMidia, ProdutoMidiaCreate, ProdutoMidiaScanEvidence, ProdutoMidiaUploadAttempt, ProdutoUpdate, ProdutoVariante, ProdutoVarianteCreate, ProdutoVarianteUpdate } from './produtoTypes.js';
import type { ProdutoCanal, ProdutoCanalCreate, ProdutoCanalUpdate } from './produtoTypes.js';
import type { ProdutoListFilter, ProdutoReadOptions, ProdutoRepository } from './inMemoryProdutoRepository.js';
import { reserveEntityCodigo } from './reserveEntityCodigo.js';
import { foldSearchText, sqlFoldAccentExpr } from '../domain/searchTextNormalize.js';

function ts(row: Record<string, unknown>) {
  return {
    created_at: new Date(String(row.created_at)).toISOString(),
    updated_at: new Date(String(row.updated_at)).toISOString(),
  };
}

function asArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function asObject(value: unknown): Record<string, number> {
  const numericEntries = (record: Record<string, unknown>) => Object.fromEntries(
    Object.entries(record).filter((entry): entry is [string, number] => (
      typeof entry[1] === 'number' && Number.isFinite(entry[1]) && entry[1] > 0
    )),
  );
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return numericEntries(value as Record<string, unknown>);
  }
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? numericEntries(parsed as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  }
  return {};
}

export function mapProduto(row: Record<string, unknown>): Produto {
  return {
    origem:row.origem == null ? null : String(row.origem),
    codigo_legado:row.codigo_legado == null ? null : String(row.codigo_legado),
    legacy_id:row.legacy_id == null ? null : String(row.legacy_id),
    source_system:row.source_system == null ? null : String(row.source_system),
    migration_batch:row.migration_batch == null ? null : String(row.migration_batch),
    id: String(row.id),
    group_id: String(row.group_id),
    empresa_id: row.empresa_id == null ? null : String(row.empresa_id),
    codigo: row.codigo == null ? null : String(row.codigo),
    codigo_barras: row.codigo_barras == null ? null : String(row.codigo_barras),
    descricao: String(row.descricao),
    nome: row.nome == null ? null : String(row.nome),
    tipo_item: String(row.tipo_item ?? 'Revenda'),
    tipo_aco: row.tipo_aco == null ? null : String(row.tipo_aco),
    eh_bitola: Boolean(row.eh_bitola),
    peso_teorico_kg_m: Number(row.peso_teorico_kg_m ?? 0),
    bitola_diametro_mm: Number(row.bitola_diametro_mm ?? 0),
    comprimento_barra_padrao_m: Number(row.comprimento_barra_padrao_m ?? 12),
    unidade_medida_id: row.unidade_medida_id == null ? null : String(row.unidade_medida_id),
    unidade_medida: row.unidade_medida == null ? null : String(row.unidade_medida),
    unidade_principal: row.unidade_principal == null ? null : String(row.unidade_principal),
    unidades_secundarias: asArray(row.unidades_secundarias),
    fatores_conversao: asObject(row.fatores_conversao),
    grupo_produto_id: row.grupo_produto_id == null ? null : String(row.grupo_produto_id),
    grupo_legado: row.grupo_legado == null ? null : String(row.grupo_legado),
    marca_id: row.marca_id == null ? null : String(row.marca_id),
    setor_atividade_id: row.setor_atividade_id == null ? null : String(row.setor_atividade_id),
    peso_liquido_kg: Number(row.peso_liquido_kg ?? 0),
    peso_bruto_kg: Number(row.peso_bruto_kg ?? 0),
    altura_cm: Number(row.altura_cm ?? 0),
    largura_cm: Number(row.largura_cm ?? 0),
    comprimento_cm: Number(row.comprimento_cm ?? 0),
    volume_m3: Number(row.volume_m3 ?? 0),
    ncm: row.ncm == null ? null : String(row.ncm),
    cest: row.cest == null ? null : String(row.cest),
    origem_mercadoria: row.origem_mercadoria == null ? null : String(row.origem_mercadoria),
    status: String(row.status ?? 'Ativo'),
    foto_produto_url: row.foto_produto_url == null ? null : String(row.foto_produto_url),
    ativo: Boolean(row.ativo),
    material: row.material == null ? null : String(row.material),
    liga: row.liga == null ? null : String(row.liga),
    norma_tecnica: row.norma_tecnica == null ? null : String(row.norma_tecnica),
    descricao_tecnica: row.descricao_tecnica == null ? null : String(row.descricao_tecnica),
    descricao_comercial: row.descricao_comercial == null ? null : String(row.descricao_comercial),
    titulo_seo: row.titulo_seo == null ? null : String(row.titulo_seo),
    descricao_seo: row.descricao_seo == null ? null : String(row.descricao_seo),
    embalagem_tipo: row.embalagem_tipo == null ? null : String(row.embalagem_tipo),
    multiplo_venda: Number(row.multiplo_venda ?? 1),
    quantidade_minima_venda: Number(row.quantidade_minima_venda ?? 0),
    permite_fracionamento: Boolean(row.permite_fracionamento),
    workflow_status: String(row.workflow_status ?? 'RASCUNHO') as Produto['workflow_status'],
    ...ts(row),
  };
}

export class PostgresProdutoRepository implements ProdutoRepository {
  withTransaction<T>(fn: (executor?: DbQueryExecutor) => Promise<T>): Promise<T> {
    return this.db.withTransaction(fn);
  }

  constructor(private readonly db: DbClient,readonly empresaLinksEnabled=false) {}

  private async empresaContext(scope:Scope,q:DbQueryExecutor) {
    await q.query("SELECT set_config('app.group_id',$1,true),set_config('app.empresa_id',$2,true)",[scope.groupId,scope.empresaId??'']);
  }
  async getForOperation(scope:Scope,id:string,executor?:DbQueryExecutor):Promise<Produto|null> {
    if(!scope.empresaId)return null;
    if(executor)await this.empresaContext(scope,executor);
    const owned=await this.getById(scope,id,executor);if(owned)return owned;
    if(!this.empresaLinksEnabled)return null;
    if(!executor)throw new Error('PRODUTO_OPERATION_REQUIRES_TRANSACTION');
    const master=await executor.query('SELECT * FROM produtos WHERE group_id=$1 AND id=$2 AND empresa_id IS NULL AND ativo FOR SHARE',[scope.groupId,id]);
    if(!master.rows[0])return null;
    const link=await executor.query(`SELECT pe.id FROM produto_empresas pe JOIN empresas e ON e.id=pe.empresa_id AND e.group_id=pe.group_id
      WHERE pe.group_id=$1 AND pe.empresa_id=$2 AND pe.produto_id=$3 AND pe.ativo AND pe.habilitado_operacao AND e.status='Ativa'
      FOR SHARE OF pe,e`,[scope.groupId,scope.empresaId,id]);
    return link.rows[0]?mapProduto(master.rows[0]):null;
  }
  async getEmpresaLink(scope:Scope,id:string,executor?:DbQueryExecutor):Promise<ProdutoEmpresa|null> {
    if(!executor)throw new Error('PRODUTO_LINK_REQUIRES_TRANSACTION');await this.empresaContext(scope,executor);
    const r=await executor.query<ProdutoEmpresa>('SELECT * FROM produto_empresas WHERE group_id=$1 AND empresa_id=$2 AND produto_id=$3',[scope.groupId,scope.empresaId,id]);
    return r.rows[0]??null;
  }
  async saveEmpresaLink(scope:Scope,id:string,data:{ativo:boolean;habilitado_operacao:boolean;expected_version:number},actor:string,executor?:DbQueryExecutor):Promise<ProdutoEmpresa|null> {
    if(!executor)throw new Error('PRODUTO_LINK_REQUIRES_TRANSACTION');await this.empresaContext(scope,executor);
    const p=[scope.groupId,scope.empresaId,id,data.ativo,data.habilitado_operacao,actor,data.expected_version];
    const r=await executor.query<ProdutoEmpresa>(data.expected_version===0
      ? `INSERT INTO produto_empresas(group_id,empresa_id,produto_id,ativo,habilitado_operacao,created_by,updated_by)
          VALUES($1,$2,$3,$4,$5,$6,$6) ON CONFLICT(group_id,empresa_id,produto_id) DO NOTHING RETURNING *`
      : `UPDATE produto_empresas SET ativo=$4,habilitado_operacao=$5,updated_by=$6,version=version+1,updated_at=timezone('utc',now())
          WHERE group_id=$1 AND empresa_id=$2 AND produto_id=$3 AND version=$7 RETURNING *`,data.expected_version===0?p.slice(0,6):p);
    return r.rows[0]??null;
  }

  async list(filter: Scope & ListOptions): Promise<Produto[]> {
    const page = await this.listPage({ ...filter, offset: 0 });
    return page.rows;
  }

  async listPage(filter: ProdutoListFilter, executor?: DbQueryExecutor): Promise<{ rows: Produto[]; total: number }> {
    if(filter.forOperation){
      if(!this.empresaLinksEnabled||!filter.empresaId)return {rows:[],total:0};
      if(!executor)throw new Error('PRODUTO_OPERATION_REQUIRES_TRANSACTION');
      await this.empresaContext(filter,executor);
    }
    const query = executor ?? this.db;
    const limit = Math.min(Math.max(filter.limit ?? 50, 1), 200);
    const offset = Math.max(filter.offset ?? 0, 0);
    const params: unknown[] = [filter.groupId];
    const where = ['group_id = $1'];
    if (filter.empresaId) {
      params.push(filter.empresaId);
      const companyParameter=params.length;
      where.push(filter.forOperation
        ? `(empresa_id = $${companyParameter} OR (empresa_id IS NULL AND EXISTS(
            SELECT 1 FROM produto_empresas pe JOIN empresas e ON e.id=pe.empresa_id AND e.group_id=pe.group_id
            WHERE pe.produto_id=produtos.id AND pe.group_id=produtos.group_id AND pe.empresa_id=$${companyParameter}
              AND pe.ativo AND pe.habilitado_operacao AND e.status='Ativa')))`
        : filter.forCatalog ? `(empresa_id = $${companyParameter} OR empresa_id IS NULL)`
          : `empresa_id = $${companyParameter}`);
    }
    // Default operacional: ativo=true (fail-safe). Combinado com group_id (tenant).
    const ativoFilter = filter.forOperation?true:typeof filter.ativo === 'boolean' ? filter.ativo : true;
    params.push(ativoFilter);
    where.push(`ativo = $${params.length}`);
    if (filter.codigo) {
      params.push(filter.codigo.toLowerCase());
      where.push(`lower(codigo) = $${params.length}`);
    }
    if (filter.codigoBarras) {
      params.push(filter.codigoBarras.toLowerCase());
      where.push(`lower(codigo_barras) = $${params.length}`);
    }
    if (filter.search) {
      params.push(foldSearchText(filter.search));
      where.push(
        `(strpos(${sqlFoldAccentExpr('descricao')}, $${params.length}) > 0`
        + ` OR strpos(${sqlFoldAccentExpr("coalesce(codigo,'')")}, $${params.length}) > 0`
        + ` OR strpos(${sqlFoldAccentExpr("coalesce(nome,'')")}, $${params.length}) > 0`
        + ` OR strpos(${sqlFoldAccentExpr("coalesce(codigo_barras,'')")}, $${params.length}) > 0`
        + ` OR strpos(${sqlFoldAccentExpr("coalesce(material,'')")}, $${params.length}) > 0`
        + ` OR strpos(${sqlFoldAccentExpr("coalesce(liga,'')")}, $${params.length}) > 0`
        + ` OR strpos(${sqlFoldAccentExpr("coalesce(norma_tecnica,'')")}, $${params.length}) > 0)`,
      );
    }
    const whereSql = where.join(' AND ');
    const countResult = await query.query(
      `SELECT count(*)::int AS total FROM produtos WHERE ${whereSql}`,
      params,
    );
    const total = Number(countResult.rows[0]?.total ?? 0);
    if (filter.forCatalog && filter.limit === 0) return { rows: [], total };
    params.push(limit, offset);
    const result = await query.query(
      `SELECT * FROM produtos WHERE ${whereSql} ORDER BY created_at DESC, id DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    );
    return {
      rows: result.rows.map((row) => mapProduto(row as Record<string, unknown>)),
      total,
    };
  }


  async getById(
    scope: Scope,
    id: string,
    executor?: DbQueryExecutor,
    options?: ProdutoReadOptions,
  ): Promise<Produto | null> {
    const query = executor ?? this.db;
    const params: unknown[] = [scope.groupId, id];
    let sql = 'SELECT * FROM produtos WHERE group_id = $1 AND id = $2';
    if (scope.empresaId) {
      params.push(scope.empresaId);
      sql += ' AND empresa_id = $3';
    }
    if (options?.forUpdate) {
      if (!executor) throw new Error('PRODUTO_FOR_UPDATE_REQUIRES_TRANSACTION');
      sql += ' FOR UPDATE';
    }
    const result = await query.query(sql, params);
    return result.rows[0] ? mapProduto(result.rows[0] as Record<string, unknown>) : null;
  }

  async create(scope: Scope, data: ProdutoCreate, executor?: DbQueryExecutor): Promise<Produto> {
    const query = executor ?? this.db;
    const codigo = await reserveEntityCodigo({
      db: query,
      groupId: scope.groupId,
      entityName: 'Produto',
      table: 'produtos',
      width: 6,
      incomingCodigo: data.codigo,
    });
    const metadataFields = (['origem','codigo_legado','legacy_id','source_system','migration_batch'] as const)
      .filter(field => data[field] !== undefined);
    const metadataColumns = metadataFields.map(field=>`, ${field}`).join('');
    const metadataValues = metadataFields.map((_,index)=>`,$${45+index}`).join('');
    const result = await query.query(
      `INSERT INTO produtos (
        group_id, empresa_id, codigo, codigo_barras, descricao, nome, tipo_item, tipo_aco, eh_bitola,
        peso_teorico_kg_m, bitola_diametro_mm, comprimento_barra_padrao_m,
        unidade_medida_id, unidade_medida, unidade_principal, unidades_secundarias, fatores_conversao,
        grupo_produto_id, grupo_legado, marca_id, setor_atividade_id,
        peso_liquido_kg, peso_bruto_kg, altura_cm, largura_cm, comprimento_cm, volume_m3,
        ncm, cest, origem_mercadoria, status, foto_produto_url, ativo,
        descricao_tecnica, descricao_comercial, titulo_seo, descricao_seo,
        embalagem_tipo, multiplo_venda, quantidade_minima_venda, permite_fracionamento,
        material, liga, norma_tecnica${metadataColumns}
      ) VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16::jsonb,$17::jsonb,
        $18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29,$30,$31,$32,$33,
        $34,$35,$36,$37,$38,$39,$40,$41,$42,$43,$44${metadataValues}
      ) RETURNING *`,
      [
        scope.groupId,
        data.empresa_id ?? scope.empresaId ?? null,
        codigo,
        data.codigo_barras ?? null,
        data.descricao,
        data.nome ?? data.descricao,
        data.tipo_item ?? 'Revenda',
        data.tipo_aco ?? null,
        data.eh_bitola ?? false,
        data.peso_teorico_kg_m ?? 0,
        data.bitola_diametro_mm ?? 0,
        data.comprimento_barra_padrao_m ?? 12,
        data.unidade_medida_id ?? null,
        data.unidade_medida ?? data.unidade_principal ?? null,
        data.unidade_principal ?? data.unidade_medida ?? null,
        JSON.stringify(data.unidades_secundarias ?? []),
        JSON.stringify(data.fatores_conversao ?? {}),
        data.grupo_produto_id ?? null,
        data.grupo_legado ?? null,
        data.marca_id ?? null,
        data.setor_atividade_id ?? null,
        data.peso_liquido_kg ?? 0,
        data.peso_bruto_kg ?? 0,
        data.altura_cm ?? 0,
        data.largura_cm ?? 0,
        data.comprimento_cm ?? 0,
        data.volume_m3 ?? 0,
        data.ncm ?? null,
        data.cest ?? null,
        data.origem_mercadoria ?? null,
        data.status ?? 'Ativo',
        data.foto_produto_url ?? null,
        data.ativo ?? true,
        data.descricao_tecnica ?? null,
        data.descricao_comercial ?? null,
        data.titulo_seo ?? null,
        data.descricao_seo ?? null,
        data.embalagem_tipo ?? null,
        data.multiplo_venda ?? 1,
        data.quantidade_minima_venda ?? 0,
        data.permite_fracionamento ?? false,
        data.material ?? null,
        data.liga ?? null,
        data.norma_tecnica ?? null,
        ...metadataFields.map(field=>data[field] ?? null),
      ],
    );
    return mapProduto(result.rows[0] as Record<string, unknown>);
  }

  async findByLegacyIdentity(groupId: string, sourceSystem: string, codigoLegado: string): Promise<Produto | null> {
    const result = await this.db.query('SELECT * FROM produtos WHERE group_id=$1 AND source_system=$2 AND codigo_legado=$3',
      [groupId,sourceSystem,codigoLegado]);
    if (result.rows.length > 1) throw new AppError(409,'LEGACY_RECONCILIATION_REQUIRED','Ambiguous imported identity');
    return result.rows[0] ? mapProduto(result.rows[0] as Record<string,unknown>) : null;
  }

  async update(scope: Scope, id: string, data: ProdutoUpdate, executor?: DbQueryExecutor): Promise<Produto | null> {
    const query = executor ?? this.db;
    const current = await this.getById(scope, id, query);
    if (!current) return null;
    const next = {
      ...current,
      ...data,
      empresa_id: data.empresa_id === undefined ? current.empresa_id : data.empresa_id,
      unidades_secundarias: data.unidades_secundarias === undefined
        ? current.unidades_secundarias
        : data.unidades_secundarias,
      fatores_conversao: data.fatores_conversao === undefined
        ? current.fatores_conversao
        : data.fatores_conversao,
    };
    const params: unknown[] = [
      next.codigo, next.codigo_barras, next.descricao, next.nome, next.tipo_item, next.tipo_aco, next.eh_bitola,
      next.peso_teorico_kg_m, next.bitola_diametro_mm, next.comprimento_barra_padrao_m,
      next.unidade_medida_id, next.unidade_medida, next.unidade_principal,
      JSON.stringify(next.unidades_secundarias), JSON.stringify(next.fatores_conversao),
      next.grupo_produto_id, next.grupo_legado, next.marca_id, next.setor_atividade_id,
      next.peso_liquido_kg, next.peso_bruto_kg, next.altura_cm, next.largura_cm, next.comprimento_cm, next.volume_m3,
      next.ncm, next.cest, next.origem_mercadoria, next.status, next.foto_produto_url, next.ativo, next.empresa_id,
      next.descricao_tecnica, next.descricao_comercial, next.titulo_seo, next.descricao_seo,
      next.embalagem_tipo, next.multiplo_venda, next.quantidade_minima_venda, next.permite_fracionamento,
      next.material, next.liga, next.norma_tecnica, scope.groupId, id,
    ];
    let sql = `UPDATE produtos SET
      codigo=$1, codigo_barras=$2, descricao=$3, nome=$4, tipo_item=$5, tipo_aco=$6, eh_bitola=$7,
      peso_teorico_kg_m=$8, bitola_diametro_mm=$9, comprimento_barra_padrao_m=$10,
      unidade_medida_id=$11, unidade_medida=$12, unidade_principal=$13,
      unidades_secundarias=$14::jsonb, fatores_conversao=$15::jsonb,
      grupo_produto_id=$16, grupo_legado=$17, marca_id=$18, setor_atividade_id=$19,
      peso_liquido_kg=$20, peso_bruto_kg=$21, altura_cm=$22, largura_cm=$23, comprimento_cm=$24, volume_m3=$25,
      ncm=$26, cest=$27, origem_mercadoria=$28, status=$29, foto_produto_url=$30, ativo=$31, empresa_id=$32,
      descricao_tecnica=$33, descricao_comercial=$34, titulo_seo=$35, descricao_seo=$36,
      embalagem_tipo=$37, multiplo_venda=$38, quantidade_minima_venda=$39, permite_fracionamento=$40,
      material=$41, liga=$42, norma_tecnica=$43
      WHERE group_id=$44 AND id=$45`;
    const metadataFields = (['origem','codigo_legado','legacy_id','source_system','migration_batch'] as const)
      .filter(field => data[field] !== undefined);
    const assignments = metadataFields.map(field => { params.push(data[field] ?? null);return `${field}=$${params.length}`; });
    if (assignments.length) sql=sql.replace('WHERE group_id=',`, ${assignments.join(',')} WHERE group_id=`);
    if (scope.empresaId) {
      params.push(scope.empresaId);
      sql += ` AND empresa_id=$${params.length}`;
    }
    sql += ' RETURNING *';
    const result = await query.query(sql, params);
    return result.rows[0] ? mapProduto(result.rows[0] as Record<string, unknown>) : null;
  }

  softDelete(scope: Scope, id: string, executor?: DbQueryExecutor) {
    return this.update(scope, id, { ativo: false }, executor);
  }

  async changeWorkflowStatus(
    scope: Scope,
    id: string,
    status: Produto['workflow_status'],
    executor?: DbQueryExecutor,
  ): Promise<Produto | null> {
    const query = executor ?? this.db;
    const params: unknown[] = [status, scope.groupId, id];
    let sql = `UPDATE produtos
      SET workflow_status=$1, updated_at=timezone('utc', now())
      WHERE group_id=$2 AND id=$3`;
    if (scope.empresaId) {
      params.push(scope.empresaId);
      sql += ` AND empresa_id=$${params.length}`;
    }
    sql += ' RETURNING *';
    const result = await query.query(sql, params);
    return result.rows[0] ? mapProduto(result.rows[0] as Record<string, unknown>) : null;
  }

  async appendPublicationEvent(
    scope: Scope,
    produto: Produto,
    requestId: string,
    executor?: DbQueryExecutor,
  ): Promise<void> {
    if (produto.group_id !== scope.groupId || (scope.empresaId && produto.empresa_id !== scope.empresaId)) {
      throw new Error('TENANT_FK_MISMATCH');
    }
    const query = executor ?? this.db;
    const payload = buildProdutoCatalogProjection(produto);
    await query.query(
      `INSERT INTO integration_events (
        group_id, empresa_id, source, event_type, idempotency_key, payload, status,
        schema_version, aggregate_type, aggregate_id, correlation_id, payload_checksum
      ) VALUES (
        $1,$2,'ERP','produto.publicado',$3,$4::jsonb,'pending',1,'Produto',$5,$6,
        encode(digest(convert_to(($4::jsonb)::text, 'UTF8'), 'sha256'), 'hex')
      ) ON CONFLICT (idempotency_key) WHERE idempotency_key IS NOT NULL DO NOTHING`,
      [
        scope.groupId,
        produto.empresa_id ?? scope.empresaId ?? null,
        `produto-publicado:${scope.groupId}:${produto.id}:${requestId}`,
        JSON.stringify(payload),
        produto.id,
        requestId,
      ],
    );
  }

  private mapPublicationEvent(row: Record<string, unknown>): ProdutoPublicationEvent {
    const payload = typeof row.payload === 'string' ? JSON.parse(row.payload) : (row.payload as Record<string, unknown>);
    return {
      id: String(row.id),
      groupId: String(row.group_id),
      empresaId: row.empresa_id == null ? null : String(row.empresa_id),
      produtoId: String(row.aggregate_id),
      requestId: String(row.correlation_id ?? ''),
      eventType: 'produto.publicado',
      status: String(row.status) as ProdutoPublicationEvent['status'],
      attempts: Number(row.attempts ?? 0),
      maxAttempts: Number(row.max_attempts ?? 10),
      lockedUntil: row.locked_until == null ? null : new Date(String(row.locked_until)).toISOString(),
      nextAttemptAt: row.next_attempt_at == null ? null : new Date(String(row.next_attempt_at)).toISOString(),
      publishedAt: row.published_at == null ? null : new Date(String(row.published_at)).toISOString(),
      deadLetterAt: row.dead_letter_at == null ? null : new Date(String(row.dead_letter_at)).toISOString(),
      errorMessage: row.error_message == null ? null : String(row.error_message),
      schemaVersion: Number(row.schema_version ?? 1),
      payload: payload && typeof payload === 'object' ? payload as Record<string, unknown> : {},
    };
  }

  async claimPublicationEvents(
    scope: Scope,
    options: { limit: number; leaseMs: number },
    executor?: DbQueryExecutor,
  ): Promise<ProdutoPublicationEvent[]> {
    if (!scope.empresaId) return [];
    const query = executor ?? this.db;
    const lockedUntil = new Date(Date.now() + options.leaseMs).toISOString();
    const result = await query.query(
      `WITH candidates AS (
         SELECT id FROM integration_events
         WHERE group_id=$1 AND empresa_id=$2 AND event_type='produto.publicado'
           AND attempts < max_attempts
           AND (next_attempt_at IS NULL OR next_attempt_at <= timezone('utc', now()))
           AND (
             (status IN ('pending','retry') AND (locked_until IS NULL OR locked_until <= timezone('utc', now())))
             OR (status='processing' AND locked_until IS NOT NULL AND locked_until <= timezone('utc', now()))
           )
         ORDER BY created_at ASC, id ASC
         FOR UPDATE SKIP LOCKED
         LIMIT $3
       )
       UPDATE integration_events e
       SET status='processing',
           locked_until=$4::timestamptz,
           attempts=e.attempts + 1,
           next_attempt_at=NULL,
           error_message=NULL,
           updated_at=timezone('utc', now())
       FROM candidates c
       WHERE e.id=c.id
       RETURNING e.id,e.group_id,e.empresa_id,e.aggregate_id,e.correlation_id,e.status,e.attempts,e.max_attempts,
                 e.locked_until,e.next_attempt_at,e.published_at,e.dead_letter_at,e.error_message,e.schema_version,e.payload`,
      [scope.groupId, scope.empresaId, options.limit, lockedUntil],
    );
    return result.rows.map((row) => this.mapPublicationEvent(row as Record<string, unknown>));
  }

  async confirmPublicationEvent(
    scope: Scope,
    eventId: string,
    leaseToken: string,
    executor?: DbQueryExecutor,
  ): Promise<{ event: ProdutoPublicationEvent; receipt: 'confirmed' | 'already_published' } | null> {
    if (!scope.empresaId) return null;
    const query = executor ?? this.db;
    const current = await query.query(
      `SELECT id,group_id,empresa_id,aggregate_id,correlation_id,status,attempts,max_attempts,
              locked_until,next_attempt_at,published_at,dead_letter_at,error_message,schema_version,payload
       FROM integration_events
       WHERE id=$1 AND group_id=$2 AND empresa_id=$3 AND event_type='produto.publicado'
       FOR UPDATE`,
      [eventId, scope.groupId, scope.empresaId],
    );
    if (!current.rows[0]) return null;
    const mapped = this.mapPublicationEvent(current.rows[0] as Record<string, unknown>);
    if (mapped.status === 'published') {
      return { event: mapped, receipt: 'already_published' };
    }
    if (mapped.status !== 'processing') return null;
    try {
      assertOutboxLeaseToken(mapped.id, mapped.lockedUntil, leaseToken);
    } catch {
      return null;
    }
    const updated = await query.query(
      `UPDATE integration_events
       SET status='published', published_at=timezone('utc', now()), locked_until=NULL,
           next_attempt_at=NULL, error_message=NULL, updated_at=timezone('utc', now())
       WHERE id=$1 AND group_id=$2 AND empresa_id=$3 AND status='processing'
       RETURNING id,group_id,empresa_id,aggregate_id,correlation_id,status,attempts,max_attempts,
                 locked_until,next_attempt_at,published_at,dead_letter_at,error_message,schema_version,payload`,
      [eventId, scope.groupId, scope.empresaId],
    );
    return updated.rows[0]
      ? { event: this.mapPublicationEvent(updated.rows[0] as Record<string, unknown>), receipt: 'confirmed' }
      : null;
  }

  async failPublicationEvent(
    scope: Scope,
    eventId: string,
    leaseToken: string,
    errorMessage: string,
    executor?: DbQueryExecutor,
  ): Promise<ProdutoPublicationEvent | null> {
    if (!scope.empresaId) return null;
    const query = executor ?? this.db;
    const current = await query.query(
      `SELECT id,group_id,empresa_id,aggregate_id,correlation_id,status,attempts,max_attempts,
              locked_until,next_attempt_at,published_at,dead_letter_at,error_message,schema_version,payload
       FROM integration_events
       WHERE id=$1 AND group_id=$2 AND empresa_id=$3 AND event_type='produto.publicado' AND status='processing'
       FOR UPDATE`,
      [eventId, scope.groupId, scope.empresaId],
    );
    if (!current.rows[0]) return null;
    const mapped = this.mapPublicationEvent(current.rows[0] as Record<string, unknown>);
    try {
      assertOutboxLeaseToken(mapped.id, mapped.lockedUntil, leaseToken);
    } catch {
      return null;
    }
    const exhausted = mapped.attempts >= mapped.maxAttempts;
    const nextAttemptAt = exhausted ? null : computeOutboxRetryAt(mapped.attempts);
    const updated = await query.query(
      `UPDATE integration_events
       SET status=$4, locked_until=NULL, next_attempt_at=$5::timestamptz,
           dead_letter_at=CASE WHEN $4='dead_letter' THEN timezone('utc', now()) ELSE dead_letter_at END,
           error_message=$6, updated_at=timezone('utc', now())
       WHERE id=$1 AND group_id=$2 AND empresa_id=$3 AND status='processing'
       RETURNING id,group_id,empresa_id,aggregate_id,correlation_id,status,attempts,max_attempts,
                 locked_until,next_attempt_at,published_at,dead_letter_at,error_message,schema_version,payload`,
      [eventId, scope.groupId, scope.empresaId, exhausted ? 'dead_letter' : 'retry', nextAttemptAt, errorMessage],
    );
    return updated.rows[0] ? this.mapPublicationEvent(updated.rows[0] as Record<string, unknown>) : null;
  }

  async reprocessPublicationEvent(
    scope: Scope,
    eventId: string,
    executor?: DbQueryExecutor,
  ): Promise<ProdutoPublicationEvent | null> {
    if (!scope.empresaId) return null;
    const query = executor ?? this.db;
    const updated = await query.query(
      `UPDATE integration_events
       SET status='pending',
           attempts=0,
           locked_until=NULL,
           next_attempt_at=NULL,
           dead_letter_at=NULL,
           error_message=NULL,
           published_at=NULL,
           updated_at=timezone('utc', now())
       WHERE id=$1 AND group_id=$2 AND empresa_id=$3
         AND event_type='produto.publicado' AND status='dead_letter'
       RETURNING id,group_id,empresa_id,aggregate_id,correlation_id,status,attempts,max_attempts,
                 locked_until,next_attempt_at,published_at,dead_letter_at,error_message,schema_version,payload`,
      [eventId, scope.groupId, scope.empresaId],
    );
    return updated.rows[0] ? this.mapPublicationEvent(updated.rows[0] as Record<string, unknown>) : null;
  }

  async listPublicationEvents(
    scope: Scope,
    options: {
      status?: import('../services/produtoOutboxClaim.js').OutboxEventStatus;
      produtoId?: string;
      limit: number;
      offset: number;
    },
    executor?: DbQueryExecutor,
  ): Promise<{ rows: ProdutoPublicationEvent[]; total: number }> {
    if (!scope.empresaId) return { rows: [], total: 0 };
    const query = executor ?? this.db;
    const params: unknown[] = [scope.groupId, scope.empresaId];
    let where = `group_id=$1 AND empresa_id=$2 AND event_type='produto.publicado'`;
    if (options.status) {
      params.push(options.status);
      where += ` AND status=$${params.length}`;
    }
    if (options.produtoId) {
      params.push(options.produtoId);
      where += ` AND aggregate_id=$${params.length}`;
    }
    const totalResult = await query.query(
      `SELECT count(*)::int AS total FROM integration_events WHERE ${where}`,
      params,
    );
    const total = Number(totalResult.rows[0]?.total ?? 0);
    params.push(options.limit, options.offset);
    const result = await query.query(
      `SELECT id,group_id,empresa_id,aggregate_id,correlation_id,status,attempts,max_attempts,
              locked_until,next_attempt_at,published_at,dead_letter_at,error_message,schema_version,payload
       FROM integration_events
       WHERE ${where}
       ORDER BY COALESCE(dead_letter_at, published_at, next_attempt_at, locked_until, updated_at) DESC, id DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    );
    return {
      total,
      rows: result.rows.map((row) => this.mapPublicationEvent(row as Record<string, unknown>)),
    };
  }

  async countPublicationEventsByStatus(
    scope: Scope,
    options: { produtoId?: string } = {},
    executor?: DbQueryExecutor,
  ): Promise<Record<import('../services/produtoOutboxClaim.js').OutboxEventStatus, number>> {
    const base = {
      pending: 0, processing: 0, published: 0, retry: 0, dead_letter: 0, cancelled: 0,
    };
    if (!scope.empresaId) return base;
    const query = executor ?? this.db;
    const params: unknown[] = [scope.groupId, scope.empresaId];
    let where = `group_id=$1 AND empresa_id=$2 AND event_type='produto.publicado'`;
    if (options.produtoId) {
      params.push(options.produtoId);
      where += ` AND aggregate_id=$${params.length}`;
    }
    const result = await query.query<{ status: string; total: number }>(
      `SELECT status, count(*)::int AS total FROM integration_events
       WHERE ${where}
       GROUP BY status`,
      params,
    );
    for (const row of result.rows) {
      if (row.status in base) base[row.status as keyof typeof base] = Number(row.total);
    }
    return base;
  }

  async discardPublicationEvent(
    scope: Scope,
    eventId: string,
    executor?: DbQueryExecutor,
  ): Promise<ProdutoPublicationEvent | null> {
    if (!scope.empresaId) return null;
    const query = executor ?? this.db;
    const updated = await query.query(
      `UPDATE integration_events
       SET status='cancelled',
           locked_until=NULL,
           next_attempt_at=NULL,
           updated_at=timezone('utc', now())
       WHERE id=$1 AND group_id=$2 AND empresa_id=$3
         AND event_type='produto.publicado' AND status='dead_letter'
       RETURNING id,group_id,empresa_id,aggregate_id,correlation_id,status,attempts,max_attempts,
                 locked_until,next_attempt_at,published_at,dead_letter_at,error_message,schema_version,payload`,
      [eventId, scope.groupId, scope.empresaId],
    );
    return updated.rows[0] ? this.mapPublicationEvent(updated.rows[0] as Record<string, unknown>) : null;
  }

  private mapCanal(row: Record<string, unknown>): ProdutoCanal {
    return { ...row, ...ts(row) } as ProdutoCanal;
  }

  async listCanais(scope: Scope, produtoId: string, executor?: DbQueryExecutor): Promise<ProdutoCanal[]> {
    if (!scope.empresaId) return [];
    const result = await (executor ?? this.db).query(
      `SELECT id,group_id,empresa_id,produto_id,canal,sku,nome,descricao,status,ativo,created_at,updated_at
       FROM produto_canais WHERE group_id=$1 AND empresa_id=$2 AND produto_id=$3 AND ativo=true
       ORDER BY canal ASC,id ASC`,
      [scope.groupId, scope.empresaId, produtoId],
    );
    return result.rows.map((row) => this.mapCanal(row as Record<string, unknown>));
  }

  async createCanal(scope: Scope, produtoId: string, data: ProdutoCanalCreate, actorId: string, executor: DbQueryExecutor): Promise<ProdutoCanal> {
    if (!scope.empresaId) throw new Error('EMPRESA_ID_REQUIRED');
    const result = await executor.query(
      `INSERT INTO produto_canais (group_id,empresa_id,produto_id,canal,sku,nome,descricao,created_by,updated_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$8)
       RETURNING id,group_id,empresa_id,produto_id,canal,sku,nome,descricao,status,ativo,created_at,updated_at`,
      [scope.groupId, scope.empresaId, produtoId, data.canal, data.sku ?? null, data.nome ?? null, data.descricao ?? null, actorId],
    );
    return this.mapCanal(result.rows[0] as Record<string, unknown>);
  }

  async updateCanal(scope: Scope, produtoId: string, canalId: string, data: ProdutoCanalUpdate, actorId: string, executor: DbQueryExecutor): Promise<ProdutoCanal | null> {
    if (!scope.empresaId) return null;
    const found = await executor.query<ProdutoCanal>(
      `SELECT id,group_id,empresa_id,produto_id,canal,sku,nome,descricao,status,ativo,created_at,updated_at
       FROM produto_canais WHERE id=$1 AND group_id=$2 AND empresa_id=$3 AND produto_id=$4 AND ativo=true FOR UPDATE`,
      [canalId, scope.groupId, scope.empresaId, produtoId],
    );
    const current = found.rows[0];
    if (!current) return null;
    const result = await executor.query(
      `UPDATE produto_canais SET sku=$1,nome=$2,descricao=$3,updated_by=$4,updated_at=timezone('utc',now())
       WHERE id=$5 AND group_id=$6 AND empresa_id=$7 AND produto_id=$8 AND ativo=true
       RETURNING id,group_id,empresa_id,produto_id,canal,sku,nome,descricao,status,ativo,created_at,updated_at`,
      [data.sku === undefined ? current.sku : data.sku, data.nome === undefined ? current.nome : data.nome,
        data.descricao === undefined ? current.descricao : data.descricao, actorId, canalId, scope.groupId, scope.empresaId, produtoId],
    );
    return result.rows[0] ? this.mapCanal(result.rows[0] as Record<string, unknown>) : null;
  }

  async deactivateCanal(scope: Scope, produtoId: string, canalId: string, actorId: string, executor: DbQueryExecutor): Promise<ProdutoCanal | null> {
    if (!scope.empresaId) return null;
    const result = await executor.query(
      `UPDATE produto_canais SET ativo=false,updated_by=$1,updated_at=timezone('utc',now())
       WHERE id=$2 AND group_id=$3 AND empresa_id=$4 AND produto_id=$5 AND ativo=true
       RETURNING id,group_id,empresa_id,produto_id,canal,sku,nome,descricao,status,ativo,created_at,updated_at`,
      [actorId, canalId, scope.groupId, scope.empresaId, produtoId],
    );
    return result.rows[0] ? this.mapCanal(result.rows[0] as Record<string, unknown>) : null;
  }

  async listVariants(scope: Scope, produtoId: string, executor?: DbQueryExecutor): Promise<ProdutoVariante[]> {
    const q = executor ?? this.db; const params: unknown[] = [scope.groupId, produtoId];
    let sql = 'SELECT id,group_id,empresa_id,produto_id,sku,nome,atributos,ativo FROM produto_variantes WHERE group_id=$1 AND produto_id=$2 AND ativo=true';
    if (scope.empresaId) { params.push(scope.empresaId); sql += ` AND empresa_id=$${params.length}`; }
    sql += ' ORDER BY sku ASC,id ASC';
    return (await q.query(sql, params)).rows as ProdutoVariante[];
  }

  async listEquivalents(scope: Scope, produtoId: string, executor?: DbQueryExecutor): Promise<ProdutoEquivalente[]> {
    const q = executor ?? this.db; const params: unknown[] = [scope.groupId, produtoId];
    let sql = 'SELECT id,group_id,empresa_id,produto_id,produto_equivalente_id,tipo,direcional,aprovado,ativo FROM produto_equivalentes WHERE group_id=$1 AND produto_id=$2 AND ativo=true';
    if (scope.empresaId) { params.push(scope.empresaId); sql += ` AND empresa_id=$${params.length}`; }
    sql += ' ORDER BY tipo ASC,produto_equivalente_id ASC,id ASC';
    return (await q.query(sql, params)).rows as ProdutoEquivalente[];
  }


  async createVariant(scope: Scope, produtoId: string, data: ProdutoVarianteCreate, executor: DbQueryExecutor): Promise<ProdutoVariante> {
    const result = await executor.query(
      `INSERT INTO produto_variantes (group_id,empresa_id,produto_id,sku,nome,atributos)
       VALUES ($1,$2,$3,$4,$5,$6::jsonb) RETURNING id,group_id,empresa_id,produto_id,sku,nome,atributos,ativo`,
      [scope.groupId, scope.empresaId ?? null, produtoId, data.sku, data.nome ?? null, JSON.stringify(data.atributos)],
    );
    return result.rows[0] as ProdutoVariante;
  }

  async updateVariant(scope: Scope, produtoId: string, variantId: string, data: ProdutoVarianteUpdate, executor: DbQueryExecutor): Promise<ProdutoVariante | null> {
    const current = await executor.query<ProdutoVariante>(
      `SELECT id,group_id,empresa_id,produto_id,sku,nome,atributos,ativo FROM produto_variantes
       WHERE id=$1 AND group_id=$2 AND produto_id=$3 AND ($4::uuid IS NULL OR empresa_id=$4) AND ativo=true FOR UPDATE`,
      [variantId, scope.groupId, produtoId, scope.empresaId ?? null],
    );
    if (!current.rows[0]) return null;
    const next = { ...current.rows[0], ...data };
    const result = await executor.query(
      `UPDATE produto_variantes SET sku=$1,nome=$2,atributos=$3::jsonb,updated_at=timezone('utc',now())
       WHERE id=$4 AND group_id=$5 AND produto_id=$6 AND empresa_id IS NOT DISTINCT FROM $7::uuid AND ativo=true RETURNING id,group_id,empresa_id,produto_id,sku,nome,atributos,ativo`,
      [next.sku, next.nome, JSON.stringify(next.atributos), variantId, scope.groupId, produtoId, scope.empresaId ?? null],
    );
    return (result.rows[0] as ProdutoVariante | undefined) ?? null;
  }

  async deactivateVariant(scope: Scope, produtoId: string, variantId: string, executor: DbQueryExecutor): Promise<ProdutoVariante | null> {
    const params: unknown[] = [variantId, scope.groupId, produtoId];
    let sql = `UPDATE produto_variantes SET ativo=false,updated_at=timezone('utc',now()) WHERE id=$1 AND group_id=$2 AND produto_id=$3 AND ativo=true`;
    if (scope.empresaId) { params.push(scope.empresaId); sql += ` AND empresa_id=$${params.length}`; }
    sql += ' RETURNING id,group_id,empresa_id,produto_id,sku,nome,atributos,ativo';
    const result = await executor.query(sql, params);
    return (result.rows[0] as ProdutoVariante | undefined) ?? null;
  }

  async createEquivalent(scope: Scope, produtoId: string, data: ProdutoEquivalenteCreate, executor: DbQueryExecutor): Promise<ProdutoEquivalente> {
    const result = await executor.query(
      `INSERT INTO produto_equivalentes (group_id,empresa_id,produto_id,produto_equivalente_id,tipo,direcional,aprovado)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id,group_id,empresa_id,produto_id,produto_equivalente_id,tipo,direcional,aprovado,ativo`,
      [scope.groupId, scope.empresaId ?? null, produtoId, data.produto_equivalente_id, data.tipo, data.direcional, data.aprovado],
    );
    return result.rows[0] as ProdutoEquivalente;
  }

  async updateEquivalent(scope: Scope, produtoId: string, equivalentId: string, data: ProdutoEquivalenteUpdate, executor: DbQueryExecutor): Promise<ProdutoEquivalente | null> {
    const current = await executor.query<ProdutoEquivalente>(
      `SELECT id,group_id,empresa_id,produto_id,produto_equivalente_id,tipo,direcional,aprovado,ativo FROM produto_equivalentes
       WHERE id=$1 AND group_id=$2 AND produto_id=$3 AND ($4::uuid IS NULL OR empresa_id=$4) AND ativo=true FOR UPDATE`,
      [equivalentId, scope.groupId, produtoId, scope.empresaId ?? null],
    );
    if (!current.rows[0]) return null;
    const next = { ...current.rows[0], ...data };
    const result = await executor.query(
      `UPDATE produto_equivalentes SET tipo=$1,direcional=$2,aprovado=$3,updated_at=timezone('utc',now())
       WHERE id=$4 AND group_id=$5 AND produto_id=$6 AND empresa_id IS NOT DISTINCT FROM $7::uuid AND ativo=true RETURNING id,group_id,empresa_id,produto_id,produto_equivalente_id,tipo,direcional,aprovado,ativo`,
      [next.tipo, next.direcional, next.aprovado, equivalentId, scope.groupId, produtoId, scope.empresaId ?? null],
    );
    return (result.rows[0] as ProdutoEquivalente | undefined) ?? null;
  }

  async deactivateEquivalent(scope: Scope, produtoId: string, equivalentId: string, executor: DbQueryExecutor): Promise<ProdutoEquivalente | null> {
    const result = await executor.query(`UPDATE produto_equivalentes SET ativo=false,updated_at=timezone('utc',now())
      WHERE id=$1 AND group_id=$2 AND produto_id=$3 AND ($4::uuid IS NULL OR empresa_id=$4) AND ativo=true
      RETURNING id,group_id,empresa_id,produto_id,produto_equivalente_id,tipo,direcional,aprovado,ativo`,
      [equivalentId, scope.groupId, produtoId, scope.empresaId ?? null]);
    return (result.rows[0] as ProdutoEquivalente | undefined) ?? null;
  }

  async listMidias(scope: Scope, produtoId: string, executor?: DbQueryExecutor, page?: { limit: number; offset: number }): Promise<ProdutoMidia[]> {
    const params: unknown[] = [scope.groupId, produtoId];
    let sql = `SELECT id,group_id,empresa_id,produto_id,storage_key,categoria,nome_arquivo,mime_type,
      tamanho_bytes,sha256,versao,status,principal,ativo,scan_verdict,scan_scanner,scan_sha256,scanned_at FROM produto_midias
      WHERE group_id=$1 AND produto_id=$2 AND ativo=true AND status<>'PENDENTE_UPLOAD'`;
    if (scope.empresaId) { params.push(scope.empresaId); sql += ` AND empresa_id=$${params.length}`; }
    sql += ' ORDER BY versao ASC,id ASC';
    if (page) {
      params.push(page.limit, page.offset);
      sql += ` LIMIT $${params.length - 1} OFFSET $${params.length}`;
    }
    const result = await (executor ?? this.db).query(sql, params);
    return result.rows.map((row) => ({ ...row, tamanho_bytes: Number(row.tamanho_bytes) }) as ProdutoMidia);
  }
  async listExpiredReservedMidias(scope: Scope, limit: number, executor?: DbQueryExecutor): Promise<Array<{ id: string; produto_id: string }>> {
    if (!scope.empresaId) return [];
    const result = await (executor ?? this.db).query<{ id: string; produto_id: string }>(
      `SELECT id, produto_id FROM produto_midias
       WHERE group_id=$1 AND empresa_id=$2 AND ativo=true AND status='PENDENTE_UPLOAD'
         AND upload_expires_at<=now()
       ORDER BY upload_expires_at ASC, id ASC LIMIT $3`,
      [scope.groupId, scope.empresaId, limit],
    );
    return result.rows;
  }

  async nextMidiaVersion(scope: Scope, produtoId: string, executor?: DbQueryExecutor): Promise<number> {
    if (!executor) throw new Error('MEDIA_TRANSACTION_REQUIRED');
    const result = await executor.query(
      `SELECT COALESCE(MAX(versao),0)+1 AS next_version FROM produto_midias
       WHERE group_id=$1 AND empresa_id=$2 AND produto_id=$3`,
      [scope.groupId, scope.empresaId, produtoId],
    );
    return Number(result.rows[0].next_version);
  }


  async createMidia(scope: Scope, produtoId: string, data: ProdutoMidiaCreate, executor?: DbQueryExecutor): Promise<ProdutoMidia | null> {
    if (!scope.empresaId) return null;
    if (!executor) throw new Error('MEDIA_TRANSACTION_REQUIRED');
    const parsed = produtoMidiaCreateSchema.parse(data);
    const prefix = `groups/${scope.groupId}/companies/${scope.empresaId}/products/${produtoId}/`;
    if (!parsed.storage_key.startsWith(prefix)) throw new Error('TENANT_FK_MISMATCH');
    const result = await executor.query(
      `INSERT INTO produto_midias (group_id,empresa_id,produto_id,storage_key,categoria,nome_arquivo,
        mime_type,tamanho_bytes,sha256,versao)
       SELECT $1,$2,p.id,$4,$5,$6,$7,$8,$9,$10 FROM produtos p
       WHERE p.id=$3 AND p.group_id=$1 AND p.empresa_id IS NOT DISTINCT FROM $2::uuid AND p.ativo=true
       RETURNING id,group_id,empresa_id,produto_id,storage_key,categoria,nome_arquivo,mime_type,
         tamanho_bytes,sha256,versao,status,principal,ativo`,
      [scope.groupId, scope.empresaId, produtoId, parsed.storage_key, parsed.categoria,
        parsed.nome_arquivo, parsed.mime_type, parsed.tamanho_bytes, parsed.sha256, parsed.versao],
    );
    return result.rows[0] ? { ...result.rows[0], tamanho_bytes: Number(result.rows[0].tamanho_bytes) } as ProdutoMidia : null;
  }
  async reserveMidia(scope: Scope, produtoId: string, data: ProdutoMidiaCreate, attempt: ProdutoMidiaUploadAttempt, executor?: DbQueryExecutor): Promise<ProdutoMidia | null> {
    if (!scope.empresaId) return null;
    if (!executor) throw new Error('MEDIA_TRANSACTION_REQUIRED');
    const parsed = produtoMidiaCreateSchema.parse(data);
    const prefix = `groups/${scope.groupId}/companies/${scope.empresaId}/products/${produtoId}/`;
    if (!parsed.storage_key.startsWith(prefix)) throw new Error('TENANT_FK_MISMATCH');
    if (!attempt.id || !attempt.actorId || !attempt.requestId || !Number.isFinite(Date.parse(attempt.expiresAt))
      || Date.parse(attempt.expiresAt) <= Date.now()) throw new Error('MEDIA_ATTEMPT_INVALID');
    const result = await executor.query(
      `INSERT INTO produto_midias (group_id,empresa_id,produto_id,storage_key,categoria,nome_arquivo,
        mime_type,tamanho_bytes,sha256,versao,status,upload_attempt_id,upload_actor_id,upload_request_id,upload_expires_at)
       SELECT $1,$2,p.id,$4,$5,$6,$7,$8,$9,$10,'PENDENTE_UPLOAD',$11,$12,$13,$14
       FROM produtos p WHERE p.id=$3 AND p.group_id=$1 AND p.empresa_id IS NOT DISTINCT FROM $2::uuid AND p.ativo=true
       RETURNING id,group_id,empresa_id,produto_id,storage_key,categoria,nome_arquivo,mime_type,
         tamanho_bytes,sha256,versao,status,principal,ativo,upload_attempt_id,upload_actor_id,upload_request_id,upload_expires_at`,
      [scope.groupId, scope.empresaId, produtoId, parsed.storage_key, parsed.categoria,
        parsed.nome_arquivo, parsed.mime_type, parsed.tamanho_bytes, parsed.sha256, parsed.versao,
        attempt.id, attempt.actorId, attempt.requestId, attempt.expiresAt],
    );
    return result.rows[0] ? { ...result.rows[0], tamanho_bytes: Number(result.rows[0].tamanho_bytes) } as ProdutoMidia : null;
  }

  async getReservedMidia(scope: Scope, produtoId: string, midiaId: string, attemptId: string, actorId: string, executor?: DbQueryExecutor): Promise<ProdutoMidia | null> {
    if (!scope.empresaId) return null;
    if (!executor) throw new Error('MEDIA_TRANSACTION_REQUIRED');
    const result = await executor.query(
      `SELECT id,group_id,empresa_id,produto_id,storage_key,categoria,nome_arquivo,mime_type,
         tamanho_bytes,sha256,versao,status,principal,ativo,upload_attempt_id,upload_actor_id,upload_request_id,upload_expires_at
       FROM produto_midias WHERE id=$1 AND group_id=$2 AND empresa_id=$3 AND produto_id=$4
         AND upload_attempt_id=$5 AND upload_actor_id=$6 AND status='PENDENTE_UPLOAD' AND ativo=true FOR UPDATE`,
      [midiaId, scope.groupId, scope.empresaId, produtoId, attemptId, actorId],
    );
    return result.rows[0] ? { ...result.rows[0], tamanho_bytes: Number(result.rows[0].tamanho_bytes) } as ProdutoMidia : null;
  }

  async confirmReservedMidia(scope: Scope, produtoId: string, midiaId: string, attemptId: string, actorId: string, executor?: DbQueryExecutor): Promise<ProdutoMidia | null> {
    if (!scope.empresaId) return null;
    if (!executor) throw new Error('MEDIA_TRANSACTION_REQUIRED');
    const result = await executor.query(
      `UPDATE produto_midias SET status='QUARENTENA',updated_at=timezone('utc',now())
       WHERE id=$1 AND group_id=$2 AND empresa_id=$3 AND produto_id=$4
         AND upload_attempt_id=$5 AND upload_actor_id=$6 AND status='PENDENTE_UPLOAD'
         AND ativo=true AND upload_expires_at>now()
       RETURNING id,group_id,empresa_id,produto_id,storage_key,categoria,nome_arquivo,mime_type,
         tamanho_bytes,sha256,versao,status,principal,ativo,upload_attempt_id,upload_actor_id,upload_request_id,upload_expires_at`,
      [midiaId, scope.groupId, scope.empresaId, produtoId, attemptId, actorId],
    );
    return result.rows[0] ? { ...result.rows[0], tamanho_bytes: Number(result.rows[0].tamanho_bytes) } as ProdutoMidia : null;
  }

  async rejectExpiredReservedMidia(scope: Scope, produtoId: string, midiaId: string, executor?: DbQueryExecutor): Promise<ProdutoMidia | null> {
    if (!scope.empresaId) return null;
    if (!executor) throw new Error('MEDIA_TRANSACTION_REQUIRED');
    const result = await executor.query(
      `UPDATE produto_midias SET status='REJEITADO',ativo=false,principal=false,updated_at=timezone('utc',now())
       WHERE id=$1 AND group_id=$2 AND empresa_id=$3 AND produto_id=$4
         AND status='PENDENTE_UPLOAD' AND ativo=true AND upload_expires_at<=now()
       RETURNING id,group_id,empresa_id,produto_id,storage_key,categoria,nome_arquivo,mime_type,
         tamanho_bytes,sha256,versao,status,principal,ativo,upload_attempt_id,upload_actor_id,upload_request_id,upload_expires_at`,
      [midiaId, scope.groupId, scope.empresaId, produtoId],
    );
    return result.rows[0] ? { ...result.rows[0], tamanho_bytes: Number(result.rows[0].tamanho_bytes) } as ProdutoMidia : null;
  }


  async deactivateMidia(scope: Scope, produtoId: string, midiaId: string, executor?: DbQueryExecutor): Promise<ProdutoMidia | null> {
    if (!scope.empresaId) return null;
    if (!executor) throw new Error('MEDIA_TRANSACTION_REQUIRED');
    const result = await executor.query(
      `UPDATE produto_midias SET ativo=false,status='INATIVO',principal=false,updated_at=timezone('utc',now())
       WHERE id=$1 AND group_id=$2 AND empresa_id=$3 AND produto_id=$4 AND ativo=true
       RETURNING id,group_id,empresa_id,produto_id,storage_key,categoria,nome_arquivo,mime_type,
         tamanho_bytes,sha256,versao,status,principal,ativo`,
      [midiaId, scope.groupId, scope.empresaId, produtoId],
    );
    return result.rows[0] ? { ...result.rows[0], tamanho_bytes: Number(result.rows[0].tamanho_bytes) } as ProdutoMidia : null;
  }

  async getMidiaForScan(scope: Scope, produtoId: string, midiaId: string, executor?: DbQueryExecutor): Promise<ProdutoMidia | null> {
    if (!scope.empresaId) return null;
    const result = await (executor ?? this.db).query(
      `SELECT id,group_id,empresa_id,produto_id,storage_key,categoria,nome_arquivo,mime_type,
         tamanho_bytes,sha256,versao,status,principal,ativo,scan_verdict,scan_scanner,scan_sha256,scanned_at
       FROM produto_midias WHERE id=$1 AND group_id=$2 AND empresa_id=$3 AND produto_id=$4
         AND ativo=true AND status='QUARENTENA' ${executor ? 'FOR UPDATE' : ''}`,
      [midiaId, scope.groupId, scope.empresaId, produtoId],
    );
    return result.rows[0] ? { ...result.rows[0], tamanho_bytes: Number(result.rows[0].tamanho_bytes) } as ProdutoMidia : null;
  }

  async recordMidiaScan(scope: Scope, produtoId: string, midiaId: string, storageKey: string, version: number, evidence: ProdutoMidiaScanEvidence, executor?: DbQueryExecutor): Promise<ProdutoMidia | null> {
    if (!scope.empresaId) return null;
    if (!executor) throw new Error('MEDIA_TRANSACTION_REQUIRED');
    const result = await executor.query(
      `UPDATE produto_midias SET scan_verdict=$7,scan_scanner=$8,scan_sha256=$9,scanned_at=$10,
         updated_at=timezone('utc',now())
       WHERE id=$1 AND group_id=$2 AND empresa_id=$3 AND produto_id=$4
         AND storage_key=$5 AND versao=$6 AND sha256=$9 AND status='QUARENTENA' AND ativo=true
       RETURNING id,group_id,empresa_id,produto_id,storage_key,categoria,nome_arquivo,mime_type,
         tamanho_bytes,sha256,versao,status,principal,ativo,scan_verdict,scan_scanner,scan_sha256,scanned_at`,
      [midiaId, scope.groupId, scope.empresaId, produtoId, storageKey, version,
        evidence.verdict, evidence.scanner, evidence.sha256, evidence.scannedAt],
    );
    return result.rows[0] ? { ...result.rows[0], tamanho_bytes: Number(result.rows[0].tamanho_bytes) } as ProdutoMidia : null;
  }
}
