import { simulateWhatsappDelivery } from '../_lib/notificationService/whatsappSimulation.js';
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.20';
import { completeGuardCallScope, recordMatchesGuardScope, requireEntityGuard } from '../_lib/security/guardCallPolicy/entry.ts';
import { verifyMfaDeliverySignature } from '../_lib/security/totpVerificationPolicy/entry.ts';

const reportWhatsappFailure = (operation, error, context = {}) => {
  console.error('[whatsappSend] ' + operation, {
    error: error?.message || String(error),
    ...context,
  });
};

const maskPhone = (value) => {
  const digits = String(value || '').replace(/\D/g, '');
  return digits ? digits.replace(/\d(?=\d{4})/g, '*') : null;
};

const buildWhatsappAuditPayload = ({ action, destinatario, mensagem, arquivoUrl, legenda, retorno }) => ({
  action,
  numero_destino: maskPhone(destinatario),
  tipo: action === 'sendMedia' ? 'arquivo' : 'texto',
  tem_arquivo: Boolean(arquivoUrl),
  tem_legenda: Boolean(legenda),
  tamanho_mensagem: mensagem ? String(mensagem).length : 0,
  retorno: retorno ? {
    sucesso: retorno.sucesso ?? retorno.success ?? null,
    id: retorno.messageId || retorno.id || null,
    status: retorno.status || null,
    modo: retorno.modo || null,
  } : null,
});

async function auditWhatsapp(base44, user, { descricao, empresaId, groupId, auditPayload }) {
  try {
    await base44.asServiceRole.entities.AuditLog.create({
      usuario: user?.full_name || user?.email || 'Service',
      usuario_id: user?.id || null,
      acao: 'Criacao',
      modulo: 'Integracoes',
      tipo_auditoria: 'integracao',
      entidade: 'WhatsApp',
      descricao,
      empresa_id: empresaId || null,
      group_id: groupId || null,
      dados_novos: auditPayload,
      data_hora: new Date().toISOString(),
      sucesso: auditPayload?.retorno?.sucesso === true,
    });
  } catch (error) {
    reportWhatsappFailure('Falha ao auditar WhatsApp', error, { empresaId, groupId });
  }
}

