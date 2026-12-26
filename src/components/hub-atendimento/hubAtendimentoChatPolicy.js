function extrairConsistente(candidatos) {
  const valores = candidatos
    .filter((v) => v !== null && v !== undefined && String(v).trim() !== '')
    .map((v) => String(v));
  if (valores.length === 0) return { ok: false, valor: null };
  const primeiro = valores[0];
  if (valores.some((v) => v !== primeiro)) return { ok: false, valor: null };
  return { ok: true, valor: primeiro };
}

function extrairOpcionalConsistente(candidatos) {
  const valores = candidatos
    .filter((v) => v !== null && v !== undefined && String(v).trim() !== '')
    .map((v) => String(v));
  if (valores.length === 0) return { ok: true, vazio: true, valor: null };
  const primeiro = valores[0];
  if (valores.some((v) => v !== primeiro)) return { ok: false, vazio: false, valor: null };
  return { ok: true, vazio: false, valor: primeiro };
}

export function conversaPertenceAoContexto(
  conversa,
  { empresaAtual = null, grupoAtual = null } = {}
) {
  if (!conversa || typeof conversa !== 'object') return false;
  const empresaId = empresaAtual?.id ? String(empresaAtual.id) : null;
  const groupId = grupoAtual?.id ? String(grupoAtual.id) : null;
  if (!empresaId || !groupId) return false;

  const reg = conversa.registro && typeof conversa.registro === 'object' ? conversa.registro : null;
  const emp = extrairConsistente([
    conversa.empresa_id,
    conversa.empresaId,
    reg?.empresa_id,
    reg?.empresaId,
  ]);
  const grp = extrairConsistente([
    conversa.group_id,
    conversa.groupId,
    conversa.grupo_id,
    conversa.grupoId,
    reg?.group_id,
    reg?.groupId,
    reg?.grupo_id,
    reg?.grupoId,
  ]);

  return emp.ok && emp.valor === empresaId && grp.ok && grp.valor === groupId;
}

export function validarIdentidadeConversa(
  conversa,
  { empresaAtual = null, grupoAtual = null, destinatarioEsperado = null } = {}
) {
  if (!conversaPertenceAoContexto(conversa, { empresaAtual, grupoAtual })) {
    return { ok: false, motivo: 'Conversa fora do grupo e empresa vigentes.', codigo: 'escopo' };
  }
  const cliente = extrairConsistente([conversa.cliente_id, conversa.clienteId]);
  const sessao = extrairConsistente([conversa.sessao_id, conversa.sessaoId]);
  const destConversa = extrairConsistente([
    conversa.destinatario,
    conversa.canal_id_externo,
    conversa.cliente_telefone,
  ]);

  if (!cliente.ok || !sessao.ok || !destConversa.ok || !conversa.id) {
    return {
      ok: false,
      motivo: 'Conversa sem vínculo completo de cliente, sessão ou destinatário.',
      codigo: 'identidade-incompleta',
    };
  }

  if (destinatarioEsperado && String(destinatarioEsperado) !== destConversa.valor) {
    return {
      ok: false,
      motivo: 'Destinatário divergente da conversa selecionada (risco de homônimo).',
      codigo: 'destinatario-divergente',
    };
  }

  return {
    ok: true,
    motivo: null,
    codigo: null,
    clienteId: cliente.valor,
    sessaoId: sessao.valor,
    destinatario: destConversa.valor,
    conversaId: String(conversa.id),
  };
}

