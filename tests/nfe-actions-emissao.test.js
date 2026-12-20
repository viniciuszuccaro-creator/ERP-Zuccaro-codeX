import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

// Executa o handler de emissão com SDK, guardas e transporte substituídos em memória.
const entry = new URL('../base44/functions/nfeActions/entry.ts', import.meta.url);
const source = (await readFile(entry, 'utf8')).replace(/^import .* from .*;$/gm, '');
const groupId = 'grupo-cpa-teste';
const protocolo = '135260000012345';
const data = '2026-09-14T15:30:00.000Z';
const chave = '1'.repeat(44);
const pdf = 'https://fiscal.invalid/nota.pdf';
const xml = 'https://fiscal.invalid/nota.xml';
const provedores = [
  {
    nome: 'eNotas', empresaId: 'cpa-teste', caminho: '/empresas/emitente/nfes',
    campos: { numero: '42', serie: '1', chaveAcesso: chave, pdf_url: pdf, xmlUrl: xml },
    autorizacao: { protocolo, dataAutorizacao: data },
  },
  {
    nome: 'NFe.io', empresaId: '3z-teste', caminho: '/nfe/issue',
    campos: { number: '42', series: '1', accessKey: chave, pdfUrl: pdf, xmlUrl: xml },
    autorizacao: { protocol: protocolo, authorizedAt: data },
  },
];

async function emitir({ nome, empresaId }, retorno, permitido = true, falhaGravacao = false, escopoPersistido = {}) {
  const nfe = { id: 'nota-teste', group_id: groupId, empresa_id: empresaId, status: 'Pendente', ambiente: 'Homologacao' };
  const integracao = {
    ativa: true, ambiente: 'Homologacao', provedor: nome,
    api_url: 'https://fiscal.invalid', empresa_id_provedor: 'emitente',
  };
  const guardas = [];
  const consultas = [];
  const envios = [];
  const gravacoes = [];
  const auditorias = [];
  const entities = {
    ConfiguracaoSistema: { filter: async (filtro) => {
      consultas.push(filtro.empresa_id);
      return [{ integracao_nfe: integracao }];
    } },
    NotaFiscal: { get: async () => ({ ...nfe, ...escopoPersistido }), update: async (id, patch) => {
      if (falhaGravacao) throw new Error("detalhe interno");
      gravacoes.push({ id, ...patch });
    } },
    AuditLog: { create: async (log) => auditorias.push(log) },
  };
  let handler;
  runInNewContext(source, {
    Deno: { serve: (fn) => { handler = fn; } },
    Response,
    btoa: () => 'simulado',
    createClientFromRequest: () => ({
      auth: { me: async () => ({ id: 'usuario-teste' }) },
      asServiceRole: { entities },
    }),
    completeGuardCallScope: async (_, scope) => scope,
    requireEntityGuard: async (_, scope) => {
      guardas.push({ ...scope });
      return permitido ? null : Response.json({ error: 'Negado' }, { status: 403 });
    },
    fetch: async (url, { method }) => {
      envios.push({ url, method });
      return retorno instanceof Response ? retorno : Response.json(retorno);
    },
  }, { filename: entry.pathname });
  const resposta = await handler({ json: async () => ({ action: 'emitir', empresaId, groupId, nfe }) });
  assert.deepEqual(guardas, [{
    module: 'Fiscal', section: 'NotaFiscal', action: 'emitir', empresa_id: empresaId, group_id: groupId,
  }]);
  return { resposta, consultas, envios, gravacoes, auditorias };
}

test('nfeActions recusa empresa ou grupo divergente da nota persistida antes do provedor', async () => {
  for (const escopo of [{ empresa_id: 'outra-empresa' }, { group_id: 'outro-grupo' }]) {
    const { resposta, consultas, envios, gravacoes, auditorias } = await emitir(provedores[0], {}, true, false, escopo);
    assert.equal(resposta.status, 404);
    assert.deepEqual([consultas, envios, gravacoes, auditorias], [[], [], [], []]);
  }
});

