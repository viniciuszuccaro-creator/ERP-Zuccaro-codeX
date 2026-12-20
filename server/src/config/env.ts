import type { SupabaseStorageOptions } from '../services/supabaseStorageAdapter.js';
import { z } from 'zod';

const boolFromEnv = (value: string | undefined, fallback: boolean) => {
  if (value == null || value === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(value.trim().toLowerCase());
};

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  ERP_ENV: z.enum(['dev', 'hml', 'prod']).default('dev'),
  PORT: z.coerce.number().int().positive().default(3080),
  ERP_AUTH_MODE: z.enum(['dev_headers', 'supabase_user']).optional(),
  DATABASE_URL: z.string().min(1).optional(),
  AUTH_DATABASE_URL: z.string().min(1).optional(),
  ENABLE_TENANT_CONTEXT: z.string().optional(),
  SUPABASE_URL: z.string().url().optional(),
  SUPABASE_ANON_KEY: z.string().min(1).optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  SUPABASE_STORAGE_PUBLIC_URL: z.string().url().optional(),
  SUPABASE_STORAGE_PRIVATE_BUCKET: z.string().min(1).optional(),
  ENABLE_EXPEDICAO_PRIVATE_PHOTOS: z.string().optional(),
  EXPEDICAO_CLAMD_SOCKET: z.string().trim().min(1).optional(),
  EXPEDICAO_CLAMD_TIMEOUT_MS: z.coerce.number().int().positive().max(60_000).default(10_000),
  SUPABASE_STORAGE_MAX_BYTES: z.coerce.number().int().positive().default(10_000_000),
  CORS_ORIGINS: z.string().default('http://localhost:5173,https://erp-dev.cpaferroeaco.com.br'),
  BODY_LIMIT: z.string().default('1mb'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),
  APP_VERSION: z.string().default('0.1.0-runtime-01'),
  REQUIRE_DATABASE: z.string().optional(),
  ENABLE_CRM_HTTP: z.string().optional(),
  ENABLE_PRODUTO_EMPRESA: z.string().optional(),
  ENABLE_FORNECEDOR_HTTP: z.string().optional(),
  ENABLE_FORNECEDOR_HTTP_READ_ONLY: z.string().optional(),
  ENABLE_PEDIDO_FINANCEIRO_HML: z.string().optional(),
});

