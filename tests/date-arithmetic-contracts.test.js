import {portalDocumentsPresentationRemainder} from './helpers/portalDocumentsPresentationRemainder.js';
import {empresaFormPresentationRemainder} from './helpers/empresaFormPresentationRemainder.js';
import { organizacionalSourceForPath } from './helpers/organizacionalRemainder.js';
const readOrganizacionalSource = (file, ...args) => organizacionalSourceForPath(file, fs.readFileSync(file, ...args));
import { portalReadRemainder } from './helpers/portalReadRemainder.js';
import {runtimeProofSource} from './helpers/runtimeProofSource.js';
import { boletoSourceRemainder } from './helpers/boletoSourceRemainder.js';
import { partialInputRemainder } from './helpers/partialInputRemainder.js';
import { metricReportRemainder } from './helpers/metricReportRemainder.js';
import { consumerWindowRemainder } from './helpers/consumerWindowRemainder.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import ts from 'typescript';
import {queryKeyMigrationRemainder} from './helpers/queryKeyMigrationRemainder.js';
import {primitiveUiBoundaryRemainder} from './helpers/primitiveUiBoundaryRemainder.js';
import {iaResponseValidationRemainder} from './helpers/iaResponseValidationRemainder.js';
import {readBoundaryRemainder} from './helpers/readBoundaryRemainder.js';
import {componentContractRemainder} from './helpers/componentContractRemainder.js';

