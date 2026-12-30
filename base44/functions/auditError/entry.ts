import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

const ERROR_LABELS = {
  query: 'Falha de consulta',
  mutation: 'Falha de gravação',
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
    const empresa_id = body?.empresa_id || null;
    const group_id = body?.group_id || null;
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