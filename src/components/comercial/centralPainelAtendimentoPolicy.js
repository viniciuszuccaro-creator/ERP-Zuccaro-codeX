export function apenasDigitosAtendimento(valor) {
  return String(valor || '').replace(/\D/g, '');
}

export function formatarDataAtendimentoSegura(valor) {
  if (!valor) return '—';
  const texto = String(valor).trim();

  const matchData = texto.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (matchData) {
    const ano = Number(matchData[1]);
    const mes = Number(matchData[2]);
    const dia = Number(matchData[3]);
    const dt = new Date(Date.UTC(ano, mes - 1, dia));
    if (
      dt.getUTCFullYear() === ano &&
      dt.getUTCMonth() === mes - 1 &&
      dt.getUTCDate() === dia
    ) {
      return `${matchData[3]}/${matchData[2]}/${matchData[1]}`;
    }
    return '—';
  }

  const matchTs = texto.match(
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,9})?(Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/
  );
  if (!matchTs) return '—';

  const ano = Number(matchTs[1]);
  const mes = Number(matchTs[2]);
  const dia = Number(matchTs[3]);
  const hora = Number(matchTs[4]);
  const min = Number(matchTs[5]);
  const seg = Number(matchTs[6]);
  if (hora > 23 || min > 59 || seg > 59) return '—';

  const dtCal = new Date(Date.UTC(ano, mes - 1, dia));
  if (
    dtCal.getUTCFullYear() !== ano ||
    dtCal.getUTCMonth() !== mes - 1 ||
    dtCal.getUTCDate() !== dia
  ) {
    return '—';
  }

  const instante = new Date(texto);
  if (!Number.isFinite(instante.getTime())) return '—';

  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(instante);
  const mapa = Object.fromEntries(partes.map((p) => [p.type, p.value]));
  return `${mapa.day}/${mapa.month}/${mapa.year}`;
}

export function contatosDoTipo(cliente, tipos = []) {
  const lista = Array.isArray(cliente?.contatos) ? cliente.contatos : [];
  return lista
    .filter(
      (contato) =>
        tipos.includes(String(contato?.tipo || '').trim().toLowerCase()) &&
        String(contato?.valor || '').trim() !== ''
    )
    .map((contato, indice) => ({
      id: contato.id || `${indice}-${String(contato.valor).trim()}`,
      valor: String(contato.valor).trim(),
      rotulo: contato.nome || contato.descricao || contato.tipo || '',
    }));
}

export function montarUrlHubAtendimento({ cliente = null, negociacao = null } = {}) {
  const telefone = apenasDigitosAtendimento(
    cliente?.whatsapp || cliente?.celular || cliente?.telefone
  );
  const termo =
    telefone ||
    cliente?.nome ||
    cliente?.razao_social ||
    negociacao?.cliente_nome ||
    '';
  const query = termo ? `?busca=${encodeURIComponent(termo)}` : '';
  return { url: `/HubAtendimento${query}`, termo };
}

export function montarUrlWhatsApp(numero, clienteFallback = null) {
  const limpo = apenasDigitosAtendimento(
    numero ||
      clienteFallback?.whatsapp ||
      clienteFallback?.celular ||
      clienteFallback?.telefone
  );
  if (!limpo) return null;
  const comPais = limpo.length <= 11 ? `55${limpo}` : limpo;
  return `https://wa.me/${comPais}`;
}

export function origemCorrespondeAoContexto(
  origem,
  { groupId = null, empresaId = null, clienteId = null } = {}
) {
  if (!origem || typeof origem !== 'object') return false;
  if (!groupId || !empresaId || !clienteId) return false;
  const origGroup = origem.groupId ?? origem.group_id;
  const origEmp = origem.empresaId ?? origem.empresa_id;
  const origCli = origem.clienteId ?? origem.cliente_id;
  if (!origGroup || !origEmp || !origCli) return false;
  return (
    String(origGroup) === String(groupId) &&
    String(origEmp) === String(empresaId) &&
    String(origCli) === String(clienteId)
  );
}

