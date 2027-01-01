import {caixaPdvPresentationHunks} from './helpers/caixaPdvPresentationHunks.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import ts from 'typescript';
import { financialUiBoundaryRemainder } from './helpers/financialUiBoundaryRemainder.js';

const path = 'src/components/lib/useFormasPagamento.jsx';
const read = file => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const source = read(path);
const fields = ['ativa', 'aceita_desconto', 'percentual_desconto_padrao', 'aplicar_acrescimo', 'percentual_acrescimo_padrao', 'taxa_por_parcela', 'intervalo_parcelas_dias'];
const projection = fields.map(field => `      ${field}: forma.${field},\n`).join('');
const scopedQueryHunks = [
  ["import { useQuery } from \"@tanstack/react-query\";\nimport { useUser } from \"@/components/lib/UserContext\";\nimport useContextoVisual from \"@/components/lib/useContextoVisual\";\n\n", "import { useQuery } from \"@tanstack/react-query\";\nimport { base44 } from \"@/api/base44Client\";\n\n"],
  ["export function useFormasPagamento(filtros = {}) {\n  const { user } = useUser();\n  const { contextoCanonico, contextoValido, isLoading, filterInContext, empresasDoGrupo, filtroEmpresa } = useContextoVisual();\n  const { groupId, empresaId, scopeType } = contextoCanonico;\n  const empresaSolicitada = filtros.empresa_id || null;\n  const empresaPermitida = !empresaSolicitada || (scopeType === 'empresa'\n    ? empresaSolicitada === empresaId\n    : empresasDoGrupo.some(empresa => empresa.id === empresaSolicitada));\n  const podeConsultar = Boolean(user?.id && contextoValido && !isLoading && empresaPermitida);\n  const scopeKey = [user?.id, groupId, empresaId, scopeType, filtroEmpresa, empresaSolicitada];\n  const filtroEmpresaSolicitada = empresaSolicitada ? { empresa_id: empresaSolicitada } : {};\n\n  const { data: formas = [], isLoading: loadingFormas } = useQuery({\n    queryKey: ['formas-pagamento', ...scopeKey, filtros],\n    queryFn: async () => {\n      const registros = await filterInContext('FormaPagamento', {\n        ativa: true,\n        ...filtros,\n        ...filtroEmpresaSolicitada,\n      });\n      return [...registros].sort((a, b) => (a.ordem_exibicao || 0) - (b.ordem_exibicao || 0));\n    },\n    enabled: podeConsultar,\n    placeholderData: undefined,\n    staleTime: 300000,\n  });\n\n  const { data: bancosLidos = [], isLoading: loadingBancos } = useQuery({\n    queryKey: ['bancos', ...scopeKey],\n    queryFn: () => filterInContext('Banco', { ativo: true, ...filtroEmpresaSolicitada }),\n    enabled: podeConsultar,\n    placeholderData: undefined,\n    staleTime: 300000,\n  });\n\n  const formasPagamento = podeConsultar ? formas : [];\n  const bancos = podeConsultar ? bancosLidos : [];\n\n", "export function useFormasPagamento(filtros = {}) {\n  // Buscar formas de pagamento ativas\n  const { data: formasPagamento = [], isLoading: loadingFormas } = useQuery({\n    queryKey: ['formas-pagamento', filtros],\n    queryFn: async () => {\n      const formas = await base44.entities.FormaPagamento.filter({\n        ativa: true,\n        ...filtros\n      });\n      return formas.sort((a, b) => (a.ordem_exibicao || 0) - (b.ordem_exibicao || 0));\n    },\n    staleTime: 300000, // 5 minutos\n  });\n\n  // Buscar bancos cadastrados\n  const { data: bancos = [], isLoading: loadingBancos } = useQuery({\n    queryKey: ['bancos'],\n    queryFn: async () => {\n      return await base44.entities.Banco.filter({ ativo: true });\n    },\n    staleTime: 300000,\n  });\n\n"],
  ["\n  const { data: gatewaysLidos = [], isLoading: loadingGateways } = useQuery({\n    queryKey: ['gateways-pagamento', ...scopeKey],\n    queryFn: () => filterInContext('GatewayPagamento', { ativo: true, ...filtroEmpresaSolicitada }),\n    enabled: podeConsultar,\n    placeholderData: undefined,\n    staleTime: 300000,\n  });\n\n  const gateways = podeConsultar ? gatewaysLidos : [];\n\n", "\n  // Buscar gateways de pagamento\n  const { data: gateways = [] } = useQuery({\n    queryKey: ['gateways-pagamento'],\n    queryFn: async () => {\n      return await base44.entities.GatewayPagamento.filter({ ativo: true });\n    },\n    staleTime: 300000,\n  });\n\n"],
  ["    gateways,\n    isLoading: isLoading || loadingFormas || loadingBancos || loadingGateways,\n    obterFormasPorContexto,\n", "    gateways,\n    isLoading: loadingFormas || loadingBancos,\n    obterFormasPorContexto,\n"],
];
function remainder(text) {
  assert.equal(text.split(projection).length - 1, 1, 'one exact projection, no broader replacement');
  assert.ok(text.endsWith('export default useFormasPagamento;\n'), 'only one final LF added by patch editor');
  for (const [current, previous] of scopedQueryHunks) {
    assert.equal(text.split(current).length, 2, 'exact scoped payment query hunk');
    text = text.replace(current, () => previous);
  }
  return text.replace(projection, '').slice(0, -1);
}
const baseline = remainder(source);
const hash = text => createHash('sha256').update(text).digest('hex');
test('stage49 entire hook retained except seven source-field projections', () => {
  assert.equal(hash(baseline), 'a664f1b79edca5d51c68107a33d62b798b52f23615b80a07b8473de8a4c96b24');
  assert.throws(() => remainder(baseline));
  assert.throws(() => remainder(source + projection));
  assert.notEqual(hash(remainder(source.replace('max_parcelas: forma.maximo_parcelas || 1', 'max_parcelas: 12'))), hash(baseline));
});
const reviewedPaymentPresentation = {
  "financeiro/CaixaPDVCompleto.jsx": caixaPdvPresentationHunks,
  "comercial/FechamentoFinanceiroTab.jsx": [
    [
      "            </div>\n            <Progress value={percentualFaturado} className=\"h-3\" aria-label=\"Percentual faturado\" />\n            <div className=\"flex items-center justify-between text-xs\">",
      "            </div>\n            <Progress value={percentualFaturado} className=\"h-3\" />\n            <div className=\"flex items-center justify-between text-xs\">",
    ],
    [
      "                <AlertDescription className=\"text-sm text-red-700 ml-6\">\n                  {isHttpBackendMode ? faturamentoHttpIndisponivel : 'Para emitir NF-e, selecione empresa faturadora e confirme permissão fiscal no contexto atual.'}\n                </AlertDescription>",
      "                <AlertDescription className=\"text-sm text-red-700 ml-6\">\n                  {isHttpBackendMode ? faturamentoHttpIndisponivel : 'Para emitir NF-e, selecione empresa faturadora e confirme permissao fiscal no contexto atual.'}\n                </AlertDescription>",
    ],
    [
      "            <div>\n              <Label htmlFor=\"fechamentofinancei-desconto\">Desconto (%)</Label>\n              <Input id=\"fechamentofinancei-desconto\"\n                type=\"number\" inputMode=\"decimal\"\n                min=\"0\"",
      "            <div>\n              <Label>Desconto (%)</Label>\n              <Input\n                type=\"number\"\n                min=\"0\"",
    ],
    [
      "            <div>\n              <Label htmlFor=\"fechamentofinancei-desconto-r\">Desconto (R$)</Label>\n              <Input id=\"fechamentofinancei-desconto-r\"\n                value={`R$ ${descontoValor.toFixed(2)}`}",
      "            <div>\n              <Label>Desconto (R$)</Label>\n              <Input\n                value={`R$ ${descontoValor.toFixed(2)}`}",
    ],
    [
      "                rows={2}\n                placeholder=\"Ex: Cliente especial, campanha promocional…\"\n                aria-label=\"Justificativa do Desconto\" />\n            </div>",
      "                rows={2}\n                placeholder=\"Ex: Cliente especial, campanha promocional...\"\n              />\n            </div>",
    ],
    [
      "          <div>\n            <Label htmlFor=\"fechamentofinanceiro-forma-pagamento\">Forma de Pagamento</Label>\n            <Select",
      "          <div>\n            <Label>Forma de Pagamento</Label>\n            <Select",
    ],
    [
      "            >\n              <SelectTrigger id=\"fechamentofinanceiro-forma-pagamento\">\n                <SelectValue placeholder=\"Selecione a forma de pagamento…\" />\n              </SelectTrigger>",
      "            >\n              <SelectTrigger>\n                <SelectValue placeholder=\"Selecione a forma de pagamento...\" />\n              </SelectTrigger>",
    ],
    [
      "              <div>\n                <Label htmlFor=\"fechamentofinancei-numero-de-parcelas\">Número de Parcelas</Label>\n                <Input id=\"fechamentofinancei-numero-de-parcelas\"\n                  type=\"number\" inputMode=\"numeric\"\n                  min=\"2\"",
      "              <div>\n                <Label>Número de Parcelas</Label>\n                <Input\n                  type=\"number\"\n                  min=\"2\"",
    ],
    [
      "              <div>\n                <Label htmlFor=\"fechamentofinancei-intervalo-dias\">Intervalo (dias)</Label>\n                <Input id=\"fechamentofinancei-intervalo-dias\"\n                  type=\"number\" inputMode=\"numeric\"\n                  value={formData?.intervalo_parcelas || obterConfiguracao(formData.forma_pagamento_id)?.intervalo_parcelas_dias || 30}",
      "              <div>\n                <Label>Intervalo (dias)</Label>\n                <Input\n                  type=\"number\"\n                  value={formData?.intervalo_parcelas || obterConfiguracao(formData.forma_pagamento_id)?.intervalo_parcelas_dias || 30}",
    ],
    [
      "              rows={3}\n              placeholder=\"Ex: Mercadoria sujeita à substituição tributária, Nota Fiscal emitida nos termos da Lei…\"\n              aria-label=\"Observações da NF-e (Dados Adicionais)\"\n            />",
      "              rows={3}\n              placeholder=\"Ex: Mercadoria sujeita à substituição tributária, Nota Fiscal emitida nos termos da Lei...\"\n            />",
    ],
    [
      "            <div>\n              <Label htmlFor=\"fechamentofinancei-cfop-padrao\">CFOP Padrão</Label>\n              <Input id=\"fechamentofinancei-cfop-padrao\"\n                value={formData?.cfop_pedido || '5102'}",
      "            <div>\n              <Label>CFOP Padrão</Label>\n              <Input\n                value={formData?.cfop_pedido || '5102'}",
    ],
    [
      "            <div>\n              <Label htmlFor=\"fechamentofinancei-natureza-da-operacao\">Natureza da Operação</Label>\n              <Input id=\"fechamentofinancei-natureza-da-operacao\"\n                value={formData?.natureza_operacao || 'Venda de mercadoria'}",
      "            <div>\n              <Label>Natureza da Operação</Label>\n              <Input\n                value={formData?.natureza_operacao || 'Venda de mercadoria'}",
    ],
    [
      "              rows={3}\n              placeholder=\"Observações que aparecerão no orçamento/pedido…\"\n              aria-label=\"Observações Públicas (visíveis ao cliente)\" />\n          </div>",
      "              rows={3}\n              placeholder=\"Observações que aparecerão no orçamento/pedido...\"\n            />\n          </div>",
    ],
    [
      "              rows={3}\n              placeholder=\"Anotações internas que não aparecem para o cliente…\"\n              aria-label=\"Observações Internas (uso interno)\" />\n          </div>",
      "              rows={3}\n              placeholder=\"Anotações internas que não aparecem para o cliente...\"\n            />\n          </div>",
    ],
  ],
  "cadastros/FormaPagamentoFormCompleto.jsx": [
    [
      "      </Alert>\n\n      <Tabs value={abaAtiva} onValueChange={setAbaAtiva}>\n        <TabsList className=\"grid grid-cols-4 w-full bg-slate-100\" aria-label=\"Abas da forma de pagamento\">\n          <TabsTrigger value=\"geral\">\n            <CreditCard className=\"w-4 h-4 mr-1\" />\n            Geral",
      "      </Alert>\n\n      <Tabs value={abaAtiva} onValueChange={setAbaAtiva}>\n        <TabsList className=\"grid grid-cols-4 w-full bg-slate-100\">\n          <TabsTrigger value=\"geral\">\n            <CreditCard className=\"w-4 h-4 mr-1\" />\n            Geral",
    ],
    [
      "            />\n\n            <div>\n              <Label htmlFor=\"apagamento-descricao\">Descrição *</Label>\n              <Input id=\"apagamento-descricao\"\n                value={formData.descricao}\n                onChange={(e) => setFormData({...formData, descricao: e.target.value})}\n                placeholder=\"Ex: PIX\"",
      "            />\n\n            <div>\n              <Label>Descrição *</Label>\n              <Input\n                value={formData.descricao}\n                onChange={(e) => setFormData({...formData, descricao: e.target.value})}\n                placeholder=\"Ex: PIX\"",
    ],
    [
      "\n          <div className=\"grid grid-cols-2 gap-4\">\n            <div>\n              <Label htmlFor=\"formapagamentofo-tipo-base\">Tipo Base *</Label>\n              <Select\n                value={formData.tipo}\n                onValueChange={(v) => setFormData({...formData, tipo: v})}\n              >\n                <SelectTrigger id=\"formapagamentofo-tipo-base\"><SelectValue /></SelectTrigger>\n                <SelectContent>\n                  {tiposPagamento.map(tipo => (\n                    <SelectItem key={tipo} value={tipo}>{tipo}</SelectItem>",
      "\n          <div className=\"grid grid-cols-2 gap-4\">\n            <div>\n              <Label>Tipo Base *</Label>\n              <Select\n                value={formData.tipo}\n                onValueChange={(v) => setFormData({...formData, tipo: v})}\n              >\n                <SelectTrigger><SelectValue /></SelectTrigger>\n                <SelectContent>\n                  {tiposPagamento.map(tipo => (\n                    <SelectItem key={tipo} value={tipo}>{tipo}</SelectItem>",
    ],
    [
      "            </div>\n\n            <div>\n              <Label htmlFor=\"formapagamentofo-icone\">Ícone</Label>\n              <Select\n                value={formData.icone}\n                onValueChange={(v) => setFormData({...formData, icone: v})}\n              >\n                <SelectTrigger id=\"formapagamentofo-icone\"><SelectValue /></SelectTrigger>\n                <SelectContent>\n                  {iconesDisponiveis.map(({ icon, label }) => (\n                    <SelectItem key={icon} value={icon}>",
      "            </div>\n\n            <div>\n              <Label>Ícone</Label>\n              <Select\n                value={formData.icone}\n                onValueChange={(v) => setFormData({...formData, icone: v})}\n              >\n                <SelectTrigger><SelectValue /></SelectTrigger>\n                <SelectContent>\n                  {iconesDisponiveis.map(({ icon, label }) => (\n                    <SelectItem key={icon} value={icon}>",
    ],
    [
      "\n          <div className=\"grid grid-cols-3 gap-4\">\n            <div>\n              <Label htmlFor=\"apagamento-cor-hex\">Cor (Hex)</Label>\n              <Input id=\"apagamento-cor-hex\"\n                value={formData.cor}\n                onChange={(e) => setFormData({...formData, cor: e.target.value})}\n                placeholder=\"#10b981\"",
      "\n          <div className=\"grid grid-cols-3 gap-4\">\n            <div>\n              <Label>Cor (Hex)</Label>\n              <Input\n                value={formData.cor}\n                onChange={(e) => setFormData({...formData, cor: e.target.value})}\n                placeholder=\"#10b981\"",
    ],
    [
      "            </div>\n\n            <div>\n              <Label htmlFor=\"apagamento-ordem-exibicao\">Ordem Exibição</Label>\n              <Input id=\"apagamento-ordem-exibicao\"\n                type=\"number\" inputMode=\"numeric\"\n                value={formData.ordem_exibicao}\n                onChange={(e) => setFormData({...formData, ordem_exibicao: parseInt(e.target.value) || 0})}\n              />",
      "            </div>\n\n            <div>\n              <Label>Ordem Exibição</Label>\n              <Input\n                type=\"number\"\n                value={formData.ordem_exibicao}\n                onChange={(e) => setFormData({...formData, ordem_exibicao: parseInt(e.target.value) || 0})}\n              />",
    ],
    [
      "                disabled={!podeSalvar}\n                data-permission=\"Cadastros.FormaPagamento.alterarStatus\"\n                data-sensitive=\"true\"\n                aria-label=\"Ativa\" />\n              <Label>Ativa</Label>\n            </div>\n          </div>",
      "                disabled={!podeSalvar}\n                data-permission=\"Cadastros.FormaPagamento.alterarStatus\"\n                data-sensitive=\"true\"\n              />\n              <Label>Ativa</Label>\n            </div>\n          </div>",
    ],
    [
      "                  <Switch\n                    checked={formData.aceita_desconto}\n                    onCheckedChange={(v) => setFormData({...formData, aceita_desconto: v})}\n                    aria-label=\"Permite Desconto\" />\n                </div>\n                {formData.aceita_desconto && (\n                  <div>\n                    <Label className=\"text-xs\">% Desconto Padrão</Label>\n                    <div className=\"flex items-center gap-2 mt-1\">\n                      <Input\n                        type=\"number\" inputMode=\"decimal\"\n                        step=\"0.1\"\n                        min=\"0\"\n                        max=\"100\"",
      "                  <Switch\n                    checked={formData.aceita_desconto}\n                    onCheckedChange={(v) => setFormData({...formData, aceita_desconto: v})}\n                  />\n                </div>\n                {formData.aceita_desconto && (\n                  <div>\n                    <Label className=\"text-xs\">% Desconto Padrão</Label>\n                    <div className=\"flex items-center gap-2 mt-1\">\n                      <Input\n                        type=\"number\"\n                        step=\"0.1\"\n                        min=\"0\"\n                        max=\"100\"",
    ],
    [
      "                  <Switch\n                    checked={formData.aplicar_acrescimo}\n                    onCheckedChange={(v) => setFormData({...formData, aplicar_acrescimo: v})}\n                    aria-label=\"Aplicar Acréscimo\" />\n                </div>\n                {formData.aplicar_acrescimo && (\n                  <div>\n                    <Label className=\"text-xs\">% Acréscimo Padrão (Taxa)</Label>\n                    <div className=\"flex items-center gap-2 mt-1\">\n                      <Input\n                        type=\"number\" inputMode=\"decimal\"\n                        step=\"0.1\"\n                        min=\"0\"\n                        max=\"100\"",
      "                  <Switch\n                    checked={formData.aplicar_acrescimo}\n                    onCheckedChange={(v) => setFormData({...formData, aplicar_acrescimo: v})}\n                  />\n                </div>\n                {formData.aplicar_acrescimo && (\n                  <div>\n                    <Label className=\"text-xs\">% Acréscimo Padrão (Taxa)</Label>\n                    <div className=\"flex items-center gap-2 mt-1\">\n                      <Input\n                        type=\"number\"\n                        step=\"0.1\"\n                        min=\"0\"\n                        max=\"100\"",
    ],
    [
      "          </div>\n\n          <div>\n            <Label htmlFor=\"apagamento-prazo-de-compensacao-dias\">Prazo de Compensação (dias)</Label>\n            <Input id=\"apagamento-prazo-de-compensacao-dias\"\n              type=\"number\" inputMode=\"numeric\"\n              min=\"0\"\n              value={formData.prazo_compensacao_dias}\n              onChange={(e) => setFormData({...formData, prazo_compensacao_dias: parseInt(e.target.value) || 0})}",
      "          </div>\n\n          <div>\n            <Label>Prazo de Compensação (dias)</Label>\n            <Input\n              type=\"number\"\n              min=\"0\"\n              value={formData.prazo_compensacao_dias}\n              onChange={(e) => setFormData({...formData, prazo_compensacao_dias: parseInt(e.target.value) || 0})}",
    ],
    [
      "                    : formData.configuracao_parcelas_cartao\n                });\n              }}\n              aria-label=\"Permite Parcelamento\" />\n          </div>\n\n          {formData.permite_parcelamento && (\n            <div className=\"space-y-4\">\n              <div className=\"grid grid-cols-3 gap-4\">\n                <div>\n                  <Label htmlFor=\"apagamento-maximo-de-parcelas\">Máximo de Parcelas</Label>\n                  <Input id=\"apagamento-maximo-de-parcelas\"\n                    type=\"number\" inputMode=\"numeric\"\n                    min=\"2\"\n                    max=\"36\"\n                    value={formData.maximo_parcelas}",
      "                    : formData.configuracao_parcelas_cartao\n                });\n              }}\n            />\n          </div>\n\n          {formData.permite_parcelamento && (\n            <div className=\"space-y-4\">\n              <div className=\"grid grid-cols-3 gap-4\">\n                <div>\n                  <Label>Máximo de Parcelas</Label>\n                  <Input\n                    type=\"number\"\n                    min=\"2\"\n                    max=\"36\"\n                    value={formData.maximo_parcelas}",
    ],
    [
      "                {formData.tipo !== 'Cartão Crédito' && (\n                  <>\n                    <div>\n                      <Label htmlFor=\"apagamento-intervalo-dias-generico\">Intervalo (dias) - Genérico</Label>\n                      <Input id=\"apagamento-intervalo-dias-generico\"\n                        type=\"number\" inputMode=\"numeric\"\n                        min=\"7\"\n                        max=\"90\"\n                        value={formData.intervalo_parcelas_dias}",
      "                {formData.tipo !== 'Cartão Crédito' && (\n                  <>\n                    <div>\n                      <Label>Intervalo (dias) - Genérico</Label>\n                      <Input\n                        type=\"number\"\n                        min=\"7\"\n                        max=\"90\"\n                        value={formData.intervalo_parcelas_dias}",
    ],
    [
      "                    </div>\n\n                    <div>\n                      <Label htmlFor=\"apagamento-taxa-por-parcela-generica\">Taxa por Parcela (%) - Genérica</Label>\n                      <Input id=\"apagamento-taxa-por-parcela-generica\"\n                        type=\"number\" inputMode=\"decimal\"\n                        step=\"0.01\"\n                        min=\"0\"\n                        max=\"10\"",
      "                    </div>\n\n                    <div>\n                      <Label>Taxa por Parcela (%) - Genérica</Label>\n                      <Input\n                        type=\"number\"\n                        step=\"0.01\"\n                        min=\"0\"\n                        max=\"10\"",
    ],
    [
      "                              </div>\n                              <div className=\"grid grid-cols-2 gap-3\">\n                                <div>\n                                  <Label htmlFor=\"apagamento-dias-ate-vencimento\" className=\"text-xs\">Dias até vencimento</Label>\n                                  <Input id=\"apagamento-dias-ate-vencimento\"\n                                    type=\"number\" inputMode=\"numeric\"\n                                    min=\"0\"\n                                    max=\"365\"\n                                    value={parcela.dias_vencimento}",
      "                              </div>\n                              <div className=\"grid grid-cols-2 gap-3\">\n                                <div>\n                                  <Label className=\"text-xs\">Dias até vencimento</Label>\n                                  <Input\n                                    type=\"number\"\n                                    min=\"0\"\n                                    max=\"365\"\n                                    value={parcela.dias_vencimento}",
    ],
    [
      "                                  </p>\n                                </div>\n                                <div>\n                                  <Label htmlFor=\"apagamento-taxa-desta-parcela\" className=\"text-xs\">Taxa desta parcela (%)</Label>\n                                  <Input id=\"apagamento-taxa-desta-parcela\"\n                                    type=\"number\" inputMode=\"decimal\"\n                                    step=\"0.01\"\n                                    min=\"0\"\n                                    max=\"20\"",
      "                                  </p>\n                                </div>\n                                <div>\n                                  <Label className=\"text-xs\">Taxa desta parcela (%)</Label>\n                                  <Input\n                                    type=\"number\"\n                                    step=\"0.01\"\n                                    min=\"0\"\n                                    max=\"20\"",
    ],
    [
      "            <Switch\n              checked={formData.gerar_cobranca_online}\n              onCheckedChange={(v) => setFormData({...formData, gerar_cobranca_online: v})}\n              aria-label=\"Gerar Cobrança Online\" />\n          </div>\n\n          {formData.gerar_cobranca_online && (",
      "            <Switch\n              checked={formData.gerar_cobranca_online}\n              onCheckedChange={(v) => setFormData({...formData, gerar_cobranca_online: v})}\n            />\n          </div>\n\n          {formData.gerar_cobranca_online && (",
    ],
    [
      "                    banco_vinculado_id: v ? '' : formData.banco_vinculado_id,\n                    gateway_pagamento_id: v ? formData.gateway_pagamento_id : ''\n                  })}\n                  aria-label=\"Usar Gateway de Pagamento\" />\n              </div>\n\n              {formData.usa_gateway ? (\n                <div>\n                  <Label htmlFor=\"formapagamentofo-gateway-de-pagamento\">Gateway de Pagamento *</Label>\n                  <Select\n                    value={formData.gateway_pagamento_id || ''}\n                    onValueChange={(v) => {",
      "                    banco_vinculado_id: v ? '' : formData.banco_vinculado_id,\n                    gateway_pagamento_id: v ? formData.gateway_pagamento_id : ''\n                  })}\n                />\n              </div>\n\n              {formData.usa_gateway ? (\n                <div>\n                  <Label>Gateway de Pagamento *</Label>\n                  <Select\n                    value={formData.gateway_pagamento_id || ''}\n                    onValueChange={(v) => {",
    ],
    [
      "                      });\n                    }}\n                  >\n                    <SelectTrigger id=\"formapagamentofo-gateway-de-pagamento\"><SelectValue placeholder=\"Selecione o gateway…\" /></SelectTrigger>\n                    <SelectContent>\n                      {gateways.map(g => (\n                        <SelectItem key={g.id} value={g.id}>",
      "                      });\n                    }}\n                  >\n                    <SelectTrigger><SelectValue placeholder=\"Selecione o gateway...\" /></SelectTrigger>\n                    <SelectContent>\n                      {gateways.map(g => (\n                        <SelectItem key={g.id} value={g.id}>",
    ],
    [
      "              ) : (\n                bancos.length > 0 && (\n                  <div>\n                    <Label htmlFor=\"formapagamentofo-banco-vinculado-boleto-pix-bancario\">Banco Vinculado (Boleto/PIX Bancário)</Label>\n                    <Select\n                      value={formData.banco_vinculado_id || ''}\n                      onValueChange={(v) => setFormData({...formData, banco_vinculado_id: v})}\n                    >\n                      <SelectTrigger id=\"formapagamentofo-banco-vinculado-boleto-pix-bancario\"><SelectValue placeholder=\"Selecione o banco…\" /></SelectTrigger>\n                      <SelectContent>\n                        {bancos.map(banco => (\n                          <SelectItem key={banco.id} value={banco.id}>",
      "              ) : (\n                bancos.length > 0 && (\n                  <div>\n                    <Label>Banco Vinculado (Boleto/PIX Bancário)</Label>\n                    <Select\n                      value={formData.banco_vinculado_id || ''}\n                      onValueChange={(v) => setFormData({...formData, banco_vinculado_id: v})}\n                    >\n                      <SelectTrigger><SelectValue placeholder=\"Selecione o banco...\" /></SelectTrigger>\n                      <SelectContent>\n                        {bancos.map(banco => (\n                          <SelectItem key={banco.id} value={banco.id}>",
    ],
    [
      "            <Switch\n              checked={formData.integracao_obrigatoria}\n              onCheckedChange={(v) => setFormData({...formData, integracao_obrigatoria: v})}\n              aria-label=\"Integração Obrigatória\" />\n          </div>\n\n          <div className=\"grid grid-cols-2 gap-4\">",
      "            <Switch\n              checked={formData.integracao_obrigatoria}\n              onCheckedChange={(v) => setFormData({...formData, integracao_obrigatoria: v})}\n            />\n          </div>\n\n          <div className=\"grid grid-cols-2 gap-4\">",
    ],
    [
      "              <Switch\n                checked={formData.disponivel_pdv}\n                onCheckedChange={(v) => setFormData({...formData, disponivel_pdv: v})}\n                aria-label=\"Disponível no PDV\" />\n            </div>\n\n            <div className=\"flex items-center justify-between p-4 bg-slate-50 rounded-lg border\">",
      "              <Switch\n                checked={formData.disponivel_pdv}\n                onCheckedChange={(v) => setFormData({...formData, disponivel_pdv: v})}\n              />\n            </div>\n\n            <div className=\"flex items-center justify-between p-4 bg-slate-50 rounded-lg border\">",
    ],
    [
      "              <Switch\n                checked={formData.disponivel_ecommerce}\n                onCheckedChange={(v) => setFormData({...formData, disponivel_ecommerce: v})}\n                aria-label=\"Disponível no E-commerce\" />\n            </div>\n          </div>\n\n          <div>\n            <Label htmlFor=\"apagamento-observacoes\">Observações</Label>\n            <Textarea id=\"apagamento-observacoes\"\n              value={formData.observacoes}\n              onChange={(e) => setFormData({...formData, observacoes: e.target.value})}\n              placeholder=\"Observações sobre uso desta forma de pagamento…\"\n              rows={3}\n            />\n          </div>",
      "              <Switch\n                checked={formData.disponivel_ecommerce}\n                onCheckedChange={(v) => setFormData({...formData, disponivel_ecommerce: v})}\n              />\n            </div>\n          </div>\n\n          <div>\n            <Label>Observações</Label>\n            <Textarea\n              value={formData.observacoes}\n              onChange={(e) => setFormData({...formData, observacoes: e.target.value})}\n              placeholder=\"Observações sobre uso desta forma de pagamento...\"\n              rows={3}\n            />\n          </div>",
    ],
  ],
  "cadastros/FormaPagamentoForm.jsx": [
    [
      "    if (!podeSalvar) {\n      alert(formaBoundId ? \"Sem permissão para editar formas de pagamento.\" : \"Sem permissão para criar formas de pagamento.\");\n      return;",
      "    if (!podeSalvar) {\n      alert(formaBoundId ? \"Sem permissao para editar formas de pagamento.\" : \"Sem permissao para criar formas de pagamento.\");\n      return;",
    ],
    [
      "    if (!payload.descricao || !payload.tipo) {\n      alert(\"Descrição e tipo são obrigatórios.\");\n      return;",
      "    if (!payload.descricao || !payload.tipo) {\n      alert(\"Descricao e tipo sao obrigatorios.\");\n      return;",
    ],
    [
      "    if (!podeExcluir) {\n      alert(\"Sem permissão para excluir formas de pagamento.\");\n      return;",
      "    if (!podeExcluir) {\n      alert(\"Sem permissao para excluir formas de pagamento.\");\n      return;",
    ],
    [
      "    if (!podeEditar) {\n      alert(\"Sem permissão para alterar status da forma de pagamento.\");\n      return;",
      "    if (!podeEditar) {\n      alert(\"Sem permissao para alterar status da forma de pagamento.\");\n      return;",
    ],
    [
      "        <div>\n          <Label htmlFor=\"formapagamento-descricao\">Descrição *</Label>\n          <Input id=\"formapagamento-descricao\" value={formData.descricao} onChange={(e) => setFormData({ ...formData, descricao: e.target.value })} placeholder=\"Ex.: PIX, Boleto 30 dias…\" disabled={!podeSalvar} data-permission=\"Cadastros.FormaPagamento.editar\" data-action=\"editar-descricao-forma-pagamento\" data-sensitive />\n        </div>",
      "        <div>\n          <Label>Descricao *</Label>\n          <Input value={formData.descricao} onChange={(e) => setFormData({ ...formData, descricao: e.target.value })} placeholder=\"Ex: PIX, Boleto 30 dias\" disabled={!podeSalvar} data-permission=\"Cadastros.FormaPagamento.editar\" data-action=\"editar-descricao-forma-pagamento\" data-sensitive />\n        </div>",
    ],
    [
      "      <div>\n        <Label htmlFor=\"formapagamento-tipo-de-pagamento\">Tipo de Pagamento *</Label>\n        <Select value={formData.tipo} onValueChange={(v) => setFormData({ ...formData, tipo: v })} disabled={!podeSalvar}>\n          <SelectTrigger data-permission=\"Cadastros.FormaPagamento.editar\" data-action=\"selecionar-tipo-forma-pagamento\" data-sensitive id=\"formapagamento-tipo-de-pagamento\">\n            <SelectValue />",
      "      <div>\n        <Label>Tipo de Pagamento *</Label>\n        <Select value={formData.tipo} onValueChange={(v) => setFormData({ ...formData, tipo: v })} disabled={!podeSalvar}>\n          <SelectTrigger data-permission=\"Cadastros.FormaPagamento.editar\" data-action=\"selecionar-tipo-forma-pagamento\" data-sensitive>\n            <SelectValue />",
    ],
    [
      "        <div>\n          <Label htmlFor=\"formapagamento-prazo-compensacao-dias\">Prazo Compensação (dias)</Label>\n          <Input id=\"formapagamento-prazo-compensacao-dias\" type=\"number\" inputMode=\"numeric\" value={formData.prazo_compensacao_dias} onChange={(e) => setFormData({ ...formData, prazo_compensacao_dias: parseInt(e.target.value, 10) || 0 })} placeholder=\"0\" disabled={!podeSalvar} data-permission=\"Cadastros.FormaPagamento.editar\" data-action=\"editar-prazo-compensacao\" data-sensitive />\n        </div>",
      "        <div>\n          <Label>Prazo Compensacao (dias)</Label>\n          <Input type=\"number\" value={formData.prazo_compensacao_dias} onChange={(e) => setFormData({ ...formData, prazo_compensacao_dias: parseInt(e.target.value, 10) || 0 })} placeholder=\"0\" disabled={!podeSalvar} data-permission=\"Cadastros.FormaPagamento.editar\" data-action=\"editar-prazo-compensacao\" data-sensitive />\n        </div>",
    ],
    [
      "        <div>\n          <Label htmlFor=\"formapagamento-desconto-padrao\">Desconto Padrao (%)</Label>\n          <Input id=\"formapagamento-desconto-padrao\" type=\"number\" inputMode=\"decimal\" step=\"0.01\" value={formData.percentual_desconto_padrao} onChange={(e) => setFormData({ ...formData, percentual_desconto_padrao: parseFloat(e.target.value) || 0 })} placeholder=\"0.00\" disabled={!podeSalvar} data-permission=\"Cadastros.FormaPagamento.editar\" data-action=\"editar-desconto-padrao\" data-sensitive />\n        </div>",
      "        <div>\n          <Label>Desconto Padrao (%)</Label>\n          <Input type=\"number\" step=\"0.01\" value={formData.percentual_desconto_padrao} onChange={(e) => setFormData({ ...formData, percentual_desconto_padrao: parseFloat(e.target.value) || 0 })} placeholder=\"0.00\" disabled={!podeSalvar} data-permission=\"Cadastros.FormaPagamento.editar\" data-action=\"editar-desconto-padrao\" data-sensitive />\n        </div>",
    ],
    [
      "        </div>\n        <Switch checked={formData.permite_parcelamento} onCheckedChange={(v) => setFormData({ ...formData, permite_parcelamento: v })} disabled={!podeSalvar} data-permission=\"Cadastros.FormaPagamento.editar\" data-action=\"alternar-parcelamento\" data-sensitive aria-label=\"Permite Parcelamento\" />\n      </div>",
      "        </div>\n        <Switch checked={formData.permite_parcelamento} onCheckedChange={(v) => setFormData({ ...formData, permite_parcelamento: v })} disabled={!podeSalvar} data-permission=\"Cadastros.FormaPagamento.editar\" data-action=\"alternar-parcelamento\" data-sensitive />\n      </div>",
    ],
    [
      "          <div>\n            <Label htmlFor=\"formapagamento-maximo-de-parcelas\">Maximo de Parcelas</Label>\n            <Input id=\"formapagamento-maximo-de-parcelas\" type=\"number\" inputMode=\"numeric\" value={formData.maximo_parcelas} onChange={(e) => setFormData({ ...formData, maximo_parcelas: parseInt(e.target.value, 10) || 1 })} placeholder=\"12\" disabled={!podeSalvar} data-permission=\"Cadastros.FormaPagamento.editar\" data-action=\"editar-maximo-parcelas\" data-sensitive />\n          </div>",
      "          <div>\n            <Label>Maximo de Parcelas</Label>\n            <Input type=\"number\" value={formData.maximo_parcelas} onChange={(e) => setFormData({ ...formData, maximo_parcelas: parseInt(e.target.value, 10) || 1 })} placeholder=\"12\" disabled={!podeSalvar} data-permission=\"Cadastros.FormaPagamento.editar\" data-action=\"editar-maximo-parcelas\" data-sensitive />\n          </div>",
    ],
    [
      "          <div>\n            <Label htmlFor=\"formapagamento-intervalo-dias\">Intervalo (dias)</Label>\n            <Input id=\"formapagamento-intervalo-dias\" type=\"number\" inputMode=\"numeric\" value={formData.intervalo_parcelas_dias} onChange={(e) => setFormData({ ...formData, intervalo_parcelas_dias: parseInt(e.target.value, 10) || 30 })} placeholder=\"30\" disabled={!podeSalvar} data-permission=\"Cadastros.FormaPagamento.editar\" data-action=\"editar-intervalo-parcelas\" data-sensitive />\n          </div>",
      "          <div>\n            <Label>Intervalo (dias)</Label>\n            <Input type=\"number\" value={formData.intervalo_parcelas_dias} onChange={(e) => setFormData({ ...formData, intervalo_parcelas_dias: parseInt(e.target.value, 10) || 30 })} placeholder=\"30\" disabled={!podeSalvar} data-permission=\"Cadastros.FormaPagamento.editar\" data-action=\"editar-intervalo-parcelas\" data-sensitive />\n          </div>",
    ],
    [
      "        <Label>Forma Ativa</Label>\n        <Switch checked={formData.ativa} onCheckedChange={(v) => setFormData({ ...formData, ativa: v })} disabled={!podeSalvar} data-permission=\"Cadastros.FormaPagamento.alterarStatus\" data-action=\"alternar-forma-ativa\" data-sensitive aria-label=\"Forma Ativa\" />\n      </div>",
      "        <Label>Forma Ativa</Label>\n        <Switch checked={formData.ativa} onCheckedChange={(v) => setFormData({ ...formData, ativa: v })} disabled={!podeSalvar} data-permission=\"Cadastros.FormaPagamento.alterarStatus\" data-action=\"alternar-forma-ativa\" data-sensitive />\n      </div>",
    ],
  ],
};

