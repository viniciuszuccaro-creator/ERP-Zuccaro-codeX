import { AppError } from '../api/errors.js';
import { randomUUID } from 'node:crypto';
import type { DbQueryExecutor } from '../db/client.js';
import type { ListOptions, Scope, TenantEntityRepository } from '../services/tenantCrudService.js';
import { buildProdutoCatalogProjection } from '../services/produtoCatalogProjection.js';
import {
  assertOutboxLeaseToken,
  computeOutboxRetryAt,
  createPendingPublicationEvent,
  type OutboxEventStatus,
  type ProdutoPublicationEvent,
} from '../services/produtoOutboxClaim.js';
import { produtoMidiaCreateSchema, type Produto, type ProdutoCreate, type ProdutoEquivalente, type ProdutoEquivalenteCreate, type ProdutoEquivalenteUpdate, type ProdutoMidia, type ProdutoMidiaCreate, type ProdutoMidiaScanEvidence, type ProdutoMidiaUploadAttempt, type ProdutoUpdate, type ProdutoVariante, type ProdutoVarianteCreate, type ProdutoVarianteUpdate } from './produtoTypes.js';
import type {ProdutoEmpresa} from './produtoTypes.js';
import type { ProdutoCanal, ProdutoCanalCreate, ProdutoCanalUpdate } from './produtoTypes.js';

function nowIso() { return new Date().toISOString(); }

export type ProdutoListFilter = Scope & ListOptions & {
  offset?: number;
  codigo?: string;
  codigoBarras?: string;
  forOperation?: boolean;
  forCatalog?: boolean;
};

export type ProdutoReadOptions = {
  forUpdate?: boolean;
};

export interface ProdutoRepository extends TenantEntityRepository<Produto, ProdutoCreate, ProdutoUpdate> {
  readonly empresaLinksEnabled:boolean;
  getForOperation(scope:Scope,id:string,executor?:DbQueryExecutor):Promise<Produto|null>;
  getEmpresaLink(scope:Scope,id:string,executor?:DbQueryExecutor):Promise<ProdutoEmpresa|null>;
  saveEmpresaLink(scope:Scope,id:string,data:{ativo:boolean;habilitado_operacao:boolean;expected_version:number},actor:string,executor?:DbQueryExecutor):Promise<ProdutoEmpresa|null>;
  withTransaction<T>(fn: (executor?: DbQueryExecutor) => Promise<T>): Promise<T>;
  findByLegacyIdentity(groupId: string, sourceSystem: string, codigoLegado: string): Promise<Produto | null>;
  listPage(filter: ProdutoListFilter, executor?: DbQueryExecutor): Promise<{ rows: Produto[]; total: number }>;
  getById(
    scope: Scope,
    id: string,
    executor?: DbQueryExecutor,
    options?: ProdutoReadOptions,
  ): Promise<Produto | null>;
  create(scope: Scope, data: ProdutoCreate, executor?: DbQueryExecutor): Promise<Produto>;
  update(scope: Scope, id: string, data: ProdutoUpdate, executor?: DbQueryExecutor): Promise<Produto | null>;
  softDelete(scope: Scope, id: string, executor?: DbQueryExecutor): Promise<Produto | null>;
  changeWorkflowStatus(
    scope: Scope,
    id: string,
    status: Produto['workflow_status'],
    executor?: DbQueryExecutor,
  ): Promise<Produto | null>;
  appendPublicationEvent(
    scope: Scope,
    produto: Produto,
    requestId: string,
    executor?: DbQueryExecutor,
  ): Promise<void>;
  claimPublicationEvents(
    scope: Scope,
    options: { limit: number; leaseMs: number },
    executor?: DbQueryExecutor,
  ): Promise<ProdutoPublicationEvent[]>;
  confirmPublicationEvent(
    scope: Scope,
    eventId: string,
    leaseToken: string,
    executor?: DbQueryExecutor,
  ): Promise<{ event: ProdutoPublicationEvent; receipt: 'confirmed' | 'already_published' } | null>;
  failPublicationEvent(
    scope: Scope,
    eventId: string,
    leaseToken: string,
    errorMessage: string,
    executor?: DbQueryExecutor,
  ): Promise<ProdutoPublicationEvent | null>;
  reprocessPublicationEvent(
    scope: Scope,
    eventId: string,
    executor?: DbQueryExecutor,
  ): Promise<ProdutoPublicationEvent | null>;
  listPublicationEvents(
    scope: Scope,
    options: { status?: OutboxEventStatus; produtoId?: string; limit: number; offset: number },
    executor?: DbQueryExecutor,
  ): Promise<{ rows: ProdutoPublicationEvent[]; total: number }>;
  countPublicationEventsByStatus(
    scope: Scope,
    options?: { produtoId?: string },
    executor?: DbQueryExecutor,
  ): Promise<Record<OutboxEventStatus, number>>;
  discardPublicationEvent(
    scope: Scope,
    eventId: string,
    executor?: DbQueryExecutor,
  ): Promise<ProdutoPublicationEvent | null>;
  listVariants(scope: Scope, produtoId: string, executor?: DbQueryExecutor): Promise<ProdutoVariante[]>;
  listEquivalents(scope: Scope, produtoId: string, executor?: DbQueryExecutor): Promise<ProdutoEquivalente[]>;
  listCanais(scope: Scope, produtoId: string, executor?: DbQueryExecutor): Promise<ProdutoCanal[]>;
  createCanal(scope: Scope, produtoId: string, data: ProdutoCanalCreate, actorId: string, executor?: DbQueryExecutor): Promise<ProdutoCanal>;
  updateCanal(scope: Scope, produtoId: string, canalId: string, data: ProdutoCanalUpdate, actorId: string, executor?: DbQueryExecutor): Promise<ProdutoCanal | null>;
  deactivateCanal(scope: Scope, produtoId: string, canalId: string, actorId: string, executor?: DbQueryExecutor): Promise<ProdutoCanal | null>;
  createVariant(scope: Scope, produtoId: string, data: ProdutoVarianteCreate, executor?: DbQueryExecutor): Promise<ProdutoVariante>;
  updateVariant(scope: Scope, produtoId: string, variantId: string, data: ProdutoVarianteUpdate, executor?: DbQueryExecutor): Promise<ProdutoVariante | null>;
  deactivateVariant(scope: Scope, produtoId: string, variantId: string, executor?: DbQueryExecutor): Promise<ProdutoVariante | null>;
  createEquivalent(scope: Scope, produtoId: string, data: ProdutoEquivalenteCreate, executor?: DbQueryExecutor): Promise<ProdutoEquivalente>;
  updateEquivalent(scope: Scope, produtoId: string, equivalentId: string, data: ProdutoEquivalenteUpdate, executor?: DbQueryExecutor): Promise<ProdutoEquivalente | null>;
  deactivateEquivalent(scope: Scope, produtoId: string, equivalentId: string, executor?: DbQueryExecutor): Promise<ProdutoEquivalente | null>;
  listMidias(scope: Scope, produtoId: string, executor?: DbQueryExecutor, page?: { limit: number; offset: number }): Promise<ProdutoMidia[]>;
  listExpiredReservedMidias(scope: Scope, limit: number, executor?: DbQueryExecutor): Promise<Array<{ id: string; produto_id: string }>>;
  nextMidiaVersion(scope: Scope, produtoId: string, executor?: DbQueryExecutor): Promise<number>;
  createMidia(scope: Scope, produtoId: string, data: ProdutoMidiaCreate, executor?: DbQueryExecutor): Promise<ProdutoMidia | null>;
  deactivateMidia(scope: Scope, produtoId: string, midiaId: string, executor?: DbQueryExecutor): Promise<ProdutoMidia | null>;
  reserveMidia(scope: Scope, produtoId: string, data: ProdutoMidiaCreate, attempt: ProdutoMidiaUploadAttempt, executor?: DbQueryExecutor): Promise<ProdutoMidia | null>;
  getReservedMidia(scope: Scope, produtoId: string, midiaId: string, attemptId: string, actorId: string, executor?: DbQueryExecutor): Promise<ProdutoMidia | null>;
  confirmReservedMidia(scope: Scope, produtoId: string, midiaId: string, attemptId: string, actorId: string, executor?: DbQueryExecutor): Promise<ProdutoMidia | null>;
  rejectExpiredReservedMidia(scope: Scope, produtoId: string, midiaId: string, executor?: DbQueryExecutor): Promise<ProdutoMidia | null>;
  getMidiaForScan(scope: Scope, produtoId: string, midiaId: string, executor?: DbQueryExecutor): Promise<ProdutoMidia | null>;
  recordMidiaScan(scope: Scope, produtoId: string, midiaId: string, storageKey: string, version: number, evidence: ProdutoMidiaScanEvidence, executor?: DbQueryExecutor): Promise<ProdutoMidia | null>;

}