const reviewedPresentationHunks = {
  "src/components/financeiro/ReguaCobrancaIA.jsx": [
    [
      "      assertAutomacaoContext({ groupId, empresaId, scopeType });\n      if (!canExecutar) throw new Error('Sem permissão para executar a régua de cobrança.');\n      if (!requireAutomacaoHumanConfirm(\n        `Confirmar sugestões da régua para ${titulosVencidos.length} título(s)? Nenhuma baixa será feita; apenas interações CRM sugeridas.`,\n      )) {",
      "      assertAutomacaoContext({ groupId, empresaId, scopeType });\n      if (!canExecutar) throw new Error('Sem permissao para executar a regua de cobranca.');\n      if (!requireAutomacaoHumanConfirm(\n        `Confirmar sugestoes da regua para ${titulosVencidos.length} titulo(s)? Nenhuma baixa sera feita; apenas interacoes CRM sugeridas.`,\n      )) {",
    ],
    [
      "            tom: 'amigavel',\n            mensagem: `Sugestão: lembrete WhatsApp para título ${titulo.numero_documento || titulo.descricao} (${diasAtraso} dia(s)).`,\n          };",
      "            tom: 'amigavel',\n            mensagem: `Sugestao: lembrete WhatsApp para titulo ${titulo.numero_documento || titulo.descricao} (${diasAtraso} dia(s)).`,\n          };",
    ],
    [
      "            tom: 'firme',\n            mensagem: `Sugestão: multi-canal para título ${titulo.numero_documento} (${diasAtraso} dias).`,\n          };",
      "            tom: 'firme',\n            mensagem: `Sugestao: multi-canal para titulo ${titulo.numero_documento} (${diasAtraso} dias).`,\n          };",
    ],
    [
      "            tom: 'cobranca',\n            mensagem: `Sugestão CRM: título com ${diasAtraso} dias de atraso.`,\n          };",
      "            tom: 'cobranca',\n            mensagem: `Sugestao CRM: titulo com ${diasAtraso} dias de atraso.`,\n          };",
    ],
    [
      "      if (result?.cancelado) {\n        toast({ title: 'Execucao cancelada', description: 'Nenhuma ação da régua foi aplicada.' });\n        return;",
      "      if (result?.cancelado) {\n        toast({ title: 'Execucao cancelada', description: 'Nenhuma acao da regua foi aplicada.' });\n        return;",
    ],
    [
      "        title: 'Regua confirmada',\n        description: `${(result?.acoes || []).length} sugestão(ões) processada(s) (sem baixa automática)`,\n      });",
      "        title: 'Regua confirmada',\n        description: `${(result?.acoes || []).length} sugestao(oes) processada(s) (sem baixa automatica)`,\n      });",
    ],
    [
      "      toast({\n        title: 'Falha na régua',\n        description: String(error?.message || error),",
      "      toast({\n        title: 'Falha na regua',\n        description: String(error?.message || error),",
    ],
    [
      "      <div className=\"w-full p-4 rounded-lg border border-amber-200 bg-amber-50 text-amber-900 text-sm\">\n        Selecione grupo e empresa para a régua de cobrança.\n      </div>",
      "      <div className=\"w-full p-4 rounded-lg border border-amber-200 bg-amber-50 text-amber-900 text-sm\">\n        Selecione grupo e empresa para a regua de cobranca.\n      </div>",
    ],
    [
      "      <div className=\"w-full p-4 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 text-sm\">\n        Sem permissão para visualizar a régua de cobrança.\n      </div>",
      "      <div className=\"w-full p-4 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 text-sm\">\n        Sem permissao para visualizar a regua de cobranca.\n      </div>",
    ],
    [
      "            <TrendingUp className=\"w-12 h-12 mx-auto mb-3 opacity-50\" />\n            <p className=\"font-semibold\" role=\"status\" aria-live=\"polite\">Nenhum título vencido!</p>\n            <p className=\"text-sm\">Situação financeira em dia</p>",
      "            <TrendingUp className=\"w-12 h-12 mx-auto mb-3 opacity-50\" />\n            <p className=\"font-semibold\">Nenhum título vencido!</p>\n            <p className=\"text-sm\">Situação financeira em dia</p>",
    ],
  ],
  'src/components/expedicao/DetalhesEntregaView.jsx': [
    ['Seu perfil não tem permissão para alterar entregas.', 'Seu perfil nao tem permissao para alterar entregas.'],
    ['>Observações</Label>', '>Observacoes</Label>'],
    [' role="status" aria-live="polite">Nenhum histórico disponível</p>', '>Nenhum historico disponivel</p>'],
    [' role="status" aria-live="polite">Nenhuma notificacao enviada</p>', '>Nenhuma notificacao enviada</p>'],
    [' aria-label="Abas de detalhes da entrega"', ''],
    ['Selecione contexto válido e confirme permissão para alterar a entrega.', 'Selecione contexto valido e confirme permissao para alterar a entrega.'],
    ['Sem permissão para registrar ocorrência.', 'Sem permissao para registrar ocorrencia.'],
    ['Ocorrência exige motivo.', 'Ocorrencia exige motivo.'],
    ['Quantidade entregue obrigatória na entrega parcial.', 'Quantidade entregue obrigatoria na entrega parcial.'],
    ['>Informações</TabsTrigger>', '>Informacoes</TabsTrigger>'],
    ['                Iniciar Separação', '                Iniciar Separacao'],
  ],
  'src/components/expedicao/painel-logistico/AlertsPanel.jsx': [
    ['Seu perfil não tem permissão para visualizar alertas.', 'Seu perfil nao tem permissao para visualizar alertas.'],
  ],
  'src/components/expedicao/painel-logistico/BottlenecksPanel.jsx': [
    ['Seu perfil não tem permissão para visualizar gargalos.', 'Seu perfil nao tem permissao para visualizar gargalos.'],
  ],
  'src/components/expedicao/painel-logistico/DriverChat.jsx': [
    ['Seu perfil não tem permissão para enviar mensagens.', 'Seu perfil nao tem permissao para enviar mensagens.'],
    [' aria-label="Escreva uma mensagem…"', ''],
    ['placeholder="Escreva uma mensagem…"', 'placeholder="Escreva uma mensagem..."'],
  ],
  'src/components/expedicao/painel-logistico/OcorrenciasPanel.jsx': [
    ['Seu perfil não tem permissão para registrar ocorrencias.', 'Seu perfil nao tem permissao para registrar ocorrencias.'],
    ['>Descrição</label>', '>Descricao</label>'],
    [' aria-label="Foto da ocorrência logística"', ''],
    [' aria-label="Tipo da ocorrência logística"', ''],
    [' role="status" aria-live="polite" aria-busy="true">Carregando...</span>', '>Carregando...</span>'],
    ['>Ocorrências Logísticas</CardTitle>', '>Ocorrencias Logisticas</CardTitle>'],
    ['Confirma incluir esta ocorrência na entrega selecionada?', 'Confirma incluir esta ocorrencia na entrega selecionada?'],
  ],
  'src/components/expedicao/RelatoriosLogistica.jsx': [
    ['Seu perfil não tem permissão para visualizar relatorios logisticos.', 'Seu perfil nao tem permissao para visualizar relatorios logisticos.'],
    ['>Relatório bloqueado</p>', '>Relatorio bloqueado</p>'],
    ['<Table aria-label="Tabela Relatórios Logística">', '<Table>'],
    [' aria-label="Abas de relatórios de logística"', ''],
    ['<p role="status" aria-live="polite">Nenhum dado disponivel</p>', '<p>Nenhum dado disponivel</p>'],
    ['<Label htmlFor="relatorioslogistic-periodo-inicio">Periodo Inicio</Label>', '<Label>Periodo Inicio</Label>'],
    ['<Input id="relatorioslogistic-periodo-inicio"', '<Input'],
    ['<Label htmlFor="relatorioslogistic-periodo-fim">Periodo Fim</Label>', '<Label>Periodo Fim</Label>'],
    ['<Input id="relatorioslogistic-periodo-fim"', '<Input'],
  ],
  'src/components/chatbot/MonitorSLA.jsx': [
    ['confirme permissão de atendimento para monitorar SLA.', 'confirme permissao de atendimento para monitorar SLA.'],
    [' aria-label="Progresso da meta de SLA"', ''],
    [' aria-label="Progresso da meta de SLA (2)"', ''],
  ],
  'src/components/chatbot/ChatbotFilaEspera.jsx': [
    ['Sem permissão para assumir conversa.', 'Sem permissao para assumir conversa.'],
    ['confirme permissão de atendimento para visualizar a fila.', 'confirme permissao de atendimento para visualizar a fila.'],
    ['<p role="status" aria-live="polite">Nenhuma conversa aguardando atendimento', '<p>Nenhuma conversa aguardando atendimento'],
  ],
  'src/components/cliente/TimelineCliente.jsx': [
    [' aria-label="Filtrar timeline do cliente"', ''],
    [' aria-label="Filtrar módulo da timeline"', ''],
    ['<p role="status" aria-live="polite">Nenhum evento encontrado</p>', '<p>Nenhum evento encontrado</p>'],
    ['type="search"\n                  autoComplete="off"\n                  spellCheck={false}\n                  aria-label="Buscar na timeline do cliente"\n                  placeholder="Buscar na timeline…"', 'placeholder="Buscar na timeline..."'],
    ['\n                  data-action="cliente-timeline-busca"', ''],
  ],
  'src/components/estoque/ControleLotesValidade.jsx': [
    ['<Table aria-label="Tabela Controle Lotes Validade">', '<Table>'],
    ['<p role="status" aria-live="polite">Nenhum lote encontrado</p>', '<p>Nenhum lote encontrado</p>'],
    [' aria-label="Filtrar alertas de lotes e validade"', ''],
    ['w-5 h-5" aria-hidden />', 'w-5 h-5" />'],
    ['type="search"\n                autoComplete="off"\n                spellCheck={false}\n                aria-label="Buscar lotes por produto ou lote"\n                placeholder="Buscar produto ou lote…"', 'placeholder="Buscar produto ou lote..."'],
  ],
  'src/components/producao/ControleRefugo.jsx': [
    ['<Table aria-label="Tabela Controle Refugo">', '<Table>'],
    ['<p role="status" aria-live="polite">Nenhum refugo registrado</p>', '<p>Nenhum refugo registrado</p>'],
  ],
  'src/components/relatorios/RentabilidadeCliente.jsx': [
    ['confirme permissão para visualizar rentabilidade por cliente.', 'confirme permissao para visualizar rentabilidade por cliente.'],
    ['<Table aria-label="Tabela Rentabilidade cliente">', '<Table>'],
    [' aria-label="Período da rentabilidade por cliente"', ''],
  ],
  'src/components/crm/FunilComercialInteligente.jsx': [
    [' role="status" aria-live="polite" aria-busy="true">Carregando funil...', '>Carregando funil...'],
  ],
  'src/components/rh/PontoForm.jsx': [
    ...['colaborador', 'tipo-de-dia', 'data', 'entrada-manha', 'saida-almoco', 'retorno-almoco', 'saida-tarde', 'observacoes']
      .flatMap(field => [
        [' htmlFor="ponto-' + field + '"', ''],
        [' id="ponto-' + field + '"', ''],
      ]),
    ['<SelectValue placeholder="Selecione…" />', '<SelectValue placeholder="Selecione..." />'],
  ],
  'src/components/financeiro/AlertasFinanceirosEmpresa.jsx': [
    ['<CardContent className="p-8 text-center" role="status" aria-live="polite">', '<CardContent className="p-8 text-center">'],
    ['<CheckCircle2 className="w-16 h-16 text-green-600 mx-auto mb-4" aria-hidden />', '<CheckCircle2 className="w-16 h-16 text-green-600 mx-auto mb-4" />'],
  ],
  'src/components/rh/PontoTab.jsx': [
    ['<Table aria-label="Tabela de ponto">', '<Table>'],
    ['<p className="text-slate-500" role="status" aria-live="polite">Nenhum registro de ponto encontrado</p>', '<p className="text-slate-500">Nenhum registro de ponto encontrado</p>'],
    ['<SelectTrigger id="colaborador">', '<SelectTrigger>'],
    ['<SelectTrigger id="tipo_dia">', '<SelectTrigger>'],
    ['\n                          aria-label="Aprovar ponto"', ''],
    ['\n                          aria-label="Rejeitar ponto"', ''],
    ['<Check className="w-4 h-4" aria-hidden />', '<Check className="w-4 h-4" />'],
    ['<X className="w-4 h-4" aria-hidden />', '<X className="w-4 h-4" />'],
  ],
  'src/components/compras/OrdensCompraTab.jsx': [
    ['Auditoria obrigatória falhou para ordem de compra.', 'Auditoria obrigatoria falhou para ordem de compra.'],
    ...[
      'aprovar OC.', 'enviar OC ao fornecedor.', 'receber OC.',
      'receber', 'criar', 'aprovar', 'enviar', 'avaliar',
    ].map(action => ["'Sem permissão para " + action + "'", "'Sem permissao para " + action + "'"]),
    [' role="status" aria-live="polite">Nenhuma ordem de compra encontrada</p>', '>Nenhuma ordem de compra encontrada</p>'],
    ['type="number" inputMode="decimal"', 'type="number"'],
    ['type="number" inputMode="numeric"', 'type="number"'],
    ...['fornecedor', 'condicao_pagamento', 'forma_pagamento']
      .map(field => [' id="' + field + '">', '>']),
  ],
  'src/components/estoque/RelatoriosEstoque.jsx': [
    ['Falha ao auditar relatórios de estoque:', 'Falha ao auditar relatorios de estoque:'],
    ['confirme permissão para visualizar relatórios de estoque.', 'confirme permissao para visualizar relatorios de estoque.'],
    ['linhas do relatório de estoque (${tipo})', 'linhas do relatorio de estoque (${tipo})'],
    ...['', ' (2)', ' (3)'].map(suffix => ['<Table aria-label="Tabela de relatórios de estoque' + suffix + '">', '<Table>']),
    [' aria-label="Abas de relatórios de estoque"', ''],
    [' role="status" aria-live="polite">Nenhum item parado!</p>', '>Nenhum item parado!</p>'],
  ],
  'src/components/financeiro/contas-receber/TabelaReceber.jsx': [
    ['onSortChange = undefined,\n  focusedRowId = null,', 'onSortChange = undefined'],
    ['\n          focusedRowId={focusedRowId}', ''],
    [' role="status" aria-live="polite" data-testid="financeiro-receber-lista-vazia"', ''],
    ['<DollarSign className="w-16 h-16 mx-auto mb-4 opacity-30" aria-hidden />', '<DollarSign className="w-16 h-16 mx-auto mb-4 opacity-30" />'],
    ['<p role="status" aria-live="polite">Nenhuma conta a receber encontrada</p>', '<p>Nenhuma conta a receber encontrada</p>'],
  ],
  'src/components/producao/ApontamentoProducao.jsx': [
    ["OP obrigatória para registrar apontamento.", "OP obrigatoria para registrar apontamento."],
    ["Falha ao auditar apontamento de produção:", "Falha ao auditar apontamento de producao:"],
    ["Seu perfil não possui permissão para registrar apontamento.", "Seu perfil nao possui permissao para registrar apontamento."],
    ["Seu perfil não possui permissão para conferir a OP.", "Seu perfil nao possui permissao para conferir a OP."],
    ["<Input id=\"apontamentoproduca-quantidade-produzida\"\n                type=\"number\" inputMode=\"numeric\"", "<Input id=\"apontamentoproduca-quantidade-produzida\"\n                type=\"number\""],
    ["<Input id=\"apontamentoproduca-peso-produzido-kg\"\n                type=\"number\" inputMode=\"decimal\"", "<Input id=\"apontamentoproduca-peso-produzido-kg\"\n                type=\"number\""],
    ["<Input id=\"apontamentoproduca-quantidade-refugada\"\n                type=\"number\" inputMode=\"numeric\"", "<Input id=\"apontamentoproduca-quantidade-refugada\"\n                type=\"number\""],
    ["<Input id=\"apontamentoproduca-peso-refugado-kg\"\n                type=\"number\" inputMode=\"decimal\"", "<Input id=\"apontamentoproduca-peso-refugado-kg\"\n                type=\"number\""],
    ["<Input id=\"apontamentoproduca-tempo-em-minutos\"\n                type=\"number\" inputMode=\"numeric\"", "<Input id=\"apontamentoproduca-tempo-em-minutos\"\n                type=\"number\""],
    [" htmlFor=\"apontamentoprodu-item-elemento\"", ""],
    [" id=\"apontamentoprodu-item-elemento\"", ""],
    [" htmlFor=\"apontamentoprodu-setor\"", ""],
    [" id=\"apontamentoprodu-setor\"", ""],
    [" htmlFor=\"apontamentoproduca-quantidade-produzida\"", ""],
    [" id=\"apontamentoproduca-quantidade-produzida\"", ""],
    [" htmlFor=\"apontamentoproduca-peso-produzido-kg\"", ""],
    [" id=\"apontamentoproduca-peso-produzido-kg\"", ""],
    [" htmlFor=\"apontamentoproduca-quantidade-refugada\"", ""],
    [" id=\"apontamentoproduca-quantidade-refugada\"", ""],
    [" htmlFor=\"apontamentoproduca-peso-refugado-kg\"", ""],
    [" id=\"apontamentoproduca-peso-refugado-kg\"", ""],
    [" htmlFor=\"apontamentoprodu-motivo-do-refugo\"", ""],
    [" id=\"apontamentoprodu-motivo-do-refugo\"", ""],
    [" htmlFor=\"apontamentoproduca-tempo-em-minutos\"", ""],
    [" id=\"apontamentoproduca-tempo-em-minutos\"", ""],
    [" htmlFor=\"apontamentoproduca-hora-inicio\"", ""],
    [" id=\"apontamentoproduca-hora-inicio\"", ""],
    [" htmlFor=\"apontamentoproduca-hora-fim\"", ""],
    [" id=\"apontamentoproduca-hora-fim\"", ""],
    [" htmlFor=\"apontamentoproduca-observacoes\"", ""],
    [" id=\"apontamentoproduca-observacoes\"", ""],
  ],
};