for (const [file, expected] of [
  ['comercial/FechamentoFinanceiroTab.jsx', 'ae386c90edc5194049336d95e493a01c868496b5e91dd78b2bf9240ad8e0ea21'],
  ['financeiro/CaixaPDVCompleto.jsx', '660c53cb0d8355e9cc6d0ed621b0ab1cd452051c2043329cee6b5269be561b52'],
  // P1 #351: FormaPagamento* adotam useCadastroReopenOnIdentity (hash atualizado de propósito).
  ['cadastros/FormaPagamentoFormCompleto.jsx', '38954a90ca2c5aac95b2089e1e0e73cd92e98b1ae8fed21c1b68570b19462e5d'],
  // P1 #353: FormaPagamentoForm captura boundId no save (hash atualizado de propósito).
  // #397: windowMode chrome sky from-sky-50→to-sky-100 (hash atualizado de propósito; RBAC/reopen intactos).
  ['cadastros/FormaPagamentoForm.jsx', '8c93ec6f98f18ffc738e8f409788e04aace7f06a512939ea4a2ec7ff49486a97'],
]) test(`${file}: source, handlers, permissions and persistence ownership unchanged from stage49`, () => {
  const path = 'src/components/' + file;
  let text = read(path);
  for (const [current, previous] of reviewedPaymentPresentation[file]) {
    assert.equal(text.split(current).length, 2, current);
    text = text.replace(current, () => previous);
  }
  if (file.startsWith('cadastros/FormaPagamento')) assert.match(text, /useCadastroReopenOnIdentity/);
  assert.equal(hash(financialUiBoundaryRemainder(path, text)), expected);
});

