import { AppError } from '../api/errors.js';
import { projectClienteMasterExtras } from './clienteMasterExtras.js';
import { clienteOperacaoLinkSchema } from './clienteTypes.js';
import { randomUUID } from 'node:crypto';
import type { ListOptions, Scope, TenantEntityRepository } from '../services/tenantCrudService.js';
import { normalizeDocumento } from '../db/documentoValidators.js';
import type { DbQueryExecutor } from '../db/client.js';
import type { CadastroBulkRow } from '../services/cadastroBulkPolicy.js';
import type {
  Cliente,
  ClienteListItem,
  ClienteCreate,
  ClienteEmpresa,
  ClienteEmpresaCreate,
  ClienteEmpresaUpdate,
  ClienteUpdate,
} from './clienteTypes.js';

function nowIso() { return new Date().toISOString(); }

export type ClienteListFilter = Scope & ListOptions & {
  operacao?: boolean;
  clienteEmpresaId?: string;
  offset?: number;
  codigo?: string;
  documento?: string;
  orderBy?: 'codigo' | 'nome';
  orderDir?: 'asc' | 'desc';
};

export type ClienteEmpresaListFilter = Scope & ListOptions & {
  clienteId: string;
  empresaId?: string;
  situacaoComercial?: string;
  bloqueado?: boolean;
  offset?: number;
  orderBy?: 'empresa' | 'situacao' | 'created_at';
  orderDir?: 'asc' | 'desc';
};

export interface ClienteRepository extends TenantEntityRepository<Cliente, ClienteCreate, ClienteUpdate> {
  prepareExport?(scope: Scope, executor: DbQueryExecutor): Promise<() => Promise<void>>;
  getBulkSnapshot?(scope: Scope, id: string, executor: DbQueryExecutor): Promise<CadastroBulkRow | null>;
  withTransaction<T>(fn: (executor?: DbQueryExecutor) => Promise<T>): Promise<T>;
  create(
    scope: Scope,
    data: ClienteCreate,
    actorId?: string | null,
    executor?: DbQueryExecutor,
  ): Promise<Cliente>;
  getById(scope: Scope,id:string,executor?:DbQueryExecutor,options?:{forUpdate?:boolean}):Promise<Cliente|null>;
  update(scope:Scope,id:string,data:ClienteUpdate,executor?:DbQueryExecutor):Promise<Cliente|null>;
  softDelete(scope:Scope,id:string,executor?:DbQueryExecutor):Promise<Cliente|null>;
  listPage(filter: ClienteListFilter, executor?: DbQueryExecutor,
    exportOptions?: { ids?: readonly string[]; exactEmpresa: true }): Promise<{ rows: ClienteListItem[]; total: number }>;
  findByDocumento(groupId: string, documentoNormalizado: string,executor?:DbQueryExecutor): Promise<Cliente | null>;
  findByLegacyIdentity(groupId: string, sourceSystem: string, codigoLegado: string): Promise<Cliente | null>;
  restore(scope: Scope, id: string,executor?:DbQueryExecutor): Promise<Cliente | null>;
  listEmpresaLinks(filter: ClienteEmpresaListFilter): Promise<{ rows: ClienteEmpresa[]; total: number }>;
  getEmpresaLinkById(scope: Scope, linkId: string, executor?: DbQueryExecutor): Promise<ClienteEmpresa | null>;
  getEmpresaLink(
    scope: Scope,
    clienteId: string,
    empresaId: string,
    executor?: DbQueryExecutor,
  ): Promise<ClienteEmpresa | null>;
  createEmpresaLink(
    scope: Scope,
    clienteId: string,
    empresaId: string,
    data: ClienteEmpresaCreate,
    actorId?: string | null,
    executor?: DbQueryExecutor,
  ): Promise<{ row: ClienteEmpresa; created: boolean }>;
  updateEmpresaLink(
    scope: Scope,
    clienteId: string,
    empresaId: string,
    data: ClienteEmpresaUpdate,
    actorId?: string | null,
    executor?: DbQueryExecutor,
  ): Promise<ClienteEmpresa | null>;
  setEmpresaLinkBlocked(
    scope: Scope,
    clienteId: string,
    empresaId: string,
    blocked: boolean,
    actorId?: string | null,
    motivo?: string | null,
    executor?: DbQueryExecutor,
  ): Promise<ClienteEmpresa | null>;
  softDeleteEmpresaLink(
    scope: Scope,
    clienteId: string,
    empresaId: string,
    actorId?: string | null,
    executor?: DbQueryExecutor,
  ): Promise<ClienteEmpresa | null>;
  restoreEmpresaLink(
    scope: Scope,
    clienteId: string,
    empresaId: string,
    actorId?: string | null,
    executor?: DbQueryExecutor,
  ): Promise<ClienteEmpresa | null>;
}

