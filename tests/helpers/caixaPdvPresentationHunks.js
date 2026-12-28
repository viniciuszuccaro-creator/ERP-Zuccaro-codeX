// Exact Caixa PDV accessibility and formatting changes reviewed against 79e5a061.
export const caixaPdvPresentationHunks = [
    [
      "  const [saldoInicial, setSaldoInicial] = useState(0);\n\n  const queryClient = useQueryClient();",
      "  const [saldoInicial, setSaldoInicial] = useState(0);\n  \n  const queryClient = useQueryClient();",
    ],
    [
      "  const financeiroBloqueado = (emitirBoleto || formasPagamentoVenda.some(f => f.forma_descricao !== 'Dinheiro')) && !podeCriarReceberPDV;\n\n  // Hook centralizado de formas de pagamento",
      "  const financeiroBloqueado = (emitirBoleto || formasPagamentoVenda.some(f => f.forma_descricao !== 'Dinheiro')) && !podeCriarReceberPDV;\n  \n  // Hook centralizado de formas de pagamento",
    ],
    [
      "    mutationFn: async (/** @type {typeof saldoInicial} */ saldo) => {\n      if (controlesDesabilitados) throw new Error(\"Sem contexto ou permissão para abrir caixa.\");\n      await createInContext('CaixaMovimento', {",
      "    mutationFn: async (/** @type {typeof saldoInicial} */ saldo) => {\n      if (controlesDesabilitados) throw new Error(\"Sem contexto ou permissÃ£o para abrir caixa.\");\n      await createInContext('CaixaMovimento', {",
    ],
    [
      "        await auditCaixaAction('pdv_venda_bloqueada', { motivo: 'contexto_ou_permissao', entidade: 'Pedido' }, false);\n        throw new Error(\"Sem contexto ou permissão para finalizar venda.\");\n      }",
      "        await auditCaixaAction('pdv_venda_bloqueada', { motivo: 'contexto_ou_permissao', entidade: 'Pedido' }, false);\n        throw new Error(\"Sem contexto ou permissao para finalizar venda.\");\n      }",
    ],
    [
      "        await auditCaixaAction('pdv_entrega_bloqueada', { motivo: 'empresa_cliente_ou_permissao', entidade: 'Entrega', cliente_id: clienteSelecionado?.id || null }, false);\n        throw new Error(\"Entrega pelo PDV exige empresa, cliente e permissão de expedição.\");\n      }",
      "        await auditCaixaAction('pdv_entrega_bloqueada', { motivo: 'empresa_cliente_ou_permissao', entidade: 'Entrega', cliente_id: clienteSelecionado?.id || null }, false);\n        throw new Error(\"Entrega pelo PDV exige empresa, cliente e permissao de expedicao.\");\n      }",
    ],
    [
      "        await auditCaixaAction('pdv_nfe_bloqueada', { motivo: 'empresa_cliente_ou_permissao', entidade: 'NotaFiscal', cliente_id: clienteSelecionado?.id || null }, false);\n        throw new Error(\"NF-e pelo PDV exige empresa faturadora, cliente e permissão fiscal.\");\n      }",
      "        await auditCaixaAction('pdv_nfe_bloqueada', { motivo: 'empresa_cliente_ou_permissao', entidade: 'NotaFiscal', cliente_id: clienteSelecionado?.id || null }, false);\n        throw new Error(\"NF-e pelo PDV exige empresa faturadora, cliente e permissao fiscal.\");\n      }",
    ],
    [
      "        await auditCaixaAction('pdv_financeiro_bloqueado', { motivo: 'permissao_contas_receber', entidade: 'ContaReceber' }, false);\n        throw new Error(\"Sem permissão para gerar conta a receber pelo PDV.\");\n      }",
      "        await auditCaixaAction('pdv_financeiro_bloqueado', { motivo: 'permissao_contas_receber', entidade: 'ContaReceber' }, false);\n        throw new Error(\"Sem permissao para gerar conta a receber pelo PDV.\");\n      }",
    ],
    [
      "      queryClient.invalidateQueries();\n\n      const mensagemTipo = tipoEntrega === \"Retirada\" ? \"🏪 RETIRADA NO LOCAL\" : \"🚚 ENTREGA CRIADA\";\n\n      if (troco > 0) {",
      "      queryClient.invalidateQueries();\n      \n      const mensagemTipo = tipoEntrega === \"Retirada\" ? \"🏪 RETIRADA NO LOCAL\" : \"🚚 ENTREGA CRIADA\";\n      \n      if (troco > 0) {",
    ],
    [
      "        await auditCaixaAction('pdv_liquidacao_bloqueada', { motivo: 'contexto_ou_permissao', entidade: tipo === 'receber' ? 'ContaReceber' : 'ContaPagar', titulo_id: titulo?.id }, false);\n        throw new Error(\"Sem contexto ou permissão para liquidar título.\");\n      }",
      "        await auditCaixaAction('pdv_liquidacao_bloqueada', { motivo: 'contexto_ou_permissao', entidade: tipo === 'receber' ? 'ContaReceber' : 'ContaPagar', titulo_id: titulo?.id }, false);\n        throw new Error(\"Sem contexto ou permissao para liquidar titulo.\");\n      }",
    ],
    [
      "        await auditCaixaAction('pdv_liquidacao_cancelada', { motivo: 'confirmacao_cancelada', entidade: tipo === 'receber' ? 'ContaReceber' : 'ContaPagar', titulo_id: titulo?.id, valor: titulo?.valor, forma }, false);\n        throw new Error(\"Liquidação cancelada pelo usuário.\");\n      }",
      "        await auditCaixaAction('pdv_liquidacao_cancelada', { motivo: 'confirmacao_cancelada', entidade: tipo === 'receber' ? 'ContaReceber' : 'ContaPagar', titulo_id: titulo?.id, valor: titulo?.valor, forma }, false);\n        throw new Error(\"Liquidacao cancelada pelo usuario.\");\n      }",
    ],
    [
      "    mutationFn: async () => {\n      if (controlesDesabilitados) throw new Error(\"Sem contexto ou permissão para fechar caixa.\");\n      await createInContext('CaixaMovimento', {",
      "    mutationFn: async () => {\n      if (controlesDesabilitados) throw new Error(\"Sem contexto ou permissÃ£o para fechar caixa.\");\n      await createInContext('CaixaMovimento', {",
    ],
    [
      "            <div>\n              <Label htmlFor=\"caixapdv-saldo-inicial-em-dinheiro-r\">Saldo Inicial em Dinheiro (R$)</Label>\n              <Input id=\"caixapdv-saldo-inicial-em-dinheiro-r\"\n                type=\"number\" inputMode=\"decimal\"\n                step=\"0.01\"",
      "            <div>\n              <Label>Saldo Inicial em Dinheiro (R$)</Label>\n              <Input\n                type=\"number\"\n                step=\"0.01\"",
    ],
    [
      "      <Tabs value={abaAtiva} onValueChange={setAbaAtiva}>\n        <TabsList className=\"grid grid-cols-5\" aria-label=\"Abas do caixa PDV\">\n          <TabsTrigger value=\"venda\">💰 Venda</TabsTrigger>",
      "      <Tabs value={abaAtiva} onValueChange={setAbaAtiva}>\n        <TabsList className=\"grid grid-cols-5\">\n          <TabsTrigger value=\"venda\">💰 Venda</TabsTrigger>",
    ],
    [
      "                <Input\n                  type=\"search\"\n                  autoComplete=\"off\"\n                  spellCheck={false}\n                  aria-label=\"Buscar produto no PDV\"\n                  placeholder=\"Buscar produto…\"\n                  value={buscaProduto}",
      "                <Input\n                  placeholder=\"🔍 Buscar produto...\"\n                  value={buscaProduto}",
    ],
    [
      "                  disabled={controlesDesabilitados}\n                  data-action=\"financeiro-pdv-busca-produto\"\n                />",
      "                  disabled={controlesDesabilitados}\n                />",
    ],
    [
      "                  {carrinho.length === 0 ? (\n                    <div className=\"text-center py-8 text-slate-400\" role=\"status\">\n                      <ShoppingCart className=\"w-12 h-12 mx-auto mb-2\" aria-hidden />\n                      <p className=\"text-sm\">Carrinho vazio</p>",
      "                  {carrinho.length === 0 ? (\n                    <div className=\"text-center py-8 text-slate-400\">\n                      <ShoppingCart className=\"w-12 h-12 mx-auto mb-2\" />\n                      <p className=\"text-sm\">Carrinho vazio</p>",
    ],
    [
      "                  <div>\n                    <Label htmlFor=\"caixapdv-cliente\" className=\"text-xs\">Cliente</Label>\n                    <Input id=\"caixapdv-cliente\"\n                      type=\"search\"\n                      autoComplete=\"off\"\n                      spellCheck={false}\n                      aria-label=\"Buscar cliente no PDV\"\n                      placeholder=\"Buscar cliente…\"\n                      value={buscaCliente}",
      "                  <div>\n                    <Label className=\"text-xs\">Cliente</Label>\n                    <Input\n                      placeholder=\"Buscar cliente...\"\n                      value={buscaCliente}",
    ],
    [
      "                      disabled={controlesDesabilitados}\n                      data-action=\"financeiro-pdv-busca-cliente\"\n                    />",
      "                      disabled={controlesDesabilitados}\n                    />",
    ],
    [
      "                      <div className=\"flex gap-1\">\n                        <Input type=\"number\" inputMode=\"decimal\" step=\"0.01\" value={desconto} onChange={(e) => setDesconto(parseFloat(e.target.value) || 0)} className=\"h-8\" />\n                        <Select value={tipoDesconto} onValueChange={setTipoDesconto}>\n                          <SelectTrigger className=\"h-8 w-14\" aria-label=\"Seleção do caixa PDV\"><SelectValue /></SelectTrigger>\n                          <SelectContent>",
      "                      <div className=\"flex gap-1\">\n                        <Input type=\"number\" step=\"0.01\" value={desconto} onChange={(e) => setDesconto(parseFloat(e.target.value) || 0)} className=\"h-8\" />\n                        <Select value={tipoDesconto} onValueChange={setTipoDesconto}>\n                          <SelectTrigger className=\"h-8 w-14\"><SelectValue /></SelectTrigger>\n                          <SelectContent>",
    ],
    [
      "                      <div className=\"flex gap-1\">\n                        <Input type=\"number\" inputMode=\"decimal\" step=\"0.01\" value={acrescimo} onChange={(e) => setAcrescimo(parseFloat(e.target.value) || 0)} className=\"h-8\" />\n                        <Select value={tipoAcrescimo} onValueChange={setTipoAcrescimo}>\n                          <SelectTrigger className=\"h-8 w-14\" aria-label=\"Seleção do caixa PDV (2)\"><SelectValue /></SelectTrigger>\n                          <SelectContent>",
      "                      <div className=\"flex gap-1\">\n                        <Input type=\"number\" step=\"0.01\" value={acrescimo} onChange={(e) => setAcrescimo(parseFloat(e.target.value) || 0)} className=\"h-8\" />\n                        <Select value={tipoAcrescimo} onValueChange={setTipoAcrescimo}>\n                          <SelectTrigger className=\"h-8 w-14\"><SelectValue /></SelectTrigger>\n                          <SelectContent>",
    ],
    [
      "                        <div key={idx} className=\"flex gap-1\">\n                          <Select\n                            value={fp.forma_id || \"\"}\n                            onValueChange={(formaId) => {",
      "                        <div key={idx} className=\"flex gap-1\">\n                          <Select \n                            value={fp.forma_id || \"\"} \n                            onValueChange={(formaId) => {",
    ],
    [
      "                          >\n                            <SelectTrigger className=\"h-8 flex-1\" aria-label=\"Seleção do caixa PDV: Forma\"><SelectValue placeholder=\"Forma\" /></SelectTrigger>\n                            <SelectContent>",
      "                          >\n                            <SelectTrigger className=\"h-8 flex-1\"><SelectValue placeholder=\"Forma\" /></SelectTrigger>\n                            <SelectContent>",
    ],
    [
      "                          </Select>\n                          <Input\n                            type=\"number\" inputMode=\"decimal\"\n                            step=\"0.01\"\n                            value={fp.valor}\n                            onChange={(e) => {",
      "                          </Select>\n                          <Input \n                            type=\"number\" \n                            step=\"0.01\" \n                            value={fp.valor} \n                            onChange={(e) => {",
    ],
    [
      "                              setFormasPagamentoVenda(novas);\n                            }}\n                            placeholder=\"Valor\"\n                            className=\"h-8 w-24\" aria-label=\"Valor\" />\n                          {permiteParcelar && (\n                            <Input\n                              type=\"number\" inputMode=\"numeric\"\n                              min=\"1\"\n                              max={configForma?.max_parcelas || 12}\n                              value={fp.parcelas || 1}\n                              onChange={(e) => {",
      "                              setFormasPagamentoVenda(novas);\n                            }} \n                            placeholder=\"Valor\" \n                            className=\"h-8 w-24\" \n                          />\n                          {permiteParcelar && (\n                            <Input \n                              type=\"number\" \n                              min=\"1\" \n                              max={configForma?.max_parcelas || 12}\n                              value={fp.parcelas || 1} \n                              onChange={(e) => {",
    ],
    [
      "                                setFormasPagamentoVenda(novas);\n                              }}\n                              placeholder=\"Parc\"\n                              className=\"h-8 w-16\" aria-label=\"Parc\" />\n                          )}\n                          {formasPagamentoVenda.length > 1 && (\n                            <Button\n                              size=\"sm\"\n                              variant=\"ghost\"\n                              onClick={() => setFormasPagamentoVenda(formasPagamentoVenda.filter((_, i) => i !== idx))}\n                              className=\"h-8 w-8 p-0\"",
      "                                setFormasPagamentoVenda(novas);\n                              }} \n                              placeholder=\"Parc\" \n                              className=\"h-8 w-16\" \n                            />\n                          )}\n                          {formasPagamentoVenda.length > 1 && (\n                            <Button \n                              size=\"sm\" \n                              variant=\"ghost\" \n                              onClick={() => setFormasPagamentoVenda(formasPagamentoVenda.filter((_, i) => i !== idx))} \n                              className=\"h-8 w-8 p-0\"",
    ],
    [
      "                    })}\n                    <Button\n                      size=\"sm\"\n                      variant=\"outline\"\n                      onClick={() => setFormasPagamentoVenda([...formasPagamentoVenda, { forma_id: null, forma_descricao: \"Selecione\", valor: 0, parcelas: 1 }])}\n                      className=\"w-full\"",
      "                    })}\n                    <Button \n                      size=\"sm\" \n                      variant=\"outline\" \n                      onClick={() => setFormasPagamentoVenda([...formasPagamentoVenda, { forma_id: null, forma_descricao: \"Selecione\", valor: 0, parcelas: 1 }])} \n                      className=\"w-full\"",
    ],
    [
      "            <CardContent className=\"p-0\">\n              <Table aria-label=\"Tabela do caixa PDV\">\n                <TableHeader>",
      "            <CardContent className=\"p-0\">\n              <Table>\n                <TableHeader>",
    ],
    [
      "            <CardContent className=\"p-0\">\n              <Table aria-label=\"Tabela do caixa PDV (2)\">\n                <TableHeader>",
      "            <CardContent className=\"p-0\">\n              <Table>\n                <TableHeader>",
    ],
    [
      "            <CardContent className=\"p-0\">\n              <Table aria-label=\"Tabela do caixa PDV (3)\">\n                <TableHeader>",
      "            <CardContent className=\"p-0\">\n              <Table>\n                <TableHeader>",
    ],
    [
      "            <CardContent className=\"p-0\">\n              <Table aria-label=\"Tabela do caixa PDV (4)\">\n                <TableHeader>",
      "            <CardContent className=\"p-0\">\n              <Table>\n                <TableHeader>",
    ],
    [
      "                    const descricaoCompleta = m.descricao || '';\n\n                    return (",
      "                    const descricaoCompleta = m.descricao || '';\n                    \n                    return (",
    ],
  ];
