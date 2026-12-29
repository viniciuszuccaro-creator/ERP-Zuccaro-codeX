import assert from 'node:assert/strict';
import ts from 'typescript';

function replace(source,current,previous,count=1){
  assert.equal(source.split(current).length-1,count,`Exact browser/form hunk: ${current}`);
  return source.replaceAll(current,previous);
}
function removeFunction(file,source,name){
  const tree=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JSX);
  const nodes=tree.statements.filter(node=>ts.isFunctionDeclaration(node)&&node.name?.text===name);
  assert.equal(nodes.length,1);const node=nodes[0];
  return source.slice(0,node.getStart(tree))+source.slice(node.end);
}
// Exact accessibility and copy edits reviewed against 79e5a061.
const reviewedPresentation = {
  'src/components/ui/progress.jsx': [
    ["/** @type {React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLDivElement> & {value?: number} & React.RefAttributes<HTMLDivElement>>} */\nconst Progress = React.forwardRef(({\n  className,\n  value,\n  \"aria-label\": ariaLabel,\n  \"aria-valuetext\": ariaValueText,\n  ...props\n}, ref) => {\n  const numeric = Number(value);\n  const safeValue = Number.isFinite(numeric) ? Math.min(100, Math.max(0, numeric)) : 0;\n  const rounded = Math.round(safeValue);\n  return (\n  <div\n    ref={ref}\n    role=\"progressbar\"\n    aria-label={ariaLabel ?? \"Progresso\"}\n    aria-valuemin={0}\n    aria-valuemax={100}\n    aria-valuenow={rounded}\n    aria-valuetext={ariaValueText ?? `${rounded}%`}\n    className={cn(", "/** @type {React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLDivElement> & {value?: number} & React.RefAttributes<HTMLDivElement>>} */\nconst Progress = React.forwardRef(({ className, value, ...props }, ref) => (\n  <div\n    ref={ref}\n    className={cn("],
    ["      className=\"h-full bg-gradient-to-r from-blue-600 to-purple-600 transition-all duration-300\"\n      style={{ width: `${safeValue}%` }}\n      aria-hidden\n    />\n  </div>\n  );\n})\nProgress.displayName = \"Progress\"", "      className=\"h-full bg-gradient-to-r from-blue-600 to-purple-600 transition-all duration-300\"\n      style={{ width: `${value || 0}%` }}\n    />\n  </div>\n))\nProgress.displayName = \"Progress\""],
  ],
  'src/components/ui/scroll-area.jsx': [
    ["/** @type {React.ForwardRefExoticComponent<React.ComponentPropsWithoutRef<typeof ScrollAreaPrimitive.ScrollAreaScrollbar> & React.RefAttributes<HTMLDivElement>>} */\nconst ScrollBar = React.forwardRef(({\n  className,\n  orientation = \"vertical\",\n  \"aria-label\": ariaLabel,\n  ...props\n}, ref) => (\n  <ScrollAreaPrimitive.ScrollAreaScrollbar", "/** @type {React.ForwardRefExoticComponent<React.ComponentPropsWithoutRef<typeof ScrollAreaPrimitive.ScrollAreaScrollbar> & React.RefAttributes<HTMLDivElement>>} */\nconst ScrollBar = React.forwardRef(({ className, orientation = \"vertical\", ...props }, ref) => (\n  <ScrollAreaPrimitive.ScrollAreaScrollbar"],
    ["    orientation={orientation}\n    aria-label={ariaLabel ?? (orientation === \"vertical\" ? \"Rolagem vertical\" : \"Rolagem horizontal\")}\n    className={cn(", "    orientation={orientation}\n    className={cn("],
  ],
  "src/components/compras/CotacaoForm.jsx": [
    [
      "      });\n      throw new Error(!contextoValido ? 'Selecione grupo e empresa antes de criar cotacao.' : 'Sem permissão para criar cotacao.');\n    }",
      "      });\n      throw new Error(!contextoValido ? 'Selecione grupo e empresa antes de criar cotacao.' : 'Sem permissao para criar cotacao.');\n    }",
    ],
    [
      "            <div>\n              <Label htmlFor=\"cotacao-no-cotacao\">Nº Cotação</Label>\n              <Input id=\"cotacao-no-cotacao\"\n                {...register('numero_cotacao')}",
      "            <div>\n              <Label>Nº Cotação</Label>\n              <Input\n                {...register('numero_cotacao')}",
    ],
    [
      "            <div>\n              <Label htmlFor=\"cotacao-data-limite-resposta\">Data Limite Resposta *</Label>\n              <Input id=\"cotacao-data-limite-resposta\"\n                type=\"date\"",
      "            <div>\n              <Label>Data Limite Resposta *</Label>\n              <Input\n                type=\"date\"",
    ],
    [
      "            <div className=\"col-span-2\">\n              <Label htmlFor=\"cotacao-descricao-da-cotacao\">Descrição da Cotação *</Label>\n              <Input id=\"cotacao-descricao-da-cotacao\"\n                {...register('descricao')}",
      "            <div className=\"col-span-2\">\n              <Label>Descrição da Cotação *</Label>\n              <Input\n                {...register('descricao')}",
    ],
    [
      "                          data-action=\"Compras.CotacaoForm.itemProduto\"\n                          data-context-required=\"group-and-company\" aria-label=\"Campo da cotação: Produto\">\n                          <SelectValue placeholder=\"Produto\" />",
      "                          data-action=\"Compras.CotacaoForm.itemProduto\"\n                          data-context-required=\"group-and-company\"\n                        >\n                          <SelectValue placeholder=\"Produto\" />",
    ],
    [
      "                  <Input\n                    type=\"number\" inputMode=\"numeric\"\n                    placeholder=\"Qtd\"",
      "                  <Input\n                    type=\"number\"\n                    placeholder=\"Qtd\"",
    ],
    [
      "                    data-context-required=\"group-and-company\"\n                    data-sensitive=\"true\" aria-label=\"Qtd\" />\n                  {errors.itens?.[idx]?.quantidade && <p className=\"text-red-600 text-xs mt-1\">{errors.itens[idx].quantidade.message}</p>}",
      "                    data-context-required=\"group-and-company\"\n                    data-sensitive=\"true\"\n                  />\n                  {errors.itens?.[idx]?.quantidade && <p className=\"text-red-600 text-xs mt-1\">{errors.itens[idx].quantidade.message}</p>}",
    ],
    [
      "                          data-action=\"Compras.CotacaoForm.itemUnidade\"\n                          data-context-required=\"group-and-company\" aria-label=\"Campo da cotação (2)\">\n                          <SelectValue />",
      "                          data-action=\"Compras.CotacaoForm.itemUnidade\"\n                          data-context-required=\"group-and-company\"\n                        >\n                          <SelectValue />",
    ],
    [
      "                    data-action=\"Compras.CotacaoForm.itemObservacoes\"\n                    data-context-required=\"group-and-company\" aria-label=\"Obs\" />\n                </div>",
      "                    data-action=\"Compras.CotacaoForm.itemObservacoes\"\n                    data-context-required=\"group-and-company\"\n                  />\n                </div>",
    ],
    [
      "                      data-context-required=\"group-and-company\"\n                     aria-label=\"Excluir\">\n                      <Trash2 className=\"w-4 h-4 text-red-600\"  aria-hidden />\n                    </Button>",
      "                      data-context-required=\"group-and-company\"\n                    >\n                      <Trash2 className=\"w-4 h-4 text-red-600\" />\n                    </Button>",
    ],
    [
      "                    data-context-required=\"group-and-company\"\n                    aria-label={fornecedor.nome} />\n                  <div className=\"flex-1\">",
      "                    data-context-required=\"group-and-company\"\n                  />\n                  <div className=\"flex-1\">",
    ],
    [
      "          <div>\n            <Label htmlFor=\"cotacao-observacoes-gerais\">Observações Gerais</Label>\n            <Textarea id=\"cotacao-observacoes-gerais\"\n              {...register('observacoes_gerais')}\n              rows={3}\n              placeholder=\"Condições especiais, prazos…\"\n              data-permission=\"Compras.Cotacao.criar\"",
      "          <div>\n            <Label>Observações Gerais</Label>\n            <Textarea\n              {...register('observacoes_gerais')}\n              rows={3}\n              placeholder=\"Condições especiais, prazos...\"\n              data-permission=\"Compras.Cotacao.criar\"",
    ],
  ],
  "src/components/compras/OrdemCompraForm.jsx": [
    [
      "            <div>\n              <Label htmlFor=\"ordemcompra-numero-oc\">Número OC</Label>\n              <Input id=\"ordemcompra-numero-oc\"\n                {...register('numero_oc')}",
      "            <div>\n              <Label>Número OC</Label>\n              <Input\n                {...register('numero_oc')}",
    ],
    [
      "                      data-action=\"Compras.OrdemCompra.fornecedor\"\n                      data-context-required=\"group-or-company\" aria-label=\"Seleção — Ordem Compra Form: Selecione…\">\n                      <SelectValue placeholder=\"Selecione…\" />\n                    </SelectTrigger>",
      "                      data-action=\"Compras.OrdemCompra.fornecedor\"\n                      data-context-required=\"group-or-company\"\n                    >\n                      <SelectValue placeholder=\"Selecione...\" />\n                    </SelectTrigger>",
    ],
    [
      "            <div>\n              <Label htmlFor=\"ordemcompra-data-solicitacao\">Data Solicitação *</Label>\n              <Input id=\"ordemcompra-data-solicitacao\"\n                type=\"date\"",
      "            <div>\n              <Label>Data Solicitação *</Label>\n              <Input\n                type=\"date\"",
    ],
    [
      "            <div>\n              <Label htmlFor=\"ordemcompra-entrega-prevista\">Entrega Prevista</Label>\n              <Input id=\"ordemcompra-entrega-prevista\"\n                type=\"date\"",
      "            <div>\n              <Label>Entrega Prevista</Label>\n              <Input\n                type=\"date\"",
    ],
    [
      "            <div>\n              <Label htmlFor=\"ordemcompra-prazo-entrega-dias\">Prazo Entrega (dias)</Label>\n              <Input id=\"ordemcompra-prazo-entrega-dias\"\n                type=\"number\" inputMode=\"numeric\"\n                {...register('prazo_entrega_acordado', { valueAsNumber: true })}",
      "            <div>\n              <Label>Prazo Entrega (dias)</Label>\n              <Input\n                type=\"number\"\n                {...register('prazo_entrega_acordado', { valueAsNumber: true })}",
    ],
    [
      "                      data-action=\"Compras.OrdemCompra.condicaoPagamento\"\n                      data-context-required=\"group-or-company\">\n                      <SelectValue />",
      "                      data-action=\"Compras.OrdemCompra.condicaoPagamento\"\n                      data-context-required=\"group-or-company\"\n                    >\n                      <SelectValue />",
    ],
    [
      "            <div className=\"col-span-2\">\n              <Label htmlFor=\"ordemcompra-observacoes\">Observações</Label>\n              <Textarea id=\"ordemcompra-observacoes\"\n                {...register('observacoes')}",
      "            <div className=\"col-span-2\">\n              <Label>Observações</Label>\n              <Textarea\n                {...register('observacoes')}",
    ],
    [
      "            <div>\n              <Label htmlFor=\"ordemcompra-produto\" className=\"text-xs\">Produto</Label>\n              <Select value={novoItem.produto_id} onValueChange={handleProdutoChange}>",
      "            <div>\n              <Label className=\"text-xs\">Produto</Label>\n              <Select value={novoItem.produto_id} onValueChange={handleProdutoChange}>",
    ],
    [
      "                  data-context-required=\"group-or-company\"\n                 id=\"ordemcompra-produto\">\n                  <SelectValue placeholder=\"Selecione…\" />\n                </SelectTrigger>",
      "                  data-context-required=\"group-or-company\"\n                >\n                  <SelectValue placeholder=\"Selecione...\" />\n                </SelectTrigger>",
    ],
    [
      "            <div>\n              <Label htmlFor=\"ordemcompra-qtd\" className=\"text-xs\">Qtd</Label>\n              <Input id=\"ordemcompra-qtd\"\n                type=\"number\" inputMode=\"decimal\"\n                step=\"0.01\"",
      "            <div>\n              <Label className=\"text-xs\">Qtd</Label>\n              <Input\n                type=\"number\"\n                step=\"0.01\"",
    ],
    [
      "            <div>\n              <Label htmlFor=\"ordemcompra-unidade\" className=\"text-xs\">Unidade</Label>\n              <Input id=\"ordemcompra-unidade\"\n                value={novoItem.unidade}",
      "            <div>\n              <Label className=\"text-xs\">Unidade</Label>\n              <Input\n                value={novoItem.unidade}",
    ],
    [
      "            <div>\n              <Label htmlFor=\"ordemcompra-valor-unit\" className=\"text-xs\">Valor Unit.</Label>\n              <Input id=\"ordemcompra-valor-unit\"\n                type=\"number\" inputMode=\"decimal\"\n                step=\"0.01\"",
      "            <div>\n              <Label className=\"text-xs\">Valor Unit.</Label>\n              <Input\n                type=\"number\"\n                step=\"0.01\"",
    ],
    [
      "\n          <Table aria-label=\"Tabela Ordem Compra\">\n            <TableHeader>",
      "\n          <Table>\n            <TableHeader>",
    ],
    [
      "                      data-sensitive=\"true\"\n                     aria-label=\"Excluir\">\n                      <Trash2 className=\"w-4 h-4\"  aria-hidden />\n                    </Button>",
      "                      data-sensitive=\"true\"\n                    >\n                      <Trash2 className=\"w-4 h-4\" />\n                    </Button>",
    ],
  ],
  "src/components/compras/SolicitacaoCompraForm.jsx": [
    [
      "      toast({\n        title: \"Solicitação bloqueada\",\n        description: !contextoValido ? \"Selecione grupo e empresa antes de criar.\" : \"Sem permissão para criar solicitacao de compra.\",\n        variant: \"destructive\"",
      "      toast({\n        title: \"Solicitacao bloqueada\",\n        description: !contextoValido ? \"Selecione grupo e empresa antes de criar.\" : \"Sem permissao para criar solicitacao de compra.\",\n        variant: \"destructive\"",
    ],
    [
      "            <div>\n              <Label htmlFor=\"solicitacaocompra-no-solicitacao\">Nº Solicitação</Label>\n              <Input id=\"solicitacaocompra-no-solicitacao\"\n                {...register('numero_solicitacao')}",
      "            <div>\n              <Label>Nº Solicitação</Label>\n              <Input\n                {...register('numero_solicitacao')}",
    ],
    [
      "            <div>\n              <Label htmlFor=\"solicitacaocompra-data\">Data *</Label>\n              <Input id=\"solicitacaocompra-data\"\n                type=\"date\"",
      "            <div>\n              <Label>Data *</Label>\n              <Input\n                type=\"date\"",
    ],
    [
      "                      data-action=\"Compras.SolicitacaoCompra.produto\"\n                      data-context-required=\"group-and-company\" aria-label=\"Campo da solicitação de compra: Selecione…\">\n                      <SelectValue placeholder=\"Selecione…\" />\n                    </SelectTrigger>",
      "                      data-action=\"Compras.SolicitacaoCompra.produto\"\n                      data-context-required=\"group-and-company\"\n                    >\n                      <SelectValue placeholder=\"Selecione...\" />\n                    </SelectTrigger>",
    ],
    [
      "                <Input\n                  type=\"number\" inputMode=\"decimal\"\n                  step=\"0.01\"",
      "                <Input\n                  type=\"number\"\n                  step=\"0.01\"",
    ],
    [
      "            <div className=\"col-span-2\">\n              <Label htmlFor=\"solicitacaocompra-data-necessidade\">Data Necessidade</Label>\n              <Input id=\"solicitacaocompra-data-necessidade\"\n                type=\"date\"",
      "            <div className=\"col-span-2\">\n              <Label>Data Necessidade</Label>\n              <Input\n                type=\"date\"",
    ],
    [
      "            <div className=\"col-span-2\">\n              <Label htmlFor=\"solicitacaocompra-justificativa\">Justificativa *</Label>\n              <Textarea id=\"solicitacaocompra-justificativa\"\n                {...register('justificativa')}\n                placeholder=\"Explique o motivo da compra…\"\n                rows={3}",
      "            <div className=\"col-span-2\">\n              <Label>Justificativa *</Label>\n              <Textarea\n                {...register('justificativa')}\n                placeholder=\"Explique o motivo da compra...\"\n                rows={3}",
    ],
    [
      "            <div className=\"col-span-2\">\n              <Label htmlFor=\"solicitacaocompra-observacoes\">Observações</Label>\n              <Textarea id=\"solicitacaocompra-observacoes\"\n                {...register('observacoes')}",
      "            <div className=\"col-span-2\">\n              <Label>Observações</Label>\n              <Textarea\n                {...register('observacoes')}",
    ],
  ],
  "src/components/sistema/ConfigGlobal.jsx": [
    [
      "    if (!canEditConfigByPermission(hasPermission, chave, categoria)) {\n      toast.error('Sem permissão para editar esta configuração.');\n      return;",
      "    if (!canEditConfigByPermission(hasPermission, chave, categoria)) {\n      toast.error('Sem permissao para editar esta configuracao.');\n      return;",
    ],
    [
      "        <div className=\"overflow-x-auto\">\n          <TabsList className=\"inline-flex flex-nowrap min-w-max bg-white border shadow-sm\" aria-label=\"Abas de configuração global\">\n            <TabsTrigger value=\"fiscal\"><FileText className=\"w-4 h-4 mr-1.5\" />Fiscal</TabsTrigger>",
      "        <div className=\"overflow-x-auto\">\n          <TabsList className=\"inline-flex flex-nowrap min-w-max bg-white border shadow-sm\">\n            <TabsTrigger value=\"fiscal\"><FileText className=\"w-4 h-4 mr-1.5\" />Fiscal</TabsTrigger>",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"configglobal-cfop-padrao-dentro-do-estado\">CFOP Padrão — Dentro do Estado</Label>\n                  <Input id=\"configglobal-cfop-padrao-dentro-do-estado\" key={`cfop-int-${eId}-${gId}`} defaultValue={getConfig('fiscal_cfop_interno')?.valor || '5102'}\n                    placeholder=\"5102\" disabled={!gravacaoDisponivel || !hasValidScope || !!savingField.fiscal_cfop_interno} data-permission={getFieldPermission('fiscal_cfop_interno', 'Fiscal')} data-action=\"ConfigGlobal.Fiscal.cfopInterno\" onBlur={(e) => handleFieldBlur('fiscal_cfop_interno', 'Fiscal', { valor: e.target.value }, getConfig('fiscal_cfop_interno') || { valor: '5102' })} />",
      "                <div>\n                  <Label>CFOP Padrão — Dentro do Estado</Label>\n                  <Input key={`cfop-int-${eId}-${gId}`} defaultValue={getConfig('fiscal_cfop_interno')?.valor || '5102'}\n                    placeholder=\"5102\" disabled={!hasValidScope || !!savingField.fiscal_cfop_interno} data-permission={getFieldPermission('fiscal_cfop_interno', 'Fiscal')} data-action=\"ConfigGlobal.Fiscal.cfopInterno\" onBlur={(e) => handleFieldBlur('fiscal_cfop_interno', 'Fiscal', { valor: e.target.value }, getConfig('fiscal_cfop_interno') || { valor: '5102' })} />",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"configglobal-cfop-padrao-fora-do-estado\">CFOP Padrão — Fora do Estado</Label>\n                  <Input id=\"configglobal-cfop-padrao-fora-do-estado\" key={`cfop-ext-${eId}-${gId}`} defaultValue={getConfig('fiscal_cfop_externo')?.valor || '6102'}\n                    placeholder=\"6102\" disabled={!gravacaoDisponivel || !hasValidScope || !!savingField.fiscal_cfop_externo} data-permission={getFieldPermission('fiscal_cfop_externo', 'Fiscal')} data-action=\"ConfigGlobal.Fiscal.cfopExterno\" onBlur={(e) => handleFieldBlur('fiscal_cfop_externo', 'Fiscal', { valor: e.target.value }, getConfig('fiscal_cfop_externo') || { valor: '6102' })} />",
      "                <div>\n                  <Label>CFOP Padrão — Fora do Estado</Label>\n                  <Input key={`cfop-ext-${eId}-${gId}`} defaultValue={getConfig('fiscal_cfop_externo')?.valor || '6102'}\n                    placeholder=\"6102\" disabled={!hasValidScope || !!savingField.fiscal_cfop_externo} data-permission={getFieldPermission('fiscal_cfop_externo', 'Fiscal')} data-action=\"ConfigGlobal.Fiscal.cfopExterno\" onBlur={(e) => handleFieldBlur('fiscal_cfop_externo', 'Fiscal', { valor: e.target.value }, getConfig('fiscal_cfop_externo') || { valor: '6102' })} />",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"configglobal-aliquota-icms\">Alíquota ICMS (%)</Label>\n                  <Input id=\"configglobal-aliquota-icms\" type=\"number\" inputMode=\"decimal\" key={`icms-${eId}-${gId}`} defaultValue={getConfig('fiscal_aliq_icms')?.numero ?? 18}\n                    disabled={!gravacaoDisponivel || !hasValidScope || !!savingField.fiscal_aliq_icms} data-permission={getFieldPermission('fiscal_aliq_icms', 'Fiscal')} data-action=\"ConfigGlobal.Fiscal.icms\" onBlur={(e) => handleFieldBlur('fiscal_aliq_icms', 'Fiscal', { numero: e.target.value === '' ? 18 : Number(e.target.value) }, getConfig('fiscal_aliq_icms') || { numero: 18 })} />",
      "                <div>\n                  <Label>Alíquota ICMS (%)</Label>\n                  <Input type=\"number\" key={`icms-${eId}-${gId}`} defaultValue={getConfig('fiscal_aliq_icms')?.numero || 18}\n                    disabled={!hasValidScope || !!savingField.fiscal_aliq_icms} data-permission={getFieldPermission('fiscal_aliq_icms', 'Fiscal')} data-action=\"ConfigGlobal.Fiscal.icms\" onBlur={(e) => handleFieldBlur('fiscal_aliq_icms', 'Fiscal', { numero: e.target.value === '' ? 18 : Number(e.target.value) }, getConfig('fiscal_aliq_icms') || { numero: 18 })} />",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"configglobal-aliquota-pis\">Alíquota PIS (%)</Label>\n                  <Input id=\"configglobal-aliquota-pis\" type=\"number\" inputMode=\"decimal\" key={`pis-${eId}-${gId}`} defaultValue={getConfig('fiscal_aliq_pis')?.numero ?? 1.65}\n                    disabled={!gravacaoDisponivel || !hasValidScope || !!savingField.fiscal_aliq_pis} data-permission={getFieldPermission('fiscal_aliq_pis', 'Fiscal')} data-action=\"ConfigGlobal.Fiscal.pis\" onBlur={(e) => handleFieldBlur('fiscal_aliq_pis', 'Fiscal', { numero: e.target.value === '' ? 1.65 : Number(e.target.value) }, getConfig('fiscal_aliq_pis') || { numero: 1.65 })} />",
      "                <div>\n                  <Label>Alíquota PIS (%)</Label>\n                  <Input type=\"number\" key={`pis-${eId}-${gId}`} defaultValue={getConfig('fiscal_aliq_pis')?.numero || 1.65}\n                    disabled={!hasValidScope || !!savingField.fiscal_aliq_pis} data-permission={getFieldPermission('fiscal_aliq_pis', 'Fiscal')} data-action=\"ConfigGlobal.Fiscal.pis\" onBlur={(e) => handleFieldBlur('fiscal_aliq_pis', 'Fiscal', { numero: e.target.value === '' ? 1.65 : Number(e.target.value) }, getConfig('fiscal_aliq_pis') || { numero: 1.65 })} />",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"configglobal-aliquota-cofins\">Alíquota COFINS (%)</Label>\n                  <Input id=\"configglobal-aliquota-cofins\" type=\"number\" inputMode=\"decimal\" key={`cofins-${eId}-${gId}`} defaultValue={getConfig('fiscal_aliq_cofins')?.numero ?? 7.6}\n                    disabled={!gravacaoDisponivel || !hasValidScope || !!savingField.fiscal_aliq_cofins} data-permission={getFieldPermission('fiscal_aliq_cofins', 'Fiscal')} data-action=\"ConfigGlobal.Fiscal.cofins\" onBlur={(e) => handleFieldBlur('fiscal_aliq_cofins', 'Fiscal', { numero: e.target.value === '' ? 7.6 : Number(e.target.value) }, getConfig('fiscal_aliq_cofins') || { numero: 7.6 })} />",
      "                <div>\n                  <Label>Alíquota COFINS (%)</Label>\n                  <Input type=\"number\" key={`cofins-${eId}-${gId}`} defaultValue={getConfig('fiscal_aliq_cofins')?.numero || 7.6}\n                    disabled={!hasValidScope || !!savingField.fiscal_aliq_cofins} data-permission={getFieldPermission('fiscal_aliq_cofins', 'Fiscal')} data-action=\"ConfigGlobal.Fiscal.cofins\" onBlur={(e) => handleFieldBlur('fiscal_aliq_cofins', 'Fiscal', { numero: e.target.value === '' ? 7.6 : Number(e.target.value) }, getConfig('fiscal_aliq_cofins') || { numero: 7.6 })} />",
    ],
    [
      "              <div>\n                <Label htmlFor=\"configglobal-observacoes-padrao-nf-e\">Observações Padrão NF-e</Label>\n                <Textarea id=\"configglobal-observacoes-padrao-nf-e\" key={`obs-nfe-${eId}`} placeholder=\"Observações que aparecerão em todas as notas…\" rows={2}\n                  defaultValue={getConfig('fiscal_obs_nfe')?.valor || ''}",
      "              <div>\n                <Label>Observações Padrão NF-e</Label>\n                <Textarea key={`obs-nfe-${eId}`} placeholder=\"Observações que aparecerão em todas as notas...\" rows={2}\n                  defaultValue={getConfig('fiscal_obs_nfe')?.valor || ''}",
    ],
  ],
};

