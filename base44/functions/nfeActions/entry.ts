import { createClientFromRequest } from 'npm:@base44/sdk@0.8.20';
import { completeGuardCallScope, requireEntityGuard } from './_lib/security/guardCallPolicy.js';

const reportNfeFailure = (error, context = {}) => {
  console.error('[nfeActions] Falha em operacao auxiliar', {
    error: error?.message || String(error),
    ...context,
  });
};


async function persistNfeCancelamento(base44, { nfe, nfeId, justificativa, protocolo }) {
  const targetId = nfe?.id || nfeId;
  if (!targetId) return;
  await base44.asServiceRole.entities.NotaFiscal.update(targetId, {
    status: 'Cancelada',
    data_cancelamento: new Date().toISOString(),
    protocolo_cancelamento: protocolo || null,
    cancelamento: {
      data_cancelamento: new Date().toISOString(),
      protocolo_cancelamento: protocolo || null,
      motivo: 'Cancelamento solicitado',
      justificativa: justificativa || 'Cancelado pelo sistema',
    },
  });
}

const buildNfeAuditPayload = ({ action, nfe, nfeId, result }) => ({
  action,
  nfe_id: nfe?.id || nfeId || null,
  pedido_id: nfe?.pedido_id || null,
  status: result?.status || null,
  numero: result?.numero || result?.number || null,
  serie: result?.serie || result?.series || null,
  protocolo: result?.protocolo || result?.protocol || null,
  modo: result?.modo || null,
  tem_danfe: Boolean(result?.danfeUrl || result?.pdf_url || result?.pdfUrl),
  tem_xml: Boolean(result?.xmlUrl),
  sucesso: result?.sucesso ?? true,
});

async function auditNfeAction(base44, user, { action, empresaId, groupId, nfe, nfeId, result, descricao }) {
  try {
    await base44.asServiceRole.entities.AuditLog.create({
      usuario: user?.full_name || user?.email || 'Sistema',
      usuario_id: user?.id || null,
      acao: action === 'status' ? 'Consulta' : 'Execucao',
      modulo: 'Fiscal',
      tipo_auditoria: 'integracao',
      entidade: 'NotaFiscal',
      registro_id: nfe?.id || nfeId || null,
      descricao,
      empresa_id: empresaId || null,
      group_id: groupId || null,
      dados_novos: buildNfeAuditPayload({ action, nfe, nfeId, result }),
      data_hora: new Date().toISOString(),
      sucesso: action === 'emitir' ? result?.sucesso === true : true,
    });
  } catch (error) {
    reportNfeFailure(error, { empresaId, groupId, action, nfe_id: nfe?.id || nfeId || null });
  }
}