function buildProduto(scope: Scope, data: ProdutoCreate, id: string, ts: string): Produto {
  return {
    origem:data.origem ?? null, codigo_legado:data.codigo_legado ?? null, legacy_id:data.legacy_id ?? null,
    source_system:data.source_system ?? null, migration_batch:data.migration_batch ?? null,
    id,
    group_id: scope.groupId,
    empresa_id: data.empresa_id ?? scope.empresaId ?? null,
    codigo: data.codigo ?? null,
    codigo_barras: data.codigo_barras ?? null,
    descricao: data.descricao,
    nome: data.nome ?? data.descricao,
    tipo_item: data.tipo_item ?? 'Revenda',
    tipo_aco: data.tipo_aco ?? null,
    eh_bitola: data.eh_bitola ?? false,
    peso_teorico_kg_m: data.peso_teorico_kg_m ?? 0,
    bitola_diametro_mm: data.bitola_diametro_mm ?? 0,
    comprimento_barra_padrao_m: data.comprimento_barra_padrao_m ?? 12,
    unidade_medida_id: data.unidade_medida_id ?? null,
    unidade_medida: data.unidade_medida ?? data.unidade_principal ?? null,
    unidade_principal: data.unidade_principal ?? data.unidade_medida ?? null,
    unidades_secundarias: data.unidades_secundarias ?? [],
    fatores_conversao: data.fatores_conversao ?? {},
    grupo_produto_id: data.grupo_produto_id ?? null,
    grupo_legado: data.grupo_legado ?? null,
    marca_id: data.marca_id ?? null,
    setor_atividade_id: data.setor_atividade_id ?? null,
    peso_liquido_kg: data.peso_liquido_kg ?? 0,
    peso_bruto_kg: data.peso_bruto_kg ?? 0,
    altura_cm: data.altura_cm ?? 0,
    largura_cm: data.largura_cm ?? 0,
    comprimento_cm: data.comprimento_cm ?? 0,
    volume_m3: data.volume_m3 ?? 0,
    ncm: data.ncm ?? null,
    cest: data.cest ?? null,
    origem_mercadoria: data.origem_mercadoria ?? null,
    status: data.status ?? 'Ativo',
    foto_produto_url: data.foto_produto_url ?? null,
    ativo: data.ativo ?? true,
    material: data.material ?? null,
    liga: data.liga ?? null,
    norma_tecnica: data.norma_tecnica ?? null,
    descricao_tecnica: data.descricao_tecnica ?? null,
    descricao_comercial: data.descricao_comercial ?? null,
    titulo_seo: data.titulo_seo ?? null,
    descricao_seo: data.descricao_seo ?? null,
    embalagem_tipo: data.embalagem_tipo ?? null,
    multiplo_venda: data.multiplo_venda ?? 1,
    quantidade_minima_venda: data.quantidade_minima_venda ?? 0,
    permite_fracionamento: data.permite_fracionamento ?? false,
    workflow_status: 'RASCUNHO',
    created_at: ts,
    updated_at: ts,
  };
}

