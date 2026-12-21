// Uma chamada por Grupo, Empresa e corte. Entradas internas do conciliador,
// nunca colunas presumidas do SCI. O coletor comprova a origem, a unicidade dos
// cruzamentos e a semântica das parcelas. Nenhuma linha autoriza escrita.
const literal = value => typeof value === 'string' && value.length > 0 && value.trim() === value;
const uuid = value => literal(value) && /^[a-f\d]{8}-[a-f\d]{4}-[1-5][a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i.test(value);
const sameId = (a, b) => uuid(a) && uuid(b) && a.toLowerCase() === b.toLowerCase();

export function preverCondicoesClienteLegado(relacoes, { groupId, empresaId, corte } = {}) {
  const clientes = new Map(), destinos = new Map(), pares = new Map();
  const par = (cliente, condicao) => JSON.stringify([cliente, condicao]);
  const count = (map, key) => map.set(key, (map.get(key) ?? 0) + 1);
  for (const row of relacoes) {
    if (literal(row.codigoCliente) && literal(row.codigoCondicao)) count(pares, par(row.codigoCliente, row.codigoCondicao));
    if (row.padrao !== false) count(clientes, row.codigoCliente);
    for (const match of Array.isArray(row.correspondencias) ? row.correspondencias : []) {
      const id = match?.vinculo?.cliente_id;
      if (!uuid(id)) continue;
      const key = id.toLowerCase();
      if (!destinos.has(key)) destinos.set(key, new Set());
      destinos.get(key).add(row.codigoCliente);
    }
  }

  const linhas = relacoes.map(({ codigoCliente, codigoCondicao, padrao, correspondencias }) => {
    const result = situacao => ({ codigoCliente, codigoCondicao, situacao });
    if (!literal(codigoCliente) || !literal(codigoCondicao)) return result('codigo_invalido');
    if (padrao === false) return result('sem_padrao');
    if (clientes.get(codigoCliente) > 1 || pares.get(par(codigoCliente, codigoCondicao)) > 1) return result('ambiguo');
    if (padrao !== true) return result('padrao_nao_comprovado');
    if (!Array.isArray(correspondencias) || !correspondencias.length) return result('sem_mapa');
    if (correspondencias.length !== 1) return result('ambiguo');
    const prova = correspondencias[0];
    const { vinculo, condicao, autorizacao } = prova ?? {};
    if (!literal(corte) || prova?.corte !== corte || prova.titularidadeComprovada !== true
        || !sameId(prova.groupId, groupId) || !sameId(prova.empresaId, empresaId)) return result('escopo_pendente');
    if (!sameId(vinculo?.group_id, groupId) || !sameId(vinculo.empresa_id, empresaId)
        || !sameId(vinculo.cliente_id, prova.clienteId) || vinculo.ativo !== true
        || prova.codigoCliente !== codigoCliente) return result('vinculo_pendente');
    if (destinos.get(vinculo.cliente_id.toLowerCase()).size > 1) return result('ambiguo');
    if (!sameId(condicao?.group_id, groupId) || condicao.ativo !== true
        || prova.codigoCondicao !== codigoCondicao || prova.tipoEParcelasComprovados !== true
        || !sameId(autorizacao?.group_id, groupId) || !sameId(autorizacao.empresa_id, empresaId)
        || !sameId(autorizacao.condicao_pagamento_id, condicao.id)
        || autorizacao.ativo !== true) return result('condicao_pendente');
    if (!Object.hasOwn(vinculo, 'condicao_pagamento_id')) return result('sem_preimagem');
    if (sameId(vinculo.condicao_pagamento_id, condicao.id)) return result('existente');
    if (vinculo.condicao_pagamento_id !== null) return result('divergente');
    return { ...result('candidato'), groupId, empresaId, corte, clienteId: vinculo.cliente_id,
      proposta: { condicao_pagamento_id: condicao.id } };
  });
  return { linhas, importado_operacional: false };
}
