import {financialCommandPresentationRemainder} from './helpers/financialCommandPresentationRemainder.js';
import {numericPresentationRemainder} from './helpers/numericPresentationRemainder.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import ts from 'typescript';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {nativeDomEdits,nativeDomAttributeRemainder} from './helpers/nativeDomAttributeRemainder.js';
import {mirrorInputAfter,httpMirrorAnnotationRemainder,httpGroupScopeRemainder,httpGroupScopeHunks} from './helpers/httpMirrorAnnotationRemainder.js';
import {iaResponseValidationRemainder} from './helpers/iaResponseValidationRemainder.js';
import {financialUiBoundaryRemainder} from './helpers/financialUiBoundaryRemainder.js';

const hashes = [
  ['src/api/localBase44Client.js','81a4ef9c0c06d920bf967c86b3d6897f060948f65326c7ee1f1bc2ac21768968'],
  ['src/components/crm/crmFormSubmission.js','41b4092ed7321ec1e1aad4d1d2b76ae094426ef5392a3fdb3aeaa164503b2d3f'],
  ['src/components/expedicao/EnvioMensagemAutomatica.jsx','f77697326d67d533d9f6f20c1893694da0f7f7f814a00992ef74de2c7a57ed91'],
  ['src/components/expedicao/painel-logistico/DriverChat.jsx','3d3fc9c650c1285b30305559753a851da0cff19744d811c9f913f0ee94d18ac2'],
  ['src/components/expedicao/financeiro/LogisticaFinanceiroPanel.jsx','5a2fb2ad25ae4f204bd529389b01ff0d0cf2e6f04c75ee53aed0a0115f1ca3f2'],
  ['src/components/comercial/FechamentoFinanceiroTab.jsx','fdcce19b826a521d3e0bc081e6a9309e42ebbe7bf013ebd9eeb3e2e45e2ea853'],
  ['src/components/comercial/LogisticaEntregaTab.jsx','85526d50d098d120296285eba63c6f0afec0eba73949ed36c41a265bf0823b36'],
  ['src/components/financeiro/CartoesACompensar.jsx','a852813df03f95e6a4f37ccda51a93da4aa8f9cd2162926d776b6aa56e4bbe0a'],
  ['src/components/integracoes/TesteTransportadoras.jsx','5ca03813177ce9d914c7c971e18015cf971dddfae5517638a5528f06a71832d5'],
  ['src/components/producao/DocumentosProducao.jsx','3f15f67af0b13b3cf83205646384aba26a4858e4d71e0ec39fcb5beb89247cf2'],
  ['src/components/expedicao/RoteirizacaoInteligente.jsx','b5f8670a896979bf15ce6e15af09b58ba440df1886985f46714829a65dfc5a65'],
];
const read=file=>fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
const emit=source=>ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.React,removeComments:true}}).outputText;
const reviewedPresentation = {
  'src/components/comercial/LogisticaEntregaTab.jsx': [
    ["      toast.error(\"Sem permissão para criar etapa de entrega.\");", "      toast.error(\"Sem permissao para criar etapa de entrega.\");"],
    ["      toast.error(\"Sem permissão para remover etapa de entrega.\");", "      toast.error(\"Sem permissao para remover etapa de entrega.\");"],
    ["      toast.error(\"Configure o endereço de entrega primeiro\");", "      toast.error(\"Configure o endereco de entrega primeiro\");"],
    ["    toast.success(`Data sugerida: ${diasProducao} dias de produção + ${diasFrete} dias de frete`);", "    toast.success(`Data sugerida: ${diasProducao} dias de producao + ${diasFrete} dias de frete`);"],
    ["            <Label>Link do Google Maps (opcional para roteirização precisa)</Label>", "            <Label>Link do Google Maps (opcional para roteirizacao precisa)</Label>"],
    ["                placeholder=\"Cole o link do Google Maps aqui…\"", "                placeholder=\"Cole o link do Google Maps aqui...\""],
    ["                <Button variant=\"outline\" size=\"icon\" onClick={() => window.open(formData.endereco_entrega_principal.mapa_url, \"_blank\", \"noopener,noreferrer\")} aria-label=\"Localização\">\n                  <MapPin className=\"w-4 h-4\"  aria-hidden />", "                <Button variant=\"outline\" size=\"icon\" onClick={() => window.open(formData.endereco_entrega_principal.mapa_url, \"_blank\", \"noopener,noreferrer\")}>\n                  <MapPin className=\"w-4 h-4\" />"],
    ["            <CardTitle className=\"text-base flex items-center gap-2\"><Truck className=\"w-5 h-5 text-orange-600\" />Informações de Frete</CardTitle>", "            <CardTitle className=\"text-base flex items-center gap-2\"><Truck className=\"w-5 h-5 text-orange-600\" />Informacoes de Frete</CardTitle>"],
    ["              <Label>Tipo de Logística *</Label>", "              <Label>Tipo de Logistica *</Label>"],
    ["               aria-label=\"Tipo de logística/frete\">", "              >"],
    ["              <Label htmlFor=\"logisticaentrega-valor-do-frete\">Valor do Frete</Label>\n              <Input id=\"logisticaentrega-valor-do-frete\" type=\"number\" inputMode=\"decimal\" step=\"0.01\" value={freteGratis ? 0 : (formData?.valor_frete || 0)} onChange={(e) => !freteGratis && setFormData(prev => ({ ...prev, valor_frete: parseFloat(e.target.value) || 0 }))} disabled={freteGratis} className={freteGratis ? \"bg-green-50 font-bold text-green-600\" : \"\"} />", "              <Label>Valor do Frete</Label>\n              <Input type=\"number\" step=\"0.01\" value={freteGratis ? 0 : (formData?.valor_frete || 0)} onChange={(e) => !freteGratis && setFormData(prev => ({ ...prev, valor_frete: parseFloat(e.target.value) || 0 }))} disabled={freteGratis} className={freteGratis ? \"bg-green-50 font-bold text-green-600\" : \"\"} />"],
    ["              <Input type=\"date\" aria-label=\"Data prevista de entrega\" value={formData?.data_prevista_entrega || \"\"} onChange={(e) => setFormData(prev => ({ ...prev, data_prevista_entrega: e.target.value }))} />", "              <Input type=\"date\" value={formData?.data_prevista_entrega || \"\"} onChange={(e) => setFormData(prev => ({ ...prev, data_prevista_entrega: e.target.value }))} />"],
    ["            <div><Label htmlFor=\"logisticaentrega-janela-de-entrega-inicio\">Janela de Entrega - Inicio</Label><Input id=\"logisticaentrega-janela-de-entrega-inicio\" type=\"time\" value={formData?.endereco_entrega_principal?.horario_inicio || \"\"} onChange={(e) => setFormData(prev => ({ ...prev, endereco_entrega_principal: { ...(prev?.endereco_entrega_principal || {}), horario_inicio: e.target.value } }))} /></div>\n            <div><Label htmlFor=\"logisticaentrega-janela-de-entrega-fim\">Janela de Entrega - Fim</Label><Input id=\"logisticaentrega-janela-de-entrega-fim\" type=\"time\" value={formData?.endereco_entrega_principal?.horario_fim || \"\"} onChange={(e) => setFormData(prev => ({ ...prev, endereco_entrega_principal: { ...(prev?.endereco_entrega_principal || {}), horario_fim: e.target.value } }))} /></div>", "            <div><Label>Janela de Entrega - Inicio</Label><Input type=\"time\" value={formData?.endereco_entrega_principal?.horario_inicio || \"\"} onChange={(e) => setFormData(prev => ({ ...prev, endereco_entrega_principal: { ...(prev?.endereco_entrega_principal || {}), horario_inicio: e.target.value } }))} /></div>\n            <div><Label>Janela de Entrega - Fim</Label><Input type=\"time\" value={formData?.endereco_entrega_principal?.horario_fim || \"\"} onChange={(e) => setFormData(prev => ({ ...prev, endereco_entrega_principal: { ...(prev?.endereco_entrega_principal || {}), horario_fim: e.target.value } }))} /></div>"],
    ["            rows=\"4\"\n            placeholder=\"Ex: Portaria 2, avisar com 30 min de antecedencia…\"\n            aria-label=\"Instruções de Entrega\"", "            rows=\"4\"\n            placeholder=\"Ex: Portaria 2, avisar com 30 min de antecedencia...\""],
  ],
  "src/components/expedicao/EnvioMensagemAutomatica.jsx": [
    ["            {!contextoValido ? \"Selecione grupo/empresa e entrega para enviar WhatsApp.\" : \"Seu perfil não tem permissão para enviar WhatsApp.\"}", "            {!contextoValido ? \"Selecione grupo/empresa e entrega para enviar WhatsApp.\" : \"Seu perfil nao tem permissao para enviar WhatsApp.\"}"],
    ["              <Label htmlFor=\"enviomensagemautom-ou-escreva-uma-mensagem-personalizada\">Ou escreva uma mensagem personalizada:</Label>\n              <Textarea id=\"enviomensagemautom-ou-escreva-uma-mensagem-personalizada\" value={mensagemCustom} onChange={(e) => setMensagemCustom(e.target.value)} placeholder=\"Digite sua mensagem…\" rows={4} className=\"mt-2\" disabled={disabled} />", "              <Label>Ou escreva uma mensagem personalizada:</Label>\n              <Textarea value={mensagemCustom} onChange={(e) => setMensagemCustom(e.target.value)} placeholder=\"Digite sua mensagem...\" rows={4} className=\"mt-2\" disabled={disabled} />"],
  ],
  "src/components/expedicao/painel-logistico/DriverChat.jsx": [
    ["            {!contextoValido ? \"Selecione grupo/empresa para enviar mensagens.\" : \"Seu perfil não tem permissão para enviar mensagens.\"}", "            {!contextoValido ? \"Selecione grupo/empresa para enviar mensagens.\" : \"Seu perfil nao tem permissao para enviar mensagens.\"}"],
    ["        <Input value={msg} onChange={(e)=>setMsg(e.target.value)} placeholder=\"Escreva uma mensagem…\" className=\"flex-1\" disabled={enviarMutation.isPending || !contextoValido || !canSend} aria-label=\"Escreva uma mensagem…\" />", "        <Input value={msg} onChange={(e)=>setMsg(e.target.value)} placeholder=\"Escreva uma mensagem...\" className=\"flex-1\" disabled={enviarMutation.isPending || !contextoValido || !canSend} />"],
  ],
  'src/components/expedicao/financeiro/LogisticaFinanceiroPanel.jsx': [
    ['Confirma conciliar esta despesa logística?', 'Confirma conciliar esta despesa logistica?'],
    ['confirme permissão para visualizar o financeiro logistico.', 'confirme permissao para visualizar o financeiro logistico.'],
    ['Configuração necessária para gerar títulos', 'Config necessaria para gerar titulos'],
    ['title="Conciliação de Recebimentos"', 'title="Conciliacao de Recebimentos"'],
    ['title="Conciliação de Despesas"', 'title="Conciliacao de Despesas"'],
    ['title="Configuração Padrão"', 'title="Configuracao Padrao"'],
  ],
};
for(const [file,beforeHash] of hashes)test(`${file}: stage45 runtime retained outside exact numeric DOM attributes`,()=>{
  const current = file === 'src/api/localBase44Client.js' ? httpGroupScopeRemainder(read(file)) : read(file);
  const reviewed = numericPresentationRemainder(file,financialCommandPresentationRemainder(file==='src/components/financeiro/CartoesACompensar.jsx'?'CartoesACompensar':'',current));
  const guarded = file === 'src/components/comercial/FechamentoFinanceiroTab.jsx' ? financialUiBoundaryRemainder(file,reviewed) : reviewed;
  let source=nativeDomAttributeRemainder(file,iaResponseValidationRemainder(file,guarded));
  for (const [after, before] of reviewedPresentation[file] ?? []) {
    assert.equal(source.split(after).length - 1, 1, after);
    source = source.replace(after, before);
  }
  if (file === 'src/components/crm/crmFormSubmission.js') {
    // Reconstituir somente a ordem anterior para verificar o hash do restante.
    const reordered = `validateCrmQuoteOrderResult(row,result,scope);
      await invalidate();
      assertCurrent(true);
      return result;`;
    assert.equal(source.split(reordered).length, 2);
    source = source.replace(reordered, 'assertCurrent(true);validateCrmQuoteOrderResult(row,result,scope);await invalidate();return result;');
  }
  assert.equal(crypto.createHash('sha256').update(emit(source)).digest('hex'),beforeHash);
});