test('nfeActions recusa nota já processada e ambiente divergente antes do provedor', async () => {
  for (const provedor of provedores) {
    for (const estado of [{ status: 'Processando' }, { status: 'Autorizada' }, { ambiente: 'Producao' }]) {
      const { resposta, consultas, envios, gravacoes, auditorias } = await emitir(provedor, {}, true, false, estado);
      assert.equal(resposta.status, 409);
      assert.deepEqual(consultas, estado.ambiente ? [provedor.empresaId] : []);
      assert.deepEqual([envios, gravacoes, auditorias], [[], [], []]);
    }
  }
});

test('nfeActions respeita a recusa do guarda antes de consultar configuração ou enviar', async () => {
  const { resposta, consultas, envios, gravacoes, auditorias } = await emitir(provedores[0], {}, false);
  assert.equal(resposta.status, 403);
  assert.deepEqual([consultas, envios, gravacoes, auditorias], [[], [], [], []]);
});

for (const provedor of provedores) {
  const { nome, empresaId, caminho, campos, autorizacao } = provedor;
  const semProtocolo = { status: 'Autorizada', sucesso: true };
  const completa = { status: 'Autorizada', ...campos, ...autorizacao };
  test(`nfeActions / ${nome} / falha de gravação exige conciliação`, async () => {
    const { resposta, gravacoes, auditorias, envios } = await emitir(provedor, completa, true, true);
    assert.equal(resposta.status, 502);
    assert.equal(envios.length, 1);
    assert.equal(gravacoes.length, 0);
    assert.equal(auditorias.length, 1);
    assert.equal(auditorias[0].sucesso, false);
    assert.equal(auditorias[0].dados_novos.protocolo, protocolo);
    const resultado = await resposta.json();
    assert.equal(resultado.sucesso, false);
    assert.match(resultado.error, /Consulte o provedor/);
    assert.doesNotMatch(JSON.stringify([resultado, auditorias]), /detalhe interno/);
  });
  const cenarios = [
    ['objeto vazio', {}, 'Processando'],
    ['sem corpo HTTP 204', new Response(null, { status: 204 }), 'Processando'],
    ['JSON ilegível', new Response('{'), 'Processando'],
    ['status negativo', { ...completa, status: 'Não autorizada' }, 'Processando'],
    ['erro do provedor', { ...completa, error: 'falha' }, 'Processando'],
    ['protocolo sem status', autorizacao, 'Processando'],
    ['autorização sem protocolo', semProtocolo, 'Processando'],
    ['protocolo em branco', { ...semProtocolo, protocolo: '  ', protocol: '  ' }, 'Processando'],
    ['falha explícita com protocolo', { ...completa, sucesso: false }, 'Processando'],
    ['rejeição', { ...autorizacao, status: 'Rejeitada' }, 'Rejeitada'],
    ['processamento', { ...autorizacao, status: 'Processando' }, 'Processando'],
    ['autorização confirmada', completa, 'Autorizada'],
  ];
  for (const [caso, retorno, status] of cenarios) {
    test(`nfeActions emitir / ${nome} / ${caso}`, async () => {
      const { resposta, consultas, envios, gravacoes, auditorias } = await emitir(provedor, retorno);
      assert.equal(resposta.status, 200);
      assert.deepEqual(consultas, [empresaId]);
      assert.deepEqual(envios, [{ url: 'https://fiscal.invalid' + caminho, method: 'POST' }]);
      assert.equal(gravacoes.length, 1);
      assert.equal(auditorias.length, 1);
      const [nota] = gravacoes;
      const [log] = auditorias;
      const resultado = await resposta.json();
      const sucesso = status === 'Autorizada';
      assert.equal(nota.id, 'nota-teste');
      assert.equal(nota.status, status);
      assert.equal(nota.protocolo_autorizacao, sucesso ? protocolo : null);
      assert.equal(nota.data_autorizacao, sucesso ? data : null);
      assert.equal(resultado.modo, 'real');
      assert.equal(resultado.status, status);
      assert.equal(resultado.sucesso, sucesso);
      assert.equal(log.registro_id, nota.id);
      assert.equal(log.usuario_id, 'usuario-teste');
      assert.equal(log.empresa_id, empresaId);
      assert.equal(log.group_id, groupId);
      assert.equal(log.sucesso, sucesso);
      assert.equal(log.dados_novos.sucesso, sucesso);
      assert.equal(log.dados_novos.status, status);
      assert.equal(log.dados_novos.protocolo, nota.protocolo_autorizacao);
      if (sucesso) {
        for (const [campo, valor] of Object.entries(completa)) assert.equal(resultado[campo], valor);
        assert.equal(nota.numero, '42');
        assert.equal(nota.serie, '1');
        assert.equal(nota.chave_acesso, chave);
        assert.equal(nota.pdf_danfe, pdf);
        assert.equal(nota.xml_nfe, xml);
      } else {
        for (const campo of ['protocolo', 'protocol', 'dataAutorizacao', 'authorizedAt']) {
          assert.equal(resultado[campo] ?? null, null, campo);
        }
      }
    });
  }
}

