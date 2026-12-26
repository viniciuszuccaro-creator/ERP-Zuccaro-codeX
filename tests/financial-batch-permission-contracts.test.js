import {execFileSync} from 'node:child_process';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import ts from 'typescript';
import React from 'react';
import {isSensitiveGuardAllowed} from '../src/components/lib/sensitiveActionGuardPolicy.js';
import {normalizeGuardAction, resolveGuardPermission} from '../base44/functions/_lib/security/entityGuardPolicy/entry.ts';
import {financialBatchHunks, financialBatchPermissionRemainder as remainder} from './helpers/financialBatchPermissionRemainder.js';

const read = file => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const hashes = [
  '6351c880855076ab2b5acbb32546ca3f619137aa0523f5a2a1993a57b0fd9098',
  '9877fa1fc73f12bc706a52bce3e4e04cbcc11699322ce80874b505ec47fb99ae',
  '17476d9f90f95c6aacfb88b96b6d6787e3d9c7b4fb720135ed6863c79de57b99',
  '40df5e3a4e90a196abffdc306f5d9ace185281bb6f1b481bfe4a5ce4a8849a27',
  '3ab4481c0d6e31ae451f3dd3c6045c6cfef7e00c85462ff9934e010db061893e',
];
const digest = text => crypto.createHash('sha256').update(text).digest('hex');
// Reviewed search, scope reset, Comercial 360 focus and accessibility changes against 79e5a061.
const reviewedFinancialUiHunks = {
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

for (const [index, file] of Object.keys(financialBatchHunks).entries()) test(`${file}: whole previous source retained outside counted batch/date hunks`, () => {
  let source = read(file);
  for (const [current, previous] of reviewedFinancialUiHunks[file] || []) {
    assert.equal(source.split(current).length, 2, current);
    source = source.replace(current, () => previous);
  }
  const [first] = financialBatchHunks[file];
  assert.equal(source.split(first[0]).length, 2, file);
  assert.equal(digest(remainder(file, source)), hashes[index]);
  assert.throws(() => remainder(file, source.replace(first[0], first[1])));
  assert.throws(() => remainder(file, source.replace(first[0], first[0] + first[0])));
  assert.notEqual(digest(remainder(file, '// unintended\n' + source)), hashes[index]);
});
function variable(file, name, source = read(file)) {
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
  let found;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(ast) === name) { assert.ok(found === undefined); found = node.initializer; }
    ts.forEachChild(node, visit);
  }
  visit(ast); assert.ok(found, name); return {ast, node: found};
}
function bind(file, name, deps, source) {
  const {ast, node} = variable(file, name, source);
  const expression = name.endsWith('Mutation') ? node.arguments[0].properties.find(p => p.name?.getText(ast) === 'mutationFn').initializer : node;
  return new Function(...Object.keys(deps), `return (${expression.getText(ast)});`)(...Object.values(deps));
}
function permissions(tree, loading = false) {
  const exports = {}, file = 'src/components/lib/usePermissions.jsx';
  const dependencies = {
    './UserContext': {useUser: () => ({user: {id: 'synthetic-user', role: 'admin', permissoes: tree}, isLoading: loading})},
    '@tanstack/react-query': {useQuery: () => ({data: null, isLoading: false})},
    '@/api/base44Client': {isHttpBackendMode: true},
    '../../../base44/functions/_lib/security/entityGuardPolicy/entry': {normalizeGuardAction},
  };
  const emitted = ts.transpileModule(read(file), {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022}}).outputText;
  new Function('require', 'exports', emitted)(name => { assert.ok(Object.hasOwn(dependencies, name), name); return dependencies[name]; }, exports);
  return exports.default();
}
const cases = [['Pagar', 'ContaPagar', 'pagar'], ['Receber', 'ContaReceber', 'receber']];
function environment(kind, tree, {loading = false, context = true, selected = ['synthetic-title'], fail = false} = {}) {
  const file = `src/components/financeiro/Contas${kind}Tab.jsx`, events = [], permission = permissions(tree, loading);
  const deps = {hasPermission: permission.hasPermission, permissionsLoading: permission.isLoading,
    contextoValido: context, contasSelecionadas: selected,
    contasList: [{id: 'synthetic-title', valor: 100}], contaAtual: null,
    dadosBaixa: {juros: 2, multa: 3, desconto: 4}, toast: value => events.push(['toast', value]),
    setContaAtual: value => events.push(['current', value]), setDadosBaixa: value => events.push(['data', value]),
    setDialogBaixaOpen: value => events.push(['dialog', value]),
    window: {confirm: () => { events.push(['confirm']); return true; }},
    baixarTituloMutation: {mutate: value => events.push(['single-submit', value]), mutateAsync: async value => { if (fail) throw Error('synthetic write failure'); events.push(['single', value]); }},
    baixarMultiplaMutation: {mutate: value => events.push(['batch-submit', value])},
    auditarFinanceiro: async value => events.push(['audit', value]),
  };
  deps[`podeBaixar${kind}`] = bind(file, `podeBaixar${kind}`, deps);
  deps[`podeBaixarMultipla${kind}`] = bind(file, `podeBaixarMultipla${kind}`, deps);
  return {file, deps, events};
}
for (const [kind, entity, individual] of cases) {
  const tree = actions => ({Financeiro: {[entity]: actions}});
  test(`${kind}: actual resolver requires dedicated action plus existing individual permission and loaded profile`, () => {
    for (const actions of [[], [individual], ['baixar'], ['liquidar'], ['editar'], ['executar'], ['baixar_multiplos']]) {
      assert.equal(environment(kind, tree(actions)).deps[`podeBaixarMultipla${kind}`], false);
    }
    assert.equal(environment(kind, tree([individual, 'baixar_multiplos'])).deps[`podeBaixarMultipla${kind}`], true);
    assert.equal(environment(kind, tree([individual, 'baixar_multiplos']), {loading: true}).deps[`podeBaixarMultipla${kind}`], false);
    assert.equal(environment(kind, {Other: {[entity]: [individual, 'baixar_multiplos']}}).deps[`podeBaixarMultipla${kind}`], false);
    assert.equal(environment(kind, {Financeiro: {Other: [individual, 'baixar_multiplos']}}).deps[`podeBaixarMultipla${kind}`], false);
  });
  test(`${kind}: counterproof old actual batch accepted individual-only; new command rejects before any delegate`, async () => {
    const h = environment(kind, tree([individual]));
    const baseline = execFileSync('git', ['show', `79e5a061:${h.file}`], {encoding: 'utf8'}).replace(/\r\n/g, '\n');
    const historical = remainder(h.file, baseline);
    assert.equal(digest(historical), hashes[Object.keys(financialBatchHunks).indexOf(h.file)]);
    await bind(h.file, 'baixarMultiplaMutation', h.deps, historical)(h.deps.dadosBaixa);
    assert.equal(h.events.length, 1); h.events.length = 0;
    await assert.rejects(bind(h.file, 'baixarMultiplaMutation', h.deps)(h.deps.dadosBaixa), /permiss[aã]o/);
    assert.deepEqual(h.events, []);
  });
  test(`${kind}: loading, missing context, empty selection and revoked grant block direct batch command`, async () => {
    for (const [actions, options] of [[[individual, 'baixar_multiplos'], {loading: true}], [[individual, 'baixar_multiplos'], {context: false}], [[individual, 'baixar_multiplos'], {selected: []}], [[individual], {}]]) {
      const h = environment(kind, tree(actions), options);
      await assert.rejects(bind(h.file, 'baixarMultiplaMutation', h.deps)(h.deps.dadosBaixa)); assert.deepEqual(h.events, []);
    }
  });
  test(`${kind}: allowed batch preserves actual forwarding/calculation and propagates downstream failure`, async () => {
    const h = environment(kind, tree([individual, 'baixar_multiplos']));
    await bind(h.file, 'baixarMultiplaMutation', h.deps)(h.deps.dadosBaixa);
    assert.equal(h.events.length, 1); assert.equal(h.events[0][1].id, 'synthetic-title');
    if (kind === 'Pagar') assert.equal(h.events[0][1].dados, h.deps.dadosBaixa);
    else assert.equal(h.events[0][1].dados.valor_recebido, 101);
    const failure = environment(kind, tree([individual, 'baixar_multiplos']), {fail: true});
    await assert.rejects(bind(failure.file, 'baixarMultiplaMutation', failure.deps)(failure.deps.dadosBaixa), /synthetic write failure/);
    assert.deepEqual(failure.events, []);
  });
  test(`${kind}: direct open and submit denied without batch grant; single-submit remains independent`, () => {
    const h = environment(kind, tree([individual]));
    bind(h.file, 'handleBaixarMultipla', h.deps)();
    assert.deepEqual(h.events.map(e => e[0]), ['toast']); h.events.length = 0;
    bind(h.file, 'handleSubmitBaixa', h.deps)({preventDefault() {}});
    assert.deepEqual(h.events.map(e => e[0]), ['toast']); h.events.length = 0;
    h.deps.contaAtual = {id: 'synthetic-title'};
    bind(h.file, 'handleSubmitBaixa', h.deps)({preventDefault() {}});
    assert.deepEqual(h.events.map(e => e[0]), ['confirm', 'single-submit']);
  });
  test(`${kind}: allowed open/submit preserved and selected action metadata identifies batch versus single`, () => {
    const h = environment(kind, tree([individual, 'baixar_multiplos']));
    bind(h.file, 'handleBaixarMultipla', h.deps)();
    assert.deepEqual(h.events.map(e => e[0]), ['current', 'data', 'dialog']); h.events.length = 0;
    bind(h.file, 'handleSubmitBaixa', h.deps)({preventDefault() {}});
    assert.deepEqual(h.events.map(e => e[0]), ['confirm', 'batch-submit']);
    const ast = ts.createSourceFile(h.file, read(h.file), ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
    let button;
    function visit(n) { if (ts.isJsxOpeningElement(n) && n.tagName.getText(ast) === 'Button' && n.attributes.properties.some(p => p.name?.text === 'type' && p.initializer?.text === 'submit')) { assert.ok(button === undefined); button = n; } ts.forEachChild(n, visit); }
    visit(ast); assert.ok(button);
    for (const current of [null, {id: 'synthetic-title'}]) {
      const evaluate = attr => new Function('contaAtual', 'contextoValido', `podeBaixarMultipla${kind}`, 'baixarTituloMutation', 'baixarMultiplaMutation', `return (${button.attributes.properties.find(p => p.name?.text === attr).initializer.expression.getText(ast)});`)(current, true, false, {isPending: false}, {isPending: false});
      assert.equal(evaluate('disabled'), !current);
      assert.equal(evaluate('data-permission'), `Financeiro.${entity}.${current ? 'baixar' : 'baixar_multiplos'}`);
    }
  });
  test(`${kind}: filter uses existing ProtectedAction contract for batch, export and create, with no legacy ignored permission prop`, () => {
    const file = `src/components/financeiro/contas-${kind.toLowerCase()}/Filtros${kind}.jsx`;
    const ast = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX), guards = [];
    function visit(n) { if (ts.isJsxOpeningElement(n) && n.tagName.getText(ast) === 'ProtectedAction') guards.push(n); ts.forEachChild(n, visit); }
    visit(ast);
    assert.deepEqual(guards.map(g => Object.fromEntries(g.attributes.properties.map(p => [p.name.text, p.initializer.text]))),
      ['exportar', 'baixar_multiplos', ...(kind === 'Receber' ? ['criar'] : [])].map(action => ({module: 'Financeiro', section: entity, action})));
  });
}

