import assert from 'node:assert/strict';
import ts from 'typescript';
import {partialInputRemainder} from './partialInputRemainder.js';
import {cadastroCodigoRegistroRemainder} from './cadastroCodigoRegistroRemainder.js';

const entries = {
  'src/components/comercial/CorteDobraIATab.jsx': ['validarPosicoesCorteDobraIA'],
  'src/components/site/OrcamentoAutomaticoIA.jsx': ['validarOrcamentoProjetoIA'],
  'src/components/cadastros/TabelaPrecoFormCompleto.jsx': ['validarPrecificacaoTabelaIA', 'amostra'],
  'src/components/cadastros/ConversaoProducaoMassa.jsx': ['validarSelecaoProducaoIA', 'Math.min(produtosConversiveis.length, 20)'],
  'src/components/chatbot/SugestoesIA.jsx': ['validarSugestoesAtendimentoIA'],
  'src/components/cadastros/ProdutoFormV22_Completo.jsx': ['validarClassificacaoProdutoIA'],
  'src/components/crm/FunilComercialInteligente.jsx': ['validarPrioridadesOportunidadesIA', 'oportunidades'],
  'src/components/producao/FormularioOrdemProducao.jsx': ['validarPlanoProducaoIA'],
  'src/components/compras/SolicitacoesCompraTab.jsx': ['validarSugestoesCompraIA', 'produtosBaixos'],
  'src/components/estoque/ImportadorProdutosPlanilha.jsx': ['validarSugestoesNcmIA', 'itens'],
  'src/components/expedicao/RoteirizacaoInteligente.jsx': ['validarRoteirizacaoEntregaIA', 'entregasSelecionadas'],
  'src/components/expedicao/SeparacaoConferenciaIA.jsx': ['validarRotaPickingIA', 'itens.map(i => ({ produto: sanitizeText(i.produto_descricao || i.descricao), localizacao: sanitizeText(i.localizacao || "Nao definida") }))'],
};