function bind(text, { formas = [], bancos = [], gateways = [], filtros = {}, loading = {}, actor = "actor-a", empresa = "company-a", contextoValido = true } = {}) {
  const ast = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
  const fn = ast.statements.find(node => ts.isFunctionDeclaration(node) && node.name.text === 'useFormasPagamento');
  const emitted = ts.transpileModule(fn.getText(ast).replace('export ', ''), {
    compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext },
  }).outputText;
  const queries = [], reads = [];
  const rows = { 'formas-pagamento': formas, bancos, 'gateways-pagamento': gateways };
  const base44 = { entities: Object.fromEntries([
    ['FormaPagamento', formas], ['Banco', bancos], ['GatewayPagamento', gateways],
  ].map(([name, data]) => [name, { filter: async input => { reads.push([name, input]); return [...data]; } }])) };
  const scope = {
    contextoCanonico: { groupId: 'grupo-a', empresaId: empresa, scopeType: 'empresa' },
    contextoValido, isLoading: false, filtroEmpresa: 'todas', empresasDoGrupo: [],
    filterInContext: (name, input) => base44.entities[name].filter(input),
  };
  const hook = new Function('useQuery', 'base44', 'useUser', 'useContextoVisual', `${emitted};return useFormasPagamento;`)(
    query => { queries.push(query); return { data: rows[query.queryKey[0]], isLoading: loading[query.queryKey[0]] || false }; }, base44, () => ({ user: actor ? { id: actor } : null }), () => scope);
  return { api: hook(filtros), queries, reads };
}
const payment = (extra = {}) => ({
  id: 'payment-a', descricao: 'Synthetic payment', tipo: 'Boleto', ativa: true,
  aceita_desconto: true, percentual_desconto_padrao: 5, aplicar_acrescimo: true,
  percentual_acrescimo_padrao: 2, taxa_por_parcela: 1.5, intervalo_parcelas_dias: 30,
  prazo_compensacao_dias: 2, permite_parcelamento: true, maximo_parcelas: 6,
  disponivel_pdv: true, disponivel_ecommerce: false, ...extra,
});

