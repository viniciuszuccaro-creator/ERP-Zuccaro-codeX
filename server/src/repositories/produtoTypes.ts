import { z } from 'zod';
import { CLIENTE_ORIGENS } from './clienteTypes.js';
export const produtoEmpresaSchema=z.object({ativo:z.boolean(),habilitado_operacao:z.boolean(),expected_version:z.number().int().min(0)})
  .strict().refine(v=>v.ativo||!v.habilitado_operacao,'Inactive link cannot enable operations');
export type ProdutoEmpresa={id:string;group_id:string;empresa_id:string;produto_id:string;ativo:boolean;habilitado_operacao:boolean;version:number;created_by:string;updated_by:string};

const nonNegativeNumber = z.number().finite().min(0);
const conversionFactors = z.record(z.string(), z.number().finite().positive());
const secondaryUnits = z.array(z.string().trim().min(1).max(40))
  .max(40)
  .transform((values) => {
    const seen = new Set<string>();
    return values.filter((value) => {
      const key = value.toLocaleUpperCase('pt-BR');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  });

const baseFields = {
  empresa_id: z.string().uuid().optional().nullable(),
  ativo: z.boolean(),
};

export const PRODUTO_TIPOS_CANONICOS = Object.freeze({
  REVENDA: 'Revenda',
  MATERIA_PRIMA: 'Matéria-Prima Produção',
  COMPONENTE: 'Componente',
  INTERMEDIARIO: 'Intermediário',
  FABRICADO: 'Produto Acabado',
  KIT: 'Kit',
  SERVICO: 'Serviço',
  RETALHO: 'Retalho',
  SUCATA: 'Sucata',
  CONSUMO_INTERNO: 'Consumo Interno',
} as const);

export type ProdutoTipoCanonico = typeof PRODUTO_TIPOS_CANONICOS[keyof typeof PRODUTO_TIPOS_CANONICOS];

const PRODUTO_TIPO_ALIASES = new Map<string, string>([
  ['REVENDA', PRODUTO_TIPOS_CANONICOS.REVENDA],
  ['MATERIA PRIMA', PRODUTO_TIPOS_CANONICOS.MATERIA_PRIMA],
  ['MATERIA PRIMA PRODUCAO', PRODUTO_TIPOS_CANONICOS.MATERIA_PRIMA],
  ['COMPONENTE', PRODUTO_TIPOS_CANONICOS.COMPONENTE],
  ['INTERMEDIARIO', PRODUTO_TIPOS_CANONICOS.INTERMEDIARIO],
  ['FABRICADO', PRODUTO_TIPOS_CANONICOS.FABRICADO],
  ['PRODUTO ACABADO', PRODUTO_TIPOS_CANONICOS.FABRICADO],
  ['KIT', PRODUTO_TIPOS_CANONICOS.KIT],
  ['SERVICO', PRODUTO_TIPOS_CANONICOS.SERVICO],
  ['RETALHO', PRODUTO_TIPOS_CANONICOS.RETALHO],
  ['SUCATA', PRODUTO_TIPOS_CANONICOS.SUCATA],
  ['CONSUMO INTERNO', PRODUTO_TIPOS_CANONICOS.CONSUMO_INTERNO],
]);

function produtoTipoAlias(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase();
}

/**
 * Normaliza somente aliases conhecidos. Valores legados desconhecidos permanecem
 * intactos para evitar reclassificação silenciosa durante a transição do PIM.
 */
export function normalizeProdutoTipoItem(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return PRODUTO_TIPOS_CANONICOS.REVENDA;
  return PRODUTO_TIPO_ALIASES.get(produtoTipoAlias(trimmed)) ?? trimmed;
}

const PRODUTO_TIPOS_VALUES = new Set<string>(Object.values(PRODUTO_TIPOS_CANONICOS));

export function isProdutoTipoCanonico(value: string) {
  return PRODUTO_TIPOS_VALUES.has(normalizeProdutoTipoItem(value));
}

/** Campos MASTER DATA do Produto (RUNTIME-03). Sem estoque/custo/preço/fiscal operacional. */
const produtoSchema = z.object({
  ...baseFields,
  origem: z.enum(CLIENTE_ORIGENS).optional().nullable(),
  codigo_legado: z.string().trim().min(1).max(80).optional().nullable(),
  legacy_id: z.string().trim().max(120).optional().nullable(),
  source_system: z.string().trim().min(1).max(80).optional().nullable(),
  migration_batch: z.string().trim().max(80).optional().nullable(),
  codigo: z.string().trim().max(80).optional().nullable(),
  codigo_barras: z.string().trim().max(64).optional().nullable(),
  descricao: z.string().trim().min(1).max(500),
  material: z.string().trim().min(1).max(120).optional().nullable(),
  liga: z.string().trim().min(1).max(80).optional().nullable(),
  norma_tecnica: z.string().trim().min(1).max(120).optional().nullable(),
  descricao_tecnica: z.string().trim().max(10000).optional().nullable(),
  descricao_comercial: z.string().trim().max(10000).optional().nullable(),
  titulo_seo: z.string().trim().max(180).optional().nullable(),
  descricao_seo: z.string().trim().max(500).optional().nullable(),
  embalagem_tipo: z.string().trim().max(120).optional().nullable(),
  multiplo_venda: z.number().finite().positive(),
  quantidade_minima_venda: nonNegativeNumber,
  permite_fracionamento: z.boolean(),
  nome: z.string().trim().max(500).optional().nullable(),
  tipo_item: z.string().trim().max(80).transform(normalizeProdutoTipoItem),
  tipo_aco: z.string().trim().max(40).optional().nullable(),
  eh_bitola: z.boolean(),
  peso_teorico_kg_m: nonNegativeNumber,
  bitola_diametro_mm: nonNegativeNumber,
  comprimento_barra_padrao_m: nonNegativeNumber,
  unidade_medida_id: z.string().uuid().optional().nullable(),
  unidade_medida: z.string().trim().max(20).optional().nullable(),
  unidade_principal: z.string().trim().max(20).optional().nullable(),
  unidades_secundarias: secondaryUnits,
  fatores_conversao: conversionFactors,
  grupo_produto_id: z.string().uuid().optional().nullable(),
  grupo_legado: z.string().trim().max(120).optional().nullable(),
  marca_id: z.string().uuid().optional().nullable(),
  setor_atividade_id: z.string().uuid().optional().nullable(),
  peso_liquido_kg: nonNegativeNumber,
  peso_bruto_kg: nonNegativeNumber,
  altura_cm: nonNegativeNumber,
  largura_cm: nonNegativeNumber,
  comprimento_cm: nonNegativeNumber,
  volume_m3: nonNegativeNumber,
  ncm: z.string().trim().max(20).optional().nullable(),
  cest: z.string().trim().max(20).optional().nullable(),
  origem_mercadoria: z.string().trim().max(80).optional().nullable(),
  status: z.string().trim().max(40),
  foto_produto_url: z.string().trim().max(1000).optional().nullable(),
}).strict();

export const produtoCreateSchema = produtoSchema.extend({
  ativo: produtoSchema.shape.ativo.default(true),
  unidades_secundarias: produtoSchema.shape.unidades_secundarias.default([]),
  fatores_conversao: produtoSchema.shape.fatores_conversao.default({}),
  multiplo_venda: produtoSchema.shape.multiplo_venda.default(1),
  quantidade_minima_venda: produtoSchema.shape.quantidade_minima_venda.default(0),
  permite_fracionamento: produtoSchema.shape.permite_fracionamento.default(false),
  tipo_item: produtoSchema.shape.tipo_item.default('Revenda'),
  eh_bitola: produtoSchema.shape.eh_bitola.default(false),
  peso_teorico_kg_m: produtoSchema.shape.peso_teorico_kg_m.default(0),
  bitola_diametro_mm: produtoSchema.shape.bitola_diametro_mm.default(0),
  comprimento_barra_padrao_m: produtoSchema.shape.comprimento_barra_padrao_m.default(12),
  peso_liquido_kg: produtoSchema.shape.peso_liquido_kg.default(0),
  peso_bruto_kg: produtoSchema.shape.peso_bruto_kg.default(0),
  altura_cm: produtoSchema.shape.altura_cm.default(0),
  largura_cm: produtoSchema.shape.largura_cm.default(0),
  comprimento_cm: produtoSchema.shape.comprimento_cm.default(0),
  volume_m3: produtoSchema.shape.volume_m3.default(0),
  status: produtoSchema.shape.status.default('Ativo'),
});
export const produtoUpdateSchema = produtoSchema.partial();
export type ProdutoCreate = z.infer<typeof produtoCreateSchema>;
export type ProdutoUpdate = z.infer<typeof produtoUpdateSchema>;

export type Produto = {
  origem?: string | null;
  codigo_legado?: string | null;
  legacy_id?: string | null;
  source_system?: string | null;
  migration_batch?: string | null;
  id: string;
  group_id: string;
  empresa_id: string | null;
  codigo: string | null;
  codigo_barras: string | null;
  descricao: string;
  nome: string | null;
  tipo_item: string;
  tipo_aco: string | null;
  eh_bitola: boolean;
  peso_teorico_kg_m: number;
  bitola_diametro_mm: number;
  comprimento_barra_padrao_m: number;
  unidade_medida_id: string | null;
  unidade_medida: string | null;
  unidade_principal: string | null;
  unidades_secundarias: string[];
  fatores_conversao: Record<string, number>;
  grupo_produto_id: string | null;
  grupo_legado: string | null;
  marca_id: string | null;
  setor_atividade_id: string | null;
  peso_liquido_kg: number;
  peso_bruto_kg: number;
  altura_cm: number;
  largura_cm: number;
  comprimento_cm: number;
  volume_m3: number;
  ncm: string | null;
  cest: string | null;
  origem_mercadoria: string | null;
  status: string;
  foto_produto_url: string | null;
  ativo: boolean;
  created_at: string;
  material: string | null;
  liga: string | null;
  norma_tecnica: string | null;
  descricao_tecnica: string | null;
  descricao_comercial: string | null;
  titulo_seo: string | null;
  descricao_seo: string | null;
  embalagem_tipo: string | null;
  multiplo_venda: number;
  quantidade_minima_venda: number;
  permite_fracionamento: boolean;
  workflow_status: 'RASCUNHO' | 'EM_REVISAO' | 'APROVADO' | 'PUBLICADO' | 'INATIVO';
  updated_at: string;
};

export type ProdutoVariante = {
  id: string; group_id: string; empresa_id: string | null; produto_id: string;
  sku: string; nome: string | null; atributos: Record<string, unknown>; ativo: boolean;
};

export type ProdutoEquivalente = {
  id: string; group_id: string; empresa_id: string | null; produto_id: string;
  produto_equivalente_id: string; tipo: 'EQUIVALENTE' | 'SUBSTITUTO';
  direcional: boolean; aprovado: boolean; ativo: boolean;
};

export const produtoMidiaCreateSchema = z.object({
  storage_key: z.string().trim().min(1).max(1000),
  categoria: z.enum(['IMAGEM', 'VIDEO', 'DESENHO', 'MANUAL', 'CERTIFICADO', 'CAD']),
  nome_arquivo: z.string().trim().min(1).max(255),
  mime_type: z.string().trim().min(1).max(120),
  tamanho_bytes: z.number().int().positive().safe(),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
  versao: z.number().int().positive().default(1),
}).strict();
export type ProdutoMidiaCreate = z.input<typeof produtoMidiaCreateSchema>;
export type ProdutoMidiaUploadAttempt = {
  id: string;
  actorId: string;
  requestId: string;
  expiresAt: string;
};

export type ProdutoMidiaScanEvidence = {
  verdict: 'CLEAN' | 'INFECTED';
  scanner: string;
  sha256: string;
  scannedAt: string;
};
export type ProdutoMidia = {
  id: string; group_id: string; empresa_id: string | null; produto_id: string;
  storage_key: string; categoria: z.infer<typeof produtoMidiaCreateSchema>['categoria'];
  nome_arquivo: string; mime_type: string; tamanho_bytes: number; sha256: string;
  versao: number; status: 'PENDENTE_UPLOAD' | 'QUARENTENA' | 'APROVADO' | 'REJEITADO' | 'INATIVO';
  scan_verdict?: ProdutoMidiaScanEvidence['verdict'] | null;
  scan_scanner?: string | null;
  scan_sha256?: string | null;
  scanned_at?: string | null;
  upload_attempt_id?: string | null; upload_actor_id?: string | null;
  upload_request_id?: string | null; upload_expires_at?: string | null;
  principal: boolean; ativo: boolean;
};

/** Campos proibidos no payload Produto (transactional / operacional). */

const produtoVarianteSchema = z.object({
  sku: z.string().trim().min(1).max(120),
  nome: z.string().trim().min(1).max(240).optional().nullable(),
  atributos: z.record(z.string(), z.union([z.string().max(500), z.number().finite(), z.boolean(), z.null()])),
}).strict();

export const produtoVarianteCreateSchema = produtoVarianteSchema.extend({
  atributos: produtoVarianteSchema.shape.atributos.default({}),
});
export const produtoVarianteUpdateSchema = produtoVarianteSchema.partial();
export type ProdutoVarianteCreate = z.infer<typeof produtoVarianteCreateSchema>;
export type ProdutoVarianteUpdate = z.infer<typeof produtoVarianteUpdateSchema>;

const produtoEquivalenteSchema = z.object({
  produto_equivalente_id: z.string().uuid(),
  tipo: z.enum(['EQUIVALENTE', 'SUBSTITUTO']),
  direcional: z.boolean(),
  aprovado: z.boolean(),
}).strict();

export const produtoEquivalenteCreateSchema = produtoEquivalenteSchema.extend({
  tipo: produtoEquivalenteSchema.shape.tipo.default('EQUIVALENTE'),
  direcional: produtoEquivalenteSchema.shape.direcional.default(false),
  aprovado: produtoEquivalenteSchema.shape.aprovado.default(false),
});
export const produtoEquivalenteUpdateSchema = produtoEquivalenteSchema.omit({ produto_equivalente_id: true }).partial();
export type ProdutoEquivalenteCreate = z.infer<typeof produtoEquivalenteCreateSchema>;
export type ProdutoEquivalenteUpdate = z.infer<typeof produtoEquivalenteUpdateSchema>;
export const produtoCanalCreateSchema = z.object({
  canal: z.string().regex(/^[a-z][a-z0-9_-]{1,39}$/),
  sku: z.string().trim().min(1).max(120).nullable().optional(),
  nome: z.string().trim().min(1).max(240).nullable().optional(),
  descricao: z.string().trim().min(1).max(4000).nullable().optional(),
}).strict();
export const produtoCanalUpdateSchema = produtoCanalCreateSchema.omit({ canal: true }).partial().strict()
  .refine((value) => Object.keys(value).length > 0);
export type ProdutoCanalCreate = z.infer<typeof produtoCanalCreateSchema>;
export type ProdutoCanalUpdate = z.infer<typeof produtoCanalUpdateSchema>;
export type ProdutoCanal = {
  id: string; group_id: string; empresa_id: string; produto_id: string;
  canal: string; sku: string | null; nome: string | null; descricao: string | null;
  status: 'RASCUNHO'; ativo: boolean;
  created_at: string; updated_at: string;
};
export const PRODUTO_FORBIDDEN_OPERATIONAL_FIELDS = Object.freeze([
  'estoque_atual',
  'estoque_minimo',
  'estoque_maximo',
  'estoque_reservado',
  'saldo',
  'saldo_disponivel',
  'custo_aquisicao',
  'custo_medio',
  'ultimo_custo',
  'preco_venda',
  'preco',
  'margem_minima_percentual',
  'tributacao',
  'icms_cst',
  'pis_cst',
  'cofins_cst',
  'ipi_cst',
  'cfop_padrao_compra',
  'cfop_padrao_venda',
  'movimentacao',
  'reserva',
  'inventario',
]);
