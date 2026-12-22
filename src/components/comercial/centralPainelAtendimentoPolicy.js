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

export function filtrarInteracoesNoContexto(
  interacoes,
  { empresaId = null, groupId = null, clienteId = null } = {}
) {
  if (!Array.isArray(interacoes)) return null;
  return interacoes.filter((item) => {
    if (!item || typeof item !== 'object') return false;
    if (empresaId && item.empresa_id && String(item.empresa_id) !== String(empresaId)) {
      return false;
    }
    if (groupId && item.group_id && String(item.group_id) !== String(groupId)) {
      return false;
    }
    if (clienteId && item.cliente_id && String(item.cliente_id) !== String(clienteId)) {
      return false;
    }
    return true;
  });
}