test('config retains literal identity, raw known values, extension fields and unchanged aliases without mutating source', () => {
  const forma = payment({ private_extension: { synthetic: true }, banco: 'source-collision', gateway: 'source-collision' });
  const bank = { id: 'bank-a', suporta_cobranca_boleto: true };
  const gateway = { id: 'gateway-a' };
  forma.usa_gateway = true; forma.gateway_pagamento_id = gateway.id;
  const frozen = structuredClone(forma);
  const fixture = { formas: [forma], bancos: [bank], gateways: [gateway] };
  const before = bind(baseline, fixture).api.obterConfiguracao(forma.id);
  const after = bind(source, fixture).api.obterConfiguracao(forma.id);
  assert.deepEqual(after, before);
  assert.equal(after.banco, bank); assert.equal(after.gateway, gateway);
  assert.equal(after.private_extension, forma.private_extension);
  assert.notEqual(after, forma); assert.deepEqual(forma, frozen);
  for (const field of fields) assert.equal(after[field], forma[field]);
});

test('legacy missing fields remain undefined with only the seven documented additive own keys', () => {
  const forma = { id: 'legacy-a', tipo: 'Dinheiro' };
  const fixture = { formas: [forma] };
  const before = bind(baseline, fixture).api.obterConfiguracao(forma.id);
  const after = bind(source, fixture).api.obterConfiguracao(forma.id);
  assert.deepEqual(Object.keys(after).filter(key => !Object.hasOwn(before, key)).sort(), [...fields].sort());
  for (const key of fields) { assert.ok(Object.hasOwn(after, key)); assert.equal(after[key], undefined); delete after[key]; }
  assert.deepEqual(after, before);
  assert.equal(bind(source, fixture).api.validarFormaPagamento(forma.id).valido, false);
});