async function findWhatsappRecord(base44, entityName, criteria, scope, { allowShared = false } = {}) {
  const groupFilter = { $or: [{ group_id: scope.groupId }, { grupo_id: scope.groupId }] };
  const companyFilter = scope.empresaId && (allowShared
    ? { $or: [
      { empresa_id: scope.empresaId },
      { empresa_id: null, compartilhado_grupo: true },
      { empresas_compartilhadas_ids: { $in: [scope.empresaId] } },
    ] }
    : { empresa_id: scope.empresaId });
  const filter = { $and: [criteria, groupFilter, ...(companyFilter ? [companyFilter] : [])] };
  const [record] = await base44.asServiceRole.entities[entityName].filter(filter, undefined, 1) || [];
  if (!record) return null;
  if (recordMatchesGuardScope(record, scope)) return record;
  if (!allowShared || !scope.empresaId || !recordMatchesGuardScope(record, { groupId: scope.groupId })) return null;
  const sharedWithCompany = Array.isArray(record.empresas_compartilhadas_ids)
    && record.empresas_compartilhadas_ids.includes(scope.empresaId);
  return (!record.empresa_id && record.compartilhado_grupo === true) || sharedWithCompany ? record : null;
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const payload = await req.json().catch(() => ({}));
    let { action = 'sendText', numero, mensagem, empresaId, groupId, clienteId, pedidoId, templateKey, vars = {}, arquivoUrl, legenda, internal_token, mfa_delivery } = payload || {};

    const user = await base44.auth.me().catch(() => null);
    const trustedInternal = internal_token && Deno.env.get('DEPLOY_AUDIT_TOKEN') && internal_token === Deno.env.get('DEPLOY_AUDIT_TOKEN');
    const trustedMfaDelivery = Boolean(
      action === 'sendText'
      && numero
      && mensagem
      && !clienteId
      && !pedidoId
      && !templateKey
      && !arquivoUrl
      && await verifyMfaDeliverySignature({
        secret: Deno.env.get('MFA_TOTP_SECRET'),
        userId: mfa_delivery?.user_id,
        groupId,
        empresaId,
        destination: numero,
        message: mensagem,
        timestamp: mfa_delivery?.timestamp,
        signature: mfa_delivery?.signature,
      }),
    );
    if (!user && !trustedInternal && !trustedMfaDelivery) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    // Contexto multiempresa obrigatório (empresa preferencial)
    if (!empresaId && groupId) {
      // tenta resolver por pedido/cliente
      try {
        if (pedidoId) {
          const pedido = await findWhatsappRecord(base44, 'Pedido', { id: pedidoId }, { groupId });
          empresaId = pedido?.empresa_id || null;
        }
      } catch (error) { reportWhatsappFailure('Falha ao resolver Empresa pelo pedido', error, { pedidoId, groupId }); }
    }

    const resolvedScope = await completeGuardCallScope(base44, { empresaId, groupId });
    empresaId = empresaId || resolvedScope.empresaId;
    groupId = groupId || resolvedScope.groupId;
    if (!groupId || ((pedidoId || clienteId) && !empresaId)) {
      return Response.json({ error: 'Contexto WhatsApp incompleto' }, { status: 400 });
    }
    const scope = { empresaId, groupId };

    if (!trustedInternal && !trustedMfaDelivery) {
      const guardFailure = await requireEntityGuard(base44, {
        module: 'Atendimento',
        section: 'WhatsApp',
        action: 'executar',
        empresa_id: empresaId || null,
        group_id: groupId || null,
      });
      if (guardFailure) return guardFailure;
    }

    // Resolve configuração WhatsApp
    let cfgDoc = null;
    if (empresaId) {
      cfgDoc = await findWhatsappRecord(base44, 'ConfiguracaoSistema', {
        categoria: 'Integracoes', chave: `integracoes_${empresaId}`,
      }, scope);
    }
    if (!cfgDoc && groupId) {
      cfgDoc = await findWhatsappRecord(base44, 'ConfiguracaoSistema', {
        categoria: 'Integracoes', chave: `integracoes_group_${groupId}`, empresa_id: null,
      }, { groupId });
      if (cfgDoc?.empresa_id) cfgDoc = null;
    }
    const config = cfgDoc?.integracao_whatsapp || cfgDoc?.whatsapp || null;

    // Descobrir destinatário quando não passado
    let destinatario = (numero || '').toString();
    if (!destinatario) {
      try {
        if (pedidoId) {
          const ped = await findWhatsappRecord(base44, 'Pedido', { id: pedidoId }, scope);
          const fromContatos = Array.isArray(ped?.contatos_cliente) ? ped.contatos_cliente.find(c => /whatsapp|celular|telefone/i.test(c?.tipo || '') && c?.valor) : null;
          destinatario = fromContatos?.valor || '';
          if (!destinatario && ped?.cliente_id) {
            const cli = await findWhatsappRecord(base44, 'Cliente', { id: ped.cliente_id }, scope, { allowShared: true });
            const contato = Array.isArray(cli?.contatos) ? cli.contatos.find(c => /whatsapp|celular|telefone/i.test(c?.tipo || '') && c?.valor) : null;
            destinatario = contato?.valor || '';
          }
        } else if (clienteId) {
          const cli = await findWhatsappRecord(base44, 'Cliente', { id: clienteId }, scope, { allowShared: true });
          const contato = Array.isArray(cli?.contatos) ? cli.contatos.find(c => /whatsapp|celular|telefone/i.test(c?.tipo || '') && c?.valor) : null;
          destinatario = contato?.valor || '';
        }
      } catch (error) { reportWhatsappFailure('Falha ao resolver destinatario', error, { pedidoId, clienteId, empresaId, groupId }); }
    }
    destinatario = String(destinatario || '').replace(/\D/g, '');
    if (!destinatario) {
      return Response.json({ error: 'Numero de WhatsApp obrigatorio' }, { status: 400 });
    }

    // Resolve mensagem via template simples
    const templates = (config?.templates || {});
    const interpolate = (tplStr, v) => tplStr?.replace(/\{\{(.*?)\}\}/g, (_, k) => (v?.[k.trim()] ?? '')) || '';
    if (!mensagem && templateKey && templates[templateKey]) {
      mensagem = interpolate(templates[templateKey], { ...vars, pedidoId, data: new Date().toLocaleString('pt-BR') });
    }
    if (!mensagem) mensagem = `Mensagem automática do sistema. (${new Date().toLocaleString('pt-BR')})`;

    // Simulado quando nao configurado
    if (!config || config.ativo === false || config.simulacao_ativa === true) {
      if (trustedMfaDelivery) {
        return Response.json({ error: 'WhatsApp MFA indisponivel' }, { status: 503 });
      }
      const result = simulateWhatsappDelivery();
      await auditWhatsapp(base44, user, {
        descricao: 'Envio simulado sem configuracao ativa',
        empresaId,
        groupId,
        auditPayload: buildWhatsappAuditPayload({ action, destinatario, mensagem, arquivoUrl, legenda, retorno: result }),
      });
      return Response.json(result);
    }
    const apiKey = config.api_key;
    const apiUrl = config.api_url || 'https://evolution-api.com';
    const instanceName = config.instance_name;

    if (action === 'sendMedia') {
      const body = { number: destinatario, mediaUrl: arquivoUrl, caption: legenda || '' };
      const r = await fetch(`${apiUrl}/message/sendMedia/${instanceName}`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: apiKey }, body: JSON.stringify(body) });
      if (!r.ok) return Response.json({ error: 'Provedor WhatsApp indisponível' }, { status: 502 });
      const res = await r.json();
      const result = { sucesso: true, messageId: res.key?.id, status: 'sent', modo: 'real' };
      await auditWhatsapp(base44, user, {
        descricao: 'Midia enviada',
        empresaId,
        groupId,
        auditPayload: buildWhatsappAuditPayload({ action: 'sendMedia', destinatario, mensagem, arquivoUrl, legenda, retorno: result }),
      });
      return Response.json(result);
    }

    // sendText
    const bodySend = { number: destinatario, text: mensagem };
    const r = await fetch(`${apiUrl}/message/sendText/${instanceName}`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: apiKey }, body: JSON.stringify(bodySend) });
    if (!r.ok) return Response.json({ error: 'Provedor WhatsApp indisponível' }, { status: 502 });
    const res = await r.json();

    const result = { sucesso: true, messageId: res.key?.id, status: 'sent', modo: 'real' };
    await auditWhatsapp(base44, user, {
      descricao: 'Texto enviado',
      empresaId,
      groupId,
      auditPayload: buildWhatsappAuditPayload({ action: 'sendText', destinatario, mensagem, arquivoUrl, legenda, retorno: result }),
    });

    return Response.json(result);
  } catch (error) {
    return Response.json({ error: 'Não foi possível concluir o envio por WhatsApp' }, { status: 500 });
  }
});