const fixtures=JSON.parse(readOrganizacionalSource('tests/fixtures/date-arithmetic-stage21.json','utf8'));
test('date arithmetic cohort is fixed at 28 modules and 79 proven native Date operands',()=>{
  assert.equal(fixtures.length,28);
  assert.equal(fixtures.reduce((n,f)=>n+f.operands,0),79);
  assert.equal(new Set(fixtures.map(f=>f.file)).size,28);
});
for(const fixture of fixtures) test(`${fixture.file}: exact timestamp edits preserve all remaining executable code`,()=>{
  const currentSource = runtimeProofSource(fixture.file);
  let historicalSource = fixture.file === "src/components/cadastros/EmpresaForm.jsx"
    ? empresaFormPresentationRemainder(currentSource) : currentSource;
  if (fixture.file === "src/components/portal/DocumentosCliente.jsx") {
    historicalSource = portalDocumentsPresentationRemainder(historicalSource);
  }
  let source=queryKeyMigrationRemainder(fixture.file,primitiveUiBoundaryRemainder(fixture.file,iaResponseValidationRemainder(fixture.file,readBoundaryRemainder(fixture.file,componentContractRemainder(fixture.file,portalReadRemainder(fixture.file,organizacionalSourceForPath(fixture.file,historicalSource)))))));
  source=metricReportRemainder(fixture.file,boletoSourceRemainder(fixture.file,source));
  if(fixture.file==='src/components/rh/PontoTab.jsx')source=partialInputRemainder(fixture.file,source);
  for (const [current, historical] of reviewedPresentationHunks[fixture.file] ?? []) {
    const lineEnding = source.includes('\r\n') ? '\r\n' : '\n';
    const currentHunk = current.replaceAll('\n', lineEnding);
    assert.equal(source.split(currentHunk).length - 1, 1, current);
    source = source.replace(currentHunk, historical.replaceAll('\n', lineEnding));
  }
  if(fixture.file==='src/components/financeiro/contas-receber/TabelaReceber.jsx') source=consumerWindowRemainder(fixture.file,source);
  const ast=ts.createSourceFile(fixture.file,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JSX);
  assert.equal(ast.parseDiagnostics.length,0);
  const replacements=new Map();
  for(const {before,after} of fixture.lines){
    assert.equal(after.split('.getTime()').join(''),before.split('.getTime()').join(''));
    const entry=replacements.get(after)||{before,count:0};
    assert.equal(entry.before,before);entry.count++;replacements.set(after,entry);
  }
  for(const [after,{before,count}] of replacements){
    assert.equal(source.split(after).length-1,count,'Changed-line occurrence count');
    source=source.split(after).join(before);
  }
  const emitted=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,
    jsx:ts.JsxEmit.React,removeComments:true}}).outputText;
  assert.equal(crypto.createHash('sha256').update(emitted).digest('hex'),fixture.emittedBeforeSha256);
});