function displayName(data: ClienteCreate | Cliente): string | null {
  if ('tipo' in data && data.tipo === 'Pessoa Jurídica') {
    return (data as ClienteCreate).razao_social || (data as Cliente).nome_fantasia || (data as Cliente).nome || null;
  }
  return (data as ClienteCreate).nome || (data as Cliente).razao_social || null;
}

function buildCliente(
  scope: Scope,
  data: ClienteCreate,
  id: string,
  codigo: string,
  ts: string,
  actors: { createdBy?: string | null; updatedBy?: string | null },
): Cliente {
  const raw = data.documento ?? data.cpf_cnpj ?? '';
  const docNorm = normalizeDocumento(raw) || null;
  return {
    id,
    ...projectClienteMasterExtras(data),
    group_id: scope.groupId,
    empresa_id: data.empresa_id ?? scope.empresaId ?? null,
    codigo,
    tipo: data.tipo,
    documento: raw ? String(raw).trim() : docNorm,
    documento_normalizado: docNorm,
    nome: data.nome ?? (data.tipo === 'Pessoa Física' ? displayName(data) : null),
    razao_social: data.razao_social ?? null,
    nome_fantasia: data.nome_fantasia ?? null,
    nome_social: data.nome_social ?? null,
    inscricao_estadual: data.inscricao_estadual ?? null,
    inscricao_municipal: data.inscricao_municipal ?? null,
    email: data.email ?? null,
    telefone: data.telefone ?? null,
    celular: data.celular ?? null,
    contatos: null,
    status: data.status ?? 'Ativo',
    origem: data.origem ?? 'ERP',
    codigo_legado: data.codigo_legado ?? null,
    legacy_id: data.legacy_id ?? null,
    source_system: data.source_system ?? null,
    migration_batch: data.migration_batch ?? null,
    observacoes: data.observacoes ?? null,
    ativo: data.ativo ?? true,
    created_by: actors.createdBy ?? null,
    updated_by: actors.updatedBy ?? null,
    created_at: ts,
    updated_at: ts,
  };
}

export class InMemoryClienteRepository implements ClienteRepository {
  private readonly rows = new Map<string, Cliente>();
  private readonly sequences = new Map<string, number>();
  private readonly empresaLinks = new Map<string, ClienteEmpresa>();

  private transactionQueue:Promise<void> = Promise.resolve();
  async withTransaction<T>(fn: (executor?: DbQueryExecutor) => Promise<T>): Promise<T> {
    const previous=this.transactionQueue;let release=()=>{};
    this.transactionQueue=new Promise<void>(resolve=>{release=resolve;});await previous;
    const rowsSnapshot = new Map(this.rows);
    const sequencesSnapshot = new Map(this.sequences);
    const linksSnapshot = new Map(this.empresaLinks);
    try {
      return await fn(undefined);
    } catch (error) {
      this.rows.clear();
      rowsSnapshot.forEach((value, key) => this.rows.set(key, value));
      this.sequences.clear();
      sequencesSnapshot.forEach((value, key) => this.sequences.set(key, value));
      this.empresaLinks.clear();
      linksSnapshot.forEach((value, key) => this.empresaLinks.set(key, value));
      throw error;
    } finally { release(); }
  }

