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
  const negEmp =
    negociacao.empresa_id ?? negociacao.empresaId ?? reg?.empresa_id ?? reg?.empresaId ?? null;
  const negGroup =
    negociacao.group_id ?? negociacao.groupId ?? reg?.group_id ?? reg?.groupId ?? null;

  if (!negEmp || !negGroup) return false;
  return String(negEmp) === String(empresaId) && String(negGroup) === String(groupId);
}

export function resumirConcorrentesCliente(
  concorrentes = [],
  { negociacaoAtual = null, empresaId = null, groupId = null } = {}
) {
  const clienteAtual =
    negociacaoAtual?.cliente_id ??
    negociacaoAtual?.clienteId ??
    negociacaoAtual?.registro?.cliente_id ??
    negociacaoAtual?.registro?.clienteId ??
    null;
  if (!Array.isArray(concorrentes) || !clienteAtual || !empresaId || !groupId) return [];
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
    const outroCliente =
      outra.cliente_id ??
      outra.clienteId ??
      outra.registro?.cliente_id ??
      outra.registro?.clienteId ??
      null;
    if (!outroCliente || String(outroCliente) !== String(clienteAtual)) return false;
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
