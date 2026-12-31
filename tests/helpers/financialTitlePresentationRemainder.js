import assert from 'node:assert/strict';

// Reviewed search, scope reset, Comercial 360 focus and accessibility changes against 79e5a061.
const reviewedFinancialUiHunks = {
  "src/components/financeiro/financeiroLaunchpadAccess.js": [
    [
      "}\n\nconst trimParam = (value) => {\n  if (value === null || value === undefined) return null;\n  const text = String(value).trim();\n  return text ? text : null;\n};\n\n/**\n * Lê parâmetros oficiais emitidos pelo Comercial 360 (`buildOfficialStageHref('/Financeiro', …)`).\n * Sem pedido/conta/aba comercial → null (não é deep-link).\n * @param {string | URLSearchParams} search\n */\nexport function parseFinanceiroComercialDeepLink(search) {\n  const params = typeof search === 'string'\n    ? new URLSearchParams(search.startsWith('?') ? search.slice(1) : search)\n    : search instanceof URLSearchParams\n      ? search\n      : new URLSearchParams();\n  const pedidoId = trimParam(params.get('pedido_id'));\n  const numero = trimParam(params.get('numero'));\n  const contaReceberId = trimParam(params.get('conta_receber_id'));\n  const parcela = trimParam(params.get('parcela'));\n  const abaRaw = trimParam(params.get('aba'));\n  const aba = abaRaw ? abaRaw.toLowerCase() : null;\n  const groupId = trimParam(params.get('group_id'));\n  const empresaId = trimParam(params.get('empresa_id'));\n  const scopeTypeRaw = trimParam(params.get('scope_type'));\n  const scopeType = scopeTypeRaw === 'grupo' || scopeTypeRaw === 'empresa' ? scopeTypeRaw : null;\n  const hasCommercialFocus = Boolean(pedidoId || numero || contaReceberId || parcela || aba === 'contas_receber');\n  if (!hasCommercialFocus) return null;\n  return {\n    pedidoId,\n    numero,\n    contaReceberId,\n    parcela,\n    aba: aba || 'contas_receber',\n    groupId,\n    empresaId,\n    scopeType,\n  };\n}\n\n/** Título do card launchpad alvo do deep-link Comercial → Financeiro. */\nexport function resolveFinanceiroDeepLinkModuleTitle(aba) {\n  const key = String(aba || '').toLowerCase();\n  if (key === 'contas_pagar') return 'Contas a Pagar';\n  return 'Contas a Receber';\n}\n\n/**\n * Termo de busca inicial para Contas a Receber a partir do deep-link.\n * Prefere id do título, depois número do pedido, pedido_id e parcela.\n */\nexport function buildFinanceiroDeepLinkSearchTerm(link) {\n  if (!link) return '';\n  return trimParam(link.contaReceberId)\n    || trimParam(link.numero)\n    || trimParam(link.pedidoId)\n    || (link.parcela ? `parcela ${link.parcela}` : '')\n    || '';\n}\n\n/**\n * Fail-closed: deep-link só abre se o contexto visual bater com group/empresa da URL\n * (quando a URL informa esses campos). Sem permissão/contexto → bloqueio.\n * @param {{\n *   link?: ReturnType<typeof parseFinanceiroComercialDeepLink>,\n *   contextoValido?: boolean,\n *   activeGroupId?: string | number | null,\n *   activeEmpresaId?: string | number | null,\n *   activeScopeType?: 'grupo' | 'empresa' | null,\n *   canOpenModule?: boolean\n * }} [options]\n */\nexport function evaluateFinanceiroDeepLinkGate({\n  link,\n  contextoValido = false,\n  activeGroupId = null,\n  activeEmpresaId = null,\n  activeScopeType = null,\n  canOpenModule = false,\n} = {}) {\n  if (!link) {\n    return { ok: false, kind: 'ausente', message: null };\n  }\n  if (!contextoValido) {\n    return {\n      ok: false,\n      kind: 'sem_contexto',\n      message: 'Selecione grupo ou empresa antes de abrir o título vindo do Comercial 360.',\n    };\n  }\n  if (!canOpenModule) {\n    return {\n      ok: false,\n      kind: 'sem_acesso',\n      message: 'Sem permissão para abrir Contas a Receber com o foco do Comercial 360.',\n    };\n  }\n  if (link.groupId && String(link.groupId) !== String(activeGroupId ?? \"\")) {\n    return {\n      ok: false,\n      kind: 'contexto_incompativel',\n      message: 'O deep-link do Comercial aponta para outro grupo. Ajuste o seletor multiempresa.',\n    };\n  }\n  if (link.scopeType === 'empresa' || link.empresaId) {\n    if (activeScopeType === 'grupo' && link.empresaId) {\n      return {\n        ok: false,\n        kind: 'contexto_incompativel',\n        message: 'Deep-link exige a Empresa responsável. Selecione a empresa antes de abrir o título.',\n      };\n    }\n    if (link.empresaId && String(link.empresaId) !== String(activeEmpresaId ?? \"\")) {\n      return {\n        ok: false,\n        kind: 'contexto_incompativel',\n        message: 'O deep-link do Comercial aponta para outra empresa. Troque o contexto e reabra pelo 360.',\n      };\n    }\n  }\n  return {\n    ok: true,\n    kind: 'foco',\n    message: link.contaReceberId\n      ? `Foco Comercial 360: título ${link.contaReceberId}${link.numero ? ` · pedido ${link.numero}` : ''}`\n      : link.numero || link.pedidoId\n        ? `Foco Comercial 360: pedido ${link.numero || link.pedidoId}`\n        : 'Abrindo Contas a Receber a partir do Comercial 360.',\n  };\n}\n\n/**\n * Mensagem fail-closed quando o deep-link do 360 não encontra título na página carregada.\n * Nunca sugere quitação/zero — orienta conferência no escopo atual.\n */\nexport function buildFinanceiroDeepLinkEmptyMessage(link) {\n  if (!link) return null;\n  if (link.contaReceberId) {\n    return `Nenhum título com id ${link.contaReceberId} neste contexto. Confira empresa/período ou abra pelo Comercial 360 novamente — sem presumir quitação.`;\n  }\n  if (link.numero || link.pedidoId) {\n    return `Nenhum título do pedido ${link.numero || link.pedidoId} na listagem carregada deste contexto. Amplie a busca ou reabra pelo 360 — sem presumir quitação.`;\n  }\n  return 'Nenhum título corresponde ao foco do Comercial 360 neste contexto — sem presumir quitação.';\n}\n\n/**\n * Amplia o filtro textual de Contas a Receber para IDs oficiais do deep-link\n * (id do título, pedido_id, número e parcela) sem inventar quitação.\n */\nexport function contaReceberMatchesDeepLinkSearch(conta, searchTerm) {\n  const needle = String(searchTerm || '').trim().toLowerCase();\n  if (!needle) return true;\n  if (!conta || typeof conta !== 'object') return false;\n  const haystacks = [\n    conta.id,\n    conta.conta_receber_id,\n    conta.titulo_id,\n    conta.pedido_id,\n    conta.origem_documento_id,\n    conta.numero_pedido,\n    conta.numero_documento,\n    conta.numero,\n    conta.parcela,\n    conta.numero_parcela,\n    conta.cliente,\n    conta.descricao,\n    conta.forma_cobranca,\n    conta.status,\n    conta.origem_tipo,\n    conta.canal_origem,\n    conta.marketplace_origem,\n    conta.centro_custo,\n    conta.projeto_obra,\n    conta.observacoes,\n  ];\n  return haystacks.some((value) => String(value ?? '').toLowerCase().includes(needle));\n}\n\n/**\n * Filtro textual de Contas a Pagar (id/documento/fornecedor/pedido) — espelho do Receber.\n */\nexport function contaPagarMatchesSearch(conta, searchTerm) {\n  const needle = String(searchTerm || '').trim().toLowerCase();\n  if (!needle) return true;\n  if (!conta || typeof conta !== 'object') return false;\n  const haystacks = [\n    conta.id,\n    conta.conta_pagar_id,\n    conta.titulo_id,\n    conta.pedido_id,\n    conta.ordem_compra_id,\n    conta.origem_documento_id,\n    conta.numero_documento,\n    conta.numero,\n    conta.parcela,\n    conta.numero_parcela,\n    conta.fornecedor,\n    conta.favorecido,\n    conta.favorecido_cpf_cnpj,\n    conta.descricao,\n    conta.categoria,\n    conta.status,\n    conta.origem_tipo,\n    conta.canal_origem,\n    conta.centro_custo,\n    conta.projeto_obra,\n    conta.observacoes,\n  ];\n  return haystacks.some((value) => String(value ?? '').toLowerCase().includes(needle));\n}",
      "}",
    ],
  ],
  "src/components/financeiro/ContasPagarTab.jsx": [
    [
      "  cancelFinanceiroQueriesOnScopeSwitch,\n  contaPagarMatchesSearch,\n} from \"@/components/financeiro/financeiroLaunchpadAccess\";",
      "  cancelFinanceiroQueriesOnScopeSwitch,\n} from \"@/components/financeiro/financeiroLaunchpadAccess\";",
    ],
    [
      "    setDadosBaixa(reset.dadosBaixa);\n    setSearchTerm('');\n    setStatusFilter('todos');\n  }, [scopeKey, queryClient]);",
      "    setDadosBaixa(reset.dadosBaixa);\n  }, [scopeKey, queryClient]);",
    ],
    [
      "    mutationFn: async (/** @type {Record<string, unknown>[]} */ titulos) => {\n      if (!contextoValido) throw new Error('Selecione grupo ou empresa antes de enviar títulos ao Caixa.');\n      if (!podeEnviarCaixaPagar) throw new Error('Sem permissão para enviar títulos ao Caixa.');\n      if (!Array.isArray(titulos) || titulos.length === 0) throw new Error('Selecione ao menos um título para enviar ao Caixa.');\n      const total = titulos.reduce((sum, titulo) => sum + Number(titulo.valor || 0), 0);\n      if (total <= 0) throw new Error('Valor total inválido para enviar ao Caixa.');\n      if (!window.confirm(`Enviar ${titulos.length} título(s) a pagar para o Caixa no total de R$ ${total.toFixed(2)}?`)) {\n        await auditarFinanceiro({",
      "    mutationFn: async (/** @type {Record<string, unknown>[]} */ titulos) => {\n      if (!contextoValido) throw new Error('Selecione grupo ou empresa antes de enviar titulos ao Caixa.');\n      if (!podeEnviarCaixaPagar) throw new Error('Sem permissao para enviar titulos ao Caixa.');\n      if (!Array.isArray(titulos) || titulos.length === 0) throw new Error('Selecione ao menos um titulo para enviar ao Caixa.');\n      const total = titulos.reduce((sum, titulo) => sum + Number(titulo.valor || 0), 0);\n      if (total <= 0) throw new Error('Valor total invalido para enviar ao Caixa.');\n      if (!window.confirm(`Enviar ${titulos.length} titulo(s) a pagar para o Caixa no total de R$ ${total.toFixed(2)}?`)) {\n        await auditarFinanceiro({",
    ],
    [
      "        });\n        throw new Error('Envio ao Caixa cancelado pelo usuário.');\n      }",
      "        });\n        throw new Error('Envio ao Caixa cancelado pelo usuario.');\n      }",
    ],
    [
      "    onError: (error) => {\n      toast({ title: error?.message || 'Falha ao enviar títulos ao Caixa', variant: 'destructive' });\n    }",
      "    onError: (error) => {\n      toast({ title: error?.message || 'Falha ao enviar titulos ao Caixa', variant: 'destructive' });\n    }",
    ],
    [
      "    mutationFn: async (/** @type {{id: string, dados: typeof dadosBaixa}} */ { id, dados }) => {\n      if (!contextoValido) throw new Error('Selecione grupo ou empresa antes de pagar título.');\n      if (!podeBaixarPagar) throw new Error('Sem permissão para pagar título.');\n      const conta = contasList.find(c => c.id === id);\n      if (!conta) throw new Error('Título não encontrado para pagamento.');\n      const dadosSanitizados = {",
      "    mutationFn: async (/** @type {{id: string, dados: typeof dadosBaixa}} */ { id, dados }) => {\n      if (!contextoValido) throw new Error('Selecione grupo ou empresa antes de pagar titulo.');\n      if (!podeBaixarPagar) throw new Error('Sem permissao para pagar titulo.');\n      const conta = contasList.find(c => c.id === id);\n      if (!conta) throw new Error('Titulo nao encontrado para pagamento.');\n      const dadosSanitizados = {",
    ],
    [
      "      const valorTotal = Number(conta.valor || 0) + dadosSanitizados.juros + dadosSanitizados.multa - dadosSanitizados.desconto;\n      if (valorTotal <= 0) throw new Error('Valor total inválido para pagamento.');\n      ",
      "      const valorTotal = Number(conta.valor || 0) + dadosSanitizados.juros + dadosSanitizados.multa - dadosSanitizados.desconto;\n      if (valorTotal <= 0) throw new Error('Valor total invalido para pagamento.');\n      ",
    ],
    [
      "    onError: (error) => {\n      toast({ title: error?.message || 'Falha ao pagar título', variant: 'destructive' });\n    }",
      "    onError: (error) => {\n      toast({ title: error?.message || 'Falha ao pagar titulo', variant: 'destructive' });\n    }",
    ],
    [
      "    mutationFn: async (/** @type {typeof dadosBaixa} */ dados) => {\n      if (!contextoValido) throw new Error('Selecione grupo ou empresa antes do pagamento múltiplo.');\n      if (!podeBaixarMultiplaPagar) throw new Error('Sem permissão para pagamento múltiplo.');\n      if (contasSelecionadas.length === 0) throw new Error('Selecione ao menos um título para pagamento múltiplo.');\n      await Promise.all(contasSelecionadas.map(async (contaId) => {",
      "    mutationFn: async (/** @type {typeof dadosBaixa} */ dados) => {\n      if (!contextoValido) throw new Error('Selecione grupo ou empresa antes do pagamento multiplo.');\n      if (!podeBaixarMultiplaPagar) throw new Error('Sem permissao para pagamento multiplo.');\n      if (contasSelecionadas.length === 0) throw new Error('Selecione ao menos um titulo para pagamento multiplo.');\n      await Promise.all(contasSelecionadas.map(async (contaId) => {",
    ],
    [
      "    onError: (error) => {\n      toast({ title: error?.message || 'Falha no pagamento múltiplo', variant: 'destructive' });\n    }",
      "    onError: (error) => {\n      toast({ title: error?.message || 'Falha no pagamento multiplo', variant: 'destructive' });\n    }",
    ],
    [
      "      if (!contextoValido) throw new Error('Selecione grupo ou empresa antes de aprovar pagamento.');\n      if (!podeAprovarPagar) throw new Error('Sem permissão para aprovar pagamento.');\n      const conta = contasList.find(c => c.id === contaId);\n      if (!conta) throw new Error('Título não encontrado para aprovação.');\n      return await updateInContext('ContaPagar', contaId, {",
      "      if (!contextoValido) throw new Error('Selecione grupo ou empresa antes de aprovar pagamento.');\n      if (!podeAprovarPagar) throw new Error('Sem permissao para aprovar pagamento.');\n      const conta = contasList.find(c => c.id === contaId);\n      if (!conta) throw new Error('Titulo nao encontrado para aprovacao.');\n      return await updateInContext('ContaPagar', contaId, {",
    ],
    [
      "    .filter(c => statusFilter === \"todos\" || c.status === statusFilter)\n    .filter(c => contaPagarMatchesSearch(c, searchTerm));\n",
      "    .filter(c => statusFilter === \"todos\" || c.status === statusFilter)\n    .filter(c => {\n      const searchLower = searchTerm.toLowerCase();\n      return c.fornecedor?.toLowerCase().includes(searchLower) ||\n        c.descricao?.toLowerCase().includes(searchLower) ||\n        c.numero_documento?.toLowerCase().includes(searchLower) ||\n        c.favorecido_cpf_cnpj?.includes(searchLower) ||\n        c.categoria?.toLowerCase().includes(searchLower) ||\n        c.status?.toLowerCase().includes(searchLower) ||\n        c.origem_tipo?.toLowerCase().includes(searchLower) ||\n        c.canal_origem?.toLowerCase().includes(searchLower) ||\n        c.centro_custo?.toLowerCase().includes(searchLower) ||\n        c.projeto_obra?.toLowerCase().includes(searchLower) ||\n        c.observacoes?.toLowerCase().includes(searchLower);\n    });\n",
    ],
    [
      "    if (!contextoValido) {\n      toast({ title: 'Selecione grupo ou empresa para pagar título', variant: 'destructive' });\n      return;",
      "    if (!contextoValido) {\n      toast({ title: 'Selecione grupo ou empresa para pagar titulo', variant: 'destructive' });\n      return;",
    ],
    [
      "    if (!contextoValido) {\n      toast({ title: 'Selecione grupo ou empresa para baixa múltipla', variant: 'destructive' });\n      return;",
      "    if (!contextoValido) {\n      toast({ title: 'Selecione grupo ou empresa para baixa multipla', variant: 'destructive' });\n      return;",
    ],
    [
      "    if (!contaAtual && !podeBaixarMultiplaPagar) {\n      toast({ title: 'Sem permissão para baixa múltipla', variant: 'destructive' });\n      return;",
      "    if (!contaAtual && !podeBaixarMultiplaPagar) {\n      toast({ title: 'Sem permissao para baixa multipla', variant: 'destructive' });\n      return;",
    ],
    [
      "    const totalTitulos = contaAtual ? 1 : contasSelecionadas.length;\n    if (!window.confirm(`Confirmar pagamento de ${totalTitulos} título(s) a pagar?`)) {\n      auditarFinanceiro({",
      "    const totalTitulos = contaAtual ? 1 : contasSelecionadas.length;\n    if (!window.confirm(`Confirmar pagamento de ${totalTitulos} titulo(s) a pagar?`)) {\n      auditarFinanceiro({",
    ],
    [
      "            : contasFiltradas;\n          if (!window.confirm(`Exportar ${itens.length} título(s) a pagar com contexto grupo/empresa?`)) {\n            auditarFinanceiro({ acao: 'Cancelamento', entidade: 'ContaPagar', descricao: 'Exportacao de contas a pagar cancelada pelo usuario', dadosNovos: { quantidade: itens.length }, sucesso: false });",
      "            : contasFiltradas;\n          if (!window.confirm(`Exportar ${itens.length} titulo(s) a pagar com contexto grupo/empresa?`)) {\n            auditarFinanceiro({ acao: 'Cancelamento', entidade: 'ContaPagar', descricao: 'Exportacao de contas a pagar cancelada pelo usuario', dadosNovos: { quantidade: itens.length }, sucesso: false });",
    ],
    [
      "          if (!hasPermission('Financeiro','ContaPagar','enviar_caixa') && !hasPermission('Financeiro','ContaPagar','editar')) { toast({ title: '⛔ Sem permissão para enviar ao Caixa', variant: 'destructive' }); return; }\n          if (!contextoValido || titulos.length === 0) { toast({ title: 'Selecione contexto e títulos para enviar ao Caixa', variant: 'destructive' }); return; }\n          enviarParaCaixaMutation.mutate(titulos);",
      "          if (!hasPermission('Financeiro','ContaPagar','enviar_caixa') && !hasPermission('Financeiro','ContaPagar','editar')) { toast({ title: '⛔ Sem permissão para enviar ao Caixa', variant: 'destructive' }); return; }\n          if (!contextoValido || titulos.length === 0) { toast({ title: 'Selecione contexto e titulos para enviar ao Caixa', variant: 'destructive' }); return; }\n          enviarParaCaixaMutation.mutate(titulos);",
    ],
    [
      "        <div className=\"flex items-center gap-2\">\n          <select className=\"h-8 border rounded px-2\" value={pageSize} onChange={(e)=>{ setPageSize(Number(e.target.value)); setPage(1); }} aria-label=\"Registros por página em contas a pagar\">\n            {[10,20,50,100].map(n => (<option key={n} value={n}>{n}/página</option>))}",
      "        <div className=\"flex items-center gap-2\">\n          <select className=\"h-8 border rounded px-2\" value={pageSize} onChange={(e)=>{ setPageSize(Number(e.target.value)); setPage(1); }}>\n            {[10,20,50,100].map(n => (<option key={n} value={n}>{n}/página</option>))}",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"contaspagar-fornecedor\">Fornecedor</Label>\n                  <Input id=\"contaspagar-fornecedor\" value={contaAtual?.fornecedor || ''} disabled />\n                </div>",
      "                <div>\n                  <Label>Fornecedor</Label>\n                  <Input value={contaAtual?.fornecedor || ''} disabled />\n                </div>",
    ],
    [
      "              <div className={contaAtual ? '' : 'col-span-2'}>\n                <Label htmlFor=\"contaspagar-data-pagamento\">Data Pagamento *</Label>\n                <Input id=\"contaspagar-data-pagamento\"\n                  type=\"date\"",
      "              <div className={contaAtual ? '' : 'col-span-2'}>\n                <Label>Data Pagamento *</Label>\n                <Input\n                  type=\"date\"",
    ],
    [
      "            <div>\n              <Label htmlFor=\"contaspagar-forma-de-pagamento\">Forma de Pagamento *</Label>\n              <Select value={dadosBaixa.forma_pagamento} onValueChange={(v) => setDadosBaixa({ ...dadosBaixa, forma_pagamento: v })}>\n                <SelectTrigger id=\"contaspagar-forma-de-pagamento\"><SelectValue /></SelectTrigger>\n                <SelectContent>",
      "            <div>\n              <Label>Forma de Pagamento *</Label>\n              <Select value={dadosBaixa.forma_pagamento} onValueChange={(v) => setDadosBaixa({ ...dadosBaixa, forma_pagamento: v })}>\n                <SelectTrigger><SelectValue /></SelectTrigger>\n                <SelectContent>",
    ],
    [
      "            <div className=\"grid grid-cols-3 gap-4\">\n              <div><Label htmlFor=\"contaspagar-juros-r\">Juros (R$)</Label><Input id=\"contaspagar-juros-r\" type=\"number\" inputMode=\"decimal\" step=\"0.01\" value={dadosBaixa.juros} onChange={(e) => setDadosBaixa({ ...dadosBaixa, juros: parseFloat(e.target.value) || 0 })} /></div>\n              <div><Label htmlFor=\"contaspagar-multa-r\">Multa (R$)</Label><Input id=\"contaspagar-multa-r\" type=\"number\" inputMode=\"decimal\" step=\"0.01\" value={dadosBaixa.multa} onChange={(e) => setDadosBaixa({ ...dadosBaixa, multa: parseFloat(e.target.value) || 0 })} /></div>\n              <div><Label htmlFor=\"contaspagar-desconto-r\">Desconto (R$)</Label><Input id=\"contaspagar-desconto-r\" type=\"number\" inputMode=\"decimal\" step=\"0.01\" value={dadosBaixa.desconto} onChange={(e) => setDadosBaixa({ ...dadosBaixa, desconto: parseFloat(e.target.value) || 0 })} /></div>\n            </div>",
      "            <div className=\"grid grid-cols-3 gap-4\">\n              <div><Label>Juros (R$)</Label><Input type=\"number\" step=\"0.01\" value={dadosBaixa.juros} onChange={(e) => setDadosBaixa({ ...dadosBaixa, juros: parseFloat(e.target.value) || 0 })} /></div>\n              <div><Label>Multa (R$)</Label><Input type=\"number\" step=\"0.01\" value={dadosBaixa.multa} onChange={(e) => setDadosBaixa({ ...dadosBaixa, multa: parseFloat(e.target.value) || 0 })} /></div>\n              <div><Label>Desconto (R$)</Label><Input type=\"number\" step=\"0.01\" value={dadosBaixa.desconto} onChange={(e) => setDadosBaixa({ ...dadosBaixa, desconto: parseFloat(e.target.value) || 0 })} /></div>\n            </div>",
    ],
  ],
  "src/components/financeiro/ContasReceberTab.jsx": [
    [
        "import usePersistedSort from \"@/components/lib/usePersistedSort\";\nimport { podeSimularBaixaReceber, resumirConfiguracoesCobranca, tituloAdmiteSimulacao, tituloCobrancaNoEscopo } from \"@/components/lib/financeiroTituloPolicy\";\nimport { isSafeHttpUrl } from \"@/lib/utils\";",
        "import usePersistedSort from \"@/components/lib/usePersistedSort\";\nimport { resumirConfiguracoesCobranca, tituloCobrancaNoEscopo } from \"@/components/lib/financeiroTituloPolicy\";\nimport { isSafeHttpUrl } from \"@/lib/utils\";"
    ],
    [
        "    : null;\n  const podeSimularRecebimento = Boolean(empresaId && podeSimularBaixaReceber(hasPermission));\n  const obterTituloSimulavel = (id) => {\n    if (!podeSimularRecebimento) return null;\n    const titulo = obterTituloCobranca(id);\n    return tituloAdmiteSimulacao(titulo) ? titulo : null;\n  };\n  const notificarCobrancaIndisponivel = () => toast({ title: 'Cobrança indisponível no contexto atual.', variant: 'destructive' });",
        "    : null;\n  const notificarCobrancaIndisponivel = () => toast({ title: 'Cobrança indisponível no contexto atual.', variant: 'destructive' });"
    ],
    [
        "        onEnviarWhatsApp={(conta) => enviarWhatsAppMutation.mutate({ id: conta.id, versao: versaoCobranca.current })}\n        podeSimularPagamento={(conta) => Boolean(obterTituloSimulavel(conta?.id))}\n        onSimularPagamento={(conta) => {\n          const titulo = obterTituloSimulavel(conta?.id);\n          if (!titulo) { notificarCobrancaIndisponivel(); return; }\n          setContaParaSimulacao(titulo);\n          setSimularPagamentoDialogOpen(true);",
        "        onEnviarWhatsApp={(conta) => enviarWhatsAppMutation.mutate({ id: conta.id, versao: versaoCobranca.current })}\n        onSimularPagamento={(conta) => {\n          setContaParaSimulacao(conta);\n          setSimularPagamentoDialogOpen(true);"
    ],
    [
        "import React, { useState, useEffect, useRef, useCallback } from \"react\";\nimport { base44 } from \"@/api/base44Client\";",
        "import React, { useState, useEffect, useRef } from \"react\";\nimport { base44 } from \"@/api/base44Client\";"
    ],
    [
        "import { ImprimirBoleto } from \"@/components/lib/ImprimirBoleto\";\nimport useCobrancaOperationVersion from \"./useCobrancaOperationVersion\";\nimport GerarCobrancaModal from \"./GerarCobrancaModal\";",
        "import { ImprimirBoleto } from \"@/components/lib/ImprimirBoleto\";\nimport GerarCobrancaModal from \"./GerarCobrancaModal\";"
    ],
    [
        "import usePersistedSort from \"@/components/lib/usePersistedSort\";\nimport { resumirConfiguracoesCobranca, tituloCobrancaNoEscopo } from \"@/components/lib/financeiroTituloPolicy\";\nimport { isSafeHttpUrl } from \"@/lib/utils\";",
        "import usePersistedSort from \"@/components/lib/usePersistedSort\";\nimport { resumirConfiguracoesCobranca } from \"@/components/lib/financeiroTituloPolicy\";\nimport { isSafeHttpUrl } from \"@/lib/utils\";"
    ],
    [
        "\n  const podeSimularWhatsApp = hasPermission('Financeiro', 'ContaReceber', 'enviar_cobranca_whatsapp')\n    || hasPermission('Financeiro', 'Contas a Receber', 'enviar_cobranca_whatsapp');\n  const limparAcaoCobranca = useCallback(() => {}, []);\n  const versaoCobranca = useCobrancaOperationVersion(\n    JSON.stringify([authUser?.id, groupId, empresaId, permissionsLoading, podeVisualizarReceber, podeSimularWhatsApp]),\n    limparAcaoCobranca,\n  );\n  const obterTituloCobranca = (id) => !permissionsLoading && authUser?.id && podeVisualizarReceber\n    ? tituloCobrancaNoEscopo(contasList, id, groupId, empresaId)\n    : null;\n  const notificarCobrancaIndisponivel = () => toast({ title: 'Cobrança indisponível no contexto atual.', variant: 'destructive' });\n\n  const enviarWhatsAppMutation = useMutation({\n    mutationFn: async (/** @type {{id: string, versao: number}} */ { id, versao }) => {\n      const conta = obterTituloCobranca(id);\n      if (versao !== versaoCobranca.current || !empresaId || !conta || !podeSimularWhatsApp) {\n        throw new Error('Confira a empresa ativa e a permissão de simular o envio.');\n      }\n      await updateInContext('ContaReceber', conta.id, {\n        group_id: groupId,\n        empresa_id: empresaId,\n        data_envio_cobranca: new Date().toISOString()\n      });\n    },\n    onSuccess: (_, { versao }) => {\n      if (versao === versaoCobranca.current) toast({ title: 'Envio de WhatsApp simulado.' });\n    },\n    onError: (_, { versao }) => {\n      if (versao === versaoCobranca.current) notificarCobrancaIndisponivel();\n    },\n  });",
        "\n  const enviarWhatsAppMutation = useMutation({\n    mutationFn: async (contaId) => {\n      const conta = contasList.find(c => c.id === contaId);\n      await updateInContext('ContaReceber', contaId, {\n        data_envio_cobranca: new Date().toISOString()\n      });\n      return { sucesso: true };\n    },\n    onSuccess: () => toast({ title: \"✅ WhatsApp enviado (simulação)!\" })\n  });"
    ],
    [
        "        onVerBoleto={(conta) => {\n          const atual = obterTituloCobranca(conta?.id);\n          const url = [atual?.url_boleto_pdf, atual?.boleto_url].find((value) => isSafeUrl(value));\n          if (!url) { notificarCobrancaIndisponivel(); return; }\n          window.open(url, '_blank', 'noopener,noreferrer');\n        }}\n        onCopiarPix={async (conta) => {\n          const pix = obterTituloCobranca(conta?.id)?.pix_copia_cola;\n          if (typeof pix !== 'string' || !pix.trim()) { notificarCobrancaIndisponivel(); return; }\n          const versao = versaoCobranca.current;\n          try {\n            await navigator.clipboard.writeText(pix);\n          } catch (error) {\n            if (versao === versaoCobranca.current) toast({ title: 'Não foi possível copiar o PIX.', variant: 'destructive' });\n            return;\n          }\n          if (versao === versaoCobranca.current) toast({ title: 'PIX copiado!' });\n        }}\n        onEnviarWhatsApp={(conta) => enviarWhatsAppMutation.mutate({ id: conta.id, versao: versaoCobranca.current })}\n        onSimularPagamento={(conta) => {",
        "        onVerBoleto={(conta) => {\n          if (!isSafeUrl(conta?.boleto_url)) { toast({ title: 'URL do boleto invalida ou insegura', variant: 'destructive' }); return; }\n          window.open(conta.boleto_url, '_blank', 'noopener,noreferrer');\n        }}\n        onCopiarPix={(conta) => {\n          navigator.clipboard.writeText(conta.pix_copia_cola);\n          toast({ title: \"📋 PIX copiado!\" });\n        }}\n        onEnviarWhatsApp={(conta) => enviarWhatsAppMutation.mutate(conta.id)}\n        onSimularPagamento={(conta) => {"
    ],
    [
        "import useBackendPagination from \"@/components/lib/useBackendPagination\";\nimport usePersistedSort from \"@/components/lib/usePersistedSort\";\nimport { resumirConfiguracoesCobranca } from \"@/components/lib/financeiroTituloPolicy\";\nimport { isSafeHttpUrl } from \"@/lib/utils\";\nimport {",
        "import useBackendPagination from \"@/components/lib/useBackendPagination\";\nimport usePersistedSort from \"@/components/lib/usePersistedSort\";\nimport { isSafeHttpUrl } from \"@/lib/utils\";\nimport {"
    ],
    [
        "  deepLinkFocus = null,\n}) {\n  const { createInContext, updateInContext, filterInContext, empresaAtual, grupoAtual } = useContextoVisual();\n  const { user: authUser } = useUser();\n  const { hasPermission, isLoading: permissionsLoading } = usePermissions();",
        "  deepLinkFocus = null,\n}) {\n  const { createInContext, updateInContext, empresaAtual, grupoAtual } = useContextoVisual();\n  const { user: authUser } = useUser();\n  const { hasPermission, isLoading: permissionsLoading } = usePermissions();"
    ],
    [
        "\n  const { data: configsCobranca = [] } = useQuery({\n    queryKey: ['configs-cobranca', scopeKey, 'acoes-titulos', authUser?.id],\n    queryFn: async () => {\n      const filtro = empresaId ? { empresa_id: empresaId } : { group_id: groupId };\n      const rows = await filterInContext('ConfiguracaoCobrancaEmpresa', filtro, '-created_date');\n      return resumirConfiguracoesCobranca(rows, groupId, empresaId);\n    },\n    enabled: contextoValido && Boolean(groupId && authUser?.id) && !permissionsLoading && podeVisualizarReceber,\n  });\n",
        "\n  const { data: configsCobranca = [] } = useQuery({\n    queryKey: ['configs-cobranca', scopeKey],\n    queryFn: () => base44.entities.ConfiguracaoCobrancaEmpresa.list(),\n    enabled: contextoValido,\n  });\n"
    ],
    [
      "  cancelFinanceiroQueriesOnScopeSwitch,\n  contaReceberMatchesDeepLinkSearch,\n  buildFinanceiroDeepLinkEmptyMessage,\n} from \"@/components/financeiro/financeiroLaunchpadAccess\";\n\nexport default function ContasReceberTab({\n  contas,\n  empresas = [],\n  windowMode = false,\n  initialSearchTerm = '',\n  deepLinkFocus = null,\n}) {\n  const { createInContext, updateInContext, empresaAtual, grupoAtual } = useContextoVisual();",
      "  cancelFinanceiroQueriesOnScopeSwitch,\n} from \"@/components/financeiro/financeiroLaunchpadAccess\";\n\nexport default function ContasReceberTab({ contas, empresas = [], windowMode = false }) {\n  const { createInContext, updateInContext, empresaAtual, grupoAtual } = useContextoVisual();",
    ],
    [
      "  const isSafeUrl = isSafeHttpUrl;\n  const [searchTerm, setSearchTerm] = useState(() => String(initialSearchTerm || '').trim());\n  const [deepLinkBanner, setDeepLinkBanner] = useState(() => (\n    deepLinkFocus\n      ? (deepLinkFocus.contaReceberId\n        ? `Foco do Comercial 360: título ${deepLinkFocus.contaReceberId}`\n        : deepLinkFocus.numero || deepLinkFocus.pedidoId\n          ? `Foco do Comercial 360: pedido ${deepLinkFocus.numero || deepLinkFocus.pedidoId}`\n          : 'Foco do Comercial 360 em Contas a Receber')\n      : null\n  ));\n  const [statusFilter, setStatusFilter] = useState(\"todas\");",
      "  const isSafeUrl = isSafeHttpUrl;\n  const [searchTerm, setSearchTerm] = useState(\"\");\n  const [statusFilter, setStatusFilter] = useState(\"todas\");",
    ],
    [
      "    setDadosBaixa(reset.dadosBaixa);\n    setSearchTerm('');\n    setStatusFilter('todas');\n    setDeepLinkBanner(null);\n  }, [scopeKey, queryClient]);\n\n  useEffect(() => {\n    const next = String(initialSearchTerm || '').trim();\n    if (next) setSearchTerm(next);\n  }, [initialSearchTerm]);\n\n  const { data: empresasQuery = [] } = useQuery({",
      "    setDadosBaixa(reset.dadosBaixa);\n  }, [scopeKey, queryClient]);\n\n  const { data: empresasQuery = [] } = useQuery({",
    ],
    [
      "    mutationFn: async (/** @type {Record<string, unknown>[]} */ titulos) => {\n      if (!contextoValido) throw new Error('Selecione grupo ou empresa antes de enviar títulos ao Caixa.');\n      if (!podeEnviarCaixaReceber) throw new Error('Sem permissão para enviar títulos ao Caixa.');\n      if (!Array.isArray(titulos) || titulos.length === 0) throw new Error('Selecione ao menos um título para enviar ao Caixa.');\n      const total = titulos.reduce((sum, titulo) => sum + Number(titulo.valor || 0), 0);\n      if (total <= 0) throw new Error('Valor total inválido para enviar ao Caixa.');\n      if (!window.confirm(`Enviar ${titulos.length} título(s) a receber para o Caixa no total de R$ ${total.toFixed(2)}?`)) {\n        await auditarFinanceiro({",
      "    mutationFn: async (/** @type {Record<string, unknown>[]} */ titulos) => {\n      if (!contextoValido) throw new Error('Selecione grupo ou empresa antes de enviar titulos ao Caixa.');\n      if (!podeEnviarCaixaReceber) throw new Error('Sem permissao para enviar titulos ao Caixa.');\n      if (!Array.isArray(titulos) || titulos.length === 0) throw new Error('Selecione ao menos um titulo para enviar ao Caixa.');\n      const total = titulos.reduce((sum, titulo) => sum + Number(titulo.valor || 0), 0);\n      if (total <= 0) throw new Error('Valor total invalido para enviar ao Caixa.');\n      if (!window.confirm(`Enviar ${titulos.length} titulo(s) a receber para o Caixa no total de R$ ${total.toFixed(2)}?`)) {\n        await auditarFinanceiro({",
    ],
    [
      "        });\n        throw new Error('Envio ao Caixa cancelado pelo usuário.');\n      }",
      "        });\n        throw new Error('Envio ao Caixa cancelado pelo usuario.');\n      }",
    ],
    [
      "    onError: (error) => {\n      toast({ title: error?.message || 'Falha ao enviar títulos ao Caixa', variant: 'destructive' });\n    }",
      "    onError: (error) => {\n      toast({ title: error?.message || 'Falha ao enviar titulos ao Caixa', variant: 'destructive' });\n    }",
    ],
    [
      "    mutationFn: async (/** @type {{id: string, dados: typeof dadosBaixa}} */ { id, dados }) => {\n      if (!contextoValido) throw new Error('Selecione grupo ou empresa antes de baixar título.');\n      if (!podeBaixarReceber) throw new Error('Sem permissão para baixar título.');\n      const conta = contasList.find(c => c.id === id);\n      if (!conta) throw new Error('Título não encontrado para baixa.');\n      const dadosSanitizados = {",
      "    mutationFn: async (/** @type {{id: string, dados: typeof dadosBaixa}} */ { id, dados }) => {\n      if (!contextoValido) throw new Error('Selecione grupo ou empresa antes de baixar titulo.');\n      if (!podeBaixarReceber) throw new Error('Sem permissao para baixar titulo.');\n      const conta = contasList.find(c => c.id === id);\n      if (!conta) throw new Error('Titulo nao encontrado para baixa.');\n      const dadosSanitizados = {",
    ],
    [
      "    onError: (error) => {\n      toast({ title: error?.message || 'Falha ao baixar título', variant: 'destructive' });\n    }",
      "    onError: (error) => {\n      toast({ title: error?.message || 'Falha ao baixar titulo', variant: 'destructive' });\n    }",
    ],
    [
      "    mutationFn: async (/** @type {typeof dadosBaixa} */ dados) => {\n      if (!contextoValido) throw new Error('Selecione grupo ou empresa antes da baixa múltipla.');\n      if (!podeBaixarMultiplaReceber) throw new Error('Sem permissão para baixa múltipla.');\n      if (contasSelecionadas.length === 0) throw new Error('Selecione ao menos um título para baixa múltipla.');\n      await Promise.all(contasSelecionadas.map(async (contaId) => {",
      "    mutationFn: async (/** @type {typeof dadosBaixa} */ dados) => {\n      if (!contextoValido) throw new Error('Selecione grupo ou empresa antes da baixa multipla.');\n      if (!podeBaixarMultiplaReceber) throw new Error('Sem permissao para baixa multipla.');\n      if (contasSelecionadas.length === 0) throw new Error('Selecione ao menos um titulo para baixa multipla.');\n      await Promise.all(contasSelecionadas.map(async (contaId) => {",
    ],
    [
      "    onError: (error) => {\n      toast({ title: error?.message || 'Falha na baixa múltipla', variant: 'destructive' });\n    }",
      "    onError: (error) => {\n      toast({ title: error?.message || 'Falha na baixa multipla', variant: 'destructive' });\n    }",
    ],
    [
      "    .filter(c => statusFilter === \"todas\" || c.status === statusFilter)\n    .filter(c => contaReceberMatchesDeepLinkSearch(c, searchTerm));\n",
      "    .filter(c => statusFilter === \"todas\" || c.status === statusFilter)\n    .filter(c => {\n      const searchLower = searchTerm.toLowerCase();\n      return c.cliente?.toLowerCase().includes(searchLower) ||\n        c.descricao?.toLowerCase().includes(searchLower) ||\n        c.numero_documento?.toLowerCase().includes(searchLower) ||\n        c.forma_cobranca?.toLowerCase().includes(searchLower) ||\n        c.status?.toLowerCase().includes(searchLower) ||\n        c.origem_tipo?.toLowerCase().includes(searchLower) ||\n        c.canal_origem?.toLowerCase().includes(searchLower) ||\n        c.marketplace_origem?.toLowerCase().includes(searchLower) ||\n        c.centro_custo?.toLowerCase().includes(searchLower) ||\n        c.projeto_obra?.toLowerCase().includes(searchLower) ||\n        c.observacoes?.toLowerCase().includes(searchLower);\n    });\n",
    ],
    [
      "    if (!contextoValido) {\n      toast({ title: 'Selecione grupo ou empresa para baixar título', variant: 'destructive' });\n      return;",
      "    if (!contextoValido) {\n      toast({ title: 'Selecione grupo ou empresa para baixar titulo', variant: 'destructive' });\n      return;",
    ],
    [
      "    if (!contextoValido) {\n      toast({ title: 'Selecione grupo ou empresa para baixa múltipla', variant: 'destructive' });\n      return;",
      "    if (!contextoValido) {\n      toast({ title: 'Selecione grupo ou empresa para baixa multipla', variant: 'destructive' });\n      return;",
    ],
    [
      "    if (!contaAtual && !podeBaixarMultiplaReceber) {\n      toast({ title: 'Sem permissão para baixa múltipla', variant: 'destructive' });\n      return;",
      "    if (!contaAtual && !podeBaixarMultiplaReceber) {\n      toast({ title: 'Sem permissao para baixa multipla', variant: 'destructive' });\n      return;",
    ],
    [
      "    const totalTitulos = contaAtual ? 1 : contasSelecionadas.length;\n    if (!window.confirm(`Confirmar baixa de ${totalTitulos} título(s) a receber?`)) {\n      auditarFinanceiro({",
      "    const totalTitulos = contaAtual ? 1 : contasSelecionadas.length;\n    if (!window.confirm(`Confirmar baixa de ${totalTitulos} titulo(s) a receber?`)) {\n      auditarFinanceiro({",
    ],
    [
      "      <KPIsReceber totais={totais} />\n      {deepLinkBanner ? (\n        <Alert\n          className=\"border-sky-200 bg-sky-50 text-sky-950\"\n          role=\"status\"\n          aria-live=\"polite\"\n          data-testid=\"financeiro-deeplink-banner\"\n          data-deeplink-pedido={deepLinkFocus?.pedidoId || undefined}\n          data-deeplink-titulo={deepLinkFocus?.contaReceberId || undefined}\n        >\n          <AlertDescription className=\"flex flex-wrap items-center justify-between gap-2 text-sm\">\n            <span>{deepLinkBanner}</span>\n            <Button\n              type=\"button\"\n              variant=\"ghost\"\n              size=\"sm\"\n              className=\"h-7 px-2 text-sky-900\"\n              aria-label=\"Limpar foco do Comercial 360\"\n              onClick={() => {\n                setDeepLinkBanner(null);\n                setSearchTerm('');\n              }}\n            >\n              Limpar foco\n            </Button>\n          </AlertDescription>\n        </Alert>\n      ) : null}\n      {deepLinkBanner && filteredContas.length === 0 ? (\n        <Alert\n          className=\"border-amber-200 bg-amber-50 text-amber-950\"\n          role=\"status\"\n          aria-live=\"polite\"\n          data-testid=\"financeiro-deeplink-empty\"\n          data-deeplink-empty=\"true\"\n        >\n          <AlertDescription className=\"text-sm\">\n            {buildFinanceiroDeepLinkEmptyMessage(deepLinkFocus) || 'Nenhum título no foco do Comercial 360 neste contexto — sem presumir quitação.'}\n          </AlertDescription>\n        </Alert>\n      ) : null}\n      <FiltrosReceber",
      "      <KPIsReceber totais={totais} />\n      <FiltrosReceber",
    ],
    [
      "            : filteredContas;\n          if (!window.confirm(`Exportar ${itens.length} título(s) a receber com contexto grupo/empresa?`)) {\n            auditarFinanceiro({ acao: 'Cancelamento', entidade: 'ContaReceber', descricao: 'Exportacao de contas a receber cancelada pelo usuario', dadosNovos: { quantidade: itens.length }, sucesso: false });",
      "            : filteredContas;\n          if (!window.confirm(`Exportar ${itens.length} titulo(s) a receber com contexto grupo/empresa?`)) {\n            auditarFinanceiro({ acao: 'Cancelamento', entidade: 'ContaReceber', descricao: 'Exportacao de contas a receber cancelada pelo usuario', dadosNovos: { quantidade: itens.length }, sucesso: false });",
    ],
    [
      "          const titulos = contasList.filter(c => contasSelecionadas.includes(c.id));\n          if (!contextoValido || titulos.length === 0) { toast({ title: 'Selecione contexto e títulos para enviar ao Caixa', variant: 'destructive' }); return; }\n          enviarParaCaixaMutation.mutate(titulos);",
      "          const titulos = contasList.filter(c => contasSelecionadas.includes(c.id));\n          if (!contextoValido || titulos.length === 0) { toast({ title: 'Selecione contexto e titulos para enviar ao Caixa', variant: 'destructive' }); return; }\n          enviarParaCaixaMutation.mutate(titulos);",
    ],
    [
      "        contasSelecionadas={contasSelecionadas}\n        focusedRowId={deepLinkBanner ? (deepLinkFocus?.contaReceberId || null) : null}\n        toggleSelecao={toggleSelecao}",
      "        contasSelecionadas={contasSelecionadas}\n        toggleSelecao={toggleSelecao}",
    ],
    [
      "        <div className=\"flex items-center gap-2\">\n          <select className=\"h-8 border rounded px-2\" value={pageSize} onChange={(e)=>{ setPageSize(Number(e.target.value)); setPage(1); }} aria-label=\"Registros por página em contas a receber\">\n            {[10,20,50,100].map(n => (<option key={n} value={n}>{n}/página</option>))}",
      "        <div className=\"flex items-center gap-2\">\n          <select className=\"h-8 border rounded px-2\" value={pageSize} onChange={(e)=>{ setPageSize(Number(e.target.value)); setPage(1); }}>\n            {[10,20,50,100].map(n => (<option key={n} value={n}>{n}/página</option>))}",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"contasreceber-cliente\">Cliente</Label>\n                  <Input id=\"contasreceber-cliente\" value={contaAtual?.cliente || ''} disabled />\n                </div>",
      "                <div>\n                  <Label>Cliente</Label>\n                  <Input value={contaAtual?.cliente || ''} disabled />\n                </div>",
    ],
    [
      "              <div className={contaAtual ? '' : 'col-span-2'}>\n                <Label htmlFor=\"contasreceber-data-recebimento\">Data Recebimento *</Label>\n                <Input id=\"contasreceber-data-recebimento\"\n                  type=\"date\"",
      "              <div className={contaAtual ? '' : 'col-span-2'}>\n                <Label>Data Recebimento *</Label>\n                <Input\n                  type=\"date\"",
    ],
    [
      "            <div>\n              <Label htmlFor=\"contasreceber-forma-de-recebimento\">Forma de Recebimento *</Label>\n              <Select value={dadosBaixa.forma_recebimento} onValueChange={(v) => setDadosBaixa({ ...dadosBaixa, forma_recebimento: v })}>\n                <SelectTrigger id=\"contasreceber-forma-de-recebimento\"><SelectValue /></SelectTrigger>\n                <SelectContent>",
      "            <div>\n              <Label>Forma de Recebimento *</Label>\n              <Select value={dadosBaixa.forma_recebimento} onValueChange={(v) => setDadosBaixa({ ...dadosBaixa, forma_recebimento: v })}>\n                <SelectTrigger><SelectValue /></SelectTrigger>\n                <SelectContent>",
    ],
    [
      "            <div className=\"grid grid-cols-3 gap-4\">\n              <div><Label htmlFor=\"contasreceber-juros-r\">Juros (R$)</Label><Input id=\"contasreceber-juros-r\" type=\"number\" inputMode=\"decimal\" step=\"0.01\" value={dadosBaixa.juros} onChange={(e) => setDadosBaixa({ ...dadosBaixa, juros: parseFloat(e.target.value) || 0 })} /></div>\n              <div><Label htmlFor=\"contasreceber-multa-r\">Multa (R$)</Label><Input id=\"contasreceber-multa-r\" type=\"number\" inputMode=\"decimal\" step=\"0.01\" value={dadosBaixa.multa} onChange={(e) => setDadosBaixa({ ...dadosBaixa, multa: parseFloat(e.target.value) || 0 })} /></div>\n              <div><Label htmlFor=\"contasreceber-desconto-r\">Desconto (R$)</Label><Input id=\"contasreceber-desconto-r\" type=\"number\" inputMode=\"decimal\" step=\"0.01\" value={dadosBaixa.desconto} onChange={(e) => setDadosBaixa({ ...dadosBaixa, desconto: parseFloat(e.target.value) || 0 })} /></div>\n            </div>",
      "            <div className=\"grid grid-cols-3 gap-4\">\n              <div><Label>Juros (R$)</Label><Input type=\"number\" step=\"0.01\" value={dadosBaixa.juros} onChange={(e) => setDadosBaixa({ ...dadosBaixa, juros: parseFloat(e.target.value) || 0 })} /></div>\n              <div><Label>Multa (R$)</Label><Input type=\"number\" step=\"0.01\" value={dadosBaixa.multa} onChange={(e) => setDadosBaixa({ ...dadosBaixa, multa: parseFloat(e.target.value) || 0 })} /></div>\n              <div><Label>Desconto (R$)</Label><Input type=\"number\" step=\"0.01\" value={dadosBaixa.desconto} onChange={(e) => setDadosBaixa({ ...dadosBaixa, desconto: parseFloat(e.target.value) || 0 })} /></div>\n            </div>",
    ],
  ],
  "src/components/financeiro/contas-pagar/FiltrosPagar.jsx": [
    [
      "          <Input\n            id=\"financeiro-pagar-busca\"\n            type=\"search\"\n            autoComplete=\"off\"\n            spellCheck={false}\n            aria-label=\"Buscar títulos a pagar por fornecedor, documento, pedido ou id\"\n            placeholder=\"Buscar por fornecedor, documento, pedido, id…\"\n            value={searchTerm}",
      "          <Input\n            placeholder=\"Buscar por fornecedor, descrição, documento, CPF/CNPJ, categoria, projeto...\"\n            value={searchTerm}",
    ],
    [
      "            className=\"max-w-md h-8\"\n            data-action=\"financeiro-pagar-busca\"\n          />",
      "            className=\"max-w-md h-8\"\n          />",
    ],
    [
      "          <Select value={statusFilter} onValueChange={setStatusFilter}>\n            <SelectTrigger className=\"w-32 h-8\" aria-label=\"Filtrar status dos títulos a pagar\">\n              <SelectValue />",
      "          <Select value={statusFilter} onValueChange={setStatusFilter}>\n            <SelectTrigger className=\"w-32 h-8\">\n              <SelectValue />",
    ],
  ],
  "src/components/financeiro/contas-receber/FiltrosReceber.jsx": [
    [
      "          <Input\n            id=\"financeiro-receber-busca\"\n            type=\"search\"\n            autoComplete=\"off\"\n            spellCheck={false}\n            aria-label=\"Buscar títulos a receber por cliente, documento, pedido ou id\"\n            placeholder=\"Buscar por cliente, documento, pedido, id…\"\n            value={searchTerm}",
      "          <Input\n            placeholder=\"Buscar por cliente, descrição, documento, origem, status, projeto...\"\n            value={searchTerm}",
    ],
    [
      "            className=\"max-w-md h-8\"\n            data-action=\"financeiro-receber-busca\"\n          />",
      "            className=\"max-w-md h-8\"\n          />",
    ],
    [
      "          <Select value={statusFilter} onValueChange={setStatusFilter}>\n            <SelectTrigger className=\"w-32 h-8\" aria-label=\"Filtrar status dos títulos a receber\">\n              <SelectValue />",
      "          <Select value={statusFilter} onValueChange={setStatusFilter}>\n            <SelectTrigger className=\"w-32 h-8\">\n              <SelectValue />",
    ],
  ],
  "src/components/fiscal/RelatorioDRE.jsx": [
    [
      "            <div>\n              <Label htmlFor=\"relatoriodre-periodo\" className=\"text-xs\">Período</Label>\n              <Input id=\"relatoriodre-periodo\"\n                type=\"month\"",
      "            <div>\n              <Label className=\"text-xs\">Período</Label>\n              <Input\n                type=\"month\"",
    ],
  ],
};

export function financialTitlePresentationRemainder(file, source) {
  for (const [current, previous] of reviewedFinancialUiHunks[file] || []) {
    assert.equal(source.split(current).length, 2, current);
    source = source.replace(current, () => previous);
  }
  return source;
}