export function iaResponseValidationRemainder(file, source) {
  if (file === 'src/components/cadastros/VisualizadorProdutos.jsx') {
    const hunks = [
      [
        `import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import VisualizadorUniversalEntidadeV24 from './VisualizadorUniversalEntidadeV24';
import ProdutoFormV22_Completo from './ProdutoFormV22_Completo';
import { Building2, Info, Layers, Loader2, Package } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/components/ui/use-toast';
import usePermissions from '@/components/lib/usePermissions';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import * as base44Client from '@/api/base44Client';
import * as erpHttpSession from '@/api/erpHttpSession';

const PRODUTO_CATALOGO_COLUMNS = [
  { field: 'codigo', label: 'Código', sortable: false },
  { field: 'descricao', label: 'Descrição', sortable: false },
  { field: 'unidade_medida', label: 'Unidade', sortable: false },
  { field: 'tipo_item', label: 'Tipo', sortable: false },
  { field: 'grupo_legado', label: 'Classificação', sortable: false },
  { field: 'grupo_produto_nome', label: 'Grupo', sortable: false },
  { field: 'setor_atividade_nome', label: 'Setor', sortable: false },
  { field: 'marca_nome', label: 'Marca', sortable: false },
  { field: 'status', label: 'Status', sortable: false },
  { field: 'estoque_atual', label: 'Estoque', sortable: false },
  { field: 'preco_venda', label: 'Preço Venda', sortable: false },
];

export default function VisualizadorProdutos(props) {
  const queryClient = useQueryClient();
  const {
    empresaAtual,
    grupoAtual,
    contexto,
    isLoading: loadingContexto = false,
    filterInContext,
    updateInContext,
    createInContext,
  } = useContextoVisual();
  const { canEdit } = usePermissions();
  const [selectedProdutos, setSelectedProdutos] = useState(new Set());
  const [isSetorModalOpen, setIsSetorModalOpen] = useState(false);
  const [targetSetorId, setTargetSetorId] = useState(null);
  const [, setHttpContextEpoch] = useState(0);
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const eventName = erpHttpSession.HTTP_CONTEXT_CHANGED || 'erp-http-context-changed';
    const onContextChanged = () => setHttpContextEpoch((prev) => prev + 1);
    window.addEventListener(eventName, onContextChanged);
    return () => window.removeEventListener(eventName, onContextChanged);
  }, []);
  const contextoValido = Boolean(empresaAtual?.id || grupoAtual?.id);
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = empresaAtual?.id || null;
  const activeHttpSession = base44Client.isHttpBackendMode ? erpHttpSession.readErpHttpSession?.() : null;
  const httpSessionSwitching = Boolean(
    base44Client.isHttpBackendMode
    && activeHttpSession?.token
    && (
      (activeHttpSession.groupId || null) !== (groupId || null)
      || (activeHttpSession.empresaId || null) !== (empresaId || null)
    )
  );
  const contextoCarregando = Boolean(loadingContexto || httpSessionSwitching);
  const escopoLabel = contextoCarregando
    ? 'Carregando contexto…'
    : contexto === 'grupo' || (!empresaId && grupoAtual?.id)
      ? \`Grupo: \${grupoAtual?.nome_do_grupo || grupoAtual?.nome || grupoAtual?.nome_grupo || 'Consolidado'}\`
      : empresaAtual
        ? \`Empresa: \${empresaAtual?.nome_fantasia || empresaAtual?.razao_social || empresaAtual?.id}\`
        : 'Sem contexto selecionado';`,
        `import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import VisualizadorUniversalEntidadeV24 from './VisualizadorUniversalEntidadeV24';
import ProdutoFormV22_Completo from './ProdutoFormV22_Completo';
import { Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/components/ui/use-toast';
import usePermissions from '@/components/lib/usePermissions';
import { useContextoVisual } from '@/components/lib/useContextoVisual';

export default function VisualizadorProdutos(props) {
  const queryClient = useQueryClient();
  const { empresaAtual, grupoAtual, filterInContext, updateInContext, createInContext } = useContextoVisual();
  const { canEdit } = usePermissions();
  const [selectedProdutos, setSelectedProdutos] = useState(new Set());
  const [isSetorModalOpen, setIsSetorModalOpen] = useState(false);
  const [targetSetorId, setTargetSetorId] = useState(null);
  const contextoValido = Boolean(empresaAtual?.id || grupoAtual?.id);
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = empresaAtual?.id || null;`,
      ],
      [
        `  const {
    data: setores = [],
    isLoading: isLoadingSetores,
    isFetching: isFetchingSetores,
    isError: isErrorSetores,
  } = useQuery({
    queryKey: ['setores-atividade', empresaAtual?.id || null, grupoAtual?.id || null],
    queryFn: () => filterInContext('SetorAtividade', {}, 'nome', 200),
    enabled: contextoValido && isSetorModalOpen,
  });
  const setoresLoading = isLoadingSetores || (isFetchingSetores && setores.length === 0);
  const setorSelecionado = setores.find(s => s.id === targetSetorId) || null;`,
        `  const { data: setores = [] } = useQuery({
    queryKey: ['setores-atividade', empresaAtual?.id || null, grupoAtual?.id || null],
    queryFn: () => filterInContext('SetorAtividade', {}, 'nome', 200),
    enabled: contextoValido,
  });`,
      ],
      [
        `  const handleUpdateSetor = () => {
    if (!targetSetorId) {
      toast({ title: 'Atenção', description: 'Por favor, selecione um setor de destino.', variant: 'destructive' });
      return;
    }
    if (!setorSelecionado) {
      toast({
        title: 'Setores indisponíveis',
        description: setoresLoading
          ? 'Aguarde o carregamento da lista de setores antes de atualizar.'
          : 'O setor selecionado não está disponível neste contexto.',
        variant: 'destructive',
      });
      return;
    }
    updateSetorMutation.mutate({ setorId: setorSelecionado.id, setorNome: setorSelecionado.nome });
  };`,
        `  const handleUpdateSetor = () => {
    if (!targetSetorId) {
      toast({ title: 'Atenção', description: 'Por favor, selecione um setor de destino.', variant: 'destructive' });
      return;
    }
    const setorSelecionado = setores.find(s => s.id === targetSetorId);
    if (setorSelecionado) {
      updateSetorMutation.mutate({ setorId: setorSelecionado.id, setorNome: setorSelecionado.nome });
    }
  };`,
      ],
      [
        `    camposPrincipais: ['codigo', 'descricao', 'unidade_medida', 'tipo_item', 'grupo_legado', 'grupo_produto_nome', 'setor_atividade_nome', 'marca_nome', 'status', 'estoque_atual', 'preco_venda'],
    columns: PRODUTO_CATALOGO_COLUMNS,`,
        `    camposPrincipais: ['descricao', 'codigo', 'tipo_item', 'setor_atividade_nome', 'grupo_produto_nome', 'marca_nome', 'status', 'estoque_atual', 'preco_venda'],`,
      ],
      [
        `      <div
        className="px-3 sm:px-4 pt-2.5 pb-1.5 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-2 text-xs shrink-0"
        data-block="produtos-catalogo-banner"
        data-produto-contexto-estado={contextoCarregando ? 'carregando' : contextoValido ? 'ativo' : 'sem-contexto'}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant="outline"
            data-produto-escopo={escopoLabel}
            className={
              contextoCarregando
                ? 'bg-sky-50 border-sky-300 text-sky-900'
                : contextoValido
                  ? 'bg-slate-50 border-slate-300 text-slate-800'
                  : 'bg-amber-50 border-amber-300 text-amber-900'
            }
          >
            {contextoCarregando ? (
              <Loader2 className="w-3 h-3 mr-1 animate-spin" aria-hidden />
            ) : contexto === 'grupo' || (!empresaId && grupoAtual?.id) ? (
              <Layers className="w-3 h-3 mr-1 text-indigo-600" aria-hidden />
            ) : (
              <Building2 className="w-3 h-3 mr-1 text-sky-600" aria-hidden />
            )}
            {escopoLabel}
          </Badge>
          {contextoCarregando && (
            <span
              role="status"
              data-produto-contexto-loading="true"
              className="text-sky-800 font-medium"
            >
              Carregando contexto da empresa… descartando respostas anteriores.
            </span>
          )}
        </div>
        <span
          className="inline-flex items-center gap-1 text-[11px] text-slate-600"
          data-produto-indisponibilidade="operacional"
        >
          <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden />
          <span>
            Catálogo oficial exibe Código, Descrição, Unidade, Tipo, Classificação e Status; campos sem evidência (Estoque, Preço Venda, Setor ou Marca) exibem “—” (indisponível — não é zero).
          </span>
        </span>
      </div>
      <div className="flex-1 min-h-0 p-2 sm:p-4 flex flex-col overflow-hidden">`,
        '      <div className="p-4 border-b bg-white flex items-center gap-4 shrink-0">\n      </div>\n      <div className="flex-1 min-h-0 p-4 flex flex-col overflow-hidden">',
      ],
      [
        `            <Select
              onValueChange={setTargetSetorId}
              value={targetSetorId}
              disabled={setoresLoading || isErrorSetores}
            >
              <SelectTrigger data-setor-loading={setoresLoading ? 'true' : 'false'}>
                <SelectValue
                  placeholder={
                    setoresLoading
                      ? 'Carregando setores...'
                      : isErrorSetores
                        ? 'Erro ao carregar setores'
                        : setores.length === 0
                          ? 'Nenhum setor disponível'
                          : 'Selecione o novo setor...'
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {setores.map(setor => (
                  <SelectItem key={setor.id} value={setor.id}>
                    {setor.codigo ? \`\${setor.codigo} — \` : ''}{setor.nome || setor.descricao || setor.id}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {setoresLoading && (
              <p className="mt-2 text-xs text-slate-500" role="status">
                Carregando setores de atividade...
              </p>
            )}
            {isErrorSetores && (
              <p className="mt-2 text-xs text-red-600" role="alert">
                Não foi possível carregar os setores de atividade. Tente reabrir o modal.
              </p>
            )}
            {!setoresLoading && !isErrorSetores && setores.length === 0 && (
              <p className="mt-2 text-xs text-amber-700" role="status">
                Nenhum setor de atividade cadastrado neste contexto.
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsSetorModalOpen(false)}>Cancelar</Button>
            <Button
              onClick={handleUpdateSetor}
              disabled={!setorSelecionado || setoresLoading || updateSetorMutation.isPending || !contextoValido || !podeEditarProduto}`,
        `            <Select onValueChange={setTargetSetorId} value={targetSetorId}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o novo setor..." />
              </SelectTrigger>
              <SelectContent>
                {setores.map(setor => (
                  <SelectItem key={setor.id} value={setor.id}>
                    {setor.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsSetorModalOpen(false)}>Cancelar</Button>
            <Button
              onClick={handleUpdateSetor}
              disabled={!targetSetorId || updateSetorMutation.isPending || !contextoValido || !podeEditarProduto}`,
      ],
    ];
    let normalized = source.replaceAll('\r\n', '\n');
    for (const [current, previous] of hunks) {
      assert.equal(normalized.split(current).length, 2, `${file}: exact VisualizadorProdutos peel`);
      normalized = normalized.replace(current, previous);
    }
    return normalized;
  }
  const entry = entries[file]; if (!entry) return source;
  source=partialInputRemainder(file,source);
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
  assert.equal(tree.parseDiagnostics.length, 0);
  const edits = [], imports = [], calls = [];
  for (const node of tree.statements) if (ts.isImportDeclaration(node) && node.moduleSpecifier.text === '@/components/lib/iaResponsePolicy') {
    assert.equal(node.importClause.name, undefined);
    assert.equal(node.importClause.namedBindings.elements.length, 1);
    assert.equal(node.importClause.namedBindings.elements[0].getText(tree), entry[0]); imports.push(node);
  }
  assert.equal(imports.length, 1);
  edits.push({start: imports[0].getStart(tree), end: imports[0].end, text: ''});
  function visit(node) {
    if (ts.isCallExpression(node) && node.expression.getText(tree) === entry[0]) {
      assert.equal(node.arguments.length, entry[1] ? 2 : 1);
      assert.ok(ts.isAwaitExpression(node.arguments[0]));
      const invoke = node.arguments[0].expression;
      assert.ok(ts.isCallExpression(invoke)); assert.equal(invoke.expression.getText(tree), 'base44.integrations.Core.InvokeLLM');
      assert.equal(invoke.arguments.length, 1); assert.ok(ts.isObjectLiteralExpression(invoke.arguments[0]));
      if (entry[1]) assert.equal(node.arguments[1].getText(tree), entry[1]);
      calls.push(node); edits.push({start: node.getStart(tree), end: node.end, text: node.arguments[0].getText(tree)});
    }
    ts.forEachChild(node, visit);
  }
  visit(tree); assert.equal(calls.length, 1);
  for (const edit of edits.sort((a,b) => b.start - a.start)) source = source.slice(0, edit.start) + edit.text + source.slice(edit.end);
  if (file.endsWith('TabelaPrecoFormCompleto.jsx')) {
    const reviewedPricingRevision = [
      ["import React, { useState, useEffect, useLayoutEffect, useRef } from \"react\";", "import React, { useState, useEffect } from \"react\";"],
      ["  const revisaoPrecificacao = useRef(0);\n  useLayoutEffect(() => {\n    return () => { revisaoPrecificacao.current += 1; };\n  }, [contextKey, tabela?.id, formData, itensTabela, regraCalculo]);\n\n  const handleAdicionarProdutoIndividual = (produto) => {", "  const handleAdicionarProdutoIndividual = (produto) => {"],
      ["  const handleSugerirPrecosIA = async () => {\n    if (calculando) return;\n    if (itensTabela.length === 0)", "  const handleSugerirPrecosIA = async () => {\n    if (itensTabela.length === 0)"],
      ["    const revisao = revisaoPrecificacao.current;\n    setCalculando(true);\n\n    try {\n      const amostra", "    setCalculando(true);\n\n    try {\n      const amostra"],
      ["      if (revisaoPrecificacao.current !== revisao) return;\n      const itensAtualizados", "      const itensAtualizados"],
      ["      if (resultado.observacoes) {\n        toast.info(`💡 ${resultado.observacoes}`);\n      }", "      if (resultado.observacoes) {\n        setTimeout(() => {\n          toast.info(`💡 ${resultado.observacoes}`);\n        }, 1500);\n      }"],
      ["      if (revisaoPrecificacao.current === revisao) toast.error('❌ Erro ao consultar IA: ' + error.message);", "      toast.error('❌ Erro ao consultar IA: ' + error.message);"],
    ];
    for (const [reviewed, historical] of reviewedPricingRevision) {
      if (!source.includes(reviewed)) continue;
      assert.equal(source.split(reviewed).length, 2, 'Exact pricing revision guard');
      source = source.replace(reviewed, () => historical);
    }

    const eol = source.includes('\r\n') ? '\r\n' : '\n';
    const norm = (text) => text.replace(/\n/g, eol);
    const atomicHunks = [
      [
        norm("import { base44, isHttpBackendMode } from \"@/api/base44Client\";\nimport { createTabelaPrecoAtomicHttp, updateTabelaPrecoAtomicHttp } from \"@/api/tabelaPrecoHttp\";\nimport { buildTabelaPrecoCreateAtomicPayload, buildTabelaPrecoUpdateAtomicPayload } from \"./tabelaPreco/tabelaPrecoHttpPolicy\";"),
        "import { base44 } from \"@/api/base44Client\";",
      ],
      [
        norm("      const tabelaPrecoHttp = isHttpBackendMode && import.meta.env.VITE_ERP_HTTP_TABELA_PRECO === 'true';\n      if (tabelaPrecoHttp) {\n        const saved = tabela?.id\n          ? await updateTabelaPrecoAtomicHttp(\n              tabela.id,\n              buildTabelaPrecoUpdateAtomicPayload(tabela, formData, itensExistentes, itensTabela, {\n                canEditCodigoLegado: podeEditarCodigoLegado,\n              }),\n            )\n          : await createTabelaPrecoAtomicHttp(\n              buildTabelaPrecoCreateAtomicPayload(formData, itensTabela, {\n                canEditCodigoLegado: podeEditarCodigoLegado,\n              }),\n            );\n        queryClient.invalidateQueries({ queryKey: ['tabelas-preco'] });\n        queryClient.invalidateQueries({ queryKey: ['tabelas-preco-itens'] });\n        queryClient.invalidateQueries({ queryKey: ['tabela-preco-itens'] });\n        toast.success(`✅ Tabela \"${formData.nome}\" salva atomicamente com ${itensTabela.length} produtos!`);\n        if (onSubmit) {\n          onSubmit({ _salvamentoCompleto: true, _http: true, tabela: saved });\n        }\n        return;\n      }\n\n"),
        "",
      ],
    ];
    for (const [reviewed, historical] of atomicHunks) {
      if (source.includes(reviewed)) {
        assert.equal(source.split(reviewed).length, 2, 'Exact TabelaPrecoFormCompleto atomic HTTP hunk');
        source = source.replace(reviewed, () => historical);
      }
    }
    const manualPriceGuards = [
      ["        case 'margem':\n          if (markup >= 100) return null;\n          novoPreco", "        case 'margem':\n          novoPreco"],
      ["      const margem = custoBase > 0 ? ((novoPreco - custoBase) / custoBase * 100) : 0;\n      if (!Number.isFinite(novoPreco) || novoPreco < 0 || !Number.isFinite(margem)) return null;\n\n      return {", "      const margem = custoBase > 0 ? ((novoPreco - custoBase) / custoBase * 100) : 0;\n\n      return {"],
      ["    setCalculando(false);\n    if (itensAtualizados.some(item => item === null)) {\n      toast.error('Revise os custos e percentuais. A margem precisa ser menor que 100% e o preço não pode ser negativo.');\n      return;\n    }\n    setItensTabela(itensAtualizados);\n    toast.success", "    setItensTabela(itensAtualizados);\n    setCalculando(false);\n    toast.success"],
    ];
    for (const [reviewed, historical] of manualPriceGuards) {
      if (!source.includes(reviewed)) continue;
      assert.equal(source.split(reviewed).length, 2, 'Exact manual price guard');
      source = source.replace(reviewed, () => historical);
    }
    const reviewedAiPriceGuard = "      if (itensAtualizados.some(item => !Number.isFinite(item.preco) || item.preco < 0 || !Number.isFinite(item.margem_percentual))) {\n        toast.error('A sugestão gerou preços ou margens inválidos. Revise os custos e percentuais antes de tentar novamente.');\n        return;\n      }\n";
    if (source.includes(reviewedAiPriceGuard)) {
      assert.equal(source.split(reviewedAiPriceGuard).length, 2, 'Exact AI price validity guard');
      source = source.replace(reviewedAiPriceGuard, '');
    }
    const reviewedMargin = 'const margem = custoBase > 0 ? ((novoPreco - custoBase) / custoBase * 100) : 0;';
    const reviewedAiCalculation = 'const novoPreco = custoBase * (1 + markupSetor / 100);\n        ' + reviewedMargin;
    if (source.includes(reviewedAiCalculation)) {
      assert.equal(source.split(reviewedAiCalculation).length, 2, 'Exact AI price margin calculation');
      source = source.replace(reviewedAiCalculation, reviewedAiCalculation.replace(reviewedMargin,
        'const margem = ((novoPreco - custoBase) / custoBase * 100);'));
    }
    const sectorMarkupFallbacks = [
      ['regraCalculo.markup_por_setor[item.setor_atividade_nome]', 'regraCalculo.valor'],
      ['resultado.markup_por_setor[item.setor_atividade_nome]', 'resultado.markup_sugerido_geral'],
    ];
    for (const [sector, fallback] of sectorMarkupFallbacks) {
      const reviewed = `${sector} ?? ${fallback};`;
      if (!source.includes(reviewed)) continue;
      assert.equal(source.split(reviewed).length, 2, 'Exact sector markup fallback');
      source = source.replace(reviewed, () => `${sector} || ${fallback};`);
    }
    const added = /        produto_id: i\.produto_id,\r?\n/g;
    assert.equal([...source.matchAll(added)].length, 1); source = source.replace(added, '');
  }
  if (file.endsWith('RoteirizacaoInteligente.jsx')) {
    const added = /^  entrega_id: e\.id,\r?\n/gm;
    assert.equal([...source.matchAll(added)].length, 1); source = source.replace(added, '');
    const literal = '.map((id) => entregasSelecionadas.find((e) => e.id === id))';
    assert.equal(source.split(literal).length, 2);
    source = source.replace(literal, '.map((id) => entregasSelecionadas.find((e) => String(e.id) === String(id)))');
  }
  if (file.endsWith('SugestoesIA.jsx') && source.includes('respostasProntas')) {
    const edits = [
      ["        // A falha do provedor mantém disponíveis as respostas prontas.\n        return {\n          respostasProntas: true,", "        console.warn('Erro ao gerar sugestões IA:', err);\n        // Retornar sugestões fallback\n        return {"],
      ["        {'respostasProntas' in sugestoes && sugestoes.respostasProntas && (\n          <p role=\"status\" className=\"text-xs text-slate-700\">\n            IA indisponível. As respostas abaixo são modelos prontos.\n          </p>\n        )}\n        {/* Alerta se houver */}", "        {/* Alerta se houver */}"],
    ];
    for (const [reviewed, prior] of edits) {
      assert.equal(source.split(reviewed).length, 2);
      source = source.replace(reviewed, () => prior);
    }
  }
  // #353 classe A: CodigoField em TabelaPreco — pin IA permanece após strip autorizado.
  return cadastroCodigoRegistroRemainder(file, source);
}
