import { createClientFromRequest } from 'npm:@base44/sdk@0.8.20';
import { recordMatchesGuardScope, requireEntityGuard } from '../_lib/security/guardCallPolicy/entry.ts';

const normalizeStatus = (value) => String(value ?? '').trim().toLowerCase();

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user?.id || user.disabled === true) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const payload = await req.json().catch(() => ({}));
    const { entity_name: entity, entity_id: id, type } = payload?.event || {};
    if (!entity || !type) return Response.json({ error: 'Evento inválido' }, { status: 400 });
    if (!['Pedido', 'ContaReceber'].includes(entity) || !['create', 'update'].includes(type)) {
      return Response.json({ ok: true, skipped: 'evento_sem_notificacao' });
    }

    const data = payload?.data;
    const old = payload?.old_data;
    const groupId = data?.group_id || data?.grupo_id;
    const empresaId = data?.empresa_id;
    if (!id || !groupId || !empresaId || (type === 'update' && !old)) {
      return Response.json({ error: 'Evento sem identidade ou contexto completo' }, { status: 400 });
    }

    const statusOf = (row) => normalizeStatus(entity === 'Pedido' ? row?.status_aprovacao || row?.status : row?.status);
    const expectedStatus = entity === 'Pedido' ? 'aprovado' : 'atrasado';
    if (statusOf(data) !== expectedStatus || statusOf(old) === expectedStatus) {
      return Response.json({ ok: true, skipped: 'sem_transicao' });
    }

    const guard = await requireEntityGuard(base44, {
      module: 'Atendimento', section: 'WhatsApp', action: 'executar', group_id: groupId, empresa_id: empresaId,
    });
    if (guard) return guard;

    const [record] = await base44.asServiceRole.entities[entity].filter({
      id, empresa_id: empresaId, $or: [{ group_id: groupId }, { grupo_id: groupId }],
    }, undefined, 1) || [];
    if (!record || !recordMatchesGuardScope(record, { groupId, empresaId }) || statusOf(record) !== expectedStatus) {
      return Response.json({ ok: true, skipped: 'registro_indisponivel_ou_alterado' });
    }
    if (entity === 'ContaReceber' && !record.cliente_id) {
      return Response.json({ ok: true, skipped: 'sem_destinatario' });
    }

    const params = entity === 'Pedido' ? {
      pedidoId: record.id,
      templateKey: 'pedido_aprovado',
      vars: {
        numero_pedido: record.numero_pedido || '',
        cliente: record.cliente_nome || '',
        valor_total: String(record.valor_total ?? ''),
      },
    } : {
      clienteId: record.cliente_id,
      templateKey: 'cobranca_atrasada',
      vars: {
        descricao: record.descricao || '',
        valor: String(record.valor ?? ''),
        vencimento: record.data_vencimento || '',
      },
    };

    let receipt;
    try {
      const result = await base44.asServiceRole.functions.invoke('whatsappSend', { empresaId, groupId, ...params });
      receipt = result?.data;
    } catch {
      receipt = null;
    }

    if (receipt?.modo === 'simulado') return Response.json({ ok: true, envio: 'simulado', enviado: false });
    if (receipt?.modo === 'real' && receipt?.sucesso === true &&
        typeof receipt.messageId === 'string' && receipt.messageId.trim()) {
      return Response.json({ ok: true, envio: 'aceito', enviado: true });
    }

    try {
      await base44.asServiceRole.entities.AuditLog.create({
        acao: 'Erro', modulo: 'Integrações', tipo_auditoria: 'integracao', entidade: 'WhatsApp',
        descricao: 'Envio automático sem aceite confirmado', empresa_id: empresaId, group_id: groupId,
        registro_id: record.id, sucesso: false, data_hora: new Date().toISOString(),
      });
    } catch {
      console.error('[onEntityWhatsappNotify] Falha ao auditar resultado do WhatsApp');
    }
    // Entrega pode ter ocorrido sem resposta. O retorno explícito evita repetir o disparo por erro HTTP.
    return Response.json({ ok: false, envio: 'sem_confirmacao', enviado: false });
  } catch {
    return Response.json({ error: 'Não foi possível processar a notificação de WhatsApp' }, { status: 500 });
  }
});
