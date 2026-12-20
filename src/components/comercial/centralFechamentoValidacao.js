// Validação de fechamento da Central de Vendas 360 (função recuperada do Base44:
// central-vendas-360/useValidacaoFechamento.jsx). Lógica pura, sem acesso a dados:
// o chamador injeta cliente, produtos (saldo oficial) e política de desconto.
// Regras: erro/ausência de dado nunca vira "ok"; limite de desconto não é inventado.

const num = (v) => {
  const n = Number(String(v ?? 0).replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};
const finito = (v) => v !== '' && v !== null && v !== undefined && Number.isFinite(Number(String(v).replace(',', '.')));

const SP_FMT = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' });

/** Dia civil (YYYY-MM-DD) de America/Sao_Paulo. */
export function diaCivilSaoPaulo(valor) {
  if (!valor) return null;
  const literal = typeof valor === 'string' ? valor.match(/^\d{4}-\d{2}-\d{2}(?=$|T)/)?.[0] : null;
  if (literal) {
    const calendarDay = new Date(literal);
    if (!Number.isFinite(calendarDay.getTime()) || calendarDay.toISOString().slice(0, 10) !== literal) return null;
    if (valor === literal) return literal;
  }
  const d = valor instanceof Date ? valor : new Date(valor);
  return Number.isNaN(d.getTime()) ? null : SP_FMT.format(d);
}

/** Diferença em dias civis (SP) entre o alvo e hoje; null se data inválida. */
export function diasAteSaoPaulo(valor, agora = new Date()) {
  const alvo = diaCivilSaoPaulo(valor);
  const hoje = diaCivilSaoPaulo(agora);
  if (!alvo || !hoje) return null;
  return Math.round((Date.parse(`${alvo}T00:00:00Z`) - Date.parse(`${hoje}T00:00:00Z`)) / 86400000);
}

export const DIAS_ALERTA_VALIDADE = 3;

/**
 * @param {object} p
 * @param {object} [p.negociacao]  { cliente_id, cliente_nome, itens[], condicao_pagamento, origem, registro }
 * @param {object} [p.cliente]
 * @param {Record<string, object>|null} [p.produtosPorId] saldo oficial; null = indisponível
 * @param {number|null} [p.limiteDescontoPercentual] política da empresa; null = não configurada
 * @param {Date} [p.agora]
 */
export function validarFechamentoNegociacao({
  negociacao = {},
  cliente = null,
  produtosPorId = null,
  limiteDescontoPercentual = null,
  agora = new Date(),
} = {}) {
  const itens = Array.isArray(negociacao?.itens) ? negociacao.itens : [];
  const registro = negociacao?.registro || {};
  const checagens = [];
  const add = (chave, titulo, status, detalhe) => checagens.push({ chave, titulo, status, detalhe });

  const nome = negociacao?.cliente_nome || cliente?.nome || cliente?.razao_social || cliente?.nome_fantasia;
  const statusCliente = String(cliente?.status ?? '').trim().toUpperCase();
  const habilitado = Boolean(negociacao?.cliente_id && cliente?.id === negociacao.cliente_id && nome
    && statusCliente === 'ATIVO' && cliente?.ativo !== false && cliente?.bloqueado !== true);
  add('cliente', 'Cliente identificado', habilitado ? 'ok' : 'erro', habilitado ? nome : 'Selecione um cliente ativo e habilitado.');

  const doc = cliente?.cpf_cnpj || cliente?.cnpj || cliente?.cpf;
  add('documento', 'CPF/CNPJ', doc ? 'ok' : 'atencao', doc ? 'Documento informado.' : 'Documento ausente (necessário para nota fiscal).');

  const contato = [cliente?.celular, cliente?.telefone, cliente?.whatsapp, cliente?.email].find(Boolean);
  add('contato', 'Contato para retorno', contato ? 'ok' : 'atencao', contato ? 'Contato informado.' : 'Sem telefone ou e-mail para follow-up.');

  if (!itens.length) {
    add('itens', 'Itens da negociação', 'erro', 'Nenhum item informado.');
  } else {
    add('itens', 'Itens da negociação', 'ok', `${itens.length} item(ns).`);
    if (itens.some((i) => !String(i?.descricao || '').trim() || !finito(i?.quantidade) || !finito(i?.valor_unitario))) {
      add('dados_itens', 'Dados dos itens', 'erro', 'Informe descrição e valores numéricos válidos em todos os itens.');
    }
    if (itens.some((i) => num(i?.desconto_percentual) < 0 || num(i?.desconto_percentual) > 100)) {
      add('faixa_desconto', 'Faixa de desconto', 'erro', 'O desconto deve estar entre 0 e 100%.');
    }
    const semQtd = itens.filter((i) => num(i?.quantidade) <= 0).length;
    if (semQtd) add('quantidade', 'Quantidades', 'erro', `${semQtd} item(ns) com quantidade zerada.`);
    const semPreco = itens.filter((i) => num(i?.valor_unitario) <= 0).length;
    if (semPreco) add('preco', 'Preços unitários', 'erro', `${semPreco} item(ns) sem preço.`);
  }

  const comProduto = itens.filter((i) => i?.produto_id);
  if (comProduto.length) {
    if (!produtosPorId) {
      add('estoque', 'Disponibilidade em estoque', 'atencao', 'Saldo oficial indisponível; não foi possível conferir.');
    } else {
      const semCadastro = comProduto.filter((i) => !produtosPorId[i.produto_id]).length;
      const semSaldo = comProduto.filter((i) => {
        const p = produtosPorId[i.produto_id];
        return p && num(p.estoque_atual) < num(i.quantidade);
      }).length;
      const ruim = semSaldo + semCadastro;
      add('estoque', 'Disponibilidade em estoque', ruim ? 'atencao' : 'ok',
        ruim ? `${semSaldo} item(ns) sem saldo suficiente e ${semCadastro} sem produto localizado.` : 'Saldo suficiente nos produtos vinculados.');
    }
  }

  const bruto = itens.reduce((s, i) => s + num(i?.quantidade) * num(i?.valor_unitario), 0);
  const liquido = itens.reduce((s, i) => s + (i?.valor_total != null && i.valor_total !== '' ? num(i.valor_total) : num(i?.quantidade) * num(i?.valor_unitario)), 0);
  const descontoPercentual = bruto > 0 ? Math.max(0, ((bruto - liquido) / bruto) * 100) : num(registro.desconto_geral_pedido_percentual);
  const limite = Number.isFinite(limiteDescontoPercentual) ? limiteDescontoPercentual : null;
  const acimaDoLimite = limite !== null && descontoPercentual > limite + 0.001;
  if (limite === null) {
    add('desconto', 'Desconto concedido', 'atencao', `${descontoPercentual.toFixed(1)}% — alçada de desconto não configurada.`);
  } else {
    add('desconto', 'Desconto concedido', acimaDoLimite ? 'atencao' : 'ok',
      `${descontoPercentual.toFixed(1)}%${acimaDoLimite ? ` — acima de ${limite}%, exige aprovação.` : '.'}`);
  }

  const pagto = negociacao?.condicao_pagamento || registro.condicoes_pagamento || registro.condicao_pagamento;
  const pagtoOk = !!pagto && pagto !== '—';
  add('pagamento', 'Condição de pagamento', pagtoOk ? 'ok' : 'erro', pagtoOk ? String(pagto) : 'Sem condição de pagamento.');

  if (negociacao?.origem === 'orcamento') {
    const dias = diasAteSaoPaulo(registro.data_validade, agora);
    if (dias === null) add('validade', 'Validade da proposta', 'erro', 'Proposta sem data de validade.');
    else if (dias < 0) add('validade', 'Validade da proposta', 'erro', `Vencida há ${Math.abs(dias)} dia(s).`);
    else if (dias <= DIAS_ALERTA_VALIDADE) add('validade', 'Validade da proposta', 'atencao', `Vence em ${dias} dia(s).`);
    else add('validade', 'Validade da proposta', 'ok', `Válida por ${dias} dia(s).`);
  }

  const erros = checagens.filter((c) => c.status === 'erro');
  const avisos = checagens.filter((c) => c.status === 'atencao');
  return { checagens, erros, avisos, ok: erros.length === 0, descontoPercentual, acimaDoLimite };
}