export class InMemoryProdutoRepository implements ProdutoRepository {
  constructor(readonly empresaLinksEnabled=false) {}
  private readonly empresaLinks=new Map<string,ProdutoEmpresa>();
  private readonly rows = new Map<string, Produto>();
  private readonly variants = new Map<string, ProdutoVariante>();
  private readonly equivalents = new Map<string, ProdutoEquivalente>();
  private readonly canais = new Map<string, ProdutoCanal>();
  private readonly midias = new Map<string, ProdutoMidia>();

  private readonly publicationEvents: ProdutoPublicationEvent[] = [];
  private transactionQueue: Promise<void> = Promise.resolve();
  /** Serializa claims concorrentes (paridade SKIP LOCKED do Postgres). */
  private claimQueue: Promise<void> = Promise.resolve();
  async withTransaction<T>(fn: (executor?: DbQueryExecutor) => Promise<T>): Promise<T> {
    const previous = this.transactionQueue;
    let release = () => {};
    this.transactionQueue = new Promise<void>((resolve) => { release = resolve; });
    await previous;
    const snapshot = structuredClone([...this.rows.entries()]);
    const linksSnapshot=structuredClone([...this.empresaLinks.entries()]);
    const eventsSnapshot = structuredClone(this.publicationEvents);
    const variantsSnapshot = structuredClone([...this.variants.entries()]);
    const equivalentsSnapshot = structuredClone([...this.equivalents.entries()]);
    const canaisSnapshot = structuredClone([...this.canais.entries()]);
    const midiasSnapshot = structuredClone([...this.midias.entries()]);
    try {
      return await fn();
    } catch (error) {
      this.empresaLinks.clear();for(const [key,row] of linksSnapshot)this.empresaLinks.set(key,row);
      this.rows.clear();
      for (const [id, row] of snapshot) this.rows.set(id, row);
      this.publicationEvents.length = 0;
      this.variants.clear();
      for (const [id, row] of variantsSnapshot) this.variants.set(id, row);
      this.equivalents.clear();
      for (const [id, row] of equivalentsSnapshot) this.equivalents.set(id, row);
      this.canais.clear();
      for (const [id, row] of canaisSnapshot) this.canais.set(id, row);
      this.midias.clear();
      for (const [id, row] of midiasSnapshot) this.midias.set(id, row);
      this.publicationEvents.push(...eventsSnapshot);
      throw error;
    } finally {
      release();
    }
  }

  seed(rows: Produto[]) {
    for (const row of rows) this.rows.set(row.id, row);
  }

  private matches(filter: ProdutoListFilter, r: Produto): boolean {
    if (r.group_id !== filter.groupId) return false;
    if(filter.forOperation&&(!this.empresaLinksEnabled||!filter.empresaId))return false;
    if (filter.empresaId && r.empresa_id !== filter.empresaId &&
        !(filter.forCatalog && !filter.forOperation && r.empresa_id === null)) {
      const link=this.empresaLinks.get(`${filter.groupId}:${filter.empresaId}:${r.id}`);
      if(!filter.forOperation||r.empresa_id!==null||!r.ativo||!link?.ativo||!link.habilitado_operacao)return false;
    }
    // Default operacional: ativo=true (paridade com Postgres). Combinado com group_id.
    const ativoFilter = filter.forOperation?true:typeof filter.ativo === 'boolean' ? filter.ativo : true;
    if (r.ativo !== ativoFilter) return false;
    if (filter.codigo && String(r.codigo || '').toLowerCase() !== filter.codigo.toLowerCase()) return false;
    if (filter.codigoBarras && String(r.codigo_barras || '').toLowerCase() !== filter.codigoBarras.toLowerCase()) {
      return false;
    }
    if (filter.search) {
      const term = filter.search.toLowerCase();
      const fields = [r.descricao, r.codigo, r.nome, r.codigo_barras,
        r.material, r.liga, r.norma_tecnica];
      if (!fields.some((value) => String(value ?? '').toLowerCase().includes(term))) return false;
    }
    return true;
  }

  async list(filter: Scope & ListOptions): Promise<Produto[]> {
    const page = await this.listPage({ ...filter, offset: 0 });
    return page.rows;
  }

