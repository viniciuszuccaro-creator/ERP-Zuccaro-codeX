import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import ts from 'typescript';
import React from 'react';
import {commandAuditHunks,commandAuditRemainder} from './helpers/commandAuditRemainder.js';

const request='src/components/estoque/RequisicoesAlmoxarifadoTab.jsx',xml='src/components/fiscal/ImportarXMLNFe.jsx';
const cnab='src/components/financeiro/GestaoRemessaRetorno.jsx',crm='src/components/crm/OportunidadesLista.jsx';
const delivery='src/components/comercial/PedidosEntregaTab.jsx';
const read=file=>fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
const hashes={
 [request]:'9e8789398e487531a0999ccbb451c70a20b9a35ec3121291e7385a0aa6d17436',
 [xml]:'05bb711a152d1282df6fdcf13ca0b971903680c6edee70a4774b1c501e5f6d96',
 [cnab]:'21dbf581aff477adc3ae9c67d21158a6609ec7e81335ef421545acac14d1b674',
 [crm]:'7411e59147125363149d393df40bb943720f07bc3b90ad022d703313573accbf',
 [delivery]:'0a2b2991456f4fd8cd86d67a6287fa4a6694fcf56aa7e9f9e950e7292a8f8621',
};
// Exact interface changes reviewed against 79e5a061. Audit event data stays in the historical proof.
const reviewedPresentation = new Map([
  [request, [
    [
      "      if (!contextoValido) throw new Error(\"Selecione grupo ou empresa antes de registrar requisicao.\");\n      if (!canCreateRequisicao) throw new Error(\"Sem permissão para registrar requisicao.\");\n      const itens = data.itens || [data];",
      "      if (!contextoValido) throw new Error(\"Selecione grupo ou empresa antes de registrar requisicao.\");\n      if (!canCreateRequisicao) throw new Error(\"Sem permissao para registrar requisicao.\");\n      const itens = data.itens || [data];",
    ],
    [
      "      if (!contextoValido) throw new Error(\"Selecione grupo ou empresa antes de aprovar requisicao.\");\n      if (!canCreateRequisicao) throw new Error(\"Sem permissão para aprovar requisicao.\");\n      // Processar baixa no estoque para cada item",
      "      if (!contextoValido) throw new Error(\"Selecione grupo ou empresa antes de aprovar requisicao.\");\n      if (!canCreateRequisicao) throw new Error(\"Sem permissao para aprovar requisicao.\");\n      // Processar baixa no estoque para cada item",
    ],
    [
      "        <div className=\"relative flex-1 max-w-md\">\n          <Search className=\"absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400\" aria-hidden />\n          <Input\n            type=\"search\"\n            autoComplete=\"off\"\n            spellCheck={false}\n            aria-label=\"Buscar requisições de almoxarifado por número, solicitante, setor, produto ou status\"\n            placeholder=\"Buscar por nº requisição, solicitante, setor, produto, status…\"\n            value={searchTerm}",
      "        <div className=\"relative flex-1 max-w-md\">\n          <Search className=\"absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400\" />\n          <Input\n            placeholder=\"Buscar por nº requisição, solicitante, setor, produto, status...\"\n            value={searchTerm}",
    ],
    [
      "                      data-context-required=\"group-or-company\"\n                     id=\"setor\">\n                      <SelectValue placeholder=\"Selecione o setor\" />",
      "                      data-context-required=\"group-or-company\"\n                    >\n                      <SelectValue placeholder=\"Selecione o setor\" />",
    ],
    [
      "                    data-context-required=\"group-or-company\"\n                    placeholder=\"Ex: Manutenção preventiva, Uso interno…\"\n                  />",
      "                    data-context-required=\"group-or-company\"\n                    placeholder=\"Ex: Manutenção preventiva, Uso interno...\"\n                  />",
    ],
    [
      "                            data-action=\"Estoque.Requisicoes.itemProduto\"\n                            data-context-required=\"group-or-company\" aria-label=\"Selecione produto\">\n                            <SelectValue placeholder=\"Selecione produto\" />",
      "                            data-action=\"Estoque.Requisicoes.itemProduto\"\n                            data-context-required=\"group-or-company\"\n                          >\n                            <SelectValue placeholder=\"Selecione produto\" />",
    ],
    [
      "                        <Input\n                          type=\"number\" inputMode=\"numeric\"\n                          placeholder=\"Qtd\"",
      "                        <Input\n                          type=\"number\"\n                          placeholder=\"Qtd\"",
    ],
    [
      "                          data-context-required=\"group-or-company\"\n                          data-sensitive=\"true\" aria-label=\"Qtd\" />\n                      </div>",
      "                          data-context-required=\"group-or-company\"\n                          data-sensitive=\"true\"\n                        />\n                      </div>",
    ],
    [
      "                          data-action=\"Estoque.Requisicoes.unidadeMedida\"\n                          data-context-required=\"group-or-company\" aria-label=\"Campo da requisição (2)\" />\n                      </div>",
      "                          data-action=\"Estoque.Requisicoes.unidadeMedida\"\n                          data-context-required=\"group-or-company\"\n                        />\n                      </div>",
    ],
    [
      "                          data-context-required=\"group-or-company\"\n                          aria-label=\"Remover item da requisição\"\n                        >",
      "                          data-context-required=\"group-or-company\"\n                        >",
    ],
    [
      "        <div className=\"overflow-x-auto\">\n          <Table aria-label=\"Tabela Requisições Almoxarifado\">\n            <TableHeader>",
      "        <div className=\"overflow-x-auto\">\n          <Table>\n            <TableHeader>",
    ],
    [
      "            <PackageMinus className=\"w-16 h-16 mx-auto mb-4 opacity-30 text-slate-400\" />\n            <p className=\"text-slate-500\" role=\"status\" aria-live=\"polite\">Nenhuma requisição de almoxarifado registrada</p>\n          </div>",
      "            <PackageMinus className=\"w-16 h-16 mx-auto mb-4 opacity-30 text-slate-400\" />\n            <p className=\"text-slate-500\">Nenhuma requisição de almoxarifado registrada</p>\n          </div>",
    ],
  ]],
  [xml, [
    [
      "      });\n      toast.error(!contextoValido ? 'Selecione grupo e empresa antes de importar XML.' : 'Sem permissão para importar XML NF-e.');\n      return;",
      "      });\n      toast.error(!contextoValido ? 'Selecione grupo e empresa antes de importar XML.' : 'Sem permissao para importar XML NF-e.');\n      return;",
    ],
    [
      "        });\n        throw new Error(!contextoValido ? 'Selecione grupo e empresa antes de confirmar importacao.' : 'Sem permissão para confirmar importacao XML NF-e.');\n      }",
      "        });\n        throw new Error(!contextoValido ? 'Selecione grupo e empresa antes de confirmar importacao.' : 'Sem permissao para confirmar importacao XML NF-e.');\n      }",
    ],
    [
      "      });\n        toast.error(!contextoValido ? 'Selecione grupo e empresa antes de confirmar importacao.' : 'Sem permissão para confirmar importacao XML NF-e.');\n      return;",
      "      });\n        toast.error(!contextoValido ? 'Selecione grupo e empresa antes de confirmar importacao.' : 'Sem permissao para confirmar importacao XML NF-e.');\n      return;",
    ],
    [
      "\n    const confirmado = window.confirm(`Confirma importar a NF-e ${dadosNFe.numeroNFe} e executar as ações selecionadas no financeiro/estoque/compras?`);\n    if (!confirmado) {",
      "\n    const confirmado = window.confirm(`Confirma importar a NF-e ${dadosNFe.numeroNFe} e executar as acoes selecionadas no financeiro/estoque/compras?`);\n    if (!confirmado) {",
    ],
    [
      "          <AlertDescription className=\"text-sm text-amber-800\">\n            {!contextoValido ? 'Selecione grupo e empresa antes de importar XML NF-e.' : 'Seu perfil não possui permissão para importar XML NF-e.'}\n          </AlertDescription>",
      "          <AlertDescription className=\"text-sm text-amber-800\">\n            {!contextoValido ? 'Selecione grupo e empresa antes de importar XML NF-e.' : 'Seu perfil nao possui permissao para importar XML NF-e.'}\n          </AlertDescription>",
    ],
  ]],
  [cnab, [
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
  ]],
  [crm, [
    [
      "    mutationFn: async (/** @type {{oportunidade: Parameters<typeof buildDocumentoFromOportunidade>[0] & {id: string}, tipo: string}} */ { oportunidade, tipo }) => {\n      if (!canConvert) throw new Error(\"Sem permissão para converter oportunidade.\");\n      const documento = await createInContext(",
      "    mutationFn: async (/** @type {{oportunidade: Parameters<typeof buildDocumentoFromOportunidade>[0] & {id: string}, tipo: string}} */ { oportunidade, tipo }) => {\n      if (!canConvert) throw new Error(\"Sem permissao para converter oportunidade.\");\n      const documento = await createInContext(",
    ],
    [
      "          <Input\n            type=\"search\"\n            autoComplete=\"off\"\n            spellCheck={false}\n            aria-label=\"Buscar oportunidades por título, cliente ou código\"\n            className=\"w-64\"\n            placeholder=\"Buscar título, cliente ou código…\"\n            value={busca}\n            onChange={(e) => setBusca(e.target.value)}\n            data-action=\"crm-oportunidades-busca\"\n          />",
      "          <Input\n            className=\"w-64\"\n            placeholder=\"Buscar título, cliente ou código\"\n            value={busca}\n            onChange={(e) => setBusca(e.target.value)}\n          />",
    ],
    [
      "        {lista.length === 0 && (\n          <p className=\"p-6 text-sm text-slate-500\" role=\"status\" aria-live=\"polite\">Nenhuma oportunidade no contexto atual.</p>\n        )}",
      "        {lista.length === 0 && (\n          <p className=\"p-6 text-sm text-slate-500\">Nenhuma oportunidade no contexto atual.</p>\n        )}",
    ],
  ]],
  [delivery, [
    [
      "      await auditEntrega({ acao: `${acao}.bloqueado`, sucesso: false, motivo: !contextoValido ? \"contexto_obrigatorio\" : \"permissao_negada\", detalhes: { tela: config?.title } });\n      toast.error(\"Contexto e permissão são obrigatórios para esta ação.\");\n      return;\n    }\n    if (sensivel && !window.confirm(\"Confirmar abertura desta ação logística sensível?\")) {\n      await auditEntrega({ acao: `${acao}.cancelado`, sucesso: false, motivo: \"confirmacao_cancelada\", detalhes: { tela: config?.title } });",
      "      await auditEntrega({ acao: `${acao}.bloqueado`, sucesso: false, motivo: !contextoValido ? \"contexto_obrigatorio\" : \"permissao_negada\", detalhes: { tela: config?.title } });\n      toast.error(\"Contexto e permissao sao obrigatorios para esta acao.\");\n      return;\n    }\n    if (sensivel && !window.confirm(\"Confirmar abertura desta acao logistica sensivel?\")) {\n      await auditEntrega({ acao: `${acao}.cancelado`, sucesso: false, motivo: \"confirmacao_cancelada\", detalhes: { tela: config?.title } });",
    ],
    [
      "      await auditEntrega({ acao: `PedidoEntrega.${tipo}_bloqueado`, sucesso: false, motivo: !contextoValido ? \"contexto_obrigatorio\" : \"permissao_negada\", detalhes: { pedido_id: pedido?.id }, registroId: pedido?.id });\n      toast.error(\"Contexto e permissão são obrigatórios para esta ação.\");\n      return;",
      "      await auditEntrega({ acao: `PedidoEntrega.${tipo}_bloqueado`, sucesso: false, motivo: !contextoValido ? \"contexto_obrigatorio\" : \"permissao_negada\", detalhes: { pedido_id: pedido?.id }, registroId: pedido?.id });\n      toast.error(\"Contexto e permissao sao obrigatorios para esta acao.\");\n      return;",
    ],
    [
      "      await auditEntrega({ acao: \"PedidoEntrega.romaneio_bloqueado\", sucesso: false, motivo: !contextoValido ? \"contexto_obrigatorio\" : \"permissao_negada\", detalhes: { pedidos: pedidosFiltrados.length } });\n      toast.error(\"Contexto e permissão são obrigatórios para criar romaneio.\");\n      return;",
      "      await auditEntrega({ acao: \"PedidoEntrega.romaneio_bloqueado\", sucesso: false, motivo: !contextoValido ? \"contexto_obrigatorio\" : \"permissao_negada\", detalhes: { pedidos: pedidosFiltrados.length } });\n      toast.error(\"Contexto e permissao sao obrigatorios para criar romaneio.\");\n      return;",
    ],
    [
      "      const pedidoAlvo = pedido || pedidos.find(p => p.id === pedidoId);\n      if (!pedidoAlvo) throw new Error(\"Pedido não encontrado para atualizar status.\");\n      if (!contextoValido || !(canEdit || canEntregar)) {",
      "      const pedidoAlvo = pedido || pedidos.find(p => p.id === pedidoId);\n      if (!pedidoAlvo) throw new Error(\"Pedido nao encontrado para atualizar status.\");\n      if (!contextoValido || !(canEdit || canEntregar)) {",
    ],
    [
      "        if (!canEntregar && !canRegisterProof) {\n          throw new Error(\"Sem permissão para confirmar entrega.\");\n        }",
      "        if (!canEntregar && !canRegisterProof) {\n          throw new Error(\"Sem permissao para confirmar entrega.\");\n        }",
    ],
    [
      "          <CardContent className=\"p-4 text-sm text-yellow-800\">\n            Selecione um contexto grupo/empresa e confirme permissão para visualizar pedidos para entrega.\n          </CardContent>",
      "          <CardContent className=\"p-4 text-sm text-yellow-800\">\n            Selecione um contexto grupo/empresa e confirme permissao para visualizar pedidos para entrega.\n          </CardContent>",
    ],
    [
      "          <Button\n            onClick={() => abrirPainelLogistica(DashboardLogisticaInteligente, { title: 'Dashboard Logística IA', width: 1200, height: 700 }, \"PedidoEntrega.analytics_abrir\", canView)}\n            variant=\"outline\"",
      "          <Button\n            onClick={() => abrirPainelLogistica(DashboardLogisticaInteligente, { title: 'Dashboard Logistica IA', width: 1200, height: 700 }, \"PedidoEntrega.analytics_abrir\", canView)}\n            variant=\"outline\"",
    ],
    [
      "          <Button\n            onClick={() => abrirPainelLogistica(MapaRoteirizacaoIA, { title: 'Roteirização Inteligente', width: 1000, height: 700 }, \"PedidoEntrega.roteirizacao_abrir\", canRoute, true)}\n            className=\"bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700\"",
      "          <Button\n            onClick={() => abrirPainelLogistica(MapaRoteirizacaoIA, { title: 'Roteirizacao Inteligente', width: 1000, height: 700 }, \"PedidoEntrega.roteirizacao_abrir\", canRoute, true)}\n            className=\"bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700\"",
    ],
    [
      "            <div className=\"relative\">\n              <Search className=\"absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400\" aria-hidden />\n              <Input\n                type=\"search\"\n                autoComplete=\"off\"\n                spellCheck={false}\n                aria-label=\"Buscar pedidos de entrega por pedido ou cliente\"\n                value={busca}\n                onChange={(e) => setBusca(sanitizeText(e.target.value))}\n                placeholder=\"Buscar por pedido ou cliente…\"\n                className=\"pl-10\"\n                data-action=\"comercial-pedidos-entrega-busca\"\n              />",
      "            <div className=\"relative\">\n              <Search className=\"absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400\" />\n              <Input\n                value={busca}\n                onChange={(e) => setBusca(sanitizeText(e.target.value))}\n                placeholder=\"Buscar por pedido ou cliente...\"\n                className=\"pl-10\"\n              />",
    ],
    [
      "            <Select value={regiaoFiltro} onValueChange={setRegiaoFiltro}>\n              <SelectTrigger aria-label=\"Filtrar região dos pedidos de entrega\">\n                <SelectValue placeholder=\"Todas as regiões…\" />\n              </SelectTrigger>",
      "            <Select value={regiaoFiltro} onValueChange={setRegiaoFiltro}>\n              <SelectTrigger>\n                <SelectValue placeholder=\"Todas as regiões\" />\n              </SelectTrigger>",
    ],
    [
      "            <Select value={statusFiltro} onValueChange={setStatusFiltro}>\n              <SelectTrigger aria-label=\"Todos os status\">\n                <SelectValue placeholder=\"Todos os status\" />",
      "            <Select value={statusFiltro} onValueChange={setStatusFiltro}>\n              <SelectTrigger>\n                <SelectValue placeholder=\"Todos os status\" />",
    ],
    [
      "      <Tabs defaultValue={Object.keys(pedidosPorRegiao)[0] || \"geral\"} className=\"w-full\">\n        <TabsList className=\"bg-white border shadow-sm flex-wrap\" aria-label=\"Abas de pedidos de entrega\">\n          <TabsTrigger value=\"geral\">",
      "      <Tabs defaultValue={Object.keys(pedidosPorRegiao)[0] || \"geral\"} className=\"w-full\">\n        <TabsList className=\"bg-white border shadow-sm flex-wrap\">\n          <TabsTrigger value=\"geral\">",
    ],
    [
      "            <CardContent className=\"p-0\">\n              <Table aria-label=\"Tabela de pedidos de entrega\">\n                <TableHeader>",
      "            <CardContent className=\"p-0\">\n              <Table>\n                <TableHeader>",
    ],
    [
      "                  <Truck className=\"w-16 h-16 mx-auto mb-4 opacity-30\" />\n                  <p role=\"status\" aria-live=\"polite\">Nenhum pedido para entrega encontrado</p>\n                </div>",
      "                  <Truck className=\"w-16 h-16 mx-auto mb-4 opacity-30\" />\n                  <p>Nenhum pedido para entrega encontrado</p>\n                </div>",
    ],
    [
      "              <CardContent className=\"p-0\">\n                <Table aria-label=\"Tabela de pedidos de entrega (2)\">\n                  <TableHeader>",
      "              <CardContent className=\"p-0\">\n                <Table>\n                  <TableHeader>",
    ],
    [
      "        <DialogContent className=\"max-w-2xl max-h-[90vh] overflow-auto\">\n          <DialogTitle className=\"sr-only\">Notificação automática de entrega</DialogTitle>\n          {entregaSelecionada && (",
      "        <DialogContent className=\"max-w-2xl max-h-[90vh] overflow-auto\">\n          {entregaSelecionada && (",
    ],
    [
      "        <DialogContent className=\"max-w-2xl max-h-[90vh] overflow-auto\">\n          <DialogTitle className=\"sr-only\">Comprovante digital de entrega</DialogTitle>\n          {entregaSelecionada && (",
      "        <DialogContent className=\"max-w-2xl max-h-[90vh] overflow-auto\">\n          {entregaSelecionada && (",
    ],
    [
      "        <DialogContent className=\"max-w-2xl max-h-[90vh] overflow-auto\">\n          <DialogTitle className=\"sr-only\">Registro de ocorrência logística</DialogTitle>\n          {entregaSelecionada && (",
      "        <DialogContent className=\"max-w-2xl max-h-[90vh] overflow-auto\">\n          {entregaSelecionada && (",
    ],
    [
      "        <DialogContent className=\"max-w-4xl max-h-[90vh] overflow-auto\">\n          <DialogTitle className=\"sr-only\">Integração de romaneio</DialogTitle>\n          <IntegracaoRomaneio",
      "        <DialogContent className=\"max-w-4xl max-h-[90vh] overflow-auto\">\n          <IntegracaoRomaneio",
    ],
    [
      "                          await auditEntrega({ acao: \"PedidoEntrega.confirmar_bloqueado\", sucesso: false, motivo: !contextoValido ? \"contexto_obrigatorio\" : \"permissao_negada\", detalhes: { pedido_id: pedido.id }, registroId: pedido.id });\n                          toast.error(\"Contexto e permissões de entrega/estoque são obrigatórios.\");\n                          return;",
      "                          await auditEntrega({ acao: \"PedidoEntrega.confirmar_bloqueado\", sucesso: false, motivo: !contextoValido ? \"contexto_obrigatorio\" : \"permissao_negada\", detalhes: { pedido_id: pedido.id }, registroId: pedido.id });\n                          toast.error(\"Contexto e permissoes de entrega/estoque sao obrigatorios.\");\n                          return;",
    ],
  ]],
]);