  seed(rows: Cliente[]) {
    for (const row of rows) this.rows.set(row.id, row);
  }

  private nextCodigo(groupId: string): string {
    const key = `${groupId}:Cliente`;
    const next = (this.sequences.get(key) ?? 1);
    this.sequences.set(key, next + 1);
    return String(next).padStart(6, '0');
  }

  private matches(filter: ClienteListFilter, r: Cliente): boolean {
    if (r.group_id !== filter.groupId) return false;
    if (filter.empresaId && r.empresa_id && r.empresa_id !== filter.empresaId) {
      // identidade no grupo: listagem por empresa ainda vê clientes do grupo;
      // filtro empresa restringe apenas quando solicitado e cliente tem empresa preferencial
      // Para isolamento de listagem operacional: se empresaId no scope, não bloquear identidade do grupo
    }
    const ativoFilter = typeof filter.ativo === 'boolean' ? filter.ativo : true;
    if (r.ativo !== ativoFilter) return false;
    if (filter.codigo && String(r.codigo) !== filter.codigo) return false;
    if (filter.documento) {
      const d = normalizeDocumento(filter.documento);
      if (r.documento_normalizado !== d) return false;
    }
    if (filter.search) {
      const q = filter.search.toLowerCase();
      const docQ = normalizeDocumento(filter.search);
      const hay = `${r.codigo} ${r.nome || ''} ${r.razao_social || ''} ${r.nome_fantasia || ''} ${r.email || ''} ${r.telefone || ''} ${r.celular || ''} ${r.documento_normalizado || ''}`.toLowerCase();
      if (!hay.includes(q) && !(docQ && r.documento_normalizado?.includes(docQ))) return false;
    }
    return true;
  }

  async list(filter: Scope & ListOptions): Promise<Cliente[]> {
    const page = await this.listPage({ ...filter, offset: 0 });
    return page.rows;
  }

  async listPage(filter: ClienteListFilter): Promise<{ rows: ClienteListItem[]; total: number }> {
    if (filter.clienteEmpresaId && !filter.operacao) {
      throw new AppError(422, 'VALIDATION_ERROR', 'Exact relationship requires operational scope');
    }
    let all: ClienteListItem[] = [...this.rows.values()].filter((r) => this.matches(filter, r));
    if (filter.operacao) {
      if (!filter.empresaId || filter.ativo === false) throw new AppError(422, 'CLIENTE_OPERATIONAL_SCOPE_REQUIRED', 'Active company scope required');
      all = all.flatMap(row => {
        const links = [...this.empresaLinks.values()].filter(link => link.group_id === filter.groupId
          && link.empresa_id === filter.empresaId && link.cliente_id === row.id && link.elegivel_operacao);
        if (filter.clienteEmpresaId && !links.some(link => link.id === filter.clienteEmpresaId)) return [];
        if (links.length > 1) throw new AppError(409, 'CLIENTE_OPERATIONAL_LINK_AMBIGUOUS', 'Ambiguous operational customer link');
        return links.length === 1 ? [{ ...row, empresa_operacao: clienteOperacaoLinkSchema.parse(links[0]) }] : [];
      });
    }
    if (!filter.operacao && filter.limit === 0) return { rows: [], total: all.length };
    const orderBy = filter.orderBy ?? 'codigo';
    const dir = filter.orderDir === 'desc' ? -1 : 1;
    all.sort((a, b) => {
      if (orderBy === 'nome') {
        const an = (a.nome || a.razao_social || '').toLowerCase();
        const bn = (b.nome || b.razao_social || '').toLowerCase();
        return an < bn ? -1 * dir : an > bn ? 1 * dir : 0;
      }
      const an = Number(a.codigo.replace(/\D/g, '')) || 0;
      const bn = Number(b.codigo.replace(/\D/g, '')) || 0;
      return (an - bn) * dir;
    });
    const total = all.length;
    const offset = Math.max(filter.offset ?? 0, 0);
    const limit = Math.min(Math.max(filter.limit ?? 50, 1), 200);
    return { rows: all.slice(offset, offset + limit), total };
  }