export function contextoAtendimentoConfirmado({
  groupId = null,
  empresaId = null,
  clienteId = null,
  cliente = null,
  negociacao = null,
} = {}) {
  if (!groupId || !empresaId || !clienteId) {
    return {
      completo: false,
      clienteCorresponde: false,
      negociacaoCorresponde: false,
      confirmado: false,
    };
  }
  if (!cliente || typeof cliente !== 'object') {
    return {
      completo: true,
      clienteCorresponde: false,
      negociacaoCorresponde: false,
      confirmado: false,
    };
  }
  if (!cliente.id || String(cliente.id) !== String(clienteId)) {
    return {
      completo: true,
      clienteCorresponde: false,
      negociacaoCorresponde: false,
      confirmado: false,
    };
  }
  if (cliente.group_id && String(cliente.group_id) !== String(groupId)) {
    return {
      completo: true,
      clienteCorresponde: false,
      negociacaoCorresponde: false,
      confirmado: false,
    };
  }
  if (cliente.empresa_id && String(cliente.empresa_id) !== String(empresaId)) {
    const compartilhadas = Array.isArray(cliente.empresas_compartilhadas_ids)
      ? cliente.empresas_compartilhadas_ids.map(String)
      : [];
    if (!compartilhadas.includes(String(empresaId))) {
      return {
        completo: true,
        clienteCorresponde: false,
        negociacaoCorresponde: false,
        confirmado: false,
      };
    }
  }

  if (!negociacao || typeof negociacao !== 'object') {
    return {
      completo: true,
      clienteCorresponde: true,
      negociacaoCorresponde: false,
      confirmado: false,
    };
  }

  const reg = negociacao.registro && typeof negociacao.registro === 'object' ? negociacao.registro : null;
  const negGroup =
    negociacao.group_id ?? negociacao.groupId ?? reg?.group_id ?? reg?.groupId ?? null;
  const negEmp =
    negociacao.empresa_id ?? negociacao.empresaId ?? reg?.empresa_id ?? reg?.empresaId ?? null;
  const negCli =
    negociacao.cliente_id ?? negociacao.clienteId ?? reg?.cliente_id ?? reg?.clienteId ?? null;

  if (!negGroup || !negEmp) {
    return {
      completo: true,
      clienteCorresponde: true,
      negociacaoCorresponde: false,
      confirmado: false,
    };
  }
  if (String(negGroup) !== String(groupId) || String(negEmp) !== String(empresaId)) {
    return {
      completo: true,
      clienteCorresponde: true,
      negociacaoCorresponde: false,
      confirmado: false,
    };
  }
  if (!negCli || String(negCli) !== String(clienteId)) {
    return {
      completo: true,
      clienteCorresponde: true,
      negociacaoCorresponde: false,
      confirmado: false,
    };
  }
  if (reg) {
    const regGroup = reg.group_id ?? reg.groupId;
    const regEmp = reg.empresa_id ?? reg.empresaId;
    const regCli = reg.cliente_id ?? reg.clienteId;
    if (regGroup && String(regGroup) !== String(groupId)) {
      return {
        completo: true,
        clienteCorresponde: true,
        negociacaoCorresponde: false,
        confirmado: false,
      };
    }
    if (regEmp && String(regEmp) !== String(empresaId)) {
      return {
        completo: true,
        clienteCorresponde: true,
        negociacaoCorresponde: false,
        confirmado: false,
      };
    }
    if (regCli && String(regCli) !== String(clienteId)) {
      return {
        completo: true,
        clienteCorresponde: true,
        negociacaoCorresponde: false,
        confirmado: false,
      };
    }
  }

  return {
    completo: true,
    clienteCorresponde: true,
    negociacaoCorresponde: true,
    confirmado: true,
  };
}

/**
 * Filtra interações com vínculo estrito ao contexto canônico (grupo + empresa + cliente).
 * - Contexto incompleto retorna null (fail-closed).
 * - Se `interacoes` vier como envelope `{ items, groupId, empresaId, clienteId }` ou com `origemContexto`,
 *   valida correspondência com o contexto vigente; divergência retorna null.
 * - Registros sem metadados só entram quando há `origemContexto` vinculada ao escopo canônico vigente;
 *   em array avulso sem origem vinculada, exige `group_id`, `empresa_id` e `cliente_id` explícitos no item.
 */
export function filtrarInteracoesNoContexto(
  interacoes,
  { empresaId = null, groupId = null, clienteId = null, origemContexto = null } = {}
) {
  if (!groupId || !empresaId || !clienteId || !interacoes) return null;

  const isEnvelope =
    !Array.isArray(interacoes) &&
    typeof interacoes === 'object' &&
    Array.isArray(interacoes.items);

  const lista = isEnvelope ? interacoes.items : Array.isArray(interacoes) ? interacoes : null;
  if (!lista) return null;

  const origemEfetiva = isEnvelope ? interacoes : origemContexto;
  const temOrigemInformada = Boolean(origemEfetiva && typeof origemEfetiva === 'object');
  const origemConfirmada = temOrigemInformada
    ? origemCorrespondeAoContexto(origemEfetiva, { groupId, empresaId, clienteId })
    : false;

  if (temOrigemInformada && !origemConfirmada) {
    return null;
  }

  return lista.filter((item) => {
    if (!item || typeof item !== 'object') return false;
    const itemGroup = item.group_id ?? item.groupId;
    const itemEmp = item.empresa_id ?? item.empresaId;
    const itemCli = item.cliente_id ?? item.clienteId;

    if (itemGroup && String(itemGroup) !== String(groupId)) return false;
    if (itemEmp && String(itemEmp) !== String(empresaId)) return false;
    if (itemCli && String(itemCli) !== String(clienteId)) return false;

    if (!origemConfirmada) {
      return Boolean(itemGroup && itemEmp && itemCli);
    }
    return true;
  });
}
