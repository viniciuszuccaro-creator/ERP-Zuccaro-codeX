const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
export const formatoPermissoesPerfilValido = (value) => isObject(value) && Object.values(value).every((sections) =>
  isObject(sections) && Object.values(sections).every((actions) =>
    Array.isArray(actions) && actions.every((action) => typeof action === 'string' && action.trim()),
  ),
);

export function avaliarSegregacaoPerfil(permissoes) {
  const conflitos = [];

  // Regra 1: Criar Fornecedor + Aprovar Pagamentos
  const podeCriarFornecedor = permissoes?.cadastros_gerais?.fornecedores?.includes("criar");
  const podeAprovarPagamentos = permissoes?.financeiro?.contas_pagar?.includes("aprovar");

  if (podeCriarFornecedor && podeAprovarPagamentos) {
    conflitos.push({
      tipo: "Crítico",
      regra: "SoD-001",
      descricao: "Não pode criar fornecedor E aprovar pagamentos (risco de fraude)",
      severidade: "Crítica"
    });
  }

  // Regra 2: Criar Cliente + Aprovar Descontos
  const podeCriarCliente = permissoes?.cadastros_gerais?.clientes?.includes("criar") ||
                           permissoes?.cadastros_gerais?.pessoas?.includes("criar");
  const podeAprovarDesconto = permissoes?.comercial?.pedidos?.includes("aprovar");

  if (podeCriarCliente && podeAprovarDesconto) {
    conflitos.push({
      tipo: "Aviso",
      regra: "SoD-002",
      descricao: "Criar cliente e aprovar pedidos pode gerar risco de fraude",
      severidade: "Alta"
    });
  }

  // Regra 3: Estoque + Financeiro total
  const temEstoqueTotal = permissoes?.estoque?.movimentacoes?.includes("criar") &&
                         permissoes?.estoque?.movimentacoes?.includes("excluir");
  const temFinanceiroTotal = permissoes?.financeiro?.contas_pagar?.includes("criar") &&
                            permissoes?.financeiro?.contas_pagar?.includes("aprovar");

  if (temEstoqueTotal && temFinanceiroTotal) {
    conflitos.push({
      tipo: "Crítico",
      regra: "SoD-003",
      descricao: "Controle total de estoque E financeiro representa alto risco",
      severidade: "Crítica"
    });
  }

  // Regra 4: Emitir NF-e + Cancelar NF-e
  const podeEmitirNFe = permissoes?.fiscal?.nfe?.includes("criar");
  const podeCancelarNFe = permissoes?.fiscal?.nfe?.includes("excluir");

  if (podeEmitirNFe && podeCancelarNFe) {
    conflitos.push({
      tipo: "Aviso",
      regra: "SoD-004",
      descricao: "Emitir e cancelar NF-e pode gerar risco fiscal",
      severidade: "Média"
    });
  }
  return conflitos;
}

export function validarSegregacaoAntesDeSalvar(permissoes) {
  if (permissoes != null && !formatoPermissoesPerfilValido(permissoes)) {
    throw new Error("Formato de permissões do perfil inválido.");
  }
  const conflitos = avaliarSegregacaoPerfil(permissoes);
  if (conflitos.some((conflito) => conflito.severidade === "Crítica")) {
    throw new Error("Existem conflitos críticos de Segregação de Funções.");
  }
  return conflitos;
}