  async getById(scope: Scope, id: string,_executor?:DbQueryExecutor,_options?:{forUpdate?:boolean}): Promise<Cliente | null> {
    const row = this.rows.get(id);
    if (!row || row.group_id !== scope.groupId) return null;
    return structuredClone(row);
  }

  async findByDocumento(groupId: string, documentoNormalizado: string,_executor?:DbQueryExecutor): Promise<Cliente | null> {
    let match: Cliente | null = null;
    for (const row of this.rows.values()) {
      if (row.group_id !== groupId || row.documento_normalizado !== documentoNormalizado) continue;
      if (match) throw new AppError(409, 'LEGACY_RECONCILIATION_REQUIRED', 'Ambiguous customer document');
      match = row;
    }
    return match;
  }

  async create(
    scope: Scope,
    data: ClienteCreate,
    actorId?: string | null,
    _executor?: DbQueryExecutor,
  ): Promise<Cliente> {
    const doc = normalizeDocumento(data.documento ?? data.cpf_cnpj ?? '');
    if (doc) {
      const dup = await this.findByDocumento(scope.groupId, doc);
      if (dup) throw new Error('unique constraint clientes documento');
    }
    if (data.source_system && data.codigo_legado && [...this.rows.values()].some(row =>
      row.group_id === scope.groupId && row.source_system === data.source_system && row.codigo_legado === data.codigo_legado)) {
      throw new Error('unique constraint clientes_legacy_identity_uidx');
    }
    const ts = nowIso();
    const codigo = this.nextCodigo(scope.groupId);
    const row = buildCliente(scope, data, randomUUID(), codigo, ts, {
      createdBy: actorId,
      updatedBy: actorId,
    });
    this.rows.set(row.id, row);
    if (row.empresa_id) {
      const link = this.buildEmpresaLink(
        scope,
        row.id,
        row.empresa_id,
        {},
        actorId,
      );
      this.empresaLinks.set(this.empresaLinkKey(row.id, row.empresa_id), link);
    }
    return row;
  }

  async findByLegacyIdentity(groupId: string, sourceSystem: string, codigoLegado: string) {
    const matches = [...this.rows.values()].filter(row => row.group_id === groupId
      && row.source_system === sourceSystem && row.codigo_legado === codigoLegado);
    if (matches.length > 1) throw new AppError(409,'LEGACY_RECONCILIATION_REQUIRED','Ambiguous imported identity');
    return matches[0] ?? null;
  }

  async update(scope: Scope, id: string, data: ClienteUpdate,_executor?:DbQueryExecutor): Promise<Cliente | null> {
    const current = await this.getById(scope, id);
    if (!current) return null;
    if (data.documento !== undefined || data.cpf_cnpj !== undefined) {
      const raw = data.documento ?? data.cpf_cnpj ?? '';
      const doc = normalizeDocumento(raw);
      if (doc) {
        const dup = await this.findByDocumento(scope.groupId, doc);
        if (dup && dup.id !== id) throw new Error('unique constraint clientes documento');
      }
    }
    const next: Cliente = {
      ...current,
      ...Object.fromEntries(
        Object.entries(data)
          .filter(([k, v]) => k !== 'cpf_cnpj' && k !== 'documento' && k !== 'expectedVersion' && v !== undefined)
          .map(([k, v]) => [k, structuredClone(v)]),
      ),
      updated_at: new Date(Math.max(Date.now(), Date.parse(current.updated_at) + 1)).toISOString(),
    } as Cliente;
    if (data.documento !== undefined || data.cpf_cnpj !== undefined) {
      const raw = data.documento ?? data.cpf_cnpj ?? '';
      const doc = normalizeDocumento(raw);
      next.documento = raw ? String(raw).trim() : doc;
      next.documento_normalizado = doc || null;
    }
    if (next.source_system && next.codigo_legado && [...this.rows.values()].some(row =>
      row.id !== id && row.group_id === scope.groupId && row.source_system === next.source_system && row.codigo_legado === next.codigo_legado)) {
      throw new Error('unique constraint clientes_legacy_identity_uidx');
    }
    this.rows.set(id, next);
    return structuredClone(next);
  }

