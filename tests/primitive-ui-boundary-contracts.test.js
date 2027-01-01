import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import ts from 'typescript';
import {primitiveUiEdits,primitiveUiBoundaryRemainder,reportRecoveryEdits} from './helpers/primitiveUiBoundaryRemainder.js';
import {assertSeparacaoChecklist} from '../src/components/lib/expedicaoFluxoOperacionalPolicy.js';

const reviewedUi = {
  'src/components/auditoria/LogsAuditoria.jsx': [
    ["      toast.error('Sem permissão para exportar logs de auditoria.');", "      toast.error('Sem permissao para exportar logs de auditoria.');"],
    ["              <Label htmlFor=\"logsauditoria-modulo\">Módulo</Label>", "              <Label>Módulo</Label>"],
    ["                <SelectTrigger className=\"mt-2\" data-action=\"LogsAuditoria.filtroModulo\" data-permission=\"Sistema.Auditoria.visualizar\" id=\"logsauditoria-modulo\">", "                <SelectTrigger className=\"mt-2\" data-action=\"LogsAuditoria.filtroModulo\" data-permission=\"Sistema.Auditoria.visualizar\">"],
    ["              <Label htmlFor=\"logsauditoria-acao\">Ação</Label>", "              <Label>Ação</Label>"],
    ["                <SelectTrigger className=\"mt-2\" data-action=\"LogsAuditoria.filtroAcao\" data-permission=\"Sistema.Auditoria.visualizar\" id=\"logsauditoria-acao\">", "                <SelectTrigger className=\"mt-2\" data-action=\"LogsAuditoria.filtroAcao\" data-permission=\"Sistema.Auditoria.visualizar\">"],
    ["              <Label htmlFor=\"logs-auditoria-usuario\">Usuário</Label>", "              <Label>Usuário</Label>"],
    ["                <Search className=\"absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4\" aria-hidden />", "                <Search className=\"absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4\" />"],
    ["                  id=\"logs-auditoria-usuario\"\n                  type=\"search\"\n                  autoComplete=\"off\"\n                  spellCheck={false}\n                  aria-label=\"Buscar logs de auditoria por usuário\"\n                  placeholder=\"Buscar…\"", "                  placeholder=\"Buscar...\""],
    ["              <Label htmlFor=\"logsauditoria-periodo-inicio\">Período Início</Label>\n              <Input id=\"logsauditoria-periodo-inicio\"", "              <Label>Período Início</Label>\n              <Input"],
    ["              <Label htmlFor=\"logsauditoria-periodo-fim\">Período Fim</Label>\n              <Input id=\"logsauditoria-periodo-fim\"", "              <Label>Período Fim</Label>\n              <Input"],
    ["                  aria-label=\"Somente criticos\" />", "                />"],
    ["                <Checkbox checked={showDescricao} onCheckedChange={(checked) => setShowDescricao(checked === true)} data-action=\"LogsAuditoria.colunaDescricao\" data-permission=\"Sistema.Auditoria.visualizar\" aria-label=\"Descrição\" /> Descrição", "                <Checkbox checked={showDescricao} onCheckedChange={(checked) => setShowDescricao(checked === true)} data-action=\"LogsAuditoria.colunaDescricao\" data-permission=\"Sistema.Auditoria.visualizar\" /> Descrição"],
    ["                <Checkbox checked={showIP} onCheckedChange={(checked) => setShowIP(checked === true)} data-action=\"LogsAuditoria.colunaIP\" data-permission=\"Sistema.Auditoria.visualizar\" aria-label=\"IP\" /> IP", "                <Checkbox checked={showIP} onCheckedChange={(checked) => setShowIP(checked === true)} data-action=\"LogsAuditoria.colunaIP\" data-permission=\"Sistema.Auditoria.visualizar\" /> IP"],
    ["            <Table className=\"min-w-[1100px]\" aria-label=\"Tabela Logs Auditoria\">", "            <Table className=\"min-w-[1100px]\">"],
    ["              <p role=\"status\" aria-live=\"polite\">Nenhum log encontrado</p>", "              <p>Nenhum log encontrado</p>"],
  ],
  'src/components/expedicao/SeparacaoConferencia.jsx': [
    ["        throw new Error(\"Sem permissão para concluir separacao/conferencia.\");", "        throw new Error(\"Sem permissao para concluir separacao/conferencia.\");"],
    ["        description: \"Selecione contexto válido e confirme permissão para concluir a conferência.\",", "        description: \"Selecione contexto valido e confirme permissao para concluir a conferencia.\","],
    ["        title: \"Validação de separação\",", "        title: \"Validacao de separacao\","],
    ["    return <p role=\"status\" aria-live=\"polite\" aria-busy=\"true\">Carregando dados da entrega...</p>;", "    return <p>Carregando dados da entrega...</p>;"],
    ["            <p className=\"text-gray-500\" role=\"status\" aria-live=\"polite\">Nenhuma entrega candidata no contexto atual.</p>", "            <p className=\"text-gray-500\">Nenhuma entrega candidata no contexto atual.</p>"],
    ["        <TabsList className=\"grid w-full grid-cols-2\" aria-label=\"Abas de separação e conferência\">", "        <TabsList className=\"grid w-full grid-cols-2\">"],
    ["                <Table aria-label=\"Tabela Separação Conferência\">", "                <Table>"],
    ["                            type=\"number\" inputMode=\"numeric\"", "                            type=\"number\""],
    ["                            className=\"text-center font-semibold h-10\" aria-label=\"Campo da separação e conferência\" />", "                            className=\"text-center font-semibold h-10\"\n                          />"],
    ["                            placeholder=\"Obs…\"\n                            className=\"text-sm h-8\" aria-label=\"Obs…\" />", "                            placeholder=\"Obs...\"\n                            className=\"text-sm h-8\"\n                          />"],
  ],
  'src/components/expedicao/painel-logistico/ControlsBar.jsx': [
    ["import { Dialog, DialogContent, DialogTitle } from \"@/components/ui/dialog\";", "import { Dialog, DialogContent } from \"@/components/ui/dialog\";"],
    ["      const confirmado = window.confirm('Confirma executar a simulação logística com os parâmetros atuais?');", "      const confirmado = window.confirm('Confirma executar a simulacao logistica com os parametros atuais?');"],
    ["            <input className=\"w-full border rounded px-2 py-1\" type=\"number\" inputMode=\"numeric\" value={params.vehicles} onChange={(e)=>setNumericParam('vehicles', e.target.value, 1)} />", "            <input className=\"w-full border rounded px-2 py-1\" type=\"number\" value={params.vehicles} onChange={(e)=>setNumericParam('vehicles', e.target.value, 1)} />"],
    ["            <input className=\"w-full border rounded px-2 py-1\" type=\"number\" inputMode=\"decimal\" value={params.maxCapacityKg} onChange={(e)=>setNumericParam('maxCapacityKg', e.target.value, 0)} />", "            <input className=\"w-full border rounded px-2 py-1\" type=\"number\" value={params.maxCapacityKg} onChange={(e)=>setNumericParam('maxCapacityKg', e.target.value, 0)} />"],
    ["            <input className=\"w-full border rounded px-2 py-1\" type=\"number\" inputMode=\"numeric\" value={params.maxVolumeM3} onChange={(e)=>setNumericParam('maxVolumeM3', e.target.value, 0)} />", "            <input className=\"w-full border rounded px-2 py-1\" type=\"number\" value={params.maxVolumeM3} onChange={(e)=>setNumericParam('maxVolumeM3', e.target.value, 0)} />"],
    ["      <Input\n        type=\"search\"\n        autoComplete=\"off\"\n        spellCheck={false}\n        aria-label=\"Buscar no painel logístico por cliente ou pedido\"\n        placeholder=\"Buscar cliente, pedido…\"\n        value={filters.q || ''}\n        onChange={(e) => setFilters({ ...filters, q: e.target.value })}\n        className=\"w-[220px]\"\n        data-action=\"painel-logistico-busca\"\n      />", "      <Input placeholder=\"Buscar cliente, pedido...\" value={filters.q || ''} onChange={(e) => setFilters({ ...filters, q: e.target.value })} className=\"w-[220px]\" />"],
    ["\n          <DialogTitle>Configurar regras do painel logístico</DialogTitle>", ""],
    ["              <Input type=\"number\" inputMode=\"numeric\" value={local.minAtrasoHoras ?? 1} onChange={(e) => setLocal({ ...local, minAtrasoHoras: Number(e.target.value)||1 })} />", "              <Input type=\"number\" value={local.minAtrasoHoras ?? 1} onChange={(e) => setLocal({ ...local, minAtrasoHoras: Number(e.target.value)||1 })} />"],
    ["              <Input type=\"number\" inputMode=\"numeric\" value={local.maxFilaRota ?? 8} onChange={(e) => setLocal({ ...local, maxFilaRota: Number(e.target.value)||8 })} />", "              <Input type=\"number\" value={local.maxFilaRota ?? 8} onChange={(e) => setLocal({ ...local, maxFilaRota: Number(e.target.value)||8 })} />"],
    ["              <Input type=\"number\" inputMode=\"numeric\" value={local.maxTransitoHoras ?? 6} onChange={(e) => setLocal({ ...local, maxTransitoHoras: Number(e.target.value)||6 })} />", "              <Input type=\"number\" value={local.maxTransitoHoras ?? 6} onChange={(e) => setLocal({ ...local, maxTransitoHoras: Number(e.target.value)||6 })} />"],
    ["              <Input type=\"number\" inputMode=\"numeric\" value={local.maxEsperaCentroHoras ?? 4} onChange={(e) => setLocal({ ...local, maxEsperaCentroHoras: Number(e.target.value)||4 })} />", "              <Input type=\"number\" value={local.maxEsperaCentroHoras ?? 4} onChange={(e) => setLocal({ ...local, maxEsperaCentroHoras: Number(e.target.value)||4 })} />"],
    ["\n          <DialogTitle className=\"sr-only\">Simular cenário logístico</DialogTitle>", ""],
  ],
  'src/pages/Agenda.jsx': [
    ["                <Button variant=\"outline\" size=\"icon\" onClick={navegarAnterior} aria-label=\"Período anterior da agenda\">\n                  <ChevronLeft className=\"w-4 h-4\" aria-hidden />", "                <Button variant=\"outline\" size=\"icon\" onClick={navegarAnterior}>\n                  <ChevronLeft className=\"w-4 h-4\" />"],
    ["                <Button variant=\"outline\" onClick={irParaHoje} aria-label=\"Ir para hoje na agenda\">", "                <Button variant=\"outline\" onClick={irParaHoje}>"],
    ["                <Button variant=\"outline\" size=\"icon\" onClick={navegarProximo} aria-label=\"Próximo período da agenda\">\n                  <ChevronRight className=\"w-4 h-4\" aria-hidden />", "                <Button variant=\"outline\" size=\"icon\" onClick={navegarProximo}>\n                  <ChevronRight className=\"w-4 h-4\" />"],
    ["                <SelectTrigger className=\"w-40\" aria-label=\"Filtrar agenda por usuário\">\n                  <SelectValue placeholder=\"Filtrar por usuário…\" />", "                <SelectTrigger className=\"w-40\">\n                  <SelectValue placeholder=\"Filtrar por usuário\" />"],
    ["                          <SelectTrigger id=\"tipo\">", "                          <SelectTrigger>"],
    ["                          <SelectTrigger id=\"prioridade\">", "                          <SelectTrigger>"],
    ["                          <SelectTrigger id=\"pedido_id\">\n                            <SelectValue placeholder=\"Selecione…\" />", "                          <SelectTrigger>\n                            <SelectValue placeholder=\"Selecione...\" />"],
    ["                          placeholder=\"Endereço ou sala…\"", "                          placeholder=\"Endereço ou sala\""],
    ["                          placeholder=\"https://meet.google.com/…\"", "                          placeholder=\"https://meet.google.com/...\""],
    ["                          <SelectTrigger id=\"status\">", "                          <SelectTrigger>"],
    ["                              type=\"number\" inputMode=\"numeric\"", "                              type=\"number\""],
  ],
  'src/components/chatbot/MonitorSLA.jsx': [
    ["            Selecione grupo/empresa e confirme permissão de atendimento para monitorar SLA.", "            Selecione grupo/empresa e confirme permissao de atendimento para monitorar SLA."],
    ["                <Progress value={(Number(metricas.tfrMedio) / metasSLA.tempo_primeira_resposta_minutos) * 100} className=\"h-2\" aria-label=\"Progresso da meta de SLA\" />", "                <Progress value={(Number(metricas.tfrMedio) / metasSLA.tempo_primeira_resposta_minutos) * 100} className=\"h-2\" />"],
    ["                <Progress value={(Number(metricas.trMedio) / metasSLA.tempo_resolucao_minutos) * 100} className=\"h-2\" aria-label=\"Progresso da meta de SLA (2)\" />", "                <Progress value={(Number(metricas.trMedio) / metasSLA.tempo_resolucao_minutos) * 100} className=\"h-2\" />"],
  ],
  'src/components/estoque/ControleLotesValidade.jsx': [
    ["              <Search className=\"absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5\" aria-hidden />", "              <Search className=\"absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5\" />"],
    ["                type=\"search\"\n                autoComplete=\"off\"\n                spellCheck={false}\n                aria-label=\"Buscar lotes por produto ou lote\"\n                placeholder=\"Buscar produto ou lote…\"", "                placeholder=\"Buscar produto ou lote...\""],
    ["             aria-label=\"Filtrar alertas de lotes e validade\">", "            >"],
    ["            <Table aria-label=\"Tabela Controle Lotes Validade\">", "            <Table>"],
    ["                <p role=\"status\" aria-live=\"polite\">Nenhum lote encontrado</p>", "                <p>Nenhum lote encontrado</p>"],
  ],
  'src/components/expedicao/painel-logistico/AlertsPanel.jsx': [
    ["            {!contextoValido ? 'Selecione grupo/empresa para visualizar alertas.' : 'Seu perfil não tem permissão para visualizar alertas.'}", "            {!contextoValido ? 'Selecione grupo/empresa para visualizar alertas.' : 'Seu perfil nao tem permissao para visualizar alertas.'}"],
  ],
  'src/components/expedicao/painel-logistico/BottlenecksPanel.jsx': [
    ["            {!contextoValido ? 'Selecione grupo/empresa para visualizar gargalos.' : 'Seu perfil não tem permissão para visualizar gargalos.'}", "            {!contextoValido ? 'Selecione grupo/empresa para visualizar gargalos.' : 'Seu perfil nao tem permissao para visualizar gargalos.'}"],
  ],
  'src/components/producao/RelatoriosProducao.jsx': [
    ["                <Label htmlFor=\"relatoriosproducao-periodo-inicio\">Período Início</Label>\n                <Input id=\"relatoriosproducao-periodo-inicio\"", "                <Label>Período Início</Label>\n                <Input"],
    ["                <Label htmlFor=\"relatoriosproducao-periodo-fim\">Período Fim</Label>\n                <Input id=\"relatoriosproducao-periodo-fim\"", "                <Label>Período Fim</Label>\n                <Input"],
    ["        <TabsList className=\"bg-white border flex-wrap h-auto\" aria-label=\"Abas de relatórios de produção\">", "        <TabsList className=\"bg-white border flex-wrap h-auto\">"],
    ["              <Table aria-label=\"Tabela de relatórios de produção\">", "              <Table>"],
    ["                  <p role=\"status\" aria-live=\"polite\">Nenhum apontamento registrado</p>", "                  <p>Nenhum apontamento registrado</p>"],
  ],
  'src/components/portal/ChamadosCliente.jsx': [
    ["        throw new Error('Contexto de Grupo e Empresa obrigatório para consultar chamados.');", "        throw new Error('Contexto de Grupo e Empresa obrigatorio para consultar chamados.');"],
    ["        throw new Error('Contexto de Grupo e Empresa obrigatório para abrir chamado.');", "        throw new Error('Contexto de Grupo e Empresa obrigatorio para abrir chamado.');"],
    ["                <Label htmlFor=\"chamadoscliente-categoria\">Categoria *</Label>", "                <Label>Categoria *</Label>"],
    ["                  <SelectTrigger id=\"chamadoscliente-categoria\">", "                  <SelectTrigger>"],
    ["                <Label htmlFor=\"chamadoscliente-prioridade\">Prioridade *</Label>", "                <Label>Prioridade *</Label>"],
    ["                  <SelectTrigger id=\"chamadoscliente-prioridade\">", "                  <SelectTrigger>"],
    ["                <Label htmlFor=\"chamadoscliente-titulo\">Título *</Label>\n                <Input id=\"chamadoscliente-titulo\"", "                <Label>Título *</Label>\n                <Input"],
    ["                <Label htmlFor=\"chamadoscliente-descricao-detalhada\">Descrição Detalhada *</Label>\n                <Textarea id=\"chamadoscliente-descricao-detalhada\"", "                <Label>Descrição Detalhada *</Label>\n                <Textarea"],
    ["                  placeholder=\"Descreva o problema com o máximo de detalhes possível…\"", "                  placeholder=\"Descreva o problema com o máximo de detalhes possível...\""],
    ["          <Table className=\"w-full\" aria-label=\"Tabela Chamados cliente\">", "          <Table className=\"w-full\">"],
    ["              <p className=\"font-semibold\" role=\"status\" aria-live=\"polite\">Nenhum chamado aberto</p>", "              <p className=\"font-semibold\">Nenhum chamado aberto</p>"],
  ],
  'src/components/chatbot/DashboardAtendente.jsx': [
    ["          Selecione grupo/empresa e confirme permissão de atendimento para visualizar o painel do atendente.", "          Selecione grupo/empresa e confirme permissao de atendimento para visualizar o painel do atendente."],
    ["              className=\"h-1 mt-1\" aria-label=\"Progresso do indicador do atendente\" />", "              className=\"h-1 mt-1\" \n            />"],
    ["              className=\"h-2\" aria-label=\"Progresso do indicador do atendente (2)\" />", "              className=\"h-2\" \n            />"],
    ["              className=\"h-2\" aria-label=\"Progresso do indicador do atendente (3)\" />", "              className=\"h-2\" \n            />"],
  ],
  'src/pages/DashboardCorporativo.jsx': [
    ["              <Building2 className=\"w-8 h-8 text-blue-600\" aria-hidden />", "              <Building2 className=\"w-8 h-8 text-blue-600\" />"],
    ["              <SelectTrigger className=\"w-48\" aria-label=\"Selecionar período do dashboard corporativo\">\n                <Calendar className=\"w-4 h-4 mr-2\" aria-hidden />\n                <SelectValue placeholder=\"Selecione o período…\" />", "              <SelectTrigger className=\"w-48\">\n                <Calendar className=\"w-4 h-4 mr-2\" />\n                <SelectValue placeholder=\"Selecione o período\" />"],
    ["              <SelectTrigger className=\"w-48\" aria-label=\"Filtrar dashboard corporativo por empresa\">\n                <Building2 className=\"w-4 h-4 mr-2\" aria-hidden />\n                <SelectValue placeholder=\"Filtrar por empresa…\" />", "              <SelectTrigger className=\"w-48\">\n                <Building2 className=\"w-4 h-4 mr-2\" />\n                <SelectValue placeholder=\"Filtrar por empresa\" />"],
    ["          <TabsList className=\"bg-white border shadow-sm w-full flex-wrap h-auto\" aria-label=\"Abas do dashboard corporativo\">", "          <TabsList className=\"bg-white border shadow-sm w-full flex-wrap h-auto\">"],
  ],
  'src/components/cadastros/DashboardCanaisOrigem.jsx': [
    ["              Selecione grupo ou empresa e confirme permissão para visualizar canais de origem.", "              Selecione grupo ou empresa e confirme permissao para visualizar canais de origem."],
    ["                        <Progress value={participacao} className=\"h-2\" aria-label=\"Progresso do canal de origem\" />", "                        <Progress value={participacao} className=\"h-2\" />"],
    ["                          <Progress value={metrica.taxaConversao} className=\"flex-1 h-2\" aria-label=\"Progresso do canal de origem (2)\" />", "                          <Progress value={metrica.taxaConversao} className=\"flex-1 h-2\" />"],
  ],
  'src/components/cadastros/HistoricoProduto.jsx': [
    ["              <p className=\"text-sm\" role=\"status\" aria-live=\"polite\">Sem dados de movimentação ainda</p>", "              <p className=\"text-sm\">Sem dados de movimentação ainda</p>"],
  ],
  'src/components/producao/DashboardRefugoIA.jsx': [
    ["                <p className=\"text-sm\" role=\"status\" aria-live=\"polite\">Sem dados de refugo por operador</p>", "                <p className=\"text-sm\">Sem dados de refugo por operador</p>"],
    ["                <p className=\"text-sm\" role=\"status\" aria-live=\"polite\">Sem dados de refugo por bitola</p>", "                <p className=\"text-sm\">Sem dados de refugo por bitola</p>"],
  ],
};