test('record identity is strict; missing ID is not inferred by description, value or numeric coercion', () => {
  const api = bind(source, { formas: [payment({ id: 1 }), payment({ id: '1', ativa: false })] }).api;
  assert.equal(api.obterConfiguracao(1).ativa, true);
  assert.equal(api.obterConfiguracao('1').ativa, false);
  assert.equal(api.obterConfiguracao('Synthetic payment'), null);
  assert.equal(api.obterConfiguracao('missing'), null);
  assert.equal(api.calcularValorFinal(100, 'missing'), 100);
  assert.equal(api.calcularParcelas(100, 'missing', 4), null);
  assert.equal(api.validarFormaPagamento('missing').valido, false);
});

for (const [name, patch] of [
  ['standard', {}],
  ['inactive', { ativa: false }],
  ['discount disabled', { aceita_desconto: false }],
  ['surcharge disabled', { aplicar_acrescimo: false }],
  ['zero rates', { percentual_desconto_padrao: 0, percentual_acrescimo_padrao: 0, taxa_por_parcela: 0 }],
  ['legacy numeric strings', { percentual_desconto_padrao: '5', percentual_acrescimo_padrao: '2', taxa_por_parcela: '1.5', intervalo_parcelas_dias: '15', maximo_parcelas: '3' }],
  ['legacy negative values', { percentual_desconto_padrao: -5, taxa_por_parcela: -1 }],
  ['no installments', { permite_parcelamento: false }],
  ['zero fallback inputs', { maximo_parcelas: 0, intervalo_parcelas_dias: 0, prazo_compensacao_dias: 0 }],
]) test(`${name}: actual hook calculations and recommendations remain equivalent to stage49`, () => {
  const fixture = { formas: [payment(patch), payment({ id: 'payment-b', tipo: 'Dinheiro', aceita_desconto: false })] };
  const before = bind(baseline, fixture).api, after = bind(source, fixture).api;
  for (const amount of [0, 1, 100, 1234.56, -10]) {
    for (const count of [0, 1, 3, 12]) assert.deepEqual(after.calcularParcelas(amount, 'payment-a', count), before.calcularParcelas(amount, 'payment-a', count));
    assert.equal(after.calcularValorFinal(amount, 'payment-a'), before.calcularValorFinal(amount, 'payment-a'));
    for (const context of ['pdv', 'ecommerce', 'all']) assert.deepEqual(after.recomendarMelhorForma(amount, context), before.recomendarMelhorForma(amount, context));
    for (const capacity of [1, 100, 500]) assert.deepEqual(after.sugerirParcelamentoIdeal(amount, capacity), before.sugerirParcelamentoIdeal(amount, capacity));
  }
  assert.deepEqual(after.validarFormaPagamento('payment-a'), before.validarFormaPagamento('payment-a'));
});