  softDelete(scope: Scope, id: string,executor?:DbQueryExecutor) {
    return this.update(scope, id, { ativo: false, status: 'Inativo' },executor);
  }

  restore(scope: Scope, id: string,executor?:DbQueryExecutor) {
    return this.update(scope, id, { ativo: true, status: 'Ativo' },executor);
  }

  async listEmpresaLinks(
    filter: ClienteEmpresaListFilter,
  ): Promise<{ rows: ClienteEmpresa[]; total: number }> {
    const ativo = typeof filter.ativo === 'boolean' ? filter.ativo : true;
    const q = String(filter.search ?? '').trim().toLowerCase();
    let rows = [...this.empresaLinks.values()].filter((row) => (
      row.group_id === filter.groupId
      && row.cliente_id === filter.clienteId
      && row.ativo === ativo
      && (!filter.empresaId || row.empresa_id === filter.empresaId)
      && (!filter.situacaoComercial || row.situacao_comercial === filter.situacaoComercial)
      && (typeof filter.bloqueado !== 'boolean' || row.bloqueado === filter.bloqueado)
      && (!q || [
        row.empresa_id,
        row.situacao_comercial,
        row.observacao_comercial,
        row.legacy_id,
        row.legacy_code,
        row.source_system,
      ].some((value) => String(value ?? '').toLowerCase().includes(q)))
    ));
    const direction = filter.orderDir === 'desc' ? -1 : 1;
    const field = filter.orderBy ?? 'created_at';
    rows.sort((a, b) => String(
      field === 'empresa' ? a.empresa_id : field === 'situacao'
        ? a.situacao_comercial : a.created_at,
    ).localeCompare(String(
      field === 'empresa' ? b.empresa_id : field === 'situacao'
        ? b.situacao_comercial : b.created_at,
    )) * direction);
    const total = rows.length;
    const offset = Math.max(filter.offset ?? 0, 0);
    const limit = Math.min(Math.max(filter.limit ?? 50, 1), 200);
    return { rows: rows.slice(offset, offset + limit), total };
  }

  async getEmpresaLinkById(scope: Scope, linkId: string, _executor?: DbQueryExecutor): Promise<ClienteEmpresa | null> {
    const row = [...this.empresaLinks.values()].find((item) => item.id === linkId);
    return row?.group_id === scope.groupId && (!scope.empresaId || row.empresa_id === scope.empresaId) ? structuredClone(row) : null;
  }

  async getEmpresaLink(
    scope: Scope,
    clienteId: string,
    empresaId: string,
    _executor?: DbQueryExecutor,
  ): Promise<ClienteEmpresa | null> {
    const row = this.empresaLinks.get(this.empresaLinkKey(clienteId, empresaId));
    return row?.group_id === scope.groupId ? row : null;
  }

  async createEmpresaLink(
    scope: Scope,
    clienteId: string,
    empresaId: string,
    data: ClienteEmpresaCreate,
    actorId?: string | null,
    _executor?: DbQueryExecutor,
  ): Promise<{ row: ClienteEmpresa; created: boolean }> {
    const key = this.empresaLinkKey(clienteId, empresaId);
    const existing = this.empresaLinks.get(key);
    if (existing) return { row: existing, created: false };
    const row = this.buildEmpresaLink(scope, clienteId, empresaId, data, actorId);
    this.empresaLinks.set(key, row);
    return { row, created: true };
  }