test('eleven actual numeric JSX attributes remain native and render identical HTML',()=>{
  let total=0;
  for(const [file,edits] of Object.entries(nativeDomEdits)){
    const tree=ts.createSourceFile(file,read(file),ts.ScriptTarget.Latest,true,ts.ScriptKind.JSX);
    for(const [name,value,count]of edits){
      let found=0;
      function visit(node){
        if(ts.isJsxAttribute(node)&&node.name.getText(tree)===name&&node.initializer&&ts.isJsxExpression(node.initializer)&&node.initializer.expression?.getText(tree)===String(value)){
          const element=node.parent.parent,tag=element.tagName.getText(tree);
          assert.ok(['textarea','td','Input'].includes(tag));
          const native=tag==='Input'?'input':tag;
          assert.equal(renderToStaticMarkup(React.createElement(native,{[name]:value})),renderToStaticMarkup(React.createElement(native,{[name]:String(value)})));
          found++;
        }
        ts.forEachChild(node,visit);
      }
      visit(tree);assert.equal(found,count);total+=found;
    }
  }
  assert.equal(total,11);
});

test('mirror annotation exception rejects missing or duplicate changes and cannot erase executable edits',()=>{
  const file='src/api/localBase44Client.js',source=read(file);
  assert.throws(()=>httpMirrorAnnotationRemainder(source.replace(mirrorInputAfter,'')));
  assert.throws(()=>httpMirrorAnnotationRemainder(source+'\n'+mirrorInputAfter));
  assert.match(httpMirrorAnnotationRemainder(source.replace('if (!groupId) return','if (groupId) return')),/if \(groupId\) return/);
});