const hashes = [
  ['src/components/auditoria/LogsAuditoria.jsx','4ebe9829a13631b0634609bcafad48744f71c498ff7d2d1488ca08b9f6580e5f'],
  ['src/components/expedicao/SeparacaoConferencia.jsx','b7547df396903af2ed542c18186891c8b6e5932d915f6677db700d9d7b76f70e'],
  ['src/components/expedicao/painel-logistico/ControlsBar.jsx','a52ba3fde12196a19cbbbb90251bb64ad423af80045ffd2dbb7b374902c00e81'],
  ['src/pages/Agenda.jsx','be2f25c0c25fc4048e9c133f8acd2dfa9c0068432003cd23aad9ec7958f58566'],
  ['src/pages/Relatorios.jsx','77f4036cb1c0fa5fdaefb96bff7483b2fc11d607be97139aa138891a80e7d4ee'],
  ['src/components/chatbot/MonitorSLA.jsx','1c502a26db270d419e5b58ac9afaee7bc82b818a01a8098ca89f53635698a006'],
  ['src/components/comercial/MonitoramentoCanaisRealtime.jsx','9c53a8836a3958abd3d2948c95eb691e9d74f16d063ca62a18d648f119856dff'],
  ['src/components/estoque/ControleLotesValidade.jsx','2be7914bbf1697d54f4610730e5f4c4077068f73cff615c2def39bb9c934901b'],
  ['src/components/expedicao/painel-logistico/AlertsPanel.jsx','28a3289b866db08bda07a3c589ddd14a6c1a5b10117910ef0b6d80163845a214'],
  ['src/components/expedicao/painel-logistico/BottlenecksPanel.jsx','ec3181c6ace8a34d0e6acffd6d041ee4c51553137593d7b2696d031f0c6b4645'],
  ['src/components/producao/RelatoriosProducao.jsx','723d550c7191303284206d36395eaffa4a87303ffc294a1ecd3c6ee76fd1ecbf'],
  ['src/components/portal/ChamadosCliente.jsx','6c06bd3e4e5faffc2744d2f30a732e498466321e188e68274fc2577e0c061b88'],
  ['src/components/chatbot/DashboardAtendente.jsx','ea837f257d99bb269547b841e80b395f9714a5ca3d9397070c05ba19be80997e'],
  ['src/components/crm/FunilVendasAvancado.jsx','f06224b74b17273cf6f10edb54d4c8bab18574990e7f968b0b9e674130ffa588'],
  ['src/pages/DashboardCorporativo.jsx','5b7e965aa4955815f753684167f36221e5b9d985355ec125603044e7919248de'],
  ['src/components/cadastros/DashboardCanaisOrigem.jsx','5753ef70c87aeb32d6f25e4be14892b88cf1aaf6bfd137fcd6c6dabbfc050dfb'],
  ['src/components/cadastros/HistoricoProduto.jsx','bfdd237c2e172268d275a6727778f72ad229b34f77057860525a87c5aa054c2c'],
  ['src/components/producao/DashboardRefugoIA.jsx','65e14a60239cbf60dee4ed080cf43e3c874d23187663497bb5fd0c70dac7192e'],
];
const read=file=>fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
const emit=source=>ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.React,removeComments:true}}).outputText;
const hash=source=>crypto.createHash('sha256').update(emit(source)).digest('hex');
function find(file,predicate){const tree=ts.createSourceFile(file,read(file),ts.ScriptTarget.Latest,true,ts.ScriptKind.JSX),found=[];function visit(node){if(predicate(node,tree))found.push(node);ts.forEachChild(node,visit);}visit(tree);return{tree,found};}
const evaluate=(expression,deps)=>new Function(...Object.keys(deps),`return (${expression});`)(...Object.values(deps));
for(const [file,beforeHash]of hashes)test(`${file}: exact primitive boundary edits only; remainder equals stage44`,()=>{
  let source=read(file);
  for(const [current,previous] of reviewedUi[file] || []){
    assert.equal(source.split(current).length,2,current);
    source=source.replace(current,()=>previous);
  }
  assert.equal(hash(primitiveUiBoundaryRemainder(file,source)),beforeHash);
});
test('thirteen actual checkbox callbacks preserve booleans and map indeterminate to false without losing other fields',()=>{
  const counts={'src/components/auditoria/LogsAuditoria.jsx':3,'src/components/expedicao/SeparacaoConferencia.jsx':5,'src/pages/Agenda.jsx':4,'src/pages/Relatorios.jsx':1};let total=0;
  for(const [file,count]of Object.entries(counts)){
    const {tree,found}=find(file,node=>ts.isJsxAttribute(node)&&node.name.getText()==='onCheckedChange'&&node.initializer?.getText().includes('=== true'));
    assert.equal(found.length,count);total+=count;
    for(const attribute of found)for(const checked of [true,false,'indeterminate',undefined,null,'true',1]){
      const values=[],state={synthetic:'retained'},set=value=>values.push(value);
      const deps={setFiltroCritico:set,setShowDescricao:set,setShowIP:set,setChecklist:set,checklist:state,setEventoForm:set,eventoForm:state,setAgendamentoForm:set,agendamentoForm:state};
      evaluate(attribute.initializer.expression.getText(tree),deps)(checked);assert.equal(values.length,1);
      const value=values[0];if(typeof value==='object'){assert.equal(value.synthetic,'retained');const fields=Object.entries(value).filter(([key])=>key!=='synthetic');assert.equal(fields.length,1);assert.equal(fields[0][1],checked===true);}else assert.equal(value,checked===true);
    }
  }
  assert.equal(total,13);
});
test('indeterminate cannot complete the existing separation checklist',()=>{
  const file='src/components/expedicao/SeparacaoConferencia.jsx';const {tree,found}=find(file,node=>ts.isJsxAttribute(node)&&node.name.getText()==='onCheckedChange');
  let checklist={conferiu_quantidade:true,conferiu_qualidade:true,conferiu_embalagem:true,conferiu_etiquetas:true,conferiu_documentos:true};
  assert.equal(assertSeparacaoChecklist(checklist),true);
  for(const attribute of found){const prior={...checklist};evaluate(attribute.initializer.expression.getText(tree),{checklist:prior,setChecklist:value=>{checklist=value;}})('indeterminate');assert.throws(()=>assertSeparacaoChecklist(checklist),/incompleto/);checklist=prior;}
});
test('dialog state accepts only closed/rules/simulation values and keeps its original false initializer',()=>{
  const file='src/components/expedicao/painel-logistico/ControlsBar.jsx';const {tree,found}=find(file,node=>ts.isVariableDeclaration(node)&&node.name.getText()==='[open, setOpen]');assert.equal(found.length,1);
  const node=found[0];assert.ok(ts.isArrowFunction(node.initializer.arguments[0]));assert.equal(node.initializer.arguments[0].body.getText(tree),'false');
  const source=`import React from 'react';\n${node.parent.parent.getFullText(tree)}\nsetOpen(true);setOpen(false);setOpen('sim');\nsetOpen('other');\nsetOpen(1);\nconst rules=open===true, simulation=open==='sim';\n`;
  const filename=path.resolve('tests/synthetic-dialog-state.js'),options={allowJs:true,checkJs:true,noEmit:true,target:ts.ScriptTarget.ESNext,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,skipLibCheck:true};
  const host=ts.createCompilerHost(options),readFile=host.readFile;host.readFile=file=>path.resolve(file)===filename?source:readFile(file);
  const errors=ts.createProgram([filename],options,host).getSemanticDiagnostics().filter(e=>e.file&&path.resolve(e.file.fileName)===filename);assert.equal(errors.length,2,errors.map(e=>ts.flattenDiagnosticMessageText(e.messageText,'\n')).join('\n'));
  for(const value of [false,true,'sim'])assert.deepEqual([value===true,value==='sim'],value===false?[false,false]:value===true?[true,false]:[false,true]);
});
test('four actual tooltip formatters preserve finite values and never invent numeric data for unsupported values',()=>{
  let total=0;
  for(const file of ['src/components/cadastros/DashboardCanaisOrigem.jsx','src/components/cadastros/HistoricoProduto.jsx','src/components/producao/DashboardRefugoIA.jsx']){
    const {tree,found}=find(file,node=>ts.isJsxAttribute(node)&&node.name.getText()==='formatter'&&node.initializer?.getText().includes('Number.isFinite(value)'));
    for(const attribute of found){total++;const fn=evaluate(attribute.initializer.expression.getText(tree),{});
      const previous=evaluate(primitiveUiBoundaryRemainder(file,read(file)).match(/formatter=\{(\(value\) => `[^`]+`)\}/)?.[1]||'()=>null',{});
      for(const value of [0,1.25,-12.5,999999.99]){const result=fn(value);assert.ok(result.includes(value.toFixed(file.endsWith('DashboardRefugoIA.jsx')?1:2)));if(!file.endsWith('DashboardRefugoIA.jsx'))assert.equal(result,previous(value));}
      for(const value of [NaN,Infinity,-Infinity,'12',[],[1],null,undefined]){const result=fn(value);assert.ok(result.includes('-'));assert.equal(/NaN|Infinity|undefined|null/.test(result),false);}
    }
  }
  assert.equal(total,4);
});
test('six actual native Date operand conversions preserve timestamps, invalid dates and rounded durations',()=>{
  let count=0;const values=['2024-02-29T12:00:00Z','2024-11-03T01:30:00-04:00','2024-11-03T01:30:00-05:00','invalid','1970-01-01',0,-86400000];
  for(const edits of Object.values(primitiveUiEdits))for(const [after,before]of edits)if(after.includes('.getTime()')&&!after.startsWith('!')){
    count++;for(const value of values){const date=new Date(value),now=new Date('2026-10-20T12:00:00Z'),deps={agora:now,ultimaAtualizacao:date,dataValidade:date,hoje:now,now,prev:date,tsPronto:date,saida:date};const a=evaluate(after,deps),b=evaluate(before,deps);assert.ok(Object.is(a,b));for(const unit of [1000,36e5,86400000])for(const round of [Math.floor,Math.round])assert.ok(Object.is(round(a/unit),round(b/unit)));}
  }
  assert.equal(count,6);
});
test('numeric coercions in five indicator expressions and seven parseFloat calls preserve values and thresholds',()=>{
  const files=['src/components/chatbot/MonitorSLA.jsx','src/components/crm/FunilVendasAvancado.jsx','src/components/producao/RelatoriosProducao.jsx','src/components/chatbot/DashboardAtendente.jsx','src/pages/DashboardCorporativo.jsx'];let numbers=0,parses=0;
  for(const file of files){const {tree,found}=find(file,node=>ts.isBinaryExpression(node)&&ts.isCallExpression(node.left)&&node.left.expression.getText()==='Number'||ts.isCallExpression(node)&&node.expression.getText()==='parseFloat'&&node.arguments[0]?.getText().startsWith('String('));
    for(const node of found){const expression=node.getText(tree),number=ts.isBinaryExpression(node);number?numbers++:parses++;
      const previous=number?expression.replace(/Number\(([^)]+)\)/,'$1'):expression.replace(/parseFloat\(String\((.*)\)\)/,'parseFloat($1)');
      for(const value of [0,1,-1,5,20,100,'0','5.5','20.0','invalid','',NaN,Infinity]){const deps={metricas:{tfrMedio:value,trMedio:value,taxaConversao:value,tempoMedioResposta:value},metasSLA:{tempo_primeira_resposta_minutos:2,tempo_resolucao_minutos:4},variacaoCusto:value,taxaRefugo:value,otd:value};assert.ok(Object.is(evaluate(expression,deps),evaluate(previous,deps)));}
    }
  }
  assert.equal(numbers,5);assert.equal(parses,7);
});
test('rating prompt and Agenda date predicate retain their original accepted inputs without type assertions',()=>{
  const rating='src/components/portal/ChamadosCliente.jsx',r=find(rating,node=>ts.isIfStatement(node)&&node.expression.getText().includes('Number(nota)'));assert.equal(r.found.length,1);
  const current=r.found[0].expression.getText(r.tree),previous=current.replaceAll('Number(nota)','nota');for(const nota of [null,'','0','1','1.5','5','6','bad','Infinity',' 2 '])assert.ok(Object.is(evaluate(current,{nota}),evaluate(previous,{nota})));
  const agenda='src/pages/Agenda.jsx',a=find(agenda,node=>ts.isIfStatement(node)&&node.expression.getText()==='!Number.isNaN(parsed.getTime())');assert.equal(a.found.length,1);
  for(const value of ['invalid','2026-10-20','2024-02-29',0,null,undefined]){const parsed=new Date(value);assert.equal(evaluate(a.found[0].expression.getText(a.tree),{parsed}),!isNaN(parsed));}
});
test('exact boundary helper cannot hide missing, duplicate, reordered formulas or unrelated executable changes',()=>{
  assert.equal(hashes.length,18);assert.equal(Object.keys(primitiveUiEdits).length,18);
  for (const [file, edits] of Object.entries(primitiveUiEdits)) {
    const source = read(file);
    const [after] = edits[0];
    const reviewed = file === 'src/pages/Agenda.jsx' && source.includes('parseAgendaEventDate')
      ? 'formatAgendaEventDate, formatAgendaDate, parseAgendaDate, parseAgendaEventDate'
      : after;
    assert.ok(source.includes(reviewed), `Missing mutation target in ${file}`);
    assert.throws(() => primitiveUiBoundaryRemainder(file, source.replace(reviewed, 'SYNTHETIC_MISSING')));
    assert.throws(() => primitiveUiBoundaryRemainder(file, source + '\n' + reviewed));
  }
  const [file,beforeHash]=hashes[0];assert.notEqual(hash(primitiveUiBoundaryRemainder(file,read(file))+'\nthrow new Error("synthetic unrelated edit");'),beforeHash);
});

test('#348 recovery exclusions reject missing/duplicated hunks and preserve the original full-page remainder hash',()=>{
  const file='src/pages/Relatorios.jsx',source=read(file),beforeHash=hashes.find(([name])=>name===file)[1];
  assert.equal(hash(primitiveUiBoundaryRemainder(file,source)),beforeHash);
  for(const [after] of reportRecoveryEdits) {
    assert.throws(()=>primitiveUiBoundaryRemainder(file,source.replace(after,'')));
    assert.throws(()=>primitiveUiBoundaryRemainder(file,source+'\n'+after));
  }
  assert.notEqual(hash(primitiveUiBoundaryRemainder(file,source+'\nthrow new Error("synthetic unauthorized edit");')),beforeHash);
});

test('Dashboard Corporativo preserva zero de Produtos e rejeita contagem inválida', async () => {
  const file = 'src/pages/DashboardCorporativo.jsx';
  const { tree, found } = find(file, node => ts.isObjectLiteralExpression(node)
    && node.properties.some(prop => prop.name?.getText() === 'queryKey' && prop.getText().includes('produtos-count-corp')));
  assert.equal(found.length, 1);
  const query = found[0].properties.find(prop => prop.name?.getText() === 'queryFn').initializer.getText(tree);
  const run = count => evaluate(query, {
    isHttpBackendMode: false,
    base44: { functions: { invoke: async (name, payload) => {
      assert.equal(name, 'countEntities');
      assert.deepEqual(payload, { entityName: 'Produto', filter: { group_id: 'synthetic' } });
      return { data: { count } };
    } } },
    scopeFilter: { group_id: 'synthetic' },
  })({ signal: new AbortController().signal });
  assert.equal(await run(0), 0);
  assert.equal(await run(12), 12);
  for (const value of [null, undefined, '0', -1, 1.5]) await assert.rejects(run(value), /READ_COUNT_UNAVAILABLE/);
  const session = { token: 'synthetic', actorId: 'actor', groupId: 'group', empresaId: 'CPA' };
  let current = session;
  let requests = 0;
  const http = evaluate(query, {
    isHttpBackendMode: true,
    readErpHttpSession: () => current,
    sessaoProdutos: session,
    grupoProdutos: 'group',
    empresaProdutos: 'CPA',
    getHttpProdutoApi: () => ({
      listCatalogPage: async options => {
        requests += 1;
        assert.equal(options.limit, 1);
        assert.equal(options.offset, 0);
        if (requests === 2) current = { ...session, empresaId: '3Z' };
        return { meta: { total: 0 } };
      },
    }),
  });
  const options = { signal: new AbortController().signal };
  assert.equal(await http(options), 0);
  await assert.rejects(http(options), /CONTEXT_CHANGED/);
  await assert.rejects(http(options), /CONTEXT_CHANGED/);
  assert.equal(requests, 2);
});

test('Corporativo mostra apenas o resumo do escopo selecionado e distingue zero de falha', () => {
  const source = read('src/pages/DashboardCorporativo.jsx');
  const logic = source.slice(source.indexOf('  const resumoOficial ='), source.indexOf('  const { data: pedidos'));
  const values = source.slice(source.indexOf('  const valorKpi ='), source.indexOf('  const totalEmpresas ='));
  const run = (overrides) => {
    const inputs = {
      resumoNoContexto: true, pedidoScope: {}, empresaSelecionada: 'todas', estaNoGrupo: true,
      grupoProdutos: 'group', empresaProdutos: null, carregandoPermissoes: false, podeVerResumo: true, isHttpBackendMode: true,
      totalVendas: 120, totalPedidos: 2, ticketMedio: 60, normalizePedidoResumoContract: data => data,
      resumoQuery: { data: { totalVendas: 160, quantidade: 2, ticketMedio: 80, empresas: [
        { empresa_id: 'CPA', valor_total: 160, quantidade: 2, ticket_medio: 80 },
        { empresa_id: '3Z', valor_total: 0, quantidade: 0, ticket_medio: 0 },
      ] } }, ...overrides,
    };
    return new Function(...Object.keys(inputs), logic + values
      + 'return [valorKpi, pedidosKpi, ticketKpi, estadoResumo];')(...Object.values(inputs));
  };
  assert.deepEqual(run().slice(0, 3), [160, 2, 80]);
  assert.deepEqual(run({ empresaSelecionada: '3Z' }).slice(0, 3), [0, 0, 0]);
  assert.deepEqual(run({ empresaSelecionada: 'externa' }), [undefined, undefined, undefined, 'Acesso restrito']);
  assert.deepEqual(run({ estaNoGrupo: false, empresaProdutos: 'CPA' }).slice(0, 3), [160, 2, 80]);
  assert.deepEqual(run({ resumoQuery: { isError: true, error: { status: 403 } } }),
    [undefined, undefined, undefined, 'Acesso restrito']);
  assert.deepEqual(run({ resumoQuery: { isError: true, error: { status: 503 } } }),
    [undefined, undefined, undefined, 'Indisponível']);
  assert.deepEqual(run({ resumoQuery: { isPending: true } }),
    [undefined, undefined, undefined, 'Carregando']);
  assert.deepEqual(run({ isHttpBackendMode: false }).slice(0, 3), [120, 2, 60]);
});

test('Comparativo corporativo usa valores oficiais e restringe o gráfico à Empresa selecionada', () => {
  const source = read('src/pages/DashboardCorporativo.jsx');
  const logic = source.slice(source.indexOf('  const resumoComparativo ='), source.indexOf('  // Evolução Mensal'));
  const run = new Function('resumoVisivel', 'empresaFiltrada', 'empresaSelecionada', 'isHttpBackendMode',
    'empresasDoGrupo', 'faturamentoPorEmpresa', logic + 'return { dadosEmpresa, totalDistribuicao };');
  const empresas = [{ id: 'CPA', nome_fantasia: 'CPA' }, { id: '3Z', nome_fantasia: '3Z' }];
  const resumo = { empresas: [{ empresa_id: 'CPA', valor_total: 160 }, { empresa_id: '3Z', valor_total: 0 }] };
  assert.deepEqual(run(resumo, false, 'todas', true, empresas, { CPA: 120 }), {
    dadosEmpresa: [{ empresa: 'CPA', valor: 160 }, { empresa: '3Z', valor: 0 }], totalDistribuicao: 160,
  });
  assert.deepEqual(run(resumo, true, '3Z', true, empresas, { CPA: 120 }), {
    dadosEmpresa: [{ empresa: '3Z', valor: 0 }], totalDistribuicao: 0,
  });
  assert.deepEqual(run(null, false, 'todas', true, empresas, { CPA: 120 }), {
    dadosEmpresa: [], totalDistribuicao: 0,
  });
});
