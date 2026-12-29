import { z } from 'zod';

const baseFields = {
  empresa_id: z.string().uuid().optional().nullable(),
  ativo: z.boolean(),
};

const unidadeSchema = z.object({
  ...baseFields,
  sigla: z.string().trim().min(1).max(20),
  nome_completo: z.string().trim().min(1).max(120),
  tipo_grandeza: z.string().trim().max(60),
  unidade_base_conversao: z.string().trim().max(20).optional().nullable(),
  fator_conversao_para_base: z.number().finite(),
  permite_conversao: z.boolean(),
  usa_em_estoque: z.boolean(),
  usa_em_compras: z.boolean(),
  usa_em_vendas: z.boolean(),
});

export const unidadeCreateSchema = unidadeSchema.extend({
  ativo: unidadeSchema.shape.ativo.default(true),
  tipo_grandeza: unidadeSchema.shape.tipo_grandeza.default('Unidade'),
  fator_conversao_para_base: unidadeSchema.shape.fator_conversao_para_base.default(1),
  permite_conversao: unidadeSchema.shape.permite_conversao.default(true),
  usa_em_estoque: unidadeSchema.shape.usa_em_estoque.default(true),
  usa_em_compras: unidadeSchema.shape.usa_em_compras.default(true),
  usa_em_vendas: unidadeSchema.shape.usa_em_vendas.default(true),
});
export const unidadeUpdateSchema = unidadeSchema.partial();
export type UnidadeCreate = z.infer<typeof unidadeCreateSchema>;
export type UnidadeUpdate = z.infer<typeof unidadeUpdateSchema>;
export type UnidadeMedida = {
  id: string;
  group_id: string;
  empresa_id: string | null;
  codigo: string | null;
  sigla: string;
  nome_completo: string;
  tipo_grandeza: string;
  unidade_base_conversao: string | null;
  fator_conversao_para_base: number;
  permite_conversao: boolean;
  usa_em_estoque: boolean;
  usa_em_compras: boolean;
  usa_em_vendas: boolean;
  ativo: boolean;
  created_at: string;
  updated_at: string;
};

export const unidadeCreateSchemaWithCodigo = unidadeCreateSchema.extend({
  codigo: z.string().trim().max(64).optional().nullable(),
});

const grupoProdutoSchema = z.object({
  ...baseFields,
  nome_grupo: z.string().trim().min(1).max(200),
  codigo: z.string().trim().max(64).optional().nullable(),
  natureza: z.string().trim().max(60),
  ncm_padrao: z.string().trim().max(20).optional().nullable(),
  margem_sugerida: z.number().finite().nullable(),
  icone: z.string().trim().max(80).optional().nullable(),
  cor: z.string().trim().max(32).optional().nullable(),
  observacoes: z.string().trim().max(2000).optional().nullable(),
});

export const grupoProdutoCreateSchema = grupoProdutoSchema.extend({
  ativo: grupoProdutoSchema.shape.ativo.default(true),
  natureza: grupoProdutoSchema.shape.natureza.default('Revenda'),
  margem_sugerida: grupoProdutoSchema.shape.margem_sugerida.default(0),
});
export const grupoProdutoUpdateSchema = grupoProdutoSchema.partial();
export type GrupoProdutoCreate = z.infer<typeof grupoProdutoCreateSchema>;
export type GrupoProdutoUpdate = z.infer<typeof grupoProdutoUpdateSchema>;
export type GrupoProduto = {
  id: string;
  group_id: string;
  empresa_id: string | null;
  nome_grupo: string;
  codigo: string | null;
  natureza: string;
  ncm_padrao: string | null;
  margem_sugerida: number | null;
  icone: string | null;
  cor: string | null;
  observacoes: string | null;
  ativo: boolean;
  created_at: string;
  updated_at: string;
};

const setorSchema = z.object({
  ...baseFields,
  nome: z.string().trim().min(1).max(200),
  codigo: z.string().trim().max(64).optional().nullable(),
  descricao: z.string().trim().max(2000).optional().nullable(),
  tipo_operacao: z.string().trim().max(60),
  icone: z.string().trim().max(80).optional().nullable(),
  cor: z.string().trim().max(32).optional().nullable(),
});

export const setorCreateSchema = setorSchema.extend({
  ativo: setorSchema.shape.ativo.default(true),
  tipo_operacao: setorSchema.shape.tipo_operacao.default('Revenda'),
});
export const setorUpdateSchema = setorSchema.partial();
export type SetorCreate = z.infer<typeof setorCreateSchema>;
export type SetorUpdate = z.infer<typeof setorUpdateSchema>;
export type SetorAtividade = {
  id: string;
  group_id: string;
  empresa_id: string | null;
  codigo: string | null;
  nome: string;
  descricao: string | null;
  tipo_operacao: string;
  icone: string | null;
  cor: string | null;
  ativo: boolean;
  created_at: string;
  updated_at: string;
};

// Produto types moved to produtoTypes.ts (ERP-RUNTIME-03)
export {
  produtoCreateSchema,
  produtoUpdateSchema,
  PRODUTO_FORBIDDEN_OPERATIONAL_FIELDS,
  type Produto,
  type ProdutoCreate,
  type ProdutoUpdate,
} from './produtoTypes.js';
