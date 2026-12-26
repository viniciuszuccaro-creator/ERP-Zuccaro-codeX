import { formatCentral360Money } from '@/components/comercial/centralCliente360Money';

export function formatarMoedaCopiloto(valor) {
  if (valor === null || valor === undefined || valor === '') return '—';
  const num = Number(valor);
  if (!Number.isFinite(num)) return '—';
  return formatCentral360Money(num);
}

export function formatarDataCopiloto(valor) {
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

export function resolverNomeContextoCopiloto(empresaAtual, grupoAtual) {
  return (
    empresaAtual?.nome_fantasia ||
    empresaAtual?.razao_social ||
    empresaAtual?.nome ||
    grupoAtual?.nome_do_grupo ||
    grupoAtual?.nome ||
    'não informado'
  );
}

export function montarPromptCopiloto({
  negociacao = null,
  validacao = null,
  alertas = [],
  empresaAtual = null,
  grupoAtual = null,
} = {}) {
  const registro = negociacao?.registro || {};
  const itens = (negociacao?.itens || [])
    .slice(0, 15)
    .map(
      (item) =>
        `- ${item?.descricao || 'Item sem descrição'} · ${item?.quantidade ?? '—'} ${item?.unidade || ''} · ${formatarMoedaCopiloto(item?.valor_total)}`
    )
    .join('\n');

  const pendencias =
    (validacao?.checagens || [])
      .filter((c) => c?.status !== 'ok')
      .map((c) => `- [${c?.status || 'aviso'}] ${c?.titulo || 'Pendência'}: ${c?.detalhe || ''}`)
      .join('\n') || '- nenhuma';

  const descPct =
    validacao?.descontoPercentual !== null &&
    validacao?.descontoPercentual !== undefined &&
    Number.isFinite(Number(validacao.descontoPercentual))
      ? `${Number(validacao.descontoPercentual).toFixed(1)}%`
      : '—';

  const alertasNegociacao = (Array.isArray(alertas) ? alertas : []).filter(
    (a) => !negociacao?.chave || a?.chave === negociacao.chave
  );

  return `Você é o copiloto comercial de uma distribuidora/indústria de aço (ERP Zuccaro).
Analise a negociação abaixo e responda em português do Brasil, objetivo, sem inventar dados.

Contexto: ${resolverNomeContextoCopiloto(empresaAtual, grupoAtual)}
Negociação: ${negociacao?.numero || '—'} (${negociacao?.origem === 'orcamento' ? 'orçamento' : 'pedido'})
Cliente: ${negociacao?.cliente_nome || 'não informado'}
Vendedor: ${negociacao?.vendedor || 'não informado'} · Canal: ${negociacao?.canal || 'não informado'}
Situação atual: ${negociacao?.situacao || registro?.status || 'não informada'}
Data: ${formatarDataCopiloto(negociacao?.data)}
Total: ${formatarMoedaCopiloto(negociacao?.totais?.total)} · Desconto: ${formatarMoedaCopiloto(negociacao?.totais?.desconto)} (${descPct})
Condição de pagamento: ${negociacao?.condicao_pagamento || registro?.condicao_pagamento || 'não informada'}

Itens:
${itens || '- nenhum item'}

Pendências do motor de fechamento:
${pendencias}

Alertas ativos: ${
    alertasNegociacao.length
      ? alertasNegociacao.map((a) => `${a.titulo} (${a.detalhe})`).join('; ')
      : 'nenhum'
  }

Responda exatamente neste formato, em no máximo 140 palavras:
RESUMO: uma frase sobre a saúde da negociação.
RISCOS: até 2 riscos concretos.
PRÓXIMAS AÇÕES: 3 ações práticas, cada uma começando com verbo no infinitivo.
ARGUMENTO: 1 argumento de valor para o cliente, baseado apenas nos itens e no desconto informados.`;
}
