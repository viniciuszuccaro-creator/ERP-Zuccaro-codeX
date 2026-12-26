import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { toProdutoHttpPayload, validateProdutoPimQuantities, prepareProdutoMediaFile, CAD_FORMAT_POLICY, getProdutoWorkflowActions, getProdutoMediaScanLabel } from '../src/components/cadastros/produto/produtoHttpPolicy.js';

test('V22 apresenta varredura sem confundir CLEAN com liberacao', async () => {
  assert.match(getProdutoMediaScanLabel({ status: 'QUARENTENA' }), /pendente.*quarentena/i);
  assert.match(getProdutoMediaScanLabel({ status: 'QUARENTENA', scan_verdict: 'CLEAN' }), /ainda em quarentena/i);
  assert.match(getProdutoMediaScanLabel({ status: 'QUARENTENA', scan_verdict: 'INFECTED' }), /ameaca.*quarentena/i);
  assert.match(getProdutoMediaScanLabel({ status: 'QUARENTENA', scan_verdict: 'INCONCLUSIVE' }), /pendente.*quarentena/i);
  const section = await readFile(new URL('../src/components/cadastros/produto/ProdutoRelationsDamSection.jsx', import.meta.url), 'utf8');
  assert.match(section, /getProdutoMediaScanLabel\(row\)/);
  assert.doesNotMatch(section, /storage_key|scan_sha256|scan_scanner/);
});

test('workflow V22 expõe somente transicoes permitidas ao perfil e estado atual', () => {
  const denied = { canEdit: false, canApprove: false, canPublish: false, canDeactivate: false };
  assert.deepEqual(getProdutoWorkflowActions('RASCUNHO', denied), []);
  assert.deepEqual(getProdutoWorkflowActions('EM_REVISAO', denied), []);
  assert.deepEqual(getProdutoWorkflowActions('DESCONHECIDO', { canEdit: true }), []);
  assert.deepEqual(getProdutoWorkflowActions('RASCUNHO', { canEdit: true }).map((a) => a.target), ['EM_REVISAO']);
  assert.deepEqual(getProdutoWorkflowActions('EM_REVISAO', { canApprove: true }).map((a) => a.target), ['APROVADO']);
  assert.deepEqual(getProdutoWorkflowActions('APROVADO', { canPublish: true }).map((a) => a.target), ['PUBLICADO']);
  assert.deepEqual(getProdutoWorkflowActions('PUBLICADO', { canDeactivate: true }).map((a) => a.target), ['INATIVO']);
  assert.deepEqual(getProdutoWorkflowActions('INATIVO', { canEdit: true }).map((a) => a.target), ['RASCUNHO']);
});

