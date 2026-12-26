// Reviewed CNAB presentation changes. Audit event values remain part of the runtime proof.
export const cnabPresentationHunks = [
    [
      "    if (file) {\n      if (!window.confirm(`Processar arquivo de retorno ${file.name}? Esta ação pode baixar títulos automaticamente.`)) {\n        auditarCNAB({ acao: 'Cancelamento', descricao: 'Usuario cancelou processamento de retorno CNAB.', dadosNovos: { arquivo_nome: file.name }, sucesso: false });",
      "    if (file) {\n      if (!window.confirm(`Processar arquivo de retorno ${file.name}? Esta acao pode baixar titulos automaticamente.`)) {\n        auditarCNAB({ acao: 'Cancelamento', descricao: 'Usuario cancelou processamento de retorno CNAB.', dadosNovos: { arquivo_nome: file.name }, sucesso: false });",
    ],
    [
      "        <Tabs value={abaAtiva} onValueChange={setAbaAtiva} className=\"space-y-6\">\n          <TabsList className=\"bg-white border shadow-sm\" aria-label=\"Abas de remessa e retorno\">\n            <TabsTrigger value=\"remessa\" className=\"data-[state=active]:bg-blue-600 data-[state=active]:text-white\">",
      "        <Tabs value={abaAtiva} onValueChange={setAbaAtiva} className=\"space-y-6\">\n          <TabsList className=\"bg-white border shadow-sm\">\n            <TabsTrigger value=\"remessa\" className=\"data-[state=active]:bg-blue-600 data-[state=active]:text-white\">",
    ],
    [
      "              <CardContent className=\"p-0\">\n                <Table aria-label=\"Tabela de remessa e retorno\">\n                  <TableHeader>",
      "              <CardContent className=\"p-0\">\n                <Table>\n                  <TableHeader>",
    ],
    [
      "                      <TableHead className=\"w-12\">\n                        <Checkbox aria-label=\"Selecionar todos\"\n                          checked={titulosSelecionados.length === titulosAptosRemessa.length && titulosAptosRemessa.length > 0}",
      "                      <TableHead className=\"w-12\">\n                        <Checkbox\n                          checked={titulosSelecionados.length === titulosAptosRemessa.length && titulosAptosRemessa.length > 0}",
    ],
    [
      "                    <FileText className=\"w-16 h-16 mx-auto mb-4 opacity-30\" />\n                    <p role=\"status\" aria-live=\"polite\">Nenhum título apto para remessa</p>\n                    <p className=\"text-xs mt-2\">Títulos devem ter forma de cobrança \"Boleto\"</p>",
      "                    <FileText className=\"w-16 h-16 mx-auto mb-4 opacity-30\" />\n                    <p>Nenhum título apto para remessa</p>\n                    <p className=\"text-xs mt-2\">Títulos devem ter forma de cobrança \"Boleto\"</p>",
    ],
    [
      "                      data-sensitive\n                      aria-label=\"Arquivo de retorno bancário\"\n                    />",
      "                      data-sensitive\n                    />",
    ],
    [
      "                        <div className=\"animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto\"></div>\n                        <p className=\"text-sm text-slate-600 mt-2\" role=\"status\" aria-live=\"polite\" aria-busy=\"true\">Processando arquivo...</p>\n                      </div>",
      "                        <div className=\"animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto\"></div>\n                        <p className=\"text-sm text-slate-600 mt-2\">Processando arquivo...</p>\n                      </div>",
    ],
    [
      "              <CardContent className=\"p-0\">\n                <Table aria-label=\"Tabela de remessa e retorno (2)\">\n                  <TableHeader>",
      "              <CardContent className=\"p-0\">\n                <Table>\n                  <TableHeader>",
    ],
    [
      "                    <FileText className=\"w-16 h-16 mx-auto mb-4 opacity-30\" />\n                    <p role=\"status\" aria-live=\"polite\">Nenhum arquivo processado ainda</p>\n                  </div>",
      "                    <FileText className=\"w-16 h-16 mx-auto mb-4 opacity-30\" />\n                    <p>Nenhum arquivo processado ainda</p>\n                  </div>",
    ],
    [
      "              <div>\n                <Label htmlFor=\"remessa-banco\">Banco *</Label>\n                <Select value={bancoSelecionado} onValueChange={setBancoSelecionado} disabled={!contextoValido || !podeGerarRemessa || gerarRemessaMutation.isPending}>\n                  <SelectTrigger id=\"remessa-banco\" aria-label=\"Selecionar banco da remessa\">\n                    <SelectValue placeholder=\"Selecione o banco…\" />\n                  </SelectTrigger>",
      "              <div>\n                <Label>Banco *</Label>\n                <Select value={bancoSelecionado} onValueChange={setBancoSelecionado} disabled={!contextoValido || !podeGerarRemessa || gerarRemessaMutation.isPending}>\n                  <SelectTrigger>\n                    <SelectValue placeholder=\"Selecione o banco...\" />\n                  </SelectTrigger>",
    ],
    [
      "                    }\n                    if (!window.confirm(`Gerar remessa com ${titulosSelecionados.length} título(s) selecionado(s)?`)) {\n                      auditarCNAB({ acao: 'Cancelamento', descricao: 'Usuario cancelou geracao de remessa CNAB.', dadosNovos: { titulosSelecionados, bancoSelecionado }, sucesso: false });",
      "                    }\n                    if (!window.confirm(`Gerar remessa com ${titulosSelecionados.length} titulo(s) selecionado(s)?`)) {\n                      auditarCNAB({ acao: 'Cancelamento', descricao: 'Usuario cancelou geracao de remessa CNAB.', dadosNovos: { titulosSelecionados, bancoSelecionado }, sucesso: false });",
    ],
  ];