test('canonical backend permission resolver never aliases individual or generic action to batch', () => {
  assert.equal(normalizeGuardAction('baixar_multiplos'), 'baixar_multiplos');
  for (const action of ['pagar', 'receber', 'baixar', 'liquidar', 'editar', 'executar']) {
    assert.notEqual(normalizeGuardAction(action), 'baixar_multiplos');
    assert.equal(resolveGuardPermission({permissions: {Financeiro: {ContaPagar: [action]}}, moduleName: 'Financeiro', section: 'ContaPagar', action: 'baixar_multiplos'}), false);
  }
  assert.equal(resolveGuardPermission({permissions: {Financeiro: {ContaPagar: ['baixar_multiplos']}}, moduleName: 'Financeiro', section: 'ContaPagar', action: 'baixar_multiplos'}), true);
});
test('actual ProtectedAction sends dedicated action and explicit tenant; loading, backend denial/failure remain closed', async () => {
  const file = 'src/components/ProtectedAction.jsx';
  const ast = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
  const functions = ['getGuardKey', 'ProtectedAction'].map(name => {
    const fn = ast.statements.find(n => ts.isFunctionDeclaration(n) && n.name?.text === name);
    assert.ok(fn); return fn.getText(ast).replace(/^export /, '');
  }).join('\n');
  const emitted = ts.transpileModule(functions, {compilerOptions: {target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React}}).outputText;
  for (const [loading, local, backend, expected, requests] of [
    [true, true, true, null, 0], [false, false, true, false, 0],
    [false, true, false, false, 1], [false, true, 'fail', false, 1], [false, true, true, true, 1],
  ]) {
    const effects = [], states = [], calls = []; let cursor = 0;
    const useState = initial => { const index = cursor++; states[index] = initial; return [initial, value => { states[index] = value; }]; };
    const deps = {React: {...React, useEffect: fn => effects.push(fn)}, useState,
      usePermissions: () => ({isLoading: loading, hasPermission: (...args) => { assert.deepEqual(args, ['Financeiro', 'ContaPagar', 'baixar_multiplos']); return local; }}),
      useUser: () => ({user: {id: 'synthetic-user'}}),
      useContextoVisual: () => ({empresaAtual: {id: 'synthetic-a'}, grupoAtual: {id: 'synthetic-group'}, contexto: 'empresa'}),
      __guardCache: new Map(), __guardInflight: new Map(), GUARD_TTL_MS: 300000, isSensitiveGuardAllowed,
      base44: {functions: {invoke: async (...args) => { calls.push(args); if (backend === 'fail') throw Error('synthetic offline'); return {data: {allowed: backend}}; }}},
      console: {warn: () => {}},
    };
    const Component = new Function(...Object.keys(deps), emitted + '\nreturn ProtectedAction;')(...Object.values(deps));
    Component({module: 'Financeiro', section: 'ContaPagar', action: 'baixar_multiplos', auditDenied: false, children: 'Synthetic'});
    assert.equal(states[1], null); effects[0](); await new Promise(resolve => setImmediate(resolve));
    assert.equal(states[1], expected); assert.equal(calls.length, requests);
    if (requests) assert.deepEqual(calls[0], ['entityGuard', {module: 'Financeiro', section: 'ContaPagar', action: 'baixar_multiplos', empresa_id: 'synthetic-a', group_id: 'synthetic-group'}]);
  }
});
test('DRE explicit Number conversion preserves existing last-day calculation, leap years and invalid-period failure', () => {
  const file = 'src/components/fiscal/RelatorioDRE.jsx';
  function expression(source) {
    const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX); let node;
    function visit(n) { if (ts.isVariableDeclaration(n) && n.name.getText(ast) === 'dataFim') { assert.ok(node === undefined); node = n.initializer; } ts.forEachChild(n, visit); }
    visit(ast); assert.ok(node); return new Function('periodo', `return (${node.getText(ast)});`);
  }
  const after = expression(read(file)), before = expression(remainder(file, read(file)));
  for (let year = 1996; year <= 2030; year++) for (let month = 1; month <= 12; month++) {
    const period = `${year}-${String(month).padStart(2, '0')}`; assert.equal(after(period), before(period));
  }
  for (const period of ['invalid', '2026-invalid']) { assert.throws(() => before(period), RangeError); assert.throws(() => after(period), RangeError); }
});