test('formulario V22 usa RBAC por acao e confirma workflow somente pela resposta do ERP', async () => {
  const form = await readFile(new URL('../src/components/cadastros/ProdutoFormV22_Completo.jsx', import.meta.url), 'utf8');
  const section = await readFile(new URL('../src/components/cadastros/produto/ProdutoRelationsDamSection.jsx', import.meta.url), 'utf8');
  for (const action of ['aprovar-conteudo', 'publicar', 'reprocessar', 'descartar', 'inativar']) assert.match(form, new RegExp(`hasPermission\\('Cadastros', 'Produto', '${action}'\\)`));
  assert.match(section, /updated\?\.workflow_status !== target/);
  assert.match(section, /onWorkflowChanged\?\.\(updated\.workflow_status\)/);
  assert.match(section, /target === 'PUBLICADO' && !window\.confirm/);
  assert.match(section, /data-section="produto-outbox"/);
  assert.match(section, /outboxMetrics|outboxList/);
  assert.match(section, /produtoId/);
  assert.match(section, /Cadastros\.Produto\.reprocessar/);
  assert.match(section, /Cadastros\.Produto\.descartar/);
  // Troca/ausência de Empresa limpa métricas/dead-letter (sem vazamento entre tenants).
  assert.match(section, /if \(!canView \|\| !produtoId \|\| !empresaId\) \{\s*setVariants\(\[\]\);/);
  assert.match(section, /setOutboxMetrics\(null\);\s*setDeadLetters\(\[\]\);/);
});


test('formulario canonico integra secao PIM sem criar tela paralela', async () => {
  const form = await readFile(
    new URL('../src/components/cadastros/ProdutoFormV22_Completo.jsx', import.meta.url),
    'utf8',
  );
  const section = await readFile(
    new URL('../src/components/cadastros/produto/ProdutoPimSection.jsx', import.meta.url),
    'utf8',
  );
  assert.match(form, /ProdutoPimSection/);
  assert.match(form, /descricao_tecnica/);
  assert.match(form, /workflow_status: produto\.workflow_status \|\| 'RASCUNHO'/);
  for (const field of [
    'material',
    'liga',
    'norma_tecnica',
    'descricao_tecnica',
    'descricao_comercial',
    'titulo_seo',
    'embalagem_tipo',
    'multiplo_venda',
    'quantidade_minima_venda',
    'permite_fracionamento',
  ]) {
    assert.match(section, new RegExp(field));
  }
});

test('V22 nao substitui silenciosamente multiplo ou minimo vazios', async () => {
  const section = await readFile(new URL('../src/components/cadastros/produto/ProdutoPimSection.jsx', import.meta.url), 'utf8');
  const form = await readFile(new URL('../src/components/cadastros/ProdutoFormV22_Completo.jsx', import.meta.url), 'utf8');
  assert.match(section, /if \(value === ""\) return ""/);
  assert.match(form, /validateProdutoPimQuantities\(formData\)/);
  assert.match(form, /setAbaAtiva\('ecommerce'\)/);
  for (const [multiple, minimum] of [[1, 0], ['2', '3.5']]) {
    assert.doesNotThrow(() => validateProdutoPimQuantities({ multiplo_venda: multiple, quantidade_minima_venda: minimum }));
  }
  for (const multiple of ['', null, 0, -1, 'abc', Infinity]) {
    assert.throws(() => validateProdutoPimQuantities({ multiplo_venda: multiple, quantidade_minima_venda: 0 }), /Multiplo/);
  }
  for (const minimum of ['', null, -1, 'abc', Infinity]) {
    assert.throws(() => validateProdutoPimQuantities({ multiplo_venda: 1, quantidade_minima_venda: minimum }), /Quantidade minima/);
  }
});

test('Produto V22 bloqueia upload legado quando backend HTTP usa Storage oficial', async () => {
  const form = await readFile(
    new URL('../src/components/cadastros/ProdutoFormV22_Completo.jsx', import.meta.url),
    'utf8',
  );
  const upload = form.slice(form.indexOf('const handleUploadFoto'), form.indexOf('const toggleUnidadeSecundaria'));
  assert.match(form, /import \{ base44, getHttpProdutoApi, isHttpBackendMode, isHttpProdutoEnabled \} from "@\/api\/base44Client"/);
  assert.match(upload, /if \(isHttpBackendMode\)[\s\S]*return;[\s\S]*base44\.integrations\.Core\.UploadFile/);
  assert.match(form, /onChange=\{handleUploadFoto\}[\s\S]*disabled=\{isHttpBackendMode\}/);
  assert.match(form, /disabled=\{isHttpBackendMode \|\| uploadingFoto/);
  assert.match(form, /disabled=\{isHttpBackendMode \|\| gerandoImagem/);
  assert.match(form, /if \(!url\) throw new Error\('Imagem nao gerada'\)/);
});
test('V22 projeta material, liga e norma tecnica sem tenant no body', () => {
  const body = toProdutoHttpPayload({ descricao: 'Chapa sintetica', material: 'Aco',
    liga: 'SAE 1020', norma_tecnica: 'ASTM A36', groupId: 'forjado', empresaId: 'forjada' });
  assert.deepEqual(body, { descricao: 'Chapa sintetica', material: 'Aco',
    liga: 'SAE 1020', norma_tecnica: 'ASTM A36' });
});

test('V22 preserva codigo legado no formulario e no HTTP sem enviar tenant ou dados operacionais', async () => {
  const form = await readFile(new URL('../src/components/cadastros/ProdutoFormV22_Completo.jsx', import.meta.url), 'utf8');
  assert.match(form, /codigo_legado: produto\.codigo_legado \|\| ''/);
  assert.match(form, /data-action="editar-codigo-legado-produto"/);
  assert.match(form, /disabled=\{!contextoValido \|\| \(produto\?\.id \? !podeEditar : !podeCriar\)\}/);
  assert.deepEqual(toProdutoHttpPayload({ descricao: 'Revenda sintetica', codigo_legado: ' 000123 ',
    groupId: 'forjado', empresaId: 'forjada', estoque_atual: 10, preco_venda: 20 }),
  { descricao: 'Revenda sintetica', codigo_legado: '000123' });
  assert.deepEqual(toProdutoHttpPayload({ codigo_legado: '' }, { update: true }), { codigo_legado: null });
  assert.throws(() => toProdutoHttpPayload({ descricao: 'Invalido', codigo_legado: 'x'.repeat(81) }), /Codigo legado invalido/);
  assert.throws(() => toProdutoHttpPayload({ descricao: 'Invalido', codigo_legado: 123 }), /Codigo legado invalido/);
});

test('visualizadores Produto exibem codigo legado e busca local o inclui apos escopo', async () => {
  const viewer = await readFile(new URL('../src/components/cadastros/VisualizadorProdutos.jsx', import.meta.url), 'utf8');
  const stock = await readFile(new URL('../src/components/estoque/ProdutosTab.jsx', import.meta.url), 'utf8');
  const search = await readFile(new URL('../base44/functions/entityListSorted/entry.ts', import.meta.url), 'utf8');
  assert.match(viewer, /camposPrincipais: \['descricao', 'codigo', 'codigo_legado'/);
  assert.match(stock, /camposPrincipais=\{\['codigo', 'codigo_legado'/);
  assert.match(search, /Produto: \['descricao', 'codigo', 'codigo_legado'/);
  assert.match(search, /finalFilter = hasScope \? \{ \$and: \[finalFilter, \{ \$or: orConds \}\] \}/);
});

test('V22 envia null ao limpar campos PIM no update HTTP, sem alterar o create ou outros dominios', () => {
  const cleared = {
    descricao: 'Chapa sintetica', material: '', liga: '', norma_tecnica: '',
    descricao_tecnica: '', descricao_comercial: '', titulo_seo: '',
    descricao_seo: '', embalagem_tipo: '', ncm: '', groupId: 'forjado',
    estoque_atual: 5, preco_venda: 100,
  };
  assert.deepEqual(toProdutoHttpPayload(cleared, { update: true }), {
    descricao: 'Chapa sintetica', material: null, liga: null, norma_tecnica: null,
    descricao_tecnica: null, descricao_comercial: null, titulo_seo: null,
    descricao_seo: null, embalagem_tipo: null,
  });
  assert.deepEqual(toProdutoHttpPayload(cleared), { descricao: 'Chapa sintetica' });
  assert.deepEqual(toProdutoHttpPayload({ descricao: 'Chapa', liga: 'SAE 1020' }, { update: true }),
    { descricao: 'Chapa', liga: 'SAE 1020' });
  assert.deepEqual(toProdutoHttpPayload({ descricao: 'Chapa' }, { update: true }),
    { descricao: 'Chapa' });
});

test('V22 usa API explicita para UUID canonico e preserva operacoes locais para legado', async () => {
  const form = await readFile(new URL('../src/components/cadastros/ProdutoFormV22_Completo.jsx', import.meta.url), 'utf8');
  const client = await readFile(new URL('../src/api/base44Client.js', import.meta.url), 'utf8');
  assert.match(form, /produtoHttp \? await getHttpProdutoApi\(\)\.update\(produto\.id, dadosSubmit\) : await updateInContext\('Produto'/);
  assert.match(form, /produtoHttp \? await getHttpProdutoApi\(\)\.create\(dadosSubmit\) : await createInContext\('Produto'/);
  assert.match(form, /produtoHttp \? getHttpProdutoApi\(\)\.delete\(produto\.id\) : deleteInContext\('Produto'/);
  assert.doesNotMatch(client, /if \(prop === 'Produto'\) return http\.preparedEntities\.Produto/);
});
test('V22 projeta somente master data no HTTP e nao envia tenant, estoque, preco ou fiscal operacional', () => {
  const body = toProdutoHttpPayload({ descricao: 'Chapa sintetica', tipo_item: 'Revenda', multiplo_venda: '2',
    fatores_conversao: { kg_por_ton: 1000, kg_por_peca: 0 }, groupId: 'forjado', empresa_id: 'forjada',
    estoque_atual: 25, preco_venda: 100, ncm: '00000000', foto_produto_url: 'local://nao-enviar' });
  assert.deepEqual(body, { descricao: 'Chapa sintetica', tipo_item: 'Revenda', multiplo_venda: 2,
    ncm: '00000000', fatores_conversao: { kg_por_ton: 1000 } });
  assert.equal(JSON.stringify(body).includes('local://'), false);
  assert.throws(() => toProdutoHttpPayload({ descricao: 'Teste', multiplo_venda: 0 }), /Valor invalido/);
  assert.throws(() => toProdutoHttpPayload({ descricao: 'Teste', fatores_conversao: { kg_por_ton: -1 } }), /Fator invalido/);
});

test('DAM prepara apenas formatos homologados; CAD continua bloqueado', () => {
  const scope = { groupId: '11111111-1111-4111-8111-111111111111',
    empresaId: '22222222-2222-4222-8222-222222222222',
    produtoId: '33333333-3333-4333-8333-333333333333' };
  const image = prepareProdutoMediaFile({ name: 'peca.png', type: 'image/png', size: 8 }, scope);
  assert.match(image.storage_key, /^groups\/11111111.*\/companies\/22222222.*\/products\/33333333.*\/images\//);
  assert.equal(image.categoria, 'IMAGEM');
  assert.equal(image.sha256, undefined);
  const accented = prepareProdutoMediaFile({ name: 'Pe\u00e7a 01.png', type: 'image/png', size: 8 }, scope);
  assert.equal(accented.nome_arquivo, 'Pe\u00e7a 01.png');
  assert.match(accented.storage_key, /\/images\/[0-9a-f-]+-Pec-a-01\.png$/);
  assert.throws(() => prepareProdutoMediaFile({ name: 'foto\\mal.png', type: 'image/png', size: 8 }, scope), /Nome de arquivo invalido/);
  assert.throws(() => prepareProdutoMediaFile({ name: 'foto\u202Egnp.png', type: 'image/png', size: 8 }, scope), /Nome de arquivo invalido/);
  assert.equal(CAD_FORMAT_POLICY.enabled, false);
  assert.throws(() => prepareProdutoMediaFile({ name: 'peca.dwg', type: 'application/acad', size: 8 }, scope), /Formato nao permitido/);
  assert.throws(() => prepareProdutoMediaFile({ name: 'virus.exe', type: 'application/octet-stream', size: 8 }, scope), /Formato nao permitido/);
  assert.throws(() => prepareProdutoMediaFile({ name: 'peca.png', type: 'image/png', size: 0 }, scope), /Tamanho/);
  assert.throws(() => prepareProdutoMediaFile({ name: 'peca.png', type: 'image/png', size: 8 }, { ...scope, empresaId: null }), /canonicos/);
});