const arithmeticProof=`const assert=require('node:assert/strict');
const values=[undefined,null,0,-1,1,86400000,-86400000,'invalid','',
'2024-02-29T23:59:59.999Z','2024-03-01T00:00:00.000Z',
'2024-11-03T01:30:00-04:00','2024-11-03T01:30:00-05:00',
'2018-11-04T00:30:00','2011-12-30T12:00:00',8640000000000000,-8640000000000000];
for(const left of values)for(const right of values){
  const a=new Date(left),b=new Date(right);
  const before=a-b,after=a.getTime()-b.getTime();
  assert.ok(Object.is(before,after));
  for(const unit of [1,1000,60000,3600000,86400000])for(const round of [Math.floor,Math.ceil,Math.round,Math.trunc])
    assert.ok(Object.is(round(before/unit),round(after/unit)));
  for(const limit of [-1,0,1,3600000,86400000]){
    assert.equal(before>limit,after>limit);assert.equal(before<limit,after<limit);
  }
  assert.ok(Object.is(1700000000000-a,1700000000000-a.getTime()));
  assert.ok(Object.is(a-1700000000000,a.getTime()-1700000000000));
}
const inputs=['2024-02-29','invalid','2024-03-01','1970-01-01'];
assert.deepEqual(inputs.toSorted((a,b)=>new Date(a)-new Date(b)),inputs.toSorted((a,b)=>new Date(a).getTime()-new Date(b).getTime()));`;
for(const timezone of ['UTC','America/Sao_Paulo','America/New_York','Pacific/Apia']) test(`native date differences, rounding, bounds, invalid dates and sorting remain equivalent in ${timezone}`,()=>{
  execFileSync(process.execPath,['-e',arithmeticProof],{env:{...process.env,TZ:timezone},stdio:'pipe'});
});