export type AppConfig = {
  expedicaoPhotoStorage?: SupabaseStorageOptions;
  nodeEnv: 'development' | 'test' | 'production';
  authMode: 'dev_headers' | 'supabase_user';
  erpEnv: 'dev' | 'hml' | 'prod';
  port: number;
  databaseUrl?: string;
  authDatabaseUrl?: string;
  tenantContextEnabled?: boolean;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  supabaseServiceRoleKey?: string;
  supabaseStoragePublicUrl?: string;
  supabaseStoragePrivateBucket?: string;
  supabaseStorageMaxBytes: number;
  corsOrigins: string[];
  bodyLimit: string;
  rateLimitWindowMs: number;
  rateLimitMax: number;
  appVersion: string;
  requireDatabase: boolean;
  isProduction: boolean;
  crmHttpEnabled?: boolean;
  produtoEmpresaEnabled?:boolean;
  fornecedorHttpEnabled?: boolean;
  fornecedorHttpReadOnly?: boolean;
  pedidoFinanceiroEnabled?: boolean;
};

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid server environment: ${details}`);
  }

  const data = parsed.data;
  const requireDatabase = boolFromEnv(data.REQUIRE_DATABASE, data.NODE_ENV === 'production');
  const authMode = data.ERP_AUTH_MODE ?? (data.ERP_ENV === 'dev' && data.NODE_ENV !== 'production' ? 'dev_headers' : 'supabase_user');
  const tenantContextEnabled = boolFromEnv(data.ENABLE_TENANT_CONTEXT, false);
  const pedidoFinanceiroEnabled = boolFromEnv(data.ENABLE_PEDIDO_FINANCEIRO_HML, false);
  if (pedidoFinanceiroEnabled && (data.ERP_ENV !== 'hml' || !tenantContextEnabled || authMode !== 'supabase_user' || !data.DATABASE_URL)) {
    throw new Error('Pedido financeiro requires HML PostgreSQL and authenticated tenant context');
  }
  if (data.AUTH_DATABASE_URL && (!data.DATABASE_URL || authMode !== 'supabase_user')) {
    throw new Error('AUTH_DATABASE_URL requires DATABASE_URL and supabase_user authentication');
  }
  if (tenantContextEnabled && !data.AUTH_DATABASE_URL) {
    throw new Error('Tenant context requires separate Auth database connection');
  }
  if (authMode === 'dev_headers' && (data.NODE_ENV === 'production' || data.ERP_ENV !== 'dev')) {
    throw new Error('ERP_AUTH_MODE=dev_headers is forbidden outside development');
  }
  if (authMode === 'supabase_user' && (!data.SUPABASE_URL || !data.SUPABASE_ANON_KEY)) {
    throw new Error('SUPABASE_URL and SUPABASE_ANON_KEY are required for supabase_user authentication');
  }


  if (requireDatabase && !data.DATABASE_URL) {
    throw new Error('DATABASE_URL is required when REQUIRE_DATABASE=true');
  }

  let expedicaoPhotoStorage: SupabaseStorageOptions | undefined;
  if (boolFromEnv(data.ENABLE_EXPEDICAO_PRIVATE_PHOTOS, false)) {
    const { SUPABASE_URL, SUPABASE_STORAGE_PUBLIC_URL, SUPABASE_SERVICE_ROLE_KEY,
      SUPABASE_STORAGE_PRIVATE_BUCKET, EXPEDICAO_CLAMD_SOCKET } = data;
    if (!SUPABASE_URL || !SUPABASE_STORAGE_PUBLIC_URL || !SUPABASE_SERVICE_ROLE_KEY
      || !SUPABASE_STORAGE_PRIVATE_BUCKET || !EXPEDICAO_CLAMD_SOCKET || !EXPEDICAO_CLAMD_SOCKET.startsWith('/')) {
      throw new Error('Private delivery photos require Supabase storage and an absolute ClamAV socket path');
    }
    expedicaoPhotoStorage = {
      internalUrl: SUPABASE_URL,
      publicUrl: SUPABASE_STORAGE_PUBLIC_URL,
      serviceRoleKey: SUPABASE_SERVICE_ROLE_KEY,
      privateBucket: SUPABASE_STORAGE_PRIVATE_BUCKET,
      maxBytes: data.SUPABASE_STORAGE_MAX_BYTES,
      clamdSocketPath: EXPEDICAO_CLAMD_SOCKET,
      clamdTimeoutMs: data.EXPEDICAO_CLAMD_TIMEOUT_MS,
    };
  }

  return {
    nodeEnv: data.NODE_ENV,
    expedicaoPhotoStorage,
    erpEnv: data.ERP_ENV,
    port: data.PORT,
    databaseUrl: data.DATABASE_URL,
    authDatabaseUrl: data.AUTH_DATABASE_URL,
    tenantContextEnabled,
    supabaseUrl: data.SUPABASE_URL,
    authMode,
    supabaseAnonKey: data.SUPABASE_ANON_KEY,
    supabaseServiceRoleKey: data.SUPABASE_SERVICE_ROLE_KEY,
    supabaseStoragePublicUrl: data.SUPABASE_STORAGE_PUBLIC_URL,
    supabaseStoragePrivateBucket: data.SUPABASE_STORAGE_PRIVATE_BUCKET,
    supabaseStorageMaxBytes: data.SUPABASE_STORAGE_MAX_BYTES,
    corsOrigins: data.CORS_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean),
    bodyLimit: data.BODY_LIMIT,
    rateLimitWindowMs: data.RATE_LIMIT_WINDOW_MS,
    rateLimitMax: data.RATE_LIMIT_MAX,
    appVersion: data.APP_VERSION,
    requireDatabase,
    isProduction: data.NODE_ENV === 'production',
    crmHttpEnabled: boolFromEnv(data.ENABLE_CRM_HTTP, false),
    produtoEmpresaEnabled:boolFromEnv(data.ENABLE_PRODUTO_EMPRESA,false),
    fornecedorHttpEnabled: boolFromEnv(data.ENABLE_FORNECEDOR_HTTP, false),
    fornecedorHttpReadOnly: boolFromEnv(data.ENABLE_FORNECEDOR_HTTP_READ_ONLY, false),
    pedidoFinanceiroEnabled,
  };
}

/** Safe public view — never includes secrets. */
export function publicConfigView(config: AppConfig) {
  return {
    environment: config.erpEnv,
    nodeEnv: config.nodeEnv,
    version: config.appVersion,
    databaseConfigured: Boolean(config.databaseUrl),
    supabaseConfigured: Boolean(config.supabaseUrl),
    corsOrigins: config.corsOrigins,
  };
}
