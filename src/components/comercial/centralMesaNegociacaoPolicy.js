function resolverCampoConsistente(candidatos) {
  const valores = candidatos
    .filter((v) => v !== null && v !== undefined && String(v).trim() !== '')
    .map((v) => String(v));
  if (valores.length === 0) return { ok: false, valor: null };
  const primeiro = valores[0];
  if (valores.some((v) => v !== primeiro)) return { ok: false, valor: null };
  return { ok: true, valor: primeiro };
}

export function negociacaoPertenceAoContexto(
  negociacao,
  { empresaAtual = null, grupoAtual = null } = {}
) {
  if (!negociacao || typeof negociacao !== 'object') return false;
  const empresaId = empresaAtual?.id || null;
  const groupId = grupoAtual?.id || null;
  if (!empresaId || !groupId) return false;

  const reg =
    negociacao.registro && typeof negociacao.registro === 'object'
      ? negociacao.registro
      : null;
  const negEmp = resolverCampoConsistente([
    negociacao.empresa_id,
    negociacao.empresaId,
    reg?.empresa_id,
    reg?.empresaId,
  ]);
  const negGroup = resolverCampoConsistente([
    negociacao.group_id,
    negociacao.groupId,
    reg?.group_id,
    reg?.groupId,
  ]);

  if (!negEmp.ok || !negGroup.ok) return false;
  return negEmp.valor === String(empresaId) && negGroup.valor === String(groupId);
}

export function resumirConcorrentesCliente(
  concorrentes = [],
  { negociacaoAtual = null, empresaId = null, groupId = null } = {}
) {
  const regAtual =
    negociacaoAtual?.registro && typeof negociacaoAtual.registro === 'object'
      ? negociacaoAtual.registro
      : null;
  const clienteAtual = resolverCampoConsistente([
    negociacaoAtual?.cliente_id,
    negociacaoAtual?.clienteId,
    regAtual?.cliente_id,
    regAtual?.clienteId,
  ]);
  if (!Array.isArray(concorrentes) || !clienteAtual.ok || !empresaId || !groupId) return [];
  const chaveAtual = negociacaoAtual.chave || negociacaoAtual.id || null;

  return concorrentes.filter((outra) => {
    if (!outra || typeof outra !== 'object') return false;
    if (
      !negociacaoPertenceAoContexto(outra, {
        empresaAtual: { id: empresaId },
        grupoAtual: { id: groupId },
      })
    ) {
      return false;
    }
    const outraChave = outra.chave || outra.id || null;
    if (chaveAtual && outraChave && String(outraChave) === String(chaveAtual)) return false;
    const regOutra =
      outra.registro && typeof outra.registro === 'object' ? outra.registro : null;
    const outroCliente = resolverCampoConsistente([
      outra.cliente_id,
      outra.clienteId,
      regOutra?.cliente_id,
      regOutra?.clienteId,
    ]);
    if (!outroCliente.ok || outroCliente.valor !== clienteAtual.valor) return false;
    return true;
  });
}

/**
 * @param {object} [params]
 * @param {Record<string, any>|null} [params.negociacao]
 * @param {Record<string, any>} [params.permissoes]
 * @param {Record<string, any>|null} [params.validacao]
 * @param {boolean} [params.sujo]
 * @param {boolean} [params.salvando]
 * @param {Record<string, any>|null} [params.rascunho]
 * @param {boolean} [params.contextoValido]
 */
export function resolverAcaoMesaNegociacao({
  negociacao = null,
  permissoes = {},
  validacao = null,
  sujo = false,
  salvando = false,
  rascunho = null,
  contextoValido = false,
} = {}) {
  const origem = negociacao?.origem || 'orcamento';
  const status = negociacao?.registro?.status || negociacao?.situacao || '';
  const grupo = negociacao?.grupo || '';
  const erros = Array.isArray(validacao?.erros) ? validacao.erros : [];
  const bloqueioFechamento = origem === 'orcamento' && erros.length > 0;
  const rascunhoBloqueado = Boolean(rascunho?.carregando || rascunho?.pendente);

  const acaoLabel =
    origem === 'orcamento'
      ? status === 'Pendente'
        ? 'Fechar orçamento'
        : grupo === 'aguardando'
          ? 'Gerar pedido'
          : 'Etapa concluída'
      : 'Abrir pedido';

  const etapaConcluida =
    origem === 'orcamento' && !['Pendente', 'Aprovado'].includes(status);

  const permissaoAvancar =
    origem === 'orcamento'
      ? status === 'Pendente'
        ? permissoes?.podeAprovar === true
        : permissoes?.podeCriar === true
      : permissoes?.podeEditar === true;

  const acaoDesabilitada =
    !contextoValido ||
    etapaConcluida ||
    bloqueioFechamento ||
    Boolean(validacao?.carregando) ||
    Boolean(salvando) ||
    Boolean(permissoes?.carregando) ||
    rascunhoBloqueado ||
    !permissaoAvancar;

  const acaoDescricao = !contextoValido
    ? 'Confirme o grupo e a empresa correspondentes à negociação.'
    : bloqueioFechamento
      ? `Resolva ${erros.length} bloqueio(s) do fechamento para avançar`
      : 'Avança a negociação para a próxima etapa';

  return {
    acaoLabel,
    acaoDesabilitada,
    acaoDescricao,
    bloqueioFechamento,
    etapaConcluida,
    rascunhoBloqueado,
  };
}

/**
 * @param {object} [params]
 * @param {Record<string, any>|null} [params.negociacao]
 * @param {Record<string, any>} [params.permissoes]
 * @param {Record<string, any>|null} [params.acaoEstado]
 * @param {boolean} [params.sujo]
 * @param {boolean} [params.salvando]
 * @param {boolean} [params.contextoValido]
 * @param {Record<string, any>} [params.handlers]
 */
export function montarAcoesRapidasMesa({
  negociacao = null,
  permissoes = {},
  acaoEstado = null,
  sujo = false,
  salvando = false,
  contextoValido = false,
  handlers = {},
} = {}) {
  const lista = [];
  const origem = negociacao?.origem || 'orcamento';
  const grupo = negociacao?.grupo || '';

  if (permissoes?.podeExportar === true) {
    lista.push({
      id: 'imprimir',
      label: 'Imprimir',
      disabled: !contextoValido || Boolean(salvando),
      onClick: () => handlers.imprimir?.(),
    });
  }

  if (permissoes?.podeEditar === true) {
    lista.push({
      id: 'enviar',
      label: 'Enviar',
      disabled: !contextoValido || Boolean(sujo) || Boolean(salvando),
      title: sujo ? 'Salve as alterações antes de enviar' : 'Enviar a proposta ao cliente',
      onClick: () => handlers.enviar?.(),
    });
  }

  if (origem === 'orcamento') {
    lista.push({
      id: 'fechar',
      label: acaoEstado?.acaoLabel || 'Fechar orçamento',
      destaque: true,
      disabled: Boolean(acaoEstado?.acaoDesabilitada),
      title: acaoEstado?.acaoDescricao || 'Fechar o orçamento e seguir para pedido',
      onClick: () => handlers.avancar?.(),
    });
  } else if (['producao', 'entrega', 'retira'].includes(grupo)) {
    lista.push({
      id: 'ajustar',
      label: 'Ajustar pedido',
      disabled: !contextoValido || permissoes?.podeEditar !== true || Boolean(salvando),
      title: 'Ajustar endereço, condição de pagamento, Entrega↔Retira e tipo de NF antes da emissão',
      onClick: () => handlers.ajustar?.(),
    });
  }

  return lista;
}