test('configured source drives discount, surcharge and installments; no invented financial movement', () => {
  const api = bind(source, { formas: [payment()] }).api;
  assert.equal(api.calcularValorFinal(100, 'payment-a'), 97);
  const rows = api.calcularParcelas(100, 'payment-a', 2);
  assert.equal(rows.length, 2); assert.equal(rows[1].numero_parcelas, 2);
  assert.equal(rows[1].intervalo_dias, 30); assert.equal(rows[1].taxa_aplicada, 1.5);
  assert.equal(rows[1].valor_parcela, (97 / 2) * 1.015);
  assert.ok(rows.every(row => !Object.hasOwn(row, 'movementId') && !Object.hasOwn(row, 'titulo_id')));
});

test('bank/gateway selection and mandatory integration validation keep their current contract', () => {
  const formas = [payment({ integracao_obrigatoria: true, usa_gateway: true, gateway_pagamento_id: 'gateway-a' }), payment({ id: 'pix-a', tipo: 'PIX' })];
  const banks = [{ id: 'pix-bank', suporta_cobranca_pix: true }, { id: 'boleto-bank', suporta_cobranca_boleto: true }];
  const fixture = { formas, bancos: banks, gateways: [{ id: 'gateway-a' }] };
  const api = bind(source, fixture).api;
  assert.equal(api.obterConfiguracao('payment-a').banco.id, 'boleto-bank');
  assert.equal(api.obterConfiguracao('pix-a').banco.id, 'pix-bank');
  assert.equal(api.obterConfiguracao('payment-a').gateway.id, 'gateway-a');
  assert.equal(api.validarFormaPagamento('payment-a').valido, true);
  assert.equal(bind(source, { formas }).api.validarFormaPagamento('payment-a').valido, false);
  assert.equal(api.obterBancoPorTipo('Dinheiro'), null);
});