  async updateEmpresaLink(
    scope: Scope,
    clienteId: string,
    empresaId: string,
    data: ClienteEmpresaUpdate,
    actorId?: string | null,
    _executor?: DbQueryExecutor,
  ): Promise<ClienteEmpresa | null> {
    const current = await this.getEmpresaLink(scope, clienteId, empresaId);
    if (!current) return null;
    const next = this.withEligibility({
      ...current,
      ...data,
      updated_by: actorId ?? null,
      updated_at: nowIso(),
    });
    this.empresaLinks.set(this.empresaLinkKey(clienteId, empresaId), next);
    return next;
  }

  async setEmpresaLinkBlocked(
    scope: Scope,
    clienteId: string,
    empresaId: string,
    blocked: boolean,
    actorId?: string | null,
    motivo?: string | null,
    _executor?: DbQueryExecutor,
  ): Promise<ClienteEmpresa | null> {
    const current = await this.getEmpresaLink(scope, clienteId, empresaId);
    if (!current) return null;
    const next = this.withEligibility({
      ...current,
      bloqueado: blocked,
      motivo_bloqueio: blocked ? motivo ?? null : null,
      bloqueado_em: blocked ? nowIso() : null,
      bloqueado_por: blocked ? actorId ?? null : null,
      updated_by: actorId ?? null,
      updated_at: nowIso(),
    });
    this.empresaLinks.set(this.empresaLinkKey(clienteId, empresaId), next);
    return next;
  }

  softDeleteEmpresaLink(
    scope: Scope,
    clienteId: string,
    empresaId: string,
    actorId?: string | null,
    executor?: DbQueryExecutor,
  ) {
    return this.updateEmpresaLink(
      scope,
      clienteId,
      empresaId,
      { ativo: false, situacao_comercial: 'INATIVO', habilitado_operacao: false } as never,
      actorId,
      executor,
    );
  }

  restoreEmpresaLink(
    scope: Scope,
    clienteId: string,
    empresaId: string,
    actorId?: string | null,
    executor?: DbQueryExecutor,
  ) {
    return this.updateEmpresaLink(
      scope,
      clienteId,
      empresaId,
      { ativo: true, situacao_comercial: 'ATIVO', habilitado_operacao: true } as never,
      actorId,
      executor,
    );
  }

  private empresaLinkKey(clienteId: string, empresaId: string) {
    return `${clienteId}:${empresaId}`;
  }

  private withEligibility(row: Omit<ClienteEmpresa, 'elegivel_operacao'>): ClienteEmpresa {
    return {
      ...row,
      elegivel_operacao: row.ativo
        && row.situacao_comercial === 'ATIVO'
        && row.habilitado_operacao
        && !row.bloqueado,
    };
  }

  private buildEmpresaLink(
    scope: Scope,
    clienteId: string,
    empresaId: string,
    data: Partial<ClienteEmpresaCreate>,
    actorId?: string | null,
  ): ClienteEmpresa {
    const timestamp = nowIso();
    return this.withEligibility({
      id: randomUUID(),
      group_id: scope.groupId,
      cliente_id: clienteId,
      empresa_id: empresaId,
      ativo: true,
      situacao_comercial: data.situacao_comercial ?? 'ATIVO',
      habilitado_operacao: data.habilitado_operacao ?? true,
      bloqueado: false,
      motivo_bloqueio: null,
      bloqueado_em: null,
      bloqueado_por: null,
      observacao_comercial: data.observacao_comercial ?? null,
      tabela_preco_id: data.tabela_preco_id ?? null,
      condicao_pagamento_id: data.condicao_pagamento_id ?? null,
      origem: data.origem ?? 'ERP',
      legacy_id: data.legacy_id ?? null,
      legacy_code: data.legacy_code ?? null,
      source_system: data.source_system ?? null,
      migration_batch: data.migration_batch ?? null,
      imported_at: data.imported_at ?? null,
      created_by: actorId ?? null,
      updated_by: actorId ?? null,
      created_at: timestamp,
      updated_at: timestamp,
    });
  }
}

export function createInMemoryClienteRepo() {
  return new InMemoryClienteRepository();
}
