import type { DbClient, DbQueryExecutor } from '../db/client.js';
import { reserveEntityCodigo } from './reserveEntityCodigo.js';
import { fornecedorPatchFields, fornecedorRowSchema, type FornecedorImport, type Fornecedor, type FornecedorPatch } from './fornecedorTypes.js';

/** Existing master fields, not a second entity store or opaque payload table. */
export class PostgresFornecedorRepository {
  constructor(readonly db: DbClient) {}

  async list(groupId: string, search: string, limit: number, offset: number, q: DbQueryExecutor) {
    type ListItem = Pick<Fornecedor, 'id' | 'codigo' | 'nome' | 'razao_social' | 'nome_fantasia' | 'status' | 'ativo'>;
    const { rows: [page] } = await q.query<{ items: ListItem[]; total: string }>(
      `WITH matching AS (
         SELECT id,codigo,nome,razao_social,nome_fantasia,status,ativo FROM fornecedores
         WHERE group_id=$1 AND ($2='' OR strpos(lower(concat_ws(' ',codigo,nome,razao_social,nome_fantasia)),lower($2))>0)
       ), page AS (
         SELECT * FROM matching ORDER BY ($2 <> '' AND lower(codigo) = lower($2)) DESC, codigo, id LIMIT $3 OFFSET $4
       )
       SELECT coalesce(json_agg(page ORDER BY ($2 <> '' AND lower(codigo) = lower($2)) DESC, codigo, id), '[]'::json) AS items,
         (SELECT count(*) FROM matching) AS total
       FROM page`, [groupId, search, limit, offset]);
    const total = Number(page.total);
    return { items: page.items, total, hasMore: offset + page.items.length < total };
  }

  async count(groupId: string, q: DbQueryExecutor) {
    const { rows } = await q.query<{ total: string; ativos: string }>(
      'SELECT count(*) AS total, count(*) FILTER (WHERE ativo) AS ativos FROM fornecedores WHERE group_id=$1',
      [groupId]);
    return { total: Number(rows[0].total), ativos: Number(rows[0].ativos) };
  }

  async byIdentity(groupId: string, source: string, legacy: string, q: DbQueryExecutor) {
    const r = await q.query('SELECT * FROM fornecedores WHERE group_id=$1 AND source_system=$2 AND codigo_legado=$3 FOR UPDATE',
      [groupId, source, legacy]);
    return r.rows[0] ? this.decode(r.rows[0]) : null;
  }
  async byId(groupId: string, id: string, q: DbQueryExecutor, lock = true) {
    const r = await q.query('SELECT * FROM fornecedores WHERE group_id=$1 AND id=$2' + (lock ? ' FOR UPDATE' : ''), [groupId, id]);
    return r.rows[0] ? this.decode(r.rows[0]) : null;
  }
  async conflict(groupId: string, data: FornecedorImport, q: DbQueryExecutor) {
    return (await q.query('SELECT id FROM fornecedores WHERE group_id=$1 AND (cpf_cnpj=$2 OR codigo=$3) LIMIT 1',
      [groupId, data.cpf_cnpj, data.codigo])).rows.length > 0;
  }
  async importCheckpoint(groupId: string, id: string, q: DbQueryExecutor) {
    const { rows } = await q.query<{ after_data: {
      import_postimage_sha256?: string; revision?: number; source_system?: string; migration_batch?: string;
    } | null }>(`SELECT after_data FROM audit_logs
      WHERE group_id=$1 AND empresa_id IS NULL AND entity='Fornecedor' AND entity_id=$2 AND action='create'
      LIMIT 2`, [groupId, id]);
    return rows.length === 1 ? rows[0].after_data : null;
  }
  async create(groupId: string, actor: string, data: FornecedorImport, q: DbQueryExecutor): Promise<Fornecedor> {
    const codigo = await reserveEntityCodigo({ db: q, groupId, entityName: 'fornecedor',
      table: 'fornecedores', incomingCodigo: data.codigo });
    const fields = Object.keys(data);
    const values = Object.values({ ...data, codigo });
    const sql = `INSERT INTO fornecedores (${fields.join(',')},group_id,created_by,updated_by,ativo,origem)
      VALUES (${values.map((_, i) => '$' + (i + 1)).join(',')},$${values.length + 1},$${values.length + 2},$${values.length + 2},$${values.length + 3},'MIGRACAO') RETURNING *`;
    const r = await q.query(sql, [...values, groupId, actor, data.status === 'Ativo']);
    if (r.rowCount !== 1) throw new Error('FORNECEDOR_INSERT_FAILED');
    return this.decode(r.rows[0]);
  }
  async update(groupId: string, actor: string, id: string, revision: number,
    data: Pick<Fornecedor, keyof FornecedorPatch>, fields: (keyof FornecedorPatch)[], q: DbQueryExecutor) {
    if (!fields.length || fields.some(field => !Object.hasOwn(fornecedorPatchFields.shape, field))) {
      throw new Error('FORNECEDOR_INVALID_UPDATE_FIELDS');
    }
    const assignments = fields.map((field, index) => `"${field}"=$${index + 5}`);
    const result = await q.query(`UPDATE fornecedores SET ${assignments.join(', ')},
      updated_by=$1, updated_at=now(), revision=revision+1
      WHERE group_id=$2 AND id=$3 AND revision=$4 RETURNING *`,
    [actor, groupId, id, revision, ...fields.map(field => data[field])]);
    return result.rows[0] ? this.decode(result.rows[0]) : null;
  }
  async deactivate(groupId: string, actor: string, id: string, revision: number, q: DbQueryExecutor) {
    const r = await q.query(`UPDATE fornecedores SET ativo=false,status='Inativo',updated_by=$1,
      updated_at=now(),revision=revision+1 WHERE group_id=$2 AND id=$3 AND revision=$4 RETURNING *`,
    [actor, groupId, id, revision]);
    if (r.rowCount !== 1) throw new Error('FORNECEDOR_REVISION_CONFLICT');
    return this.decode(r.rows[0]);
  }
  private decode(value: unknown): Fornecedor {
    // Parse the business projection separately: its strict schema rejects unknown input.
    const row = fornecedorRowSchema.safeParse(value);
    if (!row.success) throw new Error('FORNECEDOR_DATABASE_ROW_INVALID');
    return row.data;
  }
}