// Uma resposta HTTP bem-sucedida pode ser apenas um recibo de processamento.
async function registrarEmissao(base44, user, { nfe, nfeId, empresaId, groupId, resposta, nfeIo }) {
  // Um 204 ou corpo ilegível após o POST não é motivo para repetir a emissão.
  const j = (await resposta.json().catch(() => null)) || {};
  const status = typeof j.status === 'string' ? j.status.trim().toLowerCase() : '';
  const raw = nfeIo ? (j.protocol ?? j.protocolo) : j.protocolo;
  const protocolo = typeof raw === 'string' ? raw.trim()
    : Number.isSafeInteger(raw) && raw > 0 ? String(raw) : '';
  const confirmada = status === 'autorizada' && Boolean(protocolo)
    && (j.sucesso == null || j.sucesso === true) && (j.success == null || j.success === true)
    && !j.error && !j.erro;
  const situacao = confirmada ? 'Autorizada'
    : ['rejeitada', 'denegada', 'cancelada'].includes(status)
      ? status[0].toUpperCase() + status.slice(1) : 'Processando';
  const data = confirmada ? (nfeIo ? j.authorizedAt : j.dataAutorizacao) || null : null;
  const patch = {
    status: situacao,
    protocolo_autorizacao: confirmada ? protocolo : null,
    data_autorizacao: data,
    ...(confirmada ? {
      numero: (nfeIo && j.number) || j.numero || null,
      serie: (nfeIo && j.series) || j.serie || null,
      chave_acesso: (nfeIo ? j.accessKey : j.chaveAcesso) || j.chave || null,
      pdf_danfe: j.danfeUrl || (nfeIo ? j.pdfUrl : j.pdf_url) || null,
      xml_nfe: j.xmlUrl || null,
    } : {}),
  };
  const result = confirmada ? {
    ...j, modo: 'real', sucesso: true, status: situacao, protocolo, data_autorizacao: data,
    numero_nfe: patch.numero, serie: patch.serie, chave_acesso: patch.chave_acesso,
    pdf_url: patch.pdf_danfe, xml_url: patch.xml_nfe,
  } : { id: j.id, modo: 'real', sucesso: false, status: situacao };
  if (nfe?.id) {
    try {
      await base44.asServiceRole.entities.NotaFiscal.update(nfe.id, patch);
    } catch {
      await auditNfeAction(base44, user, {
        action: 'emitir', empresaId, groupId, nfe, nfeId, result: { ...result, sucesso: false },
        descricao: 'Falha ao gravar retorno da emissão. Conciliar com o provedor antes de reenviar.',
      });
      return Response.json({
        modo: 'real', sucesso: false, status: 'Processando',
        error: 'Falha ao gravar retorno da emissão. Consulte o provedor antes de reenviar.',
      }, { status: 502 });
    }
  }
  await auditNfeAction(base44, user, {
    action: 'emitir', empresaId, groupId, nfe, nfeId: nfeId || j.id, result,
    descricao: confirmada ? 'NF-e autorizada pelo provedor fiscal' : 'NF-e sem autorização confirmada',
  });
  return Response.json(result);
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    let { action = 'emitir', nfe, empresaId, empresa_id, groupId, group_id, grupo_id, nfeId, justificativa, correcao } = body || {};
    empresaId = empresaId || empresa_id || null;
    groupId = groupId || group_id || grupo_id || nfe?.group_id || nfe?.grupo_id || null;

    // Empresa requerida (proíbe emissão no grupo)
    let empresaIdResolved = empresaId || nfe?.empresa_faturamento_id || nfe?.empresa_id || null;
    if (!empresaIdResolved && nfe?.pedido_id) {
      try { const ped = await base44.asServiceRole.entities.Pedido.get(nfe.pedido_id); empresaIdResolved = ped?.empresa_id || null; groupId = groupId || ped?.group_id || ped?.grupo_id || null; } catch (error) { reportNfeFailure(error, { pedido_id: nfe.pedido_id }); }
    }
    if (!empresaIdResolved) {
      return Response.json({ error: 'Emissao NF-e no GRUPO bloqueada. Selecione uma EMPRESA (empresa_faturamento_id).' }, { status: 400 });
    }

    const resolvedScope = await completeGuardCallScope(base44, { empresaId: empresaIdResolved, groupId });
    const groupIdResolved = groupId || resolvedScope.groupId || null;

    const guardFailure = await requireEntityGuard(base44, {
      module: 'Fiscal', section: 'NotaFiscal', action,
      empresa_id: empresaIdResolved,
      group_id: groupIdResolved,
    });
    if (guardFailure) return guardFailure;

    const ambienteSolicitado = nfe?.ambiente;
    if (action === 'emitir') {
      const targetId = nfe?.id || nfeId;
      if (!targetId || (nfe?.id && nfeId && nfe.id !== nfeId)) {
        return Response.json({ error: 'Identidade da nota fiscal inválida.' }, { status: 400 });
      }
      const notaFiscal = await base44.asServiceRole.entities.NotaFiscal.get(targetId).catch(() => null);
      if (!notaFiscal || (notaFiscal.empresa_id || notaFiscal.empresa_faturamento_id) !== empresaIdResolved
        || (notaFiscal.group_id || notaFiscal.grupo_id) !== groupIdResolved) {
        return Response.json({ error: 'Nota fiscal indisponível no contexto autorizado.' }, { status: 404 });
      }
      if (notaFiscal.status !== 'Pendente') {
        return Response.json({ error: 'Somente nota fiscal pendente pode ser enviada. Consulte a situação da nota.' }, { status: 409 });
      }
      nfe = notaFiscal;
    }

    // Carrega integração NF-e da empresa (Integracoes → integracao_nfe)
    let integracao = null;
    try {
      const rows = await base44.asServiceRole.entities.ConfiguracaoSistema.filter({ categoria: 'Integracoes', chave: `integracoes_${empresaIdResolved}`, empresa_id: empresaIdResolved }, undefined, 1);
      const doc = rows?.[0] || null;
      integracao = doc?.integracao_nfe || doc?.nfe || null;
    } catch (error) { reportNfeFailure(error, { empresaId: empresaIdResolved, groupId: groupIdResolved }); }

    const ambienteNfe = String(nfe?.ambiente || integracao?.ambiente || 'Homologacao');
    const isProducao = (ambiente) => /^prod/i.test(String(ambiente).trim());
    const producao = isProducao(ambienteNfe);
    if (action === 'emitir' && ambienteSolicitado && isProducao(ambienteSolicitado) !== producao) {
      return Response.json({ error: 'Ambiente de emissão difere do ambiente da nota fiscal.' }, { status: 409 });
    }
    const autorizada = integracao?.autoriza_emissao_producao === true;
    if (action === 'emitir' && producao && !autorizada) {
      return Response.json({ error: 'Emissao em producao exige autorizacao explicita.', sucesso: false }, { status: 409 });
    }
    if (action === 'emitir' && producao && !(user?.usuario_piloto === true && String(user?.papel_piloto || '').trim() && user?.ativo !== false)) {
      let modoOperacao = 'piloto';
      try {
        const modoRows = await base44.asServiceRole.entities.ConfiguracaoSistema.filter({ chave: 'modo_operacao', group_id: groupIdResolved }, undefined, 1);
        const raw = String(modoRows?.[0]?.valor || modoRows?.[0]?.valor_texto || 'piloto');
        if (/^prod/i.test(raw.normalize('NFD').replace(/[\u0300-\u036f]/g, ''))) modoOperacao = 'producao';
      } catch (error) { reportNfeFailure(error, { empresaId: empresaIdResolved, groupId: groupIdResolved, action: 'modo_operacao' }); }
      if (modoOperacao !== 'producao') {
        return Response.json({ error: 'Emissao em producao no piloto exige usuario piloto designado.', sucesso: false }, { status: 403 });
      }
    }

    // Simulado quando não configurado — so homologacao. Producao exige autorizacao e provedor.
    if (!integracao || integracao.ativa === false) {
      const ambienteNfe = String(nfe?.ambiente || integracao?.ambiente || 'Homologacao');
      const isProducao = (ambiente) => /^prod/i.test(String(ambiente).trim());
    const producao = isProducao(ambienteNfe);
    if (action === 'emitir' && ambienteSolicitado && isProducao(ambienteSolicitado) !== producao) {
      return Response.json({ error: 'Ambiente de emissão difere do ambiente da nota fiscal.' }, { status: 409 });
    }
      const autorizada = integracao?.autoriza_emissao_producao === true;
      if (producao) {
        return Response.json({
          error: 'Emissao em producao exige provedor fiscal configurado.',
          sucesso: false,
        }, { status: 409 });
      }
      if (action === 'emitir') {
        const fake = {
          id: nfe?.id || null,
          sucesso: true,
          modo: 'simulado',
          status: 'Autorizada',
          numero: String(nfe?.numero || nfe?.numero_nfe || '').trim() || String(Math.floor(Math.random() * 999999)).padStart(6, '0'),
          serie: String(nfe?.serie || '1'),
          chave: '00000000000000000000000000000000000000000000',
          protocolo: `SIM${Date.now()}`,
          dataAutorizacao: new Date().toISOString(),
          danfeUrl: 'https://example.com/danfe-simulado.pdf',
          xmlUrl: 'https://example.com/nfe-simulado.xml'
        };
        // Persiste se houver ID
        try { if (nfe?.id) {
          await base44.asServiceRole.entities.NotaFiscal.update(nfe.id, {
            status: 'Autorizada', numero: fake.numero, serie: fake.serie, chave_acesso: fake.chave,
            protocolo_autorizacao: fake.protocolo, pdf_danfe: fake.danfeUrl, xml_nfe: fake.xmlUrl,
            data_autorizacao: fake.dataAutorizacao
          });
        } } catch (error) { reportNfeFailure(error, { empresaId: empresaIdResolved, groupId: groupIdResolved }); }
        await auditNfeAction(base44, user, { action, empresaId: empresaIdResolved, groupId: groupIdResolved, nfe, nfeId, result: fake, descricao: 'NF-e simulada autorizada' });
        return Response.json(fake);
      }
      if (action === 'status') { const result = { status: 'Autorizada', modo: 'simulado' }; await auditNfeAction(base44, user, { action, empresaId: empresaIdResolved, groupId: groupIdResolved, nfe, nfeId, result, descricao: 'Status NF-e consultado em modo simulado' }); return Response.json(result); }
      if (action === 'cancelar') {
        const result = { sucesso: true, protocolo: `SIMC${Date.now()}`, modo: 'simulado', status: 'Cancelada' };
        try { await persistNfeCancelamento(base44, { nfe, nfeId, justificativa, protocolo: result.protocolo }); } catch (error) { reportNfeFailure(error, { empresaId: empresaIdResolved, groupId: groupIdResolved, action: 'cancelar' }); }
        await auditNfeAction(base44, user, { action, empresaId: empresaIdResolved, groupId: groupIdResolved, nfe, nfeId, result, descricao: 'NF-e cancelada em modo simulado' });
        return Response.json(result);
      }
      if (action === 'carta') { const result = { sucesso: true, protocolo: `SIMK${Date.now()}`, modo: 'simulado' }; await auditNfeAction(base44, user, { action, empresaId: empresaIdResolved, groupId: groupIdResolved, nfe, nfeId, result, descricao: 'Carta de correcao NF-e simulada' }); return Response.json(result); }
    }

    const prov = String(integracao?.provedor || '').toLowerCase();
    // eNotas
    if (prov.includes('enotas')) {
      const apiKey = integracao.api_key;
      const empresaProvId = integracao.empresa_id_provedor;
      const baseUrl = integracao.api_url || 'https://api.enotas.com.br/v2';

      if (action === 'emitir') {
        const r = await fetch(`${baseUrl}/empresas/${empresaProvId}/nfes`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Basic ${btoa(apiKey + ':')}` }, body: JSON.stringify(nfe)
        });
        if (!r.ok) return Response.json({ error: await r.text() }, { status: 502 });
        return await registrarEmissao(base44, user, {
          nfe, nfeId, empresaId: empresaIdResolved, groupId: groupIdResolved, resposta: r, nfeIo: false,
        });
      }
      if (action === 'status') {
        const r = await fetch(`${baseUrl}/empresas/${empresaProvId}/nfes/${nfeId}`, { headers: { Authorization: `Basic ${btoa(apiKey + ':')}` } });
        if (!r.ok) return Response.json({ error: await r.text() }, { status: 502 });
        const j = await r.json();
        await auditNfeAction(base44, user, { action, empresaId: empresaIdResolved, groupId: groupIdResolved, nfe, nfeId, result: j, descricao: 'Status NF-e consultado no provedor fiscal' });
        return Response.json(j);
      }
      if (action === 'cancelar') {
        const r = await fetch(`${baseUrl}/empresas/${empresaProvId}/nfes/${nfeId}/cancelamento`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Basic ${btoa(apiKey + ':')}` }, body: JSON.stringify({ motivo: justificativa || 'Cancelado pelo sistema' }) });
        if (!r.ok) return Response.json({ error: await r.text() }, { status: 502 });
        const j = await r.json();
        const result = { sucesso: true, protocolo: j?.protocolo || null , status: 'Cancelada' };
        try { await persistNfeCancelamento(base44, { nfe, nfeId, justificativa, protocolo: result.protocolo }); } catch (error) { reportNfeFailure(error, { empresaId: empresaIdResolved, groupId: groupIdResolved, action: 'cancelar' }); }
        await auditNfeAction(base44, user, { action, empresaId: empresaIdResolved, groupId: groupIdResolved, nfe, nfeId, result, descricao: 'NF-e cancelada no provedor fiscal' });
        return Response.json(result);
      }
      if (action === 'carta') {
        const r = await fetch(`${baseUrl}/empresas/${empresaProvId}/nfes/${nfeId}/cartaCorrecao`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Basic ${btoa(apiKey + ':')}` }, body: JSON.stringify({ correcao: correcao || '' }) });
        if (!r.ok) return Response.json({ error: await r.text() }, { status: 502 });
        const j = await r.json();
        const result = { sucesso: true, protocolo: j?.protocolo || null };
        await auditNfeAction(base44, user, { action, empresaId: empresaIdResolved, groupId: groupIdResolved, nfe, nfeId, result, descricao: 'Carta de correcao NF-e enviada ao provedor fiscal' });
        return Response.json(result);
      }
    }

    // NFe.io
    if (prov.includes('nfe.io') || prov.includes('nfeio') || prov.includes('nfeio')) {
      const apiKey = integracao.api_key;
      const baseUrl = integracao.api_url || 'https://api.nfe.io/v1';
      const headers = { 'Content-Type': 'application/json', Authorization: `Basic ${btoa(apiKey + ':')}` };

      if (action === 'emitir') {
        const r = await fetch(`${baseUrl}/nfe/issue`, { method: 'POST', headers, body: JSON.stringify({ ...nfe, companyId: integracao.empresa_id_provedor }) });
        if (!r.ok) return Response.json({ error: await r.text() }, { status: 502 });
        return await registrarEmissao(base44, user, {
          nfe, nfeId, empresaId: empresaIdResolved, groupId: groupIdResolved, resposta: r, nfeIo: true,
        });
      }
      if (action === 'status') {
        const r = await fetch(`${baseUrl}/nfe/${nfeId}`, { headers });
        if (!r.ok) return Response.json({ error: await r.text() }, { status: 502 });
        const j = await r.json();
        await auditNfeAction(base44, user, { action, empresaId: empresaIdResolved, groupId: groupIdResolved, nfe, nfeId, result: j, descricao: 'Status NF-e consultado no provedor fiscal' });
        return Response.json(j);
      }
      if (action === 'cancelar') {
        const r = await fetch(`${baseUrl}/nfe/${nfeId}/cancel`, { method: 'POST', headers, body: JSON.stringify({ reason: justificativa || 'Cancelado pelo sistema' }) });
        if (!r.ok) return Response.json({ error: await r.text() }, { status: 502 });
        const j = await r.json();
        const result = { sucesso: true, protocolo: j?.protocol || j?.protocolo || null , status: 'Cancelada' };
        try { await persistNfeCancelamento(base44, { nfe, nfeId, justificativa, protocolo: result.protocolo }); } catch (error) { reportNfeFailure(error, { empresaId: empresaIdResolved, groupId: groupIdResolved, action: 'cancelar' }); }
        await auditNfeAction(base44, user, { action, empresaId: empresaIdResolved, groupId: groupIdResolved, nfe, nfeId, result, descricao: 'NF-e cancelada no provedor fiscal' });
        return Response.json(result);
      }
      if (action === 'carta') {
        const r = await fetch(`${baseUrl}/nfe/${nfeId}/correction`, { method: 'POST', headers, body: JSON.stringify({ correction: correcao || '' }) });
        if (!r.ok) return Response.json({ error: await r.text() }, { status: 502 });
        const j = await r.json();
        const result = { sucesso: true, protocolo: j?.protocol || j?.protocolo || null };
        await auditNfeAction(base44, user, { action, empresaId: empresaIdResolved, groupId: groupIdResolved, nfe, nfeId, result, descricao: 'Carta de correcao NF-e enviada ao provedor fiscal' });
        return Response.json(result);
      }
    }

    return Response.json({ error: 'Provedor NF-e não implementado ou configuração ausente' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});
