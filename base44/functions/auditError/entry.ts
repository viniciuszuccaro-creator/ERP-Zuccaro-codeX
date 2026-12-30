import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { validateGuardContext } from './_lib/security/entityGuardPolicy.js';
import { evaluateMfaScopeAccess } from './_lib/security/totpVerificationPolicy.js';

const ERROR_LABELS = {
  query: 'Falha de consulta',
  mutation: 'Falha de gravação',
  'render-error': 'Falha na renderização da interface',
  'window-error': 'Erro não tratado na interface',
  'unhandled-rejection': 'Operação assíncrona rejeitada',
};

function summarizeError(body) {
  const source = body?.metadata?.source;
  const status = body?.metadata?.status;
  return {
    source: typeof source === 'string' && Object.hasOwn(ERROR_LABELS, source) ? source : null,
    status: Number.isInteger(status) && status >= 100 && status <= 599 ? status : null,
    messageLength: typeof body?.message === 'string' ? body.message.length : 0,
    stackLength: typeof body?.stack === 'string' ? body.stack.length : 0,
  };
}

// Centraliza auditoria de erros do frontend/backend
// Espera payload: { module, message, stack, page, empresa_id, group_id, metadata }
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const moduleName = body?.module || 'Sistema';
    const page = body?.page || null;
    let empresa_id = null;
    let group_id = null;
    if (body?.group_id != null || body?.empresa_id != null) {
      if (typeof body.group_id !== 'string' || (body.empresa_id != null && typeof body.empresa_id !== 'string')) {
        return Response.json({ error: 'Contexto de auditoria inválido' }, { status: 400 });
      }
      const scope = validateGuardContext({ group_id: body.group_id, empresa_id: body.empresa_id });
      if (!scope.valid) return Response.json({ error: 'Contexto de auditoria inválido' }, { status: 400 });
      const entities = base44.asServiceRole.entities;
      const groups = await entities.GrupoEmpresarial.filter({ id: scope.groupId }, undefined, 1);
      const companies = scope.empresaId ? await entities.Empresa.filter({ id: scope.empresaId }, undefined, 1) : [];
      if (!evaluateMfaScopeAccess(scope, { user, groups, companies }).allowed) {
        return Response.json({ error: 'Contexto de auditoria não autorizado' }, { status: 403 });
      }
      group_id = scope.groupId;
      empresa_id = scope.empresaId;
    }
    const details = summarizeError(body);

    await base44.asServiceRole.entities.AuditLog.create({
      usuario: user.full_name || user.email || 'Usuário',
      usuario_id: user.id,
      empresa_id: empresa_id || undefined,
      group_id: group_id || undefined,
      acao: 'Erro',
      modulo: moduleName,
      tipo_auditoria: 'sistema',
      entidade: page || 'ReactQuery/UI',
      descricao: details.source ? ERROR_LABELS[details.source] : 'Erro de execução',
      dados_novos: { page, ...details },
      data_hora: new Date().toISOString(),
    });

    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: 'Falha ao registrar auditoria de erro' }, { status: 500 });
  }
});