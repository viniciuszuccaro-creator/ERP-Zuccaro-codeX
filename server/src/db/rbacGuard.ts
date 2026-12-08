import { AppError } from '../api/errors.js';
import type { RequestContext } from '../audit/types.js';
import type { DbClient, DbQueryExecutor } from './client.js';

export type RbacAction =
  | 'visualizar'
  | 'dados-sensiveis.visualizar'
  | 'criar'
  | 'editar'
  | 'faturar'
  | 'baixar'
  | 'cancelar'
  | 'conciliar'
  | 'estornar'
  | 'usar'
  | 'revogar'
  | 'rotacionar'
  | 'inativar'
  | 'restaurar'
  | 'bloquear'
  | 'principal'
  | 'vincular-empresa'
  | 'vincular-local'
  | 'gerenciar-parcelas'
  | 'gerenciar-itens'
  | 'definir-padrao'
  | 'importar'
  | 'exportar'
  | 'converter-pedido'
  | 'aprovar'
  | 'aprovar-conteudo'
  | 'publicar'
  | 'reprocessar'
  | 'descartar'
  | 'alterar-status'
  | 'conferir'
  | 'entregar'
  | 'ocorrencia'
  | 'expedir';

export type PermissionTree = Record<string, unknown>;

/** Mirrors the existing UI vocabulary; never changes canonical mutation permissions. */
export function permissionViewAllows(tree: PermissionTree, module: string, section: string | string[] | null, action: string): boolean {
  const key = (value: string) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const aliases: Record<string, string> = {
    comercialevendas: 'comercial', financeiroecontabil: 'financeiro', comprasesuprimentos: 'compras',
    estoqueealmoxarifado: 'estoque', expedicaologistica: 'expedicao', producaoemanufatura: 'producao',
    fiscaletributario: 'fiscal', recursoshumanos: 'rh', cadastrosgerais: 'cadastros',
    dashboardcorporativo: 'dashboard', relatorioseanalises: 'relatorios',
    administracaosistema: 'sistema', configuracoesdosistema: 'sistema',
    controledeacesso: 'acessos', configuracoesgerais: 'configuracoes',
  };
  const normalized = (value: string) => aliases[key(value)] ?? key(value);
  const actions: Record<string, string> = { ver: 'visualizar', view: 'visualizar', read: 'visualizar', listar: 'visualizar', consultar: 'visualizar', create: 'criar', edit: 'editar', update: 'editar', approve: 'aprovar', delete: 'excluir', export: 'exportar' };
  const desired = actions[action.toLowerCase()] ?? action.toLowerCase();
  const allows = (node: unknown): boolean => Array.isArray(node)
    ? node.some(a => typeof a === 'string' && (actions[a.toLowerCase()] ?? a.toLowerCase()) === desired)
    : !!node && typeof node === 'object' && Object.entries(node).some(([k, v]) => k !== '*' && allows(v));
  let node: unknown = tree[Object.keys(tree).find(k => k !== '*' && normalized(k) === normalized(module)) ?? ''];
  for (const segment of (Array.isArray(section) ? section : section?.split('.').filter(Boolean) ?? [])) {
    if (!node || typeof node !== 'object' || Array.isArray(node)) return false;
    const current = node as Record<string, unknown>;
    node = current[Object.keys(current).find(k => k !== '*' && normalized(k) === normalized(segment)) ?? ''];
  }
  return allows(node);
}

export interface RbacGuard {
  assertAllowed(
    ctx: RequestContext,
    moduleName: string,
    section: string | readonly string[],
    action: RbacAction,
    options?: { allowGlobalWildcard?: boolean; executor?: DbQueryExecutor },
  ): Promise<void>;
}

function actionListAllows(value: unknown, action: RbacAction): boolean {
  return Array.isArray(value)
    && value.some((item) => String(item).trim().toLowerCase() === action);
}

function nodeAllows(node: unknown, action: RbacAction): boolean {
  if (actionListAllows(node, action)) return true;
  if (!node || typeof node !== 'object' || Array.isArray(node)) return false;
  return Object.values(node as Record<string, unknown>)
    .some((value) => nodeAllows(value, action));
}

/**
 * Adaptador server-side do contrato canônico do entityGuard:
 * { Cadastros: { cliente: ['visualizar', 'criar', ...] } }.
 */
export function permissionTreeAllows(
  permissions: PermissionTree,
  moduleName: string,
  section: string | readonly string[],
  action: RbacAction,
  options: { allowGlobalWildcard?: boolean } = {},
): boolean {
  if (typeof section !== 'string') {
    let field: unknown = permissions[moduleName];
    for (const segment of section) {
      if (!field || typeof field !== 'object' || Array.isArray(field) || segment === '*' ||
          !Object.hasOwn(field, segment)) return false;
      field = (field as PermissionTree)[segment];
    }
    return section.length > 0 && actionListAllows(field, action);
  }
  if (options.allowGlobalWildcard !== false && nodeAllows(permissions['*'], action)) return true;
  const moduleNode = permissions[moduleName];
  if (!moduleNode || typeof moduleNode !== 'object' || Array.isArray(moduleNode)) return false;
  return nodeAllows((moduleNode as Record<string, unknown>)[section], action);
}

function denied(): never {
  throw new AppError(403, 'PERMISSION_DENIED', 'Permission denied');
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export class PostgresRbacGuard implements RbacGuard {
  constructor(private readonly db: DbClient) {}

  async assertAllowed(
    ctx: RequestContext,
    moduleName: string,
    section: string | readonly string[],
    action: RbacAction,
    options?: { allowGlobalWildcard?: boolean; executor?: DbQueryExecutor },
  ): Promise<void> {
    if (!ctx.actorId || !UUID_RE.test(ctx.actorId)) denied();

    const result = await (options?.executor ?? this.db).query<{ permissoes: PermissionTree }>(
      `SELECT permissoes
       FROM profiles
       WHERE id = $1
         AND ativo = true
         AND group_id = $2
         AND (
           ($3::uuid IS NULL AND empresa_id IS NULL)
           OR ($3::uuid IS NOT NULL AND (empresa_id IS NULL OR empresa_id = $3))
         )
       LIMIT 1`,
      [ctx.actorId, ctx.groupId, ctx.empresaId ?? null],
    );
    const permissions = result.rows[0]?.permissoes;
    if (!permissions || !permissionTreeAllows(permissions, moduleName, section, action, options)) denied();
  }
}

type InMemoryProfile = {
  actorId: string;
  groupId: string;
  empresaId?: string | null;
  permissions: PermissionTree;
  ativo?: boolean;
};

export class InMemoryRbacGuard implements RbacGuard {
  private readonly profiles = new Map<string, InMemoryProfile>();

  link(profile: InMemoryProfile) {
    this.profiles.set(profile.actorId, { ...profile });
  }

  async assertAllowed(
    ctx: RequestContext,
    moduleName: string,
    section: string | readonly string[],
    action: RbacAction,
    options?: { allowGlobalWildcard?: boolean },
  ): Promise<void> {
    if (!ctx.actorId) denied();
    const profile = this.profiles.get(ctx.actorId);
    if (!profile || profile.ativo === false || profile.groupId !== ctx.groupId) denied();

    const empresaAllowed = ctx.empresaId
      ? profile.empresaId == null || profile.empresaId === ctx.empresaId
      : profile.empresaId == null;
    if (!empresaAllowed) denied();
    if (!permissionTreeAllows(profile.permissions, moduleName, section, action, options)) denied();
  }
}