  async listPage(filter: ProdutoListFilter, _executor?: DbQueryExecutor): Promise<{ rows: Produto[]; total: number }> {
    const all = [...this.rows.values()].filter((r) => this.matches(filter, r))
      .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id));
    const total = all.length;
    if (filter.forCatalog && filter.limit === 0) return { rows: [], total };
    const offset = Math.max(filter.offset ?? 0, 0);
    const limit = Math.min(Math.max(filter.limit ?? 50, 1), 200);
    return { rows: all.slice(offset, offset + limit), total };
  }

  async getById(
    scope: Scope,
    id: string,
    _executor?: DbQueryExecutor,
    _options?: ProdutoReadOptions,
  ): Promise<Produto | null> {
    const row = this.rows.get(id);
    if (!row || row.group_id !== scope.groupId) return null;
    if (scope.empresaId && row.empresa_id !== scope.empresaId) return null;
    return row;
  }
  async getForOperation(scope:Scope,id:string) {
    if(!scope.empresaId)return null;
    const owned=await this.getById(scope,id);if(owned)return owned;
    if(!this.empresaLinksEnabled)return null;
    const master=this.rows.get(id),link=await this.getEmpresaLink(scope,id);
    return master?.group_id===scope.groupId&&master.empresa_id===null&&master.ativo&&link?.ativo&&link.habilitado_operacao?structuredClone(master):null;
  }
  async getEmpresaLink(scope:Scope,id:string) {return structuredClone(this.empresaLinks.get(`${scope.groupId}:${scope.empresaId}:${id}`)??null);}
  async saveEmpresaLink(scope:Scope,id:string,data:{ativo:boolean;habilitado_operacao:boolean;expected_version:number},actor:string) {
    const key=`${scope.groupId}:${scope.empresaId}:${id}`,before=this.empresaLinks.get(key);
    if((before?.version??0)!==data.expected_version)return null;
    const row:ProdutoEmpresa={id:before?.id??randomUUID(),group_id:scope.groupId,empresa_id:scope.empresaId!,produto_id:id,
      ativo:data.ativo,habilitado_operacao:data.habilitado_operacao,version:(before?.version??0)+1,created_by:before?.created_by??actor,updated_by:actor};
    this.empresaLinks.set(key,row);return structuredClone(row);
  }

  async create(scope: Scope, data: ProdutoCreate, _executor?: DbQueryExecutor): Promise<Produto> {
    if (data.source_system && data.codigo_legado && [...this.rows.values()].some(row =>
      row.group_id === scope.groupId && row.source_system === data.source_system && row.codigo_legado === data.codigo_legado)) {
      throw new Error('unique constraint produtos_legacy_identity_uidx');
    }
    const ts = nowIso();
    const row = buildProduto(scope, data, randomUUID(), ts);
    // conflict: codigo no mesmo grupo
    if (row.codigo) {
      const dup = [...this.rows.values()].find(
        (r) => r.group_id === scope.groupId && r.codigo && r.codigo.toLowerCase() === row.codigo!.toLowerCase(),
      );
      if (dup) throw new Error('unique constraint produtos codigo');
    }
    this.rows.set(row.id, row);
    return row;
  }

  async findByLegacyIdentity(groupId: string, sourceSystem: string, codigoLegado: string) {
    const matches = [...this.rows.values()].filter(row => row.group_id === groupId
      && row.source_system === sourceSystem && row.codigo_legado === codigoLegado);
    if (matches.length > 1) throw new AppError(409,'LEGACY_RECONCILIATION_REQUIRED','Ambiguous imported identity');
    return matches[0] ?? null;
  }

  async update(scope: Scope, id: string, data: ProdutoUpdate, _executor?: DbQueryExecutor): Promise<Produto | null> {
    const current = await this.getById(scope, id, _executor);
    if (!current) return null;
    const next: Produto = {
      ...current,
      ...data,
      empresa_id: data.empresa_id === undefined ? current.empresa_id : data.empresa_id,
      unidades_secundarias: data.unidades_secundarias === undefined
        ? current.unidades_secundarias
        : data.unidades_secundarias,
      fatores_conversao: data.fatores_conversao === undefined
        ? current.fatores_conversao
        : data.fatores_conversao,
      updated_at: nowIso(),
    };
    if (next.codigo) {
      const dup = [...this.rows.values()].find(
        (r) => r.id !== id && r.group_id === scope.groupId
          && r.codigo && r.codigo.toLowerCase() === next.codigo!.toLowerCase(),
      );
      if (dup) throw new Error('unique constraint produtos codigo');
    }
    if (next.source_system && next.codigo_legado && [...this.rows.values()].some(row =>
      row.id !== id && row.group_id === scope.groupId && row.source_system === next.source_system && row.codigo_legado === next.codigo_legado)) {
      throw new Error('unique constraint produtos_legacy_identity_uidx');
    }
    this.rows.set(id, next);
    return next;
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
    const current = await this.getById(scope, id, executor);
    if (!current) return null;
    const next = { ...current, workflow_status: status, updated_at: nowIso() };
    this.rows.set(id, next);
    return structuredClone(next);
  }

  async appendPublicationEvent(
    scope: Scope,
    produto: Produto,
    requestId: string,
    _executor?: DbQueryExecutor,
  ): Promise<void> {
    if (produto.group_id !== scope.groupId || (scope.empresaId && produto.empresa_id !== scope.empresaId)) {
      throw new Error('TENANT_FK_MISMATCH');
    }
    if (this.publicationEvents.some((event) => event.groupId === scope.groupId
      && event.produtoId === produto.id && event.requestId === requestId)) {
      return;
    }
    this.publicationEvents.push(createPendingPublicationEvent({
      groupId: scope.groupId,
      empresaId: produto.empresa_id,
      produtoId: produto.id,
      requestId,
      payload: buildProdutoCatalogProjection(produto) as unknown as Record<string, unknown>,
    }));
  }

  async claimPublicationEvents(
    scope: Scope,
    options: { limit: number; leaseMs: number },
  ): Promise<ProdutoPublicationEvent[]> {
    const previous = this.claimQueue;
    let release = () => {};
    this.claimQueue = new Promise<void>((resolve) => { release = resolve; });
    await previous;
    try {
      if (!scope.empresaId) return [];
      const now = Date.now();
      const lockedUntil = new Date(now + options.leaseMs).toISOString();
      const claimed: ProdutoPublicationEvent[] = [];
      const sorted = [...this.publicationEvents]
        .filter((row) => row.groupId === scope.groupId && row.empresaId === scope.empresaId
          && row.eventType === 'produto.publicado'
          && row.attempts < row.maxAttempts
          && (row.nextAttemptAt == null || Date.parse(row.nextAttemptAt) <= now)
          && (
            ((row.status === 'pending' || row.status === 'retry')
              && (row.lockedUntil == null || Date.parse(row.lockedUntil) <= now))
            || (row.status === 'processing' && row.lockedUntil != null && Date.parse(row.lockedUntil) <= now)
          ))
        .sort((a, b) => a.id.localeCompare(b.id));
      for (const row of sorted) {
        if (claimed.length >= options.limit) break;
        const next: ProdutoPublicationEvent = {
          ...row,
          status: 'processing',
          attempts: row.attempts + 1,
          lockedUntil,
          nextAttemptAt: null,
          errorMessage: null,
        };
        const index = this.publicationEvents.findIndex((event) => event.id === row.id);
        this.publicationEvents[index] = next;
        claimed.push(structuredClone(next));
      }
      return claimed;
    } finally {
      release();
    }
  }

  async confirmPublicationEvent(
    scope: Scope,
    eventId: string,
    leaseToken: string,
  ): Promise<{ event: ProdutoPublicationEvent; receipt: 'confirmed' | 'already_published' } | null> {
    const current = this.publicationEvents.find((row) => row.id === eventId);
    if (!current || current.groupId !== scope.groupId || current.empresaId !== scope.empresaId) return null;
    if (current.status === 'published') {
      return { event: structuredClone(current), receipt: 'already_published' };
    }
    if (current.status !== 'processing') return null;
    try {
      assertOutboxLeaseToken(current.id, current.lockedUntil, leaseToken);
    } catch {
      return null;
    }
    const next: ProdutoPublicationEvent = {
      ...current,
      status: 'published',
      publishedAt: nowIso(),
      lockedUntil: null,
      nextAttemptAt: null,
      errorMessage: null,
    };
    const index = this.publicationEvents.findIndex((event) => event.id === eventId);
    this.publicationEvents[index] = next;
    return { event: structuredClone(next), receipt: 'confirmed' };
  }

  async failPublicationEvent(
    scope: Scope,
    eventId: string,
    leaseToken: string,
    errorMessage: string,
  ): Promise<ProdutoPublicationEvent | null> {
    const current = this.publicationEvents.find((row) => row.id === eventId);
    if (!current || current.groupId !== scope.groupId || current.empresaId !== scope.empresaId) return null;
    if (current.status !== 'processing') return null;
    try {
      assertOutboxLeaseToken(current.id, current.lockedUntil, leaseToken);
    } catch {
      return null;
    }
    const exhausted = current.attempts >= current.maxAttempts;
    const next: ProdutoPublicationEvent = {
      ...current,
      status: exhausted ? 'dead_letter' : 'retry',
      lockedUntil: null,
      nextAttemptAt: exhausted ? null : computeOutboxRetryAt(current.attempts),
      deadLetterAt: exhausted ? nowIso() : null,
      errorMessage,
    };
    const index = this.publicationEvents.findIndex((event) => event.id === eventId);
    this.publicationEvents[index] = next;
    return structuredClone(next);
  }

  async reprocessPublicationEvent(
    scope: Scope,
    eventId: string,
  ): Promise<ProdutoPublicationEvent | null> {
    const current = this.publicationEvents.find((row) => row.id === eventId);
    if (!current || current.groupId !== scope.groupId || current.empresaId !== scope.empresaId) return null;
    if (current.status !== 'dead_letter') return null;
    const next: ProdutoPublicationEvent = {
      ...current,
      status: 'pending',
      attempts: 0,
      lockedUntil: null,
      nextAttemptAt: null,
      deadLetterAt: null,
      errorMessage: null,
      publishedAt: null,
    };
    const index = this.publicationEvents.findIndex((event) => event.id === eventId);
    this.publicationEvents[index] = next;
    return structuredClone(next);
  }

  async listPublicationEvents(
    scope: Scope,
    options: { status?: OutboxEventStatus; produtoId?: string; limit: number; offset: number },
  ): Promise<{ rows: ProdutoPublicationEvent[]; total: number }> {
    if (!scope.empresaId) return { rows: [], total: 0 };
    const filtered = this.publicationEvents
      .filter((row) => row.groupId === scope.groupId && row.empresaId === scope.empresaId
        && row.eventType === 'produto.publicado'
        && (options.status == null || row.status === options.status)
        && (options.produtoId == null || row.produtoId === options.produtoId))
      .sort((a, b) => {
        const aTime = a.deadLetterAt || a.publishedAt || a.nextAttemptAt || a.lockedUntil || '';
        const bTime = b.deadLetterAt || b.publishedAt || b.nextAttemptAt || b.lockedUntil || '';
        return bTime.localeCompare(aTime) || b.id.localeCompare(a.id);
      });
    return {
      total: filtered.length,
      rows: filtered.slice(options.offset, options.offset + options.limit).map((row) => structuredClone(row)),
    };
  }

  async countPublicationEventsByStatus(
    scope: Scope,
    options: { produtoId?: string } = {},
  ): Promise<Record<OutboxEventStatus, number>> {
    const base: Record<OutboxEventStatus, number> = {
      pending: 0, processing: 0, published: 0, retry: 0, dead_letter: 0, cancelled: 0,
    };
    if (!scope.empresaId) return base;
    for (const row of this.publicationEvents) {
      if (row.groupId !== scope.groupId || row.empresaId !== scope.empresaId || row.eventType !== 'produto.publicado') continue;
      if (options.produtoId && row.produtoId !== options.produtoId) continue;
      base[row.status] += 1;
    }
    return base;
  }

  async discardPublicationEvent(
    scope: Scope,
    eventId: string,
  ): Promise<ProdutoPublicationEvent | null> {
    const current = this.publicationEvents.find((row) => row.id === eventId);
    if (!current || current.groupId !== scope.groupId || current.empresaId !== scope.empresaId) return null;
    if (current.status !== 'dead_letter') return null;
    const next: ProdutoPublicationEvent = {
      ...current,
      status: 'cancelled',
      lockedUntil: null,
      nextAttemptAt: null,
      errorMessage: current.errorMessage,
    };
    const index = this.publicationEvents.findIndex((event) => event.id === eventId);
    this.publicationEvents[index] = next;
    return structuredClone(next);
  }

  async listVariants(scope: Scope, produtoId: string): Promise<ProdutoVariante[]> {    return structuredClone([...this.variants.values()].filter((row) => row.ativo && row.group_id === scope.groupId
      && row.produto_id === produtoId && (!scope.empresaId || row.empresa_id === scope.empresaId))
      .sort((a, b) => a.sku.localeCompare(b.sku) || a.id.localeCompare(b.id)));
  }

  async createVariant(scope: Scope, produtoId: string, data: ProdutoVarianteCreate): Promise<ProdutoVariante> {
    if ([...this.variants.values()].some((row) => row.group_id === scope.groupId && row.sku.toLowerCase() === data.sku.toLowerCase())) {
      throw new Error('unique constraint produto_variantes sku');
    }
    const row: ProdutoVariante = { id: randomUUID(), group_id: scope.groupId, empresa_id: scope.empresaId ?? null,
      produto_id: produtoId, sku: data.sku, nome: data.nome ?? null, atributos: data.atributos, ativo: true };
    this.variants.set(row.id, structuredClone(row));
    return structuredClone(row);
  }

  async updateVariant(scope: Scope, produtoId: string, variantId: string, data: ProdutoVarianteUpdate): Promise<ProdutoVariante | null> {
    const current = this.variants.get(variantId);
    if (!current || !current.ativo || current.group_id !== scope.groupId || current.produto_id !== produtoId
      || (scope.empresaId && current.empresa_id !== scope.empresaId)) return null;
    if (data.sku && [...this.variants.values()].some((row) => row.id !== variantId
      && row.group_id === scope.groupId && row.sku.toLowerCase() === data.sku!.toLowerCase())) {
      throw new Error('unique constraint produto_variantes sku');
    }
    const next = { ...current, ...data };
    this.variants.set(variantId, structuredClone(next));
    return structuredClone(next);
  }

  async deactivateVariant(scope: Scope, produtoId: string, variantId: string): Promise<ProdutoVariante | null> {
    const current = await this.updateVariant(scope, produtoId, variantId, { });
    if (!current || !current.ativo) return null;
    const next = { ...current, ativo: false };
    this.variants.set(variantId, next);
    return structuredClone(next);

  }
  async listEquivalents(scope: Scope, produtoId: string): Promise<ProdutoEquivalente[]> {
    return structuredClone([...this.equivalents.values()].filter((row) => row.ativo && row.group_id === scope.groupId
      && row.produto_id === produtoId && (!scope.empresaId || row.empresa_id === scope.empresaId))
      .sort((a, b) => a.tipo.localeCompare(b.tipo)
        || a.produto_equivalente_id.localeCompare(b.produto_equivalente_id) || a.id.localeCompare(b.id)));
  }

  async createEquivalent(scope: Scope, produtoId: string, data: ProdutoEquivalenteCreate): Promise<ProdutoEquivalente> {
    if ([...this.equivalents.values()].some((row) => row.group_id === scope.groupId
      && row.produto_id === produtoId && row.produto_equivalente_id === data.produto_equivalente_id
      && row.tipo === data.tipo)) throw new Error('unique constraint produto_equivalentes');

    if (produtoId === data.produto_equivalente_id) throw new Error('check constraint produto equivalente self');
    const row: ProdutoEquivalente = { id: randomUUID(), group_id: scope.groupId, empresa_id: scope.empresaId ?? null,
      produto_id: produtoId, produto_equivalente_id: data.produto_equivalente_id, tipo: data.tipo,
      direcional: data.direcional, aprovado: data.aprovado, ativo: true };
    this.equivalents.set(row.id, structuredClone(row));
    return structuredClone(row);
  }

  async updateEquivalent(scope: Scope, produtoId: string, equivalentId: string, data: ProdutoEquivalenteUpdate): Promise<ProdutoEquivalente | null> {
    const current = this.equivalents.get(equivalentId);
    if (!current || !current.ativo || current.group_id !== scope.groupId || current.produto_id !== produtoId
      || (scope.empresaId && current.empresa_id !== scope.empresaId)) return null;
    if ([...this.equivalents.values()].some((row) => row.id !== equivalentId
      && row.group_id === scope.groupId && row.produto_id === produtoId
      && row.produto_equivalente_id === current.produto_equivalente_id && row.tipo === (data.tipo ?? current.tipo))) {
      throw new Error('unique constraint produto_equivalentes');
    }
    const next = { ...current, ...data };
    this.equivalents.set(equivalentId, structuredClone(next));
    return structuredClone(next);
  }

  async deactivateEquivalent(scope: Scope, produtoId: string, equivalentId: string): Promise<ProdutoEquivalente | null> {
    const current = this.equivalents.get(equivalentId);
    if (!current || !current.ativo || current.group_id !== scope.groupId || current.produto_id !== produtoId
      || (scope.empresaId && current.empresa_id !== scope.empresaId)) return null;
    const next = { ...current, ativo: false };
    this.equivalents.set(equivalentId, next);
    return structuredClone(next);
  }

  async listMidias(scope: Scope, produtoId: string, _executor?: DbQueryExecutor, page?: { limit: number; offset: number }): Promise<ProdutoMidia[]> {
    const rows = [...this.midias.values()].filter((row) => row.ativo && row.status !== 'PENDENTE_UPLOAD' && row.group_id === scope.groupId
      && row.produto_id === produtoId && (!scope.empresaId || row.empresa_id === scope.empresaId))
      .sort((a, b) => a.versao - b.versao || a.id.localeCompare(b.id));
    return structuredClone(page ? rows.slice(page.offset, page.offset + page.limit) : rows);
  }
  async listExpiredReservedMidias(scope: Scope, limit: number): Promise<Array<{ id: string; produto_id: string }>> {
    if (!scope.empresaId) return [];
    const now = Date.now();
    return [...this.midias.values()]
      .filter((row) => row.group_id === scope.groupId && row.empresa_id === scope.empresaId
        && row.ativo && row.status === 'PENDENTE_UPLOAD' && row.upload_expires_at
        && Date.parse(row.upload_expires_at) <= now)
      .sort((a, b) => a.upload_expires_at!.localeCompare(b.upload_expires_at!) || a.id.localeCompare(b.id))
      .slice(0, limit).map((row) => ({ id: row.id, produto_id: row.produto_id }));
  }

  async nextMidiaVersion(scope: Scope, produtoId: string): Promise<number> {
    const versions = [...this.midias.values()]
      .filter((row) => row.group_id === scope.groupId && row.empresa_id === scope.empresaId && row.produto_id === produtoId)
      .map((row) => row.versao);
    return Math.max(0, ...versions) + 1;
  }


  async createMidia(scope: Scope, produtoId: string, data: ProdutoMidiaCreate): Promise<ProdutoMidia | null> {
    const produto = await this.getById(scope, produtoId);
    if (!produto || !produto.ativo || !scope.empresaId || produto.empresa_id !== scope.empresaId) return null;
    const parsed = produtoMidiaCreateSchema.parse(data);
    const prefix = `groups/${scope.groupId}/companies/${scope.empresaId}/products/${produtoId}/`;
    if (!parsed.storage_key.startsWith(prefix)) throw new Error('TENANT_FK_MISMATCH');
    if ([...this.midias.values()].some((row) => row.group_id === scope.groupId
      && row.storage_key === parsed.storage_key)) {
      throw new Error('unique constraint produto_midias storage_key');
    }
    const row: ProdutoMidia = {
      id: randomUUID(), group_id: scope.groupId, empresa_id: scope.empresaId, produto_id: produtoId,
      ...parsed, status: 'QUARENTENA', principal: false, ativo: true,
    };
    this.midias.set(row.id, structuredClone(row));
    return structuredClone(row);
  }
  async reserveMidia(scope: Scope, produtoId: string, data: ProdutoMidiaCreate, attempt: ProdutoMidiaUploadAttempt): Promise<ProdutoMidia | null> {
    const produto = await this.getById(scope, produtoId);
    if (!produto || !produto.ativo || !scope.empresaId || produto.empresa_id !== scope.empresaId) return null;
    const parsed = produtoMidiaCreateSchema.parse(data);
    const prefix = `groups/${scope.groupId}/companies/${scope.empresaId}/products/${produtoId}/`;
    if (!parsed.storage_key.startsWith(prefix)) throw new Error('TENANT_FK_MISMATCH');
    if (!attempt.id || !attempt.actorId || !attempt.requestId || !Number.isFinite(Date.parse(attempt.expiresAt))
      || Date.parse(attempt.expiresAt) <= Date.now()) throw new Error('MEDIA_ATTEMPT_INVALID');
    if ([...this.midias.values()].some((row) => row.group_id === scope.groupId
      && (row.storage_key === parsed.storage_key || row.upload_attempt_id === attempt.id))) {
      throw new Error('unique constraint produto_midias reservation');
    }
    const row: ProdutoMidia = {
      id: randomUUID(), group_id: scope.groupId, empresa_id: scope.empresaId, produto_id: produtoId,
      ...parsed, status: 'PENDENTE_UPLOAD', principal: false, ativo: true,
      upload_attempt_id: attempt.id, upload_actor_id: attempt.actorId,
      upload_request_id: attempt.requestId, upload_expires_at: attempt.expiresAt,
    };
    this.midias.set(row.id, structuredClone(row));
    return structuredClone(row);
  }

  async getReservedMidia(scope: Scope, produtoId: string, midiaId: string, attemptId: string, actorId: string): Promise<ProdutoMidia | null> {
    const row = this.midias.get(midiaId);
    return row && row.ativo && row.status === 'PENDENTE_UPLOAD'
      && row.group_id === scope.groupId && row.empresa_id === scope.empresaId
      && row.produto_id === produtoId && row.upload_attempt_id === attemptId
      && row.upload_actor_id === actorId ? structuredClone(row) : null;
  }

  async confirmReservedMidia(scope: Scope, produtoId: string, midiaId: string, attemptId: string, actorId: string): Promise<ProdutoMidia | null> {
    const row = await this.getReservedMidia(scope, produtoId, midiaId, attemptId, actorId);
    if (!row || !row.upload_expires_at || Date.parse(row.upload_expires_at) <= Date.now()) return null;
    const next: ProdutoMidia = { ...row, status: 'QUARENTENA' };
    this.midias.set(midiaId, structuredClone(next));
    return structuredClone(next);
  }

  async rejectExpiredReservedMidia(scope: Scope, produtoId: string, midiaId: string): Promise<ProdutoMidia | null> {
    const row = this.midias.get(midiaId);
    if (!scope.empresaId || !row || row.group_id !== scope.groupId || row.empresa_id !== scope.empresaId
      || row.produto_id !== produtoId || !row.ativo || row.status !== 'PENDENTE_UPLOAD'
      || !row.upload_expires_at || Date.parse(row.upload_expires_at) > Date.now()) return null;
    const next: ProdutoMidia = { ...row, status: 'REJEITADO', ativo: false, principal: false };
    this.midias.set(midiaId, structuredClone(next));
    return structuredClone(next);
  }


  async deactivateMidia(scope: Scope, produtoId: string, midiaId: string): Promise<ProdutoMidia | null> {
    const current = this.midias.get(midiaId);
    if (!current || !current.ativo || current.group_id !== scope.groupId || current.produto_id !== produtoId
      || !scope.empresaId || current.empresa_id !== scope.empresaId) return null;
    const next: ProdutoMidia = { ...current, ativo: false, status: 'INATIVO', principal: false };
    this.midias.set(midiaId, structuredClone(next));
    return structuredClone(next);
  }

  async getMidiaForScan(scope: Scope, produtoId: string, midiaId: string): Promise<ProdutoMidia | null> {
    const row = this.midias.get(midiaId);
    return row && scope.empresaId && row.group_id === scope.groupId && row.empresa_id === scope.empresaId
      && row.produto_id === produtoId && row.ativo && row.status === 'QUARENTENA'
      ? structuredClone(row) : null;
  }

  async recordMidiaScan(scope: Scope, produtoId: string, midiaId: string, storageKey: string, version: number, evidence: ProdutoMidiaScanEvidence): Promise<ProdutoMidia | null> {
    const row = await this.getMidiaForScan(scope, produtoId, midiaId);
    if (!row || row.storage_key !== storageKey || row.versao !== version || row.sha256 !== evidence.sha256
      || !['CLEAN', 'INFECTED'].includes(evidence.verdict) || !evidence.scanner.trim()
      || evidence.scanner.length > 80 || !Number.isFinite(Date.parse(evidence.scannedAt))) return null;
    const next: ProdutoMidia = {
      ...row, scan_verdict: evidence.verdict, scan_scanner: evidence.scanner,
      scan_sha256: evidence.sha256, scanned_at: evidence.scannedAt,
    };
    this.midias.set(midiaId, structuredClone(next));
    return structuredClone(next);
  }

  async listCanais(scope: Scope, produtoId: string): Promise<ProdutoCanal[]> {
    if (!scope.empresaId) return [];
    return [...this.canais.values()]
      .filter((row) => row.group_id === scope.groupId && row.empresa_id === scope.empresaId && row.produto_id === produtoId && row.ativo)
      .sort((a, b) => a.canal.localeCompare(b.canal) || a.id.localeCompare(b.id))
      .map((row) => structuredClone(row));
  }

  async createCanal(scope: Scope, produtoId: string, data: ProdutoCanalCreate, _actorId: string): Promise<ProdutoCanal> {
    if (!scope.empresaId) throw new Error('EMPRESA_ID_REQUIRED');
    const produto = this.rows.get(produtoId);
    if (!produto || !produto.ativo || produto.group_id !== scope.groupId || produto.empresa_id !== scope.empresaId) {
      throw new Error('TENANT_FK_MISMATCH');
    }
    if ([...this.canais.values()].some((row) => row.group_id === scope.groupId && row.empresa_id === scope.empresaId
      && ((row.produto_id === produtoId && row.canal === data.canal)
        || (data.sku && row.canal === data.canal && row.sku?.toLowerCase() === data.sku.toLowerCase())))) {
      throw new Error('duplicate key value violates unique constraint produto_canais');
    }
    const timestamp = nowIso();
    const row: ProdutoCanal = { id: randomUUID(), group_id: scope.groupId, empresa_id: scope.empresaId,
      produto_id: produtoId, canal: data.canal, sku: data.sku ?? null, nome: data.nome ?? null,
      descricao: data.descricao ?? null, status: 'RASCUNHO', ativo: true, created_at: timestamp, updated_at: timestamp };
    this.canais.set(row.id, structuredClone(row));
    return structuredClone(row);
  }

  async updateCanal(scope: Scope, produtoId: string, canalId: string, data: ProdutoCanalUpdate, _actorId: string): Promise<ProdutoCanal | null> {
    const current = this.canais.get(canalId);
    if (!current || !current.ativo || !scope.empresaId || current.group_id !== scope.groupId
      || current.empresa_id !== scope.empresaId || current.produto_id !== produtoId) return null;
    if (data.sku && [...this.canais.values()].some((row) => row.id !== canalId && row.group_id === scope.groupId
      && row.empresa_id === scope.empresaId && row.canal === current.canal && row.sku?.toLowerCase() === data.sku!.toLowerCase())) {
      throw new Error('duplicate key value violates unique constraint produto_canais_sku');
    }
    const row = { ...current, ...data, updated_at: nowIso() };
    this.canais.set(canalId, structuredClone(row));
    return structuredClone(row);
  }

  async deactivateCanal(scope: Scope, produtoId: string, canalId: string, _actorId: string): Promise<ProdutoCanal | null> {
    const current = this.canais.get(canalId);
    if (!current || !current.ativo || !scope.empresaId || current.group_id !== scope.groupId
      || current.empresa_id !== scope.empresaId || current.produto_id !== produtoId) return null;
    const row = { ...current, ativo: false, updated_at: nowIso() };
    this.canais.set(canalId, structuredClone(row));
    return structuredClone(row);
  }

  /** Resumo sincrono para testes de emissao (nao substitui listagem paginada tenant-scoped). */
  listPublicationEventSummaries() {
    return structuredClone(this.publicationEvents.map((event) => ({
      groupId: event.groupId,
      empresaId: event.empresaId,
      produtoId: event.produtoId,
      requestId: event.requestId,
    })));
  }
}

export function createInMemoryProdutoRepo(empresaLinksEnabled=false) {
  return new InMemoryProdutoRepository(empresaLinksEnabled);
}