for(const file of Object.keys(hashes))test(`${file}: whole stage61 source retained outside exact command/audit hunks`,()=>{
 let source=read(file);
 for (const [current, previous] of reviewedPresentation.get(file)) {
  assert.equal(source.split(current).length, 2, current);
  source = source.replace(current, () => previous);
 }
 assert.equal(crypto.createHash('sha256').update(commandAuditRemainder(file,source)).digest('hex'),hashes[file]);
 for(const [after] of commandAuditHunks[file]){
  assert.equal(source.split(after).length, 2, after);
  assert.throws(()=>commandAuditRemainder(file,source.replace(after,'')));
  assert.throws(()=>commandAuditRemainder(file,source.replace(after,after+after)));
 }
});
function nodes(source,predicate){const root=ts.createSourceFile('actual.jsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JSX),result=[];
 const visit=node=>{if(predicate(node))result.push(node);ts.forEachChild(node,visit);};visit(root);return result;
}
function variable(file,name,source=read(file)){
 const matches=nodes(source,node=>ts.isVariableDeclaration(node)&&node.name.getText()===name);assert.equal(matches.length,1,name);return matches[0].initializer.getText();
}
const evaluate=(source,deps)=>new Function(...Object.keys(deps),`return (${source});`)(...Object.values(deps));
function command(file,name,deps){const source=variable(file,name),matches=nodes(source,node=>ts.isPropertyAssignment(node)&&node.name.getText()==='mutationFn');assert.equal(matches.length,1);return evaluate(matches[0].initializer.getText(),deps);}
function requestScope(empresaAtual,grupoAtual){const deps={empresaAtual,grupoAtual};const groupId=evaluate(variable(request,'groupId'),deps);return {...deps,groupId,contextoValido:evaluate(variable(request,'contextoValido'),{...deps,groupId})};}
test('request group comes from canonical owners, not the textual context mode',()=>{
 for(const [company,group,expected] of [[{id:'e',group_id:'g'},null,'g'],[{id:'e',grupo_id:'g'},null,'g'],[{id:'e',group_id:'g'},{id:'g'},'g'],[null,{id:'g'},'g']]){
  const scope=requestScope(company,group);assert.equal(scope.groupId,expected);assert.equal(scope.contextoValido,true);
 }
});
test('request missing or contradictory group evidence fails closed',()=>{
 for(const [company,group] of [[null,null],[{id:'e'},null],[{id:'e',group_id:'g'},{id:'other'}],[{id:'e',group_id:'g',grupo_id:'other'},null],[{id:'e',group_id:42},null]])assert.equal(requestScope(company,group).contextoValido,false);
});
test('counterproof: legacy stock request accepted contradictory owner aliases while the new canonical evidence gate rejects them',()=>{
 const empresaAtual={id:'synthetic-e',group_id:'synthetic-g',grupo_id:'synthetic-other'},grupoAtual=null;
 const before=commandAuditRemainder(request,read(request));
 assert.equal(evaluate(variable(request,'contextoValido',before),{empresaAtual,grupoAtual}),true);
 assert.equal(requestScope(empresaAtual,grupoAtual).contextoValido,false);
});
test('counterproof: actual legacy command read group_id from a string; the current movement carries canonical group ownership',async()=>{
 const payload={itens:[{produto_id:'synthetic-product',quantidade:1}],numero_requisicao:'SYNTHETIC'};
 for(const before of [true,false]){
  const rows=[],scope=requestScope({id:'synthetic-e',group_id:'synthetic-g'},null);
  const deps={...scope,contexto:'empresa',canCreateRequisicao:true,produtos:[],createInContext:async(...args)=>rows.push(args),updateInContext:async()=>assert.fail('unexpected update')};
  const source=before?commandAuditRemainder(request,read(request)):read(request);
  const mutation=variable(request,'createMutation',source),fn=nodes(mutation,node=>ts.isPropertyAssignment(node)&&node.name.getText()==='mutationFn')[0].initializer.getText();
  await evaluate(fn,deps)(payload);assert.equal(rows[0][1].group_id,before?undefined:'synthetic-g');
 }
});
test('actual stock command rejects invalid context/permission before any movement and stamps movement/audit with the same group',async()=>{
 for(const denied of ['context','permission',null]){
  const writes=[],scope=requestScope({id:'synthetic-e',group_id:'synthetic-g'},{id:'synthetic-g'});
  const deps={...scope,contextoValido:denied==='context'?false:scope.contextoValido,canCreateRequisicao:denied!=='permission',produtos:[],
   createInContext:async(...args)=>writes.push(args),updateInContext:async()=>assert.fail('no product to update')};
  const run=command(request,'createMutation',deps),payload={numero_requisicao:'SYNTHETIC',itens:[{produto_id:'synthetic-product',quantidade:2}],data_requisicao:'2026-01-01'};
  if(denied){await assert.rejects(run(payload));assert.deepEqual(writes,[]);}else{
   await run(payload);assert.deepEqual(writes.map(row=>row[0]),['MovimentacaoEstoque','AuditLog']);
   assert.equal(writes[0][1].group_id,'synthetic-g');assert.equal(writes[1][1].group_id,'synthetic-g');assert.equal(writes[1][1].grupo_id,'synthetic-g');assert.equal(writes[0][1].empresa_id,'synthetic-e');
  }
 }
});
test('XML audit ownership never falls back to the metadata being logged',async()=>{
 for(const groupId of [null,'synthetic-active-g']){
  const rows=[],run=evaluate(variable(xml,'auditImportacaoXML'),{groupId,empresaSelecionadaId:null,createInContext:async(...args)=>rows.push(args),console:{error:()=>assert.fail('unexpected log')}});
  const dados={group_id:'synthetic-other-g',empresa_id:'synthetic-other-e',arquivo:'synthetic.xml'};
  await run({acao:'Synthetic.audit',dados});const row=rows[0][1];
  assert.equal(row.group_id,groupId);assert.equal(row.grupo_id,groupId);assert.equal(row.empresa_id,null);assert.equal(row.dados_novos,dados);
 }
});
test('XML audit failure preserves rejection identity and logs only a fixed message',async()=>{
 const error=new Error('synthetic sensitive detail'),logs=[];
 const run=evaluate(variable(xml,'auditImportacaoXML'),{groupId:'synthetic-g',empresaSelecionadaId:'synthetic-e',createInContext:async()=>{throw error;},console:{error:(...args)=>logs.push(args)}});
 await assert.rejects(run({acao:'Synthetic.audit'}),actual=>actual===error);
 assert.deepEqual(logs,[['Falha ao auditar importacao XML NF-e.']]);
});
test('CNAB rejection audit accepts absent record/before/after values without creating identifiers or financial writes',async()=>{
 const rows=[],run=evaluate(variable(cnab,'auditarCNAB'),{groupId:'synthetic-g',empresaId:'synthetic-e',user:{id:'synthetic-u'},base44:{entities:{AuditLog:{create:async row=>rows.push(row)}}},console:{warn:()=>assert.fail('unexpected log')}});
 await run({acao:'Synthetic.blocked',descricao:'Synthetic reason',sucesso:false});
 assert.equal(rows[0].registro_id,null);assert.equal(rows[0].dados_anteriores,undefined);assert.equal(rows[0].dados_novos,undefined);assert.equal(rows[0].tipo_auditoria,'seguranca');assert.equal(rows[0].group_id,'synthetic-g');
});
test('CNAB audit keeps its existing informational error policy, with sanitized logging, not a rollback guarantee',async()=>{
 const logs=[],run=evaluate(variable(cnab,'auditarCNAB'),{groupId:'synthetic-g',empresaId:'synthetic-e',user:null,base44:{entities:{AuditLog:{create:async()=>{throw Error('synthetic detail');}}}},console:{warn:(...args)=>logs.push(args)}});
 await run({acao:'Synthetic.audit',descricao:'Synthetic'});assert.deepEqual(logs,[['Falha ao auditar CNAB.']]);
});
test('actual CRM command denies primitives/arrays before create and retains producer fields and computed defaults for objects',async()=>{
 for(const data of [undefined,null,1,'synthetic',[],false]){
  let writes=0;const run=command(crm,'createMutation',{assertWrite:()=>{},createInContext:async()=>{writes++;}});
  await assert.rejects(run(data),/Dados da oportunidade invalidos/);assert.equal(writes,0);
 }
 const rows=[],checks=[],payload={titulo:'Synthetic',cliente_nome:'Synthetic',quantidade_interacoes:99,dias_sem_contato:99,observacoes:'Synthetic note'};
 const run=command(crm,'createMutation',{assertWrite:(...args)=>checks.push(args),createInContext:async(...args)=>{rows.push(args);return {id:'synthetic-created'};}});
 assert.deepEqual(await run(payload),{id:'synthetic-created'});assert.deepEqual(rows,[['Oportunidade',{...payload,quantidade_interacoes:0,dias_sem_contato:0}]]);assert.deepEqual(checks,[['criar'],['criar',true]]);
});
test('actual CRM command still checks authorization before payload and propagates persistence failure',async()=>{
 const error=Error('synthetic denial');let writes=0;
 await assert.rejects(command(crm,'createMutation',{assertWrite:()=>{throw error;},createInContext:async()=>{writes++;}})(null),actual=>actual===error);assert.equal(writes,0);
 await assert.rejects(command(crm,'createMutation',{assertWrite:()=>{},createInContext:async()=>{throw error;}})({titulo:'Synthetic'}),actual=>actual===error);
});
test('actual timeline binding forwards the existing parent gates/audit, and denied timelines expose no map link',async()=>{
 const jsx=nodes(read(delivery),node=>ts.isJsxSelfClosingElement(node)&&node.tagName.getText()==='TimelineEntregaVisual');assert.equal(jsx.length,1);
 const audit=[],env={entregaSelecionada:{pedido:{id:'synthetic-p',numero_pedido:'Synthetic',status:'Aprovado',endereco_entrega_principal:{mapa_url:'https://www.google.com/maps'}},entrega:{id:'synthetic-delivery'}},auditEntrega:async payload=>audit.push(payload)};
 const file='src/components/logistica/TimelineEntregaVisual.jsx';const code=ts.transpileModule(read(file),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,esModuleInterop:true}}).outputText;
 const ui=new Proxy({}, {get:(_,name)=>name==='__esModule'?true:props=>React.createElement('span',null,props.children)}),exports={};
 new Function('require','exports',code)(name=>name==='react'?React:ui,exports);
 const links=tree=>!tree||typeof tree!=='object'?[]:tree.type==='a'?[tree]:[tree.props?.children].flat(Infinity).flatMap(links);
 for(const [contextoValido,canView] of [[false,true],[true,false],[true,true]]){
  const values={...env,contextoValido,canView},props={};
  for(const attr of jsx[0].attributes.properties){assert.ok(ts.isJsxAttribute(attr)&&ts.isJsxExpression(attr.initializer));props[attr.name.getText()]=evaluate(attr.initializer.expression.getText(),values);}
  assert.equal(props.onAudit,env.auditEntrega);const rendered=links(exports.default(props));
  if(!contextoValido||!canView)assert.deepEqual(rendered,[]);else{assert.equal(rendered.length,1);await rendered[0].props.onClick();assert.equal(audit[0].acao,'TimelineEntrega.mapa.abrir');assert.equal(audit[0].detalhes.pedido_id,'synthetic-p');}
 }
});