test('NFe.io sem data não inventa horário e aceita o alias protocolo', async () => {
  const { resposta, gravacoes } = await emitir(provedores[1], { status: 'Autorizada', protocolo });
  const result = await resposta.json();
  assert.equal(result.protocolo, protocolo);
  assert.equal(result.data_autorizacao, null);
  assert.equal(gravacoes[0].data_autorizacao, null);
});

// Isola a mutação que consome o retorno, sem carregar React ou realizar emissão.
const tab = await readFile(new URL('../src/components/comercial/NotasFiscaisTab.jsx', import.meta.url), 'utf8');
const mutation = tab.slice(tab.indexOf('const enviarNFeMutation ='), tab.indexOf('const cancelarNFeMutation ='));

async function enviarPelaAba(retorno) {
  const gravacoes = [];
  const logs = [];
  const mensagens = [];
  let atualizacoes = 0;
  const { mutationFn, onSuccess, onError } = runInNewContext(mutation + '\n enviarNFeMutation;', {
    useMutation: (options) => options,
    contextoValido: true, canSendNota: true, scopeInput: {}, user: {},
    resolveEmpresaEmitente: () => ({ id: 'empresa-teste' }),
    isProducaoAutorizada: () => true, isProvedorFiscalConfigurado: () => true,
    isUsuarioPiloto: () => true, assertEmissaoNFe: () => ({ permiteSimulacao: false }),
    auditFiscalComercial: async () => {},
    emitirNFe: async () => retorno,
    asRecord: (v) => v || {}, withFiscalContext: (_, payload) => payload,
    updateInContext: async (_, id, payload) => gravacoes.push({ id, ...payload }),
    createInContext: async (_, payload) => logs.push(payload),
    summarizeFiscalProviderResult: () => ({}),
    invalidateNotas: async () => { atualizacoes += 1; },
    toast: (msg) => mensagens.push(msg),
  });
  const nota = { id: 'nota-teste', status: 'Pendente', ambiente: 'Producao' };
  await mutationFn(nota).then((r) => onSuccess(r, nota), onError);
  assert.equal(atualizacoes, 1);
  return { gravacoes, logs, mensagens };
}

test('aba não sobrescreve o estado nem anuncia autorização sem confirmação', async () => {
  for (const retorno of [{}, { status: 'Autorizada' }, { status: 'Processando', sucesso: false },
    { status: 'Rejeitada', protocolo }, { status: 'Autorizada', protocolo, success: false }]) {
    const { gravacoes, logs, mensagens } = await enviarPelaAba(retorno);
    assert.deepEqual(gravacoes, []);
    assert.deepEqual(logs, []);
    assert.equal(mensagens[0].variant, 'destructive');
  }
});

test('aba conserva protocolo e data de ambos os provedores na confirmação', async () => {
  for (const provedor of provedores) {
    const { resposta } = await emitir(provedor, {
      status: 'Autorizada', ...provedor.campos, ...provedor.autorizacao,
    });
    const { gravacoes, logs, mensagens } = await enviarPelaAba(await resposta.json());
    assert.equal(gravacoes.length, 1);
    assert.equal(gravacoes[0].status, 'Autorizada');
    assert.equal(gravacoes[0].protocolo_autorizacao, protocolo);
    assert.equal(gravacoes[0].data_autorizacao, data);
    assert.equal(gravacoes[0].chave_acesso, chave);
    assert.equal(logs[0].status, 'sucesso');
    assert.match(mensagens[0].title, /autorizada/);
  }
});