export function validarAprovacaoRascunho(
  aprovacao,
  {
    textoAtual = '',
    conversa = null,
    empresaAtual = null,
    grupoAtual = null,
    destinatarioEsperado = null,
  } = {}
) {
  const idConv = validarIdentidadeConversa(conversa, {
    empresaAtual,
    grupoAtual,
    destinatarioEsperado,
  });
  if (!idConv.ok) return { ok: false, motivo: idConv.motivo, codigo: idConv.codigo };

  if (!aprovacao || typeof aprovacao !== 'object' || aprovacao.aprovado !== true) {
    return { ok: false, motivo: 'Envio aguarda aprovação do rascunho atual.', codigo: 'nao-aprovado' };
  }
  if (aprovacao.revogado === true) {
    return { ok: false, motivo: 'Aprovação revogada. Reaprove antes de enviar.', codigo: 'revogado' };
  }

  const empresaId = String(empresaAtual.id);
  const groupId = String(grupoAtual.id);
  const empAprov = extrairConsistente([aprovacao.empresa_id, aprovacao.empresaId]);
  const grpAprov = extrairConsistente([
    aprovacao.group_id,
    aprovacao.groupId,
    aprovacao.grupo_id,
    aprovacao.grupoId,
  ]);
  const convAprov = extrairConsistente([aprovacao.conversa_id, aprovacao.conversaId]);
  const sesAprov = extrairConsistente([aprovacao.sessao_id, aprovacao.sessaoId]);
  const cliAprov = extrairConsistente([aprovacao.cliente_id, aprovacao.clienteId]);
  const destAprov = extrairConsistente([
    aprovacao.destinatario,
    aprovacao.canal_id_externo,
    aprovacao.cliente_telefone,
  ]);

  if (
    !empAprov.ok ||
    empAprov.valor !== empresaId ||
    !grpAprov.ok ||
    grpAprov.valor !== groupId ||
    !convAprov.ok ||
    convAprov.valor !== idConv.conversaId ||
    !sesAprov.ok ||
    sesAprov.valor !== idConv.sessaoId ||
    !cliAprov.ok ||
    cliAprov.valor !== idConv.clienteId ||
    !destAprov.ok ||
    destAprov.valor !== idConv.destinatario
  ) {
    return {
      ok: false,
      motivo: 'Aprovação pertence a outro cliente, grupo, empresa, sessão ou destinatário.',
      codigo: 'aprovacao-divergente',
    };
  }

  if (String(aprovacao.texto ?? '') !== String(textoAtual ?? '')) {
    return {
      ok: false,
      motivo: 'Rascunho editado após aprovação. Confirme a versão atual antes de enviar.',
      codigo: 'rascunho-alterado',
    };
  }

  return { ok: true, motivo: null, codigo: null };
}

/**
 * @param {Array<object>} [mensagens]
 * @param {{ conversa?: any, empresaAtual?: any, grupoAtual?: any }} [ctx]
 */
export function filtrarMensagensConversa(
  mensagens,
  { conversa = null, empresaAtual = null, grupoAtual = null } = {}
) {
  if (!Array.isArray(mensagens) || !conversa?.id) return [];
  if (!conversaPertenceAoContexto(conversa, { empresaAtual, grupoAtual })) return [];
  const empresaId = String(empresaAtual.id);
  const groupId = String(grupoAtual.id);
  const convId = String(conversa.id);
  const sessaoConv = extrairOpcionalConsistente([conversa.sessao_id, conversa.sessaoId]);
  const clienteConv = extrairOpcionalConsistente([conversa.cliente_id, conversa.clienteId]);
  if (!sessaoConv.ok || !clienteConv.ok) return [];

  return mensagens.filter((msg) => {
    if (!msg || typeof msg !== 'object') return false;
    const msgConv = extrairConsistente([msg.conversa_id, msg.conversaId]);
    if (!msgConv.ok || msgConv.valor !== convId) return false;

    const emp = extrairOpcionalConsistente([msg.empresa_id, msg.empresaId]);
    const grp = extrairOpcionalConsistente([msg.group_id, msg.groupId, msg.grupo_id, msg.grupoId]);
    const ses = extrairOpcionalConsistente([msg.sessao_id, msg.sessaoId]);
    const cli = extrairOpcionalConsistente([msg.cliente_id, msg.clienteId]);

    if (!emp.ok || !grp.ok || !ses.ok || !cli.ok) return false;
    if (!emp.vazio && emp.valor !== empresaId) return false;
    if (!grp.vazio && grp.valor !== groupId) return false;
    if (!ses.vazio && sessaoConv.valor && ses.valor !== sessaoConv.valor) return false;
    if (!cli.vazio && clienteConv.valor && cli.valor !== clienteConv.valor) return false;
    return true;
  });
}