test('actual queries scope sources by user and company, and preserve sorting and loading', async () => {
  const fixture = { formas: [payment({ ordem_exibicao: 2 }), payment({ id: 'payment-b', ordem_exibicao: 1 })], filtros: { empresa_id: 'company-a' }, loading: { bancos: true } };
  const before = bind(baseline, fixture), after = bind(source, fixture);
  assert.equal(after.api.isLoading, true);
  assert.ok(after.queries.every(query => query.enabled && query.queryKey.includes('actor-a') && query.queryKey.includes('company-a')));
  assert.deepEqual(after.queries.map(query => query.staleTime), before.queries.map(query => query.staleTime));
  assert.deepEqual((await after.queries[0].queryFn()).map(row => row.id), ['payment-b', 'payment-a']);
  await after.queries[1].queryFn(); await after.queries[2].queryFn();
  assert.deepEqual(after.reads, [['FormaPagamento', { ativa: true, empresa_id: 'company-a' }], ['Banco', { ativo: true, empresa_id: 'company-a' }], ['GatewayPagamento', { ativo: true, empresa_id: 'company-a' }]]);
  const api = after.api;
  assert.equal(api.obterFormasPorContexto('pdv').length, 2); assert.equal(api.obterFormasPorContexto('ecommerce').length, 0);
  assert.equal(api.obterFormaPorDescricao('Synthetic payment').id, 'payment-a');
  assert.equal(api.obterFormaPorDescricao('Boleto').id, 'payment-a');
});