test('self-group exact peel rejects missing duplicate or forged scope and preserves outside changes', () => {
  const source = read('src/api/localBase44Client.js');
  for (const [current] of httpGroupScopeHunks) {
    for (const replacement of ['', current + current, current.replace('Group', 'ForeignGroup')]) {
      assert.throws(() => httpGroupScopeRemainder(source.replace(current, replacement)));
    }
  }
  assert.notEqual(httpGroupScopeRemainder(source + '\n// OUTSIDE_SCOPE\n'), httpGroupScopeRemainder(source));
});

test('actual mirror input contract accepts the complete producer projection and rejects invalid fields',()=>{
  const source=`/**\n${mirrorInputAfter}\n */\nfunction mirror(input={}){}\n`
    + `mirror({});\nmirror({groupId:'synthetic-group',empresaId:null,groupName:'Synthetic',empresas:[{id:'synthetic-company',cnpj:null}],perfilAcessoId:'synthetic-profile',permissoes:{'Financeiro.Caixa':['visualizar']},perfilNome:'Synthetic profile'});\n`;
  const invalid=["mirror({groupId:123});","mirror({empresas:[{}]});","mirror({permissoes:'*'});","mirror({empresaId:true});"];
  const first=source.split('\n').length-1,filename=path.resolve('tests/synthetic-mirror-contract.js');
  const options={allowJs:true,checkJs:true,noEmit:true,target:ts.ScriptTarget.ESNext,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,skipLibCheck:true};
  const host=ts.createCompilerHost(options),originalRead=host.readFile;
  host.readFile=file=>path.resolve(file)===filename?source+invalid.join('\n'):originalRead(file);
  const errors=ts.createProgram([filename],options,host).getSemanticDiagnostics().filter(error=>error.file&&path.resolve(error.file.fileName)===filename);
  assert.equal(errors.length,invalid.length,JSON.stringify(errors.map(error=>ts.flattenDiagnosticMessageText(error.messageText,'\n'))));
  assert.deepEqual(errors.map(error=>error.file.getLineAndCharacterOfPosition(error.start).line),invalid.map((_,index)=>first+index));
});

test('delivery date suggestion saves the date and reports both lead times', () => {
  const file = 'src/components/comercial/LogisticaEntregaTab.jsx';
  const ast = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
  let handler;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(ast) === 'sugerirDataEntrega') {
      handler = node.initializer;
    }
    ts.forEachChild(node, visit);
  }
  visit(ast);
  assert.ok(handler);
  const formData = { itens_corte_dobra: [{}] };
  let saved;
  let message;
  const clock = class extends Date {
    constructor() { super(2026, 0, 8, 12); }
  };
  const run = new Function('formData', 'setFormData', 'toast', 'Date', `return (${handler.getText(ast)});`)(
    formData,
    update => { saved = update(formData); },
    { success: value => { message = value; } },
    clock,
  );
  run();
  const expected = new clock();
  expected.setDate(expected.getDate() + 10);
  assert.deepEqual(saved, { ...formData, data_prevista_entrega: expected.toISOString().split('T')[0] });
  assert.match(message, /7 dias de produção \+ 3 dias de frete/);
});
