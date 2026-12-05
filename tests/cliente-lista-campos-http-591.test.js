/**
 * #591 — grade Cadastros/Comercial Cliente deve exibir campos do contrato HTTP
 * (documento/email/telefone/celular), não só nome.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {clienteNavigationRemainder,clienteDocumentDisplayHunks} from './helpers/clienteNavigationRemainder.js';

const read = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

test('V24: codigo ausente nunca vira nome, sem perder codigo zero ou zeros a esquerda', () => {
  const src = read('src/components/cadastros/VisualizadorUniversalEntidadeV24.jsx');
  const start = src.indexOf('const LABEL_FALLBACKS =');
  const end = src.indexOf('// ─── helpers', start);
  const display = Function(src.slice(start, end) + ';return getDisplayValue;')();
  for (const codigo of [null, undefined, '']) {
    assert.equal(display({ codigo, razao_social: 'Empresa exemplo' }, { field: 'codigo' }, true), codigo);
  }
  assert.equal(display({ codigo: '001' }, { field: 'codigo' }, true), '001');
  assert.equal(display({ codigo: 0 }, { field: 'codigo' }, true), 0);
  assert.equal(display({ descricao: 'Rotulo existente' }, { field: 'nome' }, true), 'Rotulo existente');
});

test('Grade: peel exato preserva guarda ancestral e rejeita adulteracao',()=>{
  const source=read('src/components/cadastros/VisualizadorUniversalEntidadeV24.jsx');
  const original=clienteNavigationRemainder(source);
  for(const [after]of clienteDocumentDisplayHunks)
    for(const forged of ['',after+after,after.replace(/\S/,'!')])
      assert.throws(()=>clienteNavigationRemainder(source.replace(after,forged)));
  assert.notEqual(clienteNavigationRemainder(source+'\n// OUTSIDE_DISPLAY\n'),original);
});

test('Bloco1 Pessoas: Cliente lista documento + contatos escalares', () => {
  const src = read('src/components/cadastros/blocks/Bloco1Pessoas.jsx');
  assert.match(src, /k: 'Cliente'/);
  assert.match(src, /documento/);
  assert.match(src, /email/);
  assert.match(src, /telefone/);
  assert.match(src, /celular/);
});

test('Bloco1 Pessoas: Abrir Cliente não usa data-permission que mascara canViewEntity (cartão morto)', () => {
  const src = read('src/components/cadastros/blocks/Bloco1Pessoas.jsx');
  assert.match(src, /data-tile-state=\{tileState\}/);
  assert.match(src, /data-tile-entity=\{k\}/);
  assert.match(src, /hasPermission\('Cadastros', entidade, 'visualizar'\)/);
  // Botão Abrir: gate via canViewEntity + disabled; sem data-permission no Button
  const marker = 'data-action={`Cadastros.${k}.abrir`}';
  const actionIdx = src.lastIndexOf(marker);
  assert.ok(actionIdx > 0, 'data-action Abrir ausente');
  const btnStart = src.lastIndexOf('<Button', actionIdx);
  assert.ok(btnStart >= 0 && btnStart < actionIdx, 'Button Abrir ausente');
  const openBtn = src.slice(btnStart, src.indexOf('</Button>', actionIdx));
  assert.match(openBtn, /Abrir \$\{t\}/);
  assert.doesNotMatch(openBtn, /data-permission=/);
});

test('GerenciarContatosClienteForm: labels associados + type/autocomplete (web-design-guidelines)', () => {
  const src = read('src/components/cadastros/GerenciarContatosClienteForm.jsx');
  assert.match(src, /htmlFor="cliente-contato-nome"/);
  assert.match(src, /htmlFor="cliente-contato-valor"/);
  assert.match(src, /type=\{novoContato\.tipo === 'E-mail' \? 'email' : 'tel'\}/);
  assert.match(src, /autoComplete=\{novoContato\.tipo === 'E-mail' \? 'email' : 'tel'\}/);
  assert.match(src, /spellCheck=\{false\}/);
  assert.match(src, /placeholder=\{novoContato\.tipo === 'E-mail' \? 'email@exemplo\.com…' : '\(11\) 99999-9999…'\}/);
});

test('PedidoTimelineFluxo: contexto empresa sempre visível (nome, grupo, id ou ausente)', () => {
  const src = read('src/components/comercial/PedidoTimelineFluxo.jsx');
  assert.match(src, /data-block="central360-empresa-responsavel"/);
  assert.match(src, /data-empresa-contexto=/);
  assert.match(src, /Contexto: Grupo \(NF-e exige Empresa\)/);
  assert.match(src, /Empresa não definida no contexto/);
  assert.match(src, /proximaAcao\.blockedReason/);
});

test('Cadastros blocos 2–6: Abrir sem data-permission + data-tile-state (mesmo gate do Bloco1)', () => {
  const files = [
    'src/components/cadastros/blocks/Bloco2Produtos.jsx',
    'src/components/cadastros/blocks/Bloco3Financeiro.jsx',
    'src/components/cadastros/blocks/Bloco4Logistica.jsx',
    'src/components/cadastros/blocks/Bloco5Organizacional.jsx',
    'src/components/cadastros/blocks/Bloco6Tecnologia.jsx',
  ];
  for (const file of files) {
    const src = read(file);
    assert.match(src, /data-tile-state=\{tileState\}/, file);
    assert.match(src, /data-tile-entity=\{k\}/, file);
    // Botões Abrir: data-action *.abrir deve estar DENTRO de <Button>…</Button> (não no Card)
    let from = 0;
    let foundOpen = 0;
    while (true) {
      const idx = src.indexOf('data-action={`Cadastros.', from);
      const idxAlt = src.indexOf('data-action="Cadastros.', from);
      const actionIdx = idx >= 0 && (idxAlt < 0 || idx < idxAlt) ? idx : idxAlt;
      if (actionIdx < 0) break;
      const btnStart = src.lastIndexOf('<Button', actionIdx);
      const closedBefore = src.lastIndexOf('</Button>', actionIdx);
      // data-action no Card fica entre o </Button> anterior e o próximo <Button>
      if (btnStart < 0 || closedBefore > btnStart) {
        from = actionIdx + 1;
        continue;
      }
      const btnEnd = src.indexOf('</Button>', actionIdx);
      if (btnEnd < 0 || actionIdx > btnEnd) {
        from = actionIdx + 1;
        continue;
      }
      const btn = src.slice(btnStart, btnEnd);
      if (!/\.abrir[`"]/.test(btn)) {
        from = btnEnd + 1;
        continue;
      }
      assert.doesNotMatch(btn, /data-permission=/, `${file} Abrir ainda tem data-permission`);
      assert.match(btn, /data-tile-state=/, `${file} Abrir sem data-tile-state`);
      foundOpen += 1;
      from = btnEnd + 1;
    }
    assert.ok(foundOpen >= 1, `${file} sem botão Abrir com data-action`);
  }
});

test('OrcamentosTab: mensagem oficial do corpo HTTP precede fallbacks de status na conversão', () => {
  const src = read('src/components/comercial/OrcamentosTab.jsx');
  const start = src.indexOf('const errorMessage = (error) =>');
  const end = src.indexOf('let orcamentoSessionSequence', start);
  assert.ok(start > 0 && end > start);
  const fn = src.slice(start, end);
  assert.match(fn, /body\?\.error\?\.message/);
  assert.match(fn, /if \(official\) return official;/);
  // official antes dos fallbacks 403/409
  assert.ok(fn.indexOf('if (official) return official;') < fn.indexOf("error?.status === 403"));
  assert.ok(fn.indexOf('if (official) return official;') < fn.indexOf("error?.status === 409"));
  assert.match(src, /data-testid="orcamento-conversion-error"/);
});

test('PedidoCanonicoPanel: mensagem oficial do corpo HTTP precede fallbacks de status', () => {
  const src = read('src/components/comercial/PedidoCanonicoPanel.jsx');
  const start = src.indexOf('const message = (error) =>');
  const end = src.indexOf('export default function PedidoCanonicoPanel', start);
  assert.ok(start > 0 && end > start);
  const fn = src.slice(start, end);
  assert.match(fn, /body\?\.error\?\.message/);
  assert.match(fn, /if \(official\) return official;/);
  assert.ok(fn.indexOf('if (official) return official;') < fn.indexOf("error?.status === 403"));
  assert.match(src, /data-testid="pedido-form-error"/);
});

test('PedidoTimelineFluxo: motivo de etapa bloqueada visível mesmo em compact', () => {
  const src = read('src/components/comercial/PedidoTimelineFluxo.jsx');
  assert.match(src, /data-timeline-stage-motivo=\{stage\.key\}/);
  assert.match(src, /\(!compact \|\| !stage\.allowed\) && stage\.hint/);
});

test('Dashboard quickAccess: cards usam shortcutUrls + navigate direto (período/contexto)', () => {
  const dash = read('src/pages/Dashboard.jsx');
  assert.match(dash, /url: dashboardViewModel\.shortcutUrls\?\.comercial \|\| createPageUrl\("Comercial"\)/);
  assert.match(dash, /url: dashboardViewModel\.shortcutUrls\?\.estoque \|\| createPageUrl\("Estoque"\)/);
  assert.match(dash, /url: dashboardViewModel\.shortcutUrls\?\.expedicao \|\| createPageUrl\("Expedicao"\)/);
  assert.match(dash, /url: dashboardViewModel\.shortcutUrls\?\.financeiro \|\| createPageUrl\("Financeiro"\)/);
  assert.match(dash, /<QuickAccessModulesGrid modules=\{quickAccess\} onClick=\{handleNavigateDirect\} \/>/);
  const grid = read('src/components/dashboard/QuickAccessModulesGrid.jsx');
  assert.match(grid, /data-drilldown-url=\{module\.url/);
});

test('FornecedorContatoEnderecoSection: type/autocomplete/placeholders (web-design-guidelines)', () => {
  const src = read('src/components/cadastros/fornecedor/FornecedorFormSections.jsx');
  assert.match(src, /id="email"/);
  assert.match(src, /type="email"/);
  assert.match(src, /autoComplete="email"/);
  assert.match(src, /type="tel"/);
  assert.match(src, /autoComplete="tel"/);
  assert.match(src, /placeholder="contato@empresa\.com\.br…"/);
  assert.match(src, /placeholder="\(11\) 90000-0000…"/);
  assert.match(src, /placeholder="https:\/\/empresa\.com\.br…"/);
});

test('CentralVendas360Shell: contexto Grupo/Empresa visível com data-scope-type', () => {
  const src = read('src/components/comercial/CentralVendas360Shell.jsx');
  assert.match(src, /data-block="central360-contexto"/);
  assert.match(src, /data-scope-type=\{scopeType\}/);
  assert.match(src, /data-contexto-escopo=\{scopeType\}/);
  assert.match(src, /Escopo: Grupo/);
  assert.match(src, /NF-e exige Empresa responsável/);
});

test('ClientesTab Comercial: colunas alinhadas ao MASTER HTTP', () => {
  const src = read('src/components/comercial/ClientesTab.jsx');
  assert.match(src, /documento/);
  assert.match(src, /email/);
  assert.match(src, /telefone/);
  assert.match(src, /celular/);
});

test('V24: documento unificado nao transforma CNPJ em CPF nem repete tres colunas', () => {
  const src = read('src/components/cadastros/VisualizadorUniversalEntidadeV24.jsx');
  const start=src.indexOf('function buildFieldVariants('),end=src.indexOf('// ─── helpers',start);
  assert.ok(start>0&&end>start);
  const display=Function('LABEL_FALLBACKS',src.slice(start,end)+';return getDisplayValue;')([]);
  assert.equal(display({documento:'00000000000000'},{field:'documento'},false),'00000000000000');
  assert.equal(display({documento:'00000000000000'},{field:'cpf'},false),undefined);
  assert.equal(display({documento:'00000000000'},{field:'cnpj'},false),undefined);
  assert.equal(display({cpf:'00000000000',cnpj:null},{field:'cpf'},false),'00000000000');
  assert.equal(display({cnpj:'00000000000000',cpf:null},{field:'cnpj'},false),'00000000000000');
  const block=read('src/components/cadastros/blocks/Bloco1Pessoas.jsx');
  const fields=block.match(/k: 'Cliente'[^\n]+c: \[([^\]]+)\]/)[1].match(/'[^']+'/g).map(x=>x.slice(1,-1));
  assert.deepEqual(fields.filter(f=>['documento','cpf','cnpj','cpf_cnpj'].includes(f)),['documento']);
  assert.ok(fields.includes('cidade')&&fields.includes('uf'));
  assert.match(src, /documento: "CPF\/CNPJ"/);
  assert.match(src, /variants\.concat\(\['documento'/);
  assert.match(src, /telefone\|fone\|celular\|whatsapp/);
});

test('HTTP client hidrata UI a partir do MASTER', () => {
  const src = read('src/api/httpApiClient.js');
  assert.match(src, /hydrateClienteHttpRowForUi/);
  assert.doesNotMatch(src, /withHydratedContatos\(await base\.get/);
});

test('Completo: mapToForm espelha documento; Contatos mostra escalares sem wipe', () => {
  const src = read('src/components/cadastros/CadastroClienteCompleto.jsx');
  assert.match(src, /record\?\.documento \?\? record\?\.cpf_cnpj/);
  assert.match(src, /contatosViewForUi/);
  assert.match(src, /data-fonte="contatos-escalares-http"/);
});
