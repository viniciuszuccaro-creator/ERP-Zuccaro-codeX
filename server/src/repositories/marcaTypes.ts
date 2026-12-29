import type { DbQueryExecutor } from '../db/client.js';
import { z } from 'zod';

export const uuidSchema = z.string().uuid();

export type Marca = {
  id: string;
  group_id: string;
  empresa_id: string | null;
  codigo: string | null;
  codigo_origem: string | null;
  nome_marca: string;
  descricao: string | null;
  cnpj: string | null;
  pais_origem: string | null;
  site: string | null;
  logo_url: string | null;
  categoria: string | null;
  fornecedor_id: string | null;
  certificacoes: unknown[];
  ativo: boolean;
  created_at: string;
  updated_at: string;
};

const marcaSchema = z.object({
  nome_marca: z.string().trim().min(1).max(200),
  codigo: z.string().trim().max(64).optional().nullable(),
  codigo_origem: z.string().trim().max(64).optional().nullable(),
  descricao: z.string().trim().max(2000).optional().nullable(),
  cnpj: z.string().trim().max(18).optional().nullable(),
  pais_origem: z.string().trim().max(120).optional().nullable(),
  site: z.string().trim().max(500).optional().nullable(),
  logo_url: z.string().trim().max(1000).optional().nullable(),
  categoria: z.string().trim().max(120).optional().nullable(),
  fornecedor_id: z.string().uuid().optional().nullable(),
  certificacoes: z.array(z.unknown()),
  ativo: z.boolean(),
  empresa_id: z.string().uuid().optional().nullable(),
});

export const marcaCreateSchema = marcaSchema.extend({
  certificacoes: marcaSchema.shape.certificacoes.default([]),
  ativo: marcaSchema.shape.ativo.default(true),
});

export const marcaUpdateSchema = marcaSchema.partial();

export type MarcaCreateInput = z.infer<typeof marcaCreateSchema>;
export type MarcaUpdateInput = z.infer<typeof marcaUpdateSchema>;

export type MarcaListFilter = {
  groupId: string;
  empresaId?: string | null;
  ativo?: boolean;
  search?: string;
  limit?: number;
};

export interface MarcaRepository {
  list(filter: MarcaListFilter, executor?: DbQueryExecutor): Promise<Marca[]>;
  getById(scope: { groupId: string; empresaId?: string | null }, id: string, executor?: DbQueryExecutor, forUpdate?: boolean): Promise<Marca | null>;
  create(scope: { groupId: string; empresaId?: string | null }, data: MarcaCreateInput, executor?: DbQueryExecutor): Promise<Marca>;
  update(scope: { groupId: string; empresaId?: string | null }, id: string, data: MarcaUpdateInput, executor?: DbQueryExecutor): Promise<Marca | null>;
  softDelete(scope: { groupId: string; empresaId?: string | null }, id: string, executor?: DbQueryExecutor): Promise<Marca | null>;
}