export function browserFormBoundaryRemainder(file,source){
  for(const [current,previous] of reviewedPresentation[file] || []){
    source=replace(source,current,previous);
  }
  if(file==='src/components/lib/networkGuard.jsx'){
    source=replace(source,"  if (Reflect.get(window, '__networkGuardInitialized')) return;\n  if (!Reflect.set(window, '__networkGuardInitialized', true)) throw new TypeError('Network guard initialization blocked.');","  if (window.__networkGuardInitialized) return;\n  window.__networkGuardInitialized = true;");
    source=replace(source,"const urlStr = typeof input === 'string' ? input : (input instanceof URL ? input.href : input.url);","const urlStr = typeof input === 'string' ? input : (input && input.url ? input.url : '');");
    source=replace(source,"(input instanceof Request ? input.headers : undefined)","(typeof input !== 'string' && input && input.headers)");
  }
  if(file==='src/lib/app-params.js'){
    source=replace(source,'const storage = isNode ? null : window.localStorage;','const windowObj = isNode ? { localStorage: new Map() } : window;\nconst storage = windowObj.localStorage;');
    source=replace(source,'import.meta.env?.VITE_BASE44_APP_ID','import.meta.env.VITE_BASE44_APP_ID');
    source=replace(source,'import.meta.env?.VITE_BASE44_BACKEND_URL','import.meta.env.VITE_BASE44_BACKEND_URL');
    source=replace(source,'defaultValue: isNode ? undefined : window.location.href','defaultValue: window.location.href');
  }
  if(file==='src/components/common/FormErrorSummary.jsx'){
    source=removeFunction(file,source,'formErrorMessage');
    source=replace(source,'{formErrorMessage(m)}',"{typeof m === 'string' ? m : (m?.message || 'Campo inválido')}");
  }
  if(file==='src/components/common/FormWrapper.jsx'){
    source=removeFunction(file,source,'normalizeFormValidationModes');
    source=replace(source,'  const validationModes = normalizeFormValidationModes(mode, reValidateMode);','');
    source=replace(source,'    mode: validationModes.mode,','    mode,');
    source=replace(source,'    reValidateMode: validationModes.reValidateMode,','    reValidateMode,');
  }
  const fields={
    'src/components/compras/CotacaoForm.jsx':['data_limite_resposta','descricao'],
    'src/components/compras/OrdemCompraForm.jsx':['fornecedor_id','data_solicitacao','itens'],
    'src/components/compras/SolicitacaoCompraForm.jsx':['data_solicitacao','produto_id','quantidade_solicitada','justificativa'],
  };
  if(fields[file]){
    source=file.endsWith('SolicitacaoCompraForm.jsx')
      ?replace(source,'import { formErrorMessage } from "@/components/common/FormErrorSummary";','')
      :replace(source,'import FormErrorSummary, { formErrorMessage } from "@/components/common/FormErrorSummary";','import FormErrorSummary from "@/components/common/FormErrorSummary";');
    for(const field of fields[file])source=replace(source,`formErrorMessage(errors.${field}.message)`,`errors.${field}.message`);
  }
  if(file==='src/components/sistema/ConfigGlobal.jsx')source=replace(source,'const [savingField, setSavingField] = useState(/** @returns {Record<string, boolean>} */ () => ({}));','const [savingField, setSavingField] = useState({});');
  if(file==='src/components/lib/WindowManager.jsx'){
    source=replace(source,"const WindowContext = createContext(undefined);","const WindowContext = createContext();");
    source=replace(source,"  // Maximizar/Restaurar janela","  // Restaurar janela minimizada\n  const restoreWindow = useCallback((windowId) => {\n    setWindows(prev => prev.map(w => \n      w.id === windowId ? { ...w, isMinimized: false } : w\n    ));\n    setActiveWindowId(windowId);\n  }, []);\n\n  // Maximizar/Restaurar janela");
    source=replace(source,"      const width = Math.min(requestedW, viewportW, Math.max(480, viewportW - 24));\n      const height = Math.min(requestedH, viewportH, Math.max(320, viewportH - 24));","      const width = Math.min(requestedW, Math.max(480, viewportW - 24));\n      const height = Math.min(requestedH, Math.max(320, viewportH - 24));");
    source=replace(source,"    restoreWindow: bringToFront,","    restoreWindow,");
  }
  if(file==='src/lib/AuthContext.jsx')source=replace(source,'const AuthContext = createContext(undefined);','const AuthContext = createContext();');
  return source;
}