test('prototype-named JSON extension stays a copied data property, never prototype mutation', () => {
  const forma = JSON.parse('{"id":"json-a","__proto__":{"synthetic":true},"ativa":true}');
  const config = bind(source, { formas: [forma] }).api.obterConfiguracao('json-a');
  assert.equal(Object.getPrototypeOf(config), Object.prototype);
  assert.ok(Object.hasOwn(config, '__proto__'));
  assert.equal(config.synthetic, undefined); assert.equal(Object.prototype.synthetic, undefined);
});


test('an invalid or changed scope cannot read or present options from the previous company', () => {
  const fixture = { formas: [payment()], filtros: { empresa_id: 'company-a' } };
  const original = bind(source, fixture);
  const denied = bind(source, { ...fixture, empresa: 'company-b' });
  assert.ok(denied.queries.every(query => query.enabled === false));
  assert.deepEqual(denied.api.formasPagamento, []);
  assert.equal(denied.api.obterConfiguracao('payment-a'), null);
  const changed = bind(source, { ...fixture, actor: 'actor-b', empresa: 'company-b', filtros: {} });
  assert.ok(changed.queries.every((query, index) =>
    query.enabled && JSON.stringify(query.queryKey) !== JSON.stringify(original.queries[index].queryKey)));
  const absent = bind(source, { ...fixture, actor: null });
  assert.ok(absent.queries.every(query => query.enabled === false));
});
