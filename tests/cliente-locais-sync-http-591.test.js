/**
 * #591 — write canônico `/clientes/:id/locais` (fidelidade + parcial reconciliável).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  mapUiEnderecoToClienteLocalCreate,
  mapClienteLocalToUiEndereco,
  mapTipoEnderecoToFinalidade,
  syncClienteLocaisViaHttp,
  syncClienteLocaisAtomicViaHttp,
  buildClienteLocaisSyncOperations,
  prepareClienteLocaisHttpDraft,
  assertClienteLocaisOperationalDraft,
  reconcileClienteLocaisDraftAfterPartial,
  filterClienteLocaisBaselineAfterPartialRead,
  preserveClienteLocaisBaselineAfterPartialReadFailure,
  canPublishClienteLocaisPartialReconcile,
  canApplyClienteLocalReviewDraftToForm,
  assertClienteLocalUiExtrasWritable,
  isClienteLocalCanonicalId,
  normalizeClienteLocalCanonicalId,
  CLIENTE_HTTP_UNSUPPORTED_FIELDS,
  CLIENTE_LOCAIS_SYNC_PARTIAL,
  CLIENTE_LOCAIS_BATCH_ATOMIC,
} from '../src/api/clienteHttpPayload.js';

const baseEndereco = {
  apelido: 'Obra Norte',
  tipo_endereco: 'Entrega',
  cep: '01310-100',
  logradouro: 'Av Paulista',
  numero: '1000',
  bairro: 'Bela Vista',
  cidade: 'São Paulo',
  estado: 'SP',
  pais: 'BRASIL',
  principal: true,
};

const uuidA = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const uuidB = 'bbbbbbbb-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const uuidC = 'cccccccc-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const uuidD = 'dddddddd-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const uuidDrop = 'ffffffff-bbbb-4ccc-8ddd-eeeeeeeeeeee';

test('local nao inventa numero, bairro, pais ou finalidade e conserva rascunho',()=>{
  for (const field of ['logradouro', 'numero', 'bairro', 'cidade', 'pais']) {
    for (const value of [undefined, null, '', '   ']) {
      const draft = { ...baseEndereco, [field]: value };
      const before = structuredClone(draft);
      assert.throws(
        () => mapUiEnderecoToClienteLocalCreate(draft),
        (e) => e.status === 422 && e.fields.includes(field),
      );
      assert.deepEqual(draft, before);
    }
  }
  // BFF pais.min(2): 1 letra rejeitada antes do MASTER/sync.
  assert.throws(
    () => mapUiEnderecoToClienteLocalCreate({ ...baseEndereco, pais: 'B' }),
    (e) => e.status === 422 && e.fields.includes('pais'),
  );
  assert.throws(()=>mapTipoEnderecoToFinalidade('SEM_PROVA'),e=>e.status===422);
  assert.throws(()=>mapUiEnderecoToClienteLocalCreate({...baseEndereco,cep:'x01310100'}),e=>e.status===422);
});

test('local reaberto conserva pais, coordenadas zero, origem e finalidades distintas',()=>{
  const original={id:uuidA,nome:'Synthetic',cep:'01310100',logradouro:'Rua Sintetica',numero:'0007',bairro:'Bairro',cidade:'Cidade',uf:'SP',pais:'PAIS COMPROVADO',
    codigo:'00042',latitude:0,longitude:0,coordinate_source:'GPS',finalidades:[{finalidade:'FISCAL',principal:true},{finalidade:'ENTREGA',principal:false}]};
  const draft=mapClienteLocalToUiEndereco(original);assert.equal(draft.pais,original.pais);
  assert.equal(draft.codigo,'00042'); // apresentação BFF — UI não gera sequência
  const body=mapUiEnderecoToClienteLocalCreate(draft);
  assert.equal(body.latitude,0);assert.equal(body.longitude,0);assert.equal(body.coordinate_source,'GPS');
  assert.equal(body.pais,original.pais);assert.deepEqual(body.finalidades,original.finalidades);
  assert.throws(()=>mapUiEnderecoToClienteLocalCreate({...baseEndereco,latitude:0}),e=>e.status===422);
  assert.throws(()=>mapUiEnderecoToClienteLocalCreate({...baseEndereco,latitude:91,longitude:0}),e=>e.status===422);
});

test('sync rejeita mais de50locais antes de qualquer escrita, sem truncar ou excluir',async()=>{
  let writes=0;const api=Object.fromEntries(['createLocal','updateLocal','setFinalidades','softDeleteLocal'].map(k=>[k,async()=>{writes++;}]));
  const draft=Array.from({length:51},(_,i)=>({...baseEndereco,apelido:'Synthetic '+i}));
  await assert.rejects(syncClienteLocaisViaHttp({clienteId:'synthetic',draft,baselineIds:[uuidDrop],api}),e=>e.status===422);
  assert.equal(writes,0);assert.equal(draft.length,51);
});

test('local rejeita truncamento e origem desconhecida de coordenadas reabertas',()=>{
  for (const [field,max] of Object.entries({apelido:160,logradouro:220,numero:40,bairro:160,cidade:160,pais:80,complemento:160,observacoes:500})) {
    const draft={...baseEndereco,[field]:'x'.repeat(max+1)},before=structuredClone(draft);
    assert.throws(()=>mapUiEnderecoToClienteLocalCreate(draft),e=>e.status===422&&e.fields.includes(field));
    assert.deepEqual(draft,before);
  }
  assert.throws(()=>mapUiEnderecoToClienteLocalCreate({...baseEndereco,_fonte:'cliente_locais',latitude:0,longitude:0,coordinate_source:null}),e=>e.status===422&&e.fields.includes('coordinate_source'));
  assert.equal(mapUiEnderecoToClienteLocalCreate({...baseEndereco,latitude:0,longitude:0,coordinate_source:'MANUAL'}).coordinate_source,'MANUAL');
});

test('mapTipoEnderecoToFinalidade: entrega ≠ cadastral ≠ cobrança', () => {
  assert.equal(mapTipoEnderecoToFinalidade('Entrega'), 'ENTREGA');
  assert.equal(mapTipoEnderecoToFinalidade('Cobrança'), 'COBRANCA');
  assert.equal(mapTipoEnderecoToFinalidade('Cadastral'), 'CADASTRAL');
  assert.equal(mapTipoEnderecoToFinalidade('Fiscal'), 'FISCAL');
});

test('mapClienteLocalToUiEndereco: CADASTRAL/FISCAL não viram Entrega', async () => {
  const { mapClienteLocalToUiEndereco } = await import('../src/api/clienteHttpPayload.js');
  assert.equal(
    mapClienteLocalToUiEndereco({
      id: uuidA, nome: 'Matriz', finalidades: [{ finalidade: 'CADASTRAL', principal: true }],
    }).tipo_endereco,
    'Cadastral',
  );
  assert.equal(
    mapClienteLocalToUiEndereco({
      id: uuidB, nome: 'Fiscal', finalidades: [{ finalidade: 'FISCAL' }],
    }).tipo_endereco,
    'Fiscal',
  );
  assert.equal(
    mapClienteLocalToUiEndereco({
      id: uuidDrop, nome: 'Obra', finalidades: [{ finalidade: 'ENTREGA' }],
    }).tipo_endereco,
    'Entrega',
  );
});

test('mapUiEnderecoToClienteLocalCreate: payload BFF + zeros CEP', () => {
  const body = mapUiEnderecoToClienteLocalCreate({ ...baseEndereco, cep: '01310-100' });
  assert.equal(body.cep, '01310100');
  assert.equal(body.uf, 'SP');
  assert.equal(body.pais, 'BRASIL');
  assert.deepEqual(body.finalidades, [{ finalidade: 'ENTREGA', principal: true }]);
  assert.equal(body.nome, 'Obra Norte');
});

test('extras logísticos significativos → fail-closed (sem drop)', () => {
  assert.throws(
    () => assertClienteLocalUiExtrasWritable({ horario_inicio: '08:00' }),
    (err) => err?.code === CLIENTE_HTTP_UNSUPPORTED_FIELDS
      && err.fields.includes('horario_inicio'),
  );
  assert.doesNotThrow(() => assertClienteLocalUiExtrasWritable({
    horario_inicio: '',
    contato_nome: '  ',
  }));
});

test('contrato: lote multi-local NÃO é atômico no BFF atual', () => {
  assert.equal(CLIENTE_LOCAIS_BATCH_ATOMIC, false);
});

test('reenvio após PARTIAL: listLocais ok e 503 preservam inativar A + update B; C peer permanece ativo', () => {
  // Create B ok + inativar A falhou: draft tem B carimbado; baseline ainda com A.
  const draftAfterPartial = [
    { ...baseEndereco, id: uuidB, apelido: 'B-criado', _fonte: 'cliente_locais', principal: false },
  ];
  const summaryPartial = {
    created: 1,
    updated: 0,
    deleted: 0,
    ops: [{ op: 'create', localId: uuidB }],
    reconcileRequired: true,
  };
  const peerC = {
    ...baseEndereco,
    id: uuidC,
    apelido: 'C-outra-sessao',
    _fonte: 'cliente_locais',
    principal: false,
  };
  const mappedCatalog = [
    { ...baseEndereco, id: uuidA, apelido: 'A-ainda-ativo', _fonte: 'cliente_locais' },
    { ...baseEndereco, id: uuidB, apelido: 'B-criado', _fonte: 'cliente_locais', principal: false },
    peerC,
  ];
  // Releitura ok com peer C: baseline filtrada — não trata C como exclusão explícita.
  const baselineAfterRead = filterClienteLocaisBaselineAfterPartialRead({
    mapped: mappedCatalog,
    previousBaseline: [{ id: uuidA }],
    draft: draftAfterPartial,
    summary: summaryPartial,
  });
  assert.deepEqual(
    (baselineAfterRead || []).map((row) => normalizeClienteLocalCanonicalId(row?.id)).sort(),
    [uuidA, uuidB].sort(),
  );
  const retryWithCatalog = buildClienteLocaisSyncOperations(
    draftAfterPartial,
    (baselineAfterRead || []).map((row) => String(row.id)),
  );
  assert.equal(retryWithCatalog.operations.filter((op) => op.op === 'inactivate' && op.id === uuidA).length, 1);
  assert.equal(retryWithCatalog.operations.filter((op) => op.op === 'inactivate' && op.id === uuidC).length, 0);
  assert.equal(retryWithCatalog.operations.filter((op) => op.op === 'update' && op.id === uuidB).length, 1);
  assert.equal(retryWithCatalog.operations.filter((op) => op.op === 'create').length, 0);

  // listLocais 503: baseline preservada + UUID confirmado de B; C nunca entrou.
  const baselineAfter503 = preserveClienteLocaisBaselineAfterPartialReadFailure({
    previousBaseline: [{ id: uuidA }],
    summary: summaryPartial,
  });
  assert.deepEqual(
    (baselineAfter503 || []).map((row) => normalizeClienteLocalCanonicalId(row?.id)).sort(),
    [uuidA, uuidB].sort(),
  );
  const retryBaselinePreserved = buildClienteLocaisSyncOperations(
    draftAfterPartial,
    (baselineAfter503 || []).map((row) => String(row.id)),
  );
  assert.equal(retryBaselinePreserved.operations.filter((op) => op.op === 'inactivate' && op.id === uuidA).length, 1);
  assert.equal(retryBaselinePreserved.operations.filter((op) => op.op === 'inactivate' && op.id === uuidC).length, 0);
  assert.equal(retryBaselinePreserved.operations.filter((op) => op.op === 'update' && op.id === uuidB).length, 1);

  // Excluir B do rascunho antes do reenvio: inativa A e B (leitura ok e 503).
  const draftWithoutB = [];
  const deleteBAfterOk = buildClienteLocaisSyncOperations(
    draftWithoutB,
    (baselineAfterRead || []).map((row) => String(row.id)),
  );
  assert.equal(deleteBAfterOk.operations.filter((op) => op.op === 'inactivate' && op.id === uuidA).length, 1);
  assert.equal(deleteBAfterOk.operations.filter((op) => op.op === 'inactivate' && op.id === uuidB).length, 1);
  assert.equal(deleteBAfterOk.operations.filter((op) => op.op === 'inactivate' && op.id === uuidC).length, 0);
  const deleteBAfter503 = buildClienteLocaisSyncOperations(
    draftWithoutB,
    (baselineAfter503 || []).map((row) => String(row.id)),
  );
  assert.equal(deleteBAfter503.operations.filter((op) => op.op === 'inactivate' && op.id === uuidA).length, 1);
  assert.equal(deleteBAfter503.operations.filter((op) => op.op === 'inactivate' && op.id === uuidB).length, 1);
  assert.equal(deleteBAfter503.operations.filter((op) => op.op === 'inactivate' && op.id === uuidC).length, 0);

  // Regressão: baseline null perderia a exclusão explícita de A.
  const lostDelete = buildClienteLocaisSyncOperations(draftAfterPartial, null);
  assert.equal(lostDelete.operations.filter((op) => op.op === 'inactivate').length, 0);

  // Duas exclusões: A confirmado, D falhou, listLocais 503 — descontar só A; reenviar D.
  const draftKeepNone = [];
  const summaryTwoDeletes = {
    created: 0,
    updated: 0,
    deleted: 1,
    ops: [{ op: 'delete', localId: uuidA }],
    reconcileRequired: true,
  };
  const baselineAfterTwoDeletes503 = preserveClienteLocaisBaselineAfterPartialReadFailure({
    previousBaseline: [{ id: uuidA }, { id: uuidD }],
    summary: summaryTwoDeletes,
  });
  assert.deepEqual(
    (baselineAfterTwoDeletes503 || []).map((row) => normalizeClienteLocalCanonicalId(row?.id)),
    [uuidD],
  );
  const retryFailedD = buildClienteLocaisSyncOperations(
    draftKeepNone,
    (baselineAfterTwoDeletes503 || []).map((row) => String(row.id)),
  );
  assert.equal(retryFailedD.operations.filter((op) => op.op === 'inactivate' && op.id === uuidA).length, 0);
  assert.equal(retryFailedD.operations.filter((op) => op.op === 'inactivate' && op.id === uuidD).length, 1);

  // Completo: filtro na releitura ok + preserve na falha 503.
  const completo = readFileSync(new URL('../src/components/cadastros/CadastroClienteCompleto.jsx', import.meta.url), 'utf8');
  assert.match(completo, /filterClienteLocaisBaselineAfterPartialRead/);
  assert.match(completo, /preserveClienteLocaisBaselineAfterPartialReadFailure/);
});

test('Abrir rascunho durante PARTIAL: trocar draft por C inativaria A — UI bloqueia no save', () => {
  // Sem o clique: A carimbado + B pendente → update A + create B (A preservado).
  const preserved = buildClienteLocaisSyncOperations(
    [
      { ...baseEndereco, id: uuidA, apelido: 'A-gravado', _fonte: 'cliente_locais' },
      { ...baseEndereco, apelido: 'B-pendente', principal: false },
    ],
    [uuidA],
  );
  assert.equal(preserved.operations.filter((op) => op.op === 'inactivate').length, 0);
  assert.equal(preserved.operations.filter((op) => op.op === 'update' && op.id === uuidA).length, 1);
  assert.equal(preserved.operations.filter((op) => op.op === 'create').length, 1);

  // Com troca (Abrir rascunho C no meio): só C no draft → inativa A e cria C.
  const swapped = buildClienteLocaisSyncOperations(
    [{
      ...baseEndereco,
      apelido: 'Copia-C',
      principal: false,
      _rascunho_revisao: true,
      _fonte: 'cliente_locais_revisao',
    }],
    [uuidA],
  );
  assert.equal(swapped.operations.filter((op) => op.op === 'inactivate' && op.id === uuidA).length, 1);
  assert.equal(swapped.operations.filter((op) => op.op === 'create').length, 1);
  assert.equal(swapped.operations.filter((op) => op.op === 'update').length, 0);

  const completo = readFileSync(new URL('../src/components/cadastros/CadastroClienteCompleto.jsx', import.meta.url), 'utf8');
  const revisao = readFileSync(new URL('../src/components/cadastros/ClienteLocaisRevisao.jsx', import.meta.url), 'utf8');
  assert.match(completo, /if \(isSaving \|\| saveMutation\.isPending\) return;/);
  assert.match(completo, /persistBusy=\{isSaving \|\| saveMutation\.isPending\}/);
  assert.match(revisao, /persistBusy = false/);
  assert.match(revisao, /formPersistBusy \|\| current\.current\.formPersistBusy/);
  assert.match(revisao, /disabled=\{!canDraft \|\| formPersistBusy\}/);
});

test('plano: excluir A + rascunho B → inativar A e criar B; sem exclusão → update A e criar B', () => {
  const reviewCopyB = {
    ...baseEndereco,
    apelido: 'Copia-B',
    principal: false,
    _rascunho_revisao: true,
    _fonte: 'cliente_locais_revisao',
  };
  // Após excluir o único A (draft owned []): só B no rascunho.
  const afterDelete = buildClienteLocaisSyncOperations([reviewCopyB], [uuidA]);
  assert.equal(afterDelete.operations.filter((op) => op.op === 'inactivate' && op.id === uuidA).length, 1);
  assert.equal(afterDelete.operations.filter((op) => op.op === 'create').length, 1);
  assert.equal(afterDelete.operations.filter((op) => op.op === 'update').length, 0);

  // Sem exclusão: A permanece + cópia B.
  const keepA = buildClienteLocaisSyncOperations(
    [{ ...baseEndereco, id: uuidA, apelido: 'Keep-A' }, reviewCopyB],
    [uuidA],
  );
  assert.equal(keepA.operations.filter((op) => op.op === 'inactivate').length, 0);
  assert.equal(keepA.operations.filter((op) => op.op === 'update' && op.id === uuidA).length, 1);
  assert.equal(keepA.operations.filter((op) => op.op === 'create').length, 1);
});

test('sync: create + update + soft-delete só com baseline carregado', async () => {
  /** @type {string[]} */
  const ops = [];
  const api = {
    createLocal: async (cid, body) => {
      ops.push(`create:${cid}:${body.nome}`);
      return { id: uuidB };
    },
    updateLocal: async (cid, lid, body) => {
      ops.push(`update:${lid}:${body.nome}`);
      return { id: lid };
    },
    softDeleteLocal: async (cid, lid) => {
      ops.push(`delete:${lid}`);
      return { id: lid };
    },
    setFinalidades: async (cid, lid, fins) => {
      ops.push(`fins:${lid}:${fins[0].finalidade}`);
      return {};
    },
  };
  const summary = await syncClienteLocaisViaHttp({
    clienteId: 'cli-1',
    draft: [
      { ...baseEndereco, id: uuidA, apelido: 'Keep' },
      { ...baseEndereco, apelido: 'Novo', principal: false },
    ],
    baselineIds: [uuidA, uuidDrop],
    api,
  });
  assert.deepEqual(ops, [
    `update:${uuidA}:Keep`,
    `fins:${uuidA}:ENTREGA`,
    'create:cli-1:Novo',
    `delete:${uuidDrop}`,
  ]);
  assert.equal(summary.updated, 1);
  assert.equal(summary.created, 1);
  assert.equal(summary.deleted, 1);
  assert.equal(summary.skipped, false);
  assert.equal(summary.batchAtomic, false);
  assert.equal(summary.reconcileRequired, false);
  assert.ok(summary.ops.some((o) => o.op === 'create' && o.localId === uuidB));
});

test('sync: baseline null (carga falhou) → não soft-delete', async () => {
  /** @type {string[]} */
  const ops = [];
  await syncClienteLocaisViaHttp({
    clienteId: 'cli-1',
    draft: [{ ...baseEndereco, apelido: 'Só create' }],
    baselineIds: null,
    api: {
      createLocal: async () => { ops.push('create'); return { id: uuidB }; },
      updateLocal: async () => { ops.push('update'); return {}; },
      softDeleteLocal: async () => { ops.push('delete'); return {}; },
      setFinalidades: async () => { ops.push('fins'); return {}; },
    },
  });
  assert.deepEqual(ops, ['create']);
});

test('sync: draft incompleto → preflight VALIDATION (zero writes)', async () => {
  let writes = 0;
  await assert.rejects(
    () => syncClienteLocaisViaHttp({
      clienteId: 'cli-1',
      draft: [{ apelido: 'Vazio' }],
      baselineIds: [],
      api: {
        createLocal: async () => { writes += 1; throw new Error('não deveria'); },
        updateLocal: async () => { writes += 1; },
        softDeleteLocal: async () => { writes += 1; },
        setFinalidades: async () => { writes += 1; },
      },
    }),
    (err) => err?.code === 'VALIDATION_ERROR',
  );
  assert.equal(writes, 0);
});

test('sync: cidade/logradouro só espaços → 422 local e zero gravações (create+update)', async () => {
  const cases = [
    { kind: 'create', field: 'cidade', draft: [{ ...baseEndereco, cidade: '   ' }], baselineIds: [] },
    { kind: 'create', field: 'logradouro', draft: [{ ...baseEndereco, logradouro: '   ' }], baselineIds: [] },
    {
      kind: 'update',
      field: 'cidade',
      draft: [{ ...baseEndereco, id: uuidA, cidade: '   ' }],
      baselineIds: [uuidA],
    },
    {
      kind: 'update',
      field: 'logradouro',
      draft: [{ ...baseEndereco, id: uuidA, logradouro: '   ' }],
      baselineIds: [uuidA],
    },
  ];
  for (const c of cases) {
    let writes = 0;
    await assert.rejects(
      () => syncClienteLocaisViaHttp({
        clienteId: `cli-ws-${c.kind}-${c.field}`,
        draft: c.draft,
        baselineIds: c.baselineIds,
        api: {
          createLocal: async () => { writes += 1; throw new Error('não deveria create'); },
          updateLocal: async () => { writes += 1; throw new Error('não deveria update'); },
          softDeleteLocal: async () => { writes += 1; },
          setFinalidades: async () => { writes += 1; },
        },
      }),
      (err) => err?.status === 422
        && err?.code === 'VALIDATION_ERROR'
        && Array.isArray(err?.fields)
        && err.fields.includes(c.field),
      `${c.kind}/${c.field}`,
    );
    assert.equal(writes, 0, `${c.kind}/${c.field} zero writes`);
  }
});

test('sync: extras no lote → preflight fail-closed (zero writes)', async () => {
  let writes = 0;
  await assert.rejects(
    () => syncClienteLocaisViaHttp({
      clienteId: 'cli-1',
      draft: [{ ...baseEndereco, horario_inicio: '08:00' }],
      baselineIds: [],
      api: {
        createLocal: async () => { writes += 1; return {}; },
        updateLocal: async () => { writes += 1; },
        softDeleteLocal: async () => { writes += 1; },
        setFinalidades: async () => { writes += 1; },
      },
    }),
    (err) => err?.code === CLIENTE_HTTP_UNSUPPORTED_FIELDS,
  );
  assert.equal(writes, 0);
});

test('sync: draft undefined → skip (omissão ≠ lista vazia)', async () => {
  /** @type {string[]} */
  const ops = [];
  const result = await syncClienteLocaisViaHttp({
    clienteId: 'cli-1',
    draft: undefined,
    baselineIds: [uuidA],
    api: {
      createLocal: async () => { ops.push('create'); return {}; },
      updateLocal: async () => { ops.push('update'); return {}; },
      softDeleteLocal: async () => { ops.push('delete'); return {}; },
      setFinalidades: async () => { ops.push('fins'); return {}; },
    },
  });
  assert.deepEqual(ops, []);
  assert.equal(result.skipped, true);
});

test('sync legado: PATCH ok + PUT finalidades 400 → PARTIAL com update; fins não salvos', async () => {
  let patchCount = 0;
  let finsCount = 0;
  await assert.rejects(
    () => syncClienteLocaisViaHttp({
      clienteId: 'cli-1',
      draft: [{ ...baseEndereco, id: uuidA, apelido: 'A-editado' }],
      baselineIds: [uuidA],
      api: {
        createLocal: async () => { throw new Error('não deveria create'); },
        updateLocal: async () => { patchCount += 1; return {}; },
        softDeleteLocal: async () => { throw new Error('não deveria delete'); },
        setFinalidades: async () => {
          finsCount += 1;
          const err = /** @type {Error & { code?: string, status?: number }} */ (
            new Error('finalidades inválidas')
          );
          err.code = 'VALIDATION_ERROR';
          err.status = 400;
          throw err;
        },
      },
    }),
    (err) => err?.code === CLIENTE_LOCAIS_SYNC_PARTIAL
      && err.summary?.updated === 1
      && err.summary?.reconcileRequired === true
      && err.summary?.ops?.length === 1
      && err.summary.ops[0]?.op === 'update'
      && err.summary.ops[0]?.localId === uuidA
      && err.summary.ops[0]?.purposesPending === true
      && /purposes:/i.test(err.message),
  );
  assert.equal(patchCount, 1);
  assert.equal(finsCount, 1);
});

test('sync legado: primeiro PATCH VALIDATION → rejeição limpa (sem PARTIAL)', async () => {
  let patchCount = 0;
  let finsCount = 0;
  await assert.rejects(
    () => syncClienteLocaisViaHttp({
      clienteId: 'cli-1',
      draft: [{ ...baseEndereco, id: uuidA, apelido: 'A-editado' }],
      baselineIds: [uuidA],
      api: {
        createLocal: async () => {},
        updateLocal: async () => {
          patchCount += 1;
          const err = /** @type {Error & { code?: string, status?: number }} */ (
            new Error('payload inválido')
          );
          err.code = 'VALIDATION_ERROR';
          err.status = 400;
          throw err;
        },
        softDeleteLocal: async () => {},
        setFinalidades: async () => { finsCount += 1; },
      },
    }),
    (err) => err?.code === 'VALIDATION_ERROR' && err?.status === 400,
  );
  assert.equal(patchCount, 1);
  assert.equal(finsCount, 0);
});

test('sync: falha intermediária → PARTIAL com ops + reconcileRequired', async () => {
  let creates = 0;
  await assert.rejects(
    () => syncClienteLocaisViaHttp({
      clienteId: 'cli-1',
      draft: [
        { ...baseEndereco, apelido: 'A' },
        { ...baseEndereco, apelido: 'B' },
      ],
      baselineIds: [],
      api: {
        createLocal: async () => {
          creates += 1;
          if (creates > 1) throw new Error('remoto 500');
          return { id: uuidA };
        },
        updateLocal: async () => {},
        softDeleteLocal: async () => {},
        setFinalidades: async () => {},
      },
    }),
    (err) => err?.code === CLIENTE_LOCAIS_SYNC_PARTIAL
      && err.summary?.created === 1
      && err.summary?.reconcileRequired === true
      && err.summary?.batchAtomic === false
      && Array.isArray(err.summary?.ops)
      && err.summary.ops[0]?.op === 'create'
      && /reconcilie via listLocais/i.test(err.message),
  );
});

test('Completo PARTIAL: baseline + carimbo create; não substitui rascunho por mapped puro', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync('src/components/cadastros/CadastroClienteCompleto.jsx', 'utf8');
  const start = src.indexOf('if (code === CLIENTE_LOCAIS_SYNC_PARTIAL)');
  const end = src.indexOf('throw syncErr', start);
  assert.ok(start > 0 && end > start, 'PARTIAL catch presente');
  const block = src.slice(start, end);
  assert.match(block, /listLocais/);
  assert.match(block, /reconcileClienteLocaisDraftAfterPartial/);
  assert.match(block, /filterClienteLocaisBaselineAfterPartialRead/);
  assert.match(block, /locaisHttpBaselineRef\.current = filterClienteLocaisBaselineAfterPartialRead/);
  assert.match(block, /preserveClienteLocaisBaselineAfterPartialReadFailure/);
  assert.equal(
    /locaisHttpBaselineRef\.current = mapped\b/.test(block),
    false,
    'PARTIAL não usa mapped bruto como baseline (peer C não vira exclusão)',
  );
  // Carimbo fora do catch da leitura — IDs confirmados sobrevivem a listLocais 503.
  assert.match(block, /locaisDraftOwnedRef\.current = true/);
  const reconcileAt = block.indexOf('reconcileClienteLocaisDraftAfterPartial');
  const catchPreserveAt = block.indexOf('preserveClienteLocaisBaselineAfterPartialReadFailure');
  assert.ok(reconcileAt > 0 && catchPreserveAt > 0 && reconcileAt > catchPreserveAt,
    'reconcile após try/catch da leitura; baseline 503 une UUIDs confirmados');
  assert.match(block, /catalogReadOk/);
  // Bugbot: carimbar no rascunho vivo (prev.locais_entrega), não só no snapshot do save.
  assert.match(block, /prev\.locais_entrega/);
  assert.match(block, /const live = Array\.isArray\(prev\.locais_entrega\)/);
  // P1/Bugbot A→B: gate + canPublish; sem baseline/owned/carimbo no B (id ou create vazio).
  assert.match(block, /scopeRevoked/);
  assert.match(block, /CONTEXT_CHANGED/);
  assert.match(block, /canPublishClienteLocaisPartialReconcile/);
  assert.match(block, /publishStillAllowed/);
  assert.match(block, /locaisPartialStampGateRef/);
  assert.match(block, /formClienteIdLiveRef/);
  assert.match(block, /\/\/ Guard após await/);
  assert.match(block, /if \(!scopeRevoked\)/);
  assert.match(src, /surfaceKey: saveSurfaceKey/);
  assert.match(src, /const saveSurfaceKey = formSurfaceKeyRef\.current/);
  assert.match(src, /formSurfaceKeyRef\.current \+= 1/);
  // AST cadastro-query-payload: mutationFn lê formSurfaceKeyRef pré-MASTER — harness deve injetar.
  const astHarness = readFileSync(
    new URL('./cadastro-query-payload-boundaries.test.js', import.meta.url),
    'utf8',
  );
  assert.match(astHarness, /formSurfaceKeyRef:\s*\{\s*current:\s*0\s*\}/);
  assert.match(astHarness, /locaisPartialStampGateRef:\s*\{\s*current:/);
  assert.equal(
    /setFormData\s*\(\s*\(prev\)\s*=>\s*\(\s*\{\s*\.\.\.prev,\s*locais_entrega:\s*mapped\s*\}\s*\)/.test(block),
    false,
    'PARTIAL não pode setFormData(...locais_entrega: mapped) puro',
  );
  assert.equal(
    /setFormData\(\(prev\) => \(\{ \.\.\.prev, locais_entrega: reconciled \}\)\)/.test(block),
    false,
    'PARTIAL não pode gravar reconciled do snapshot locaisDraft por cima do vivo',
  );
  // Consumidor A→B (leitura pendente): gate/canPublish bloqueia publish de baseline/owned/carimbo.
  const stampA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  assert.equal(canPublishClienteLocaisPartialReconcile({
    stampClienteId: stampA,
    liveFormClienteId: stampA,
    catalogClientId: stampA,
    stampGateClienteId: stampA,
    stampGateAllow: true,
    stampGateSurfaceKey: 1,
    liveSurfaceKey: 1,
    scopeCurrent: true,
  }), true);
  // Mesmo tenant, form B com id.
  assert.equal(canPublishClienteLocaisPartialReconcile({
    stampClienteId: stampA,
    liveFormClienteId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    catalogClientId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    stampGateClienteId: stampA,
    stampGateAllow: true,
    stampGateSurfaceKey: 1,
    liveSurfaceKey: 1,
    scopeCurrent: true,
  }), false);
  // Gate desarmado na troca A→B (effect).
  assert.equal(canPublishClienteLocaisPartialReconcile({
    stampClienteId: stampA,
    liveFormClienteId: null,
    catalogClientId: null,
    stampGateClienteId: stampA,
    stampGateAllow: false,
    stampGateSurfaceKey: 1,
    liveSurfaceKey: 2,
    scopeCurrent: true,
  }), false);
  // Create vazio após A→novo durante MASTER: surfaceKey diverge (catálogo ainda vazio).
  assert.equal(canPublishClienteLocaisPartialReconcile({
    stampClienteId: stampA,
    liveFormClienteId: null,
    catalogClientId: null,
    stampGateClienteId: stampA,
    stampGateAllow: true,
    stampGateSurfaceKey: 1,
    liveSurfaceKey: 2,
    scopeCurrent: true,
  }), false);
  // Create vazio em B: catálogo B ≠ stamp A.
  assert.equal(canPublishClienteLocaisPartialReconcile({
    stampClienteId: stampA,
    liveFormClienteId: null,
    catalogClientId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    stampGateClienteId: stampA,
    stampGateAllow: true,
    stampGateSurfaceKey: 1,
    liveSurfaceKey: 1,
    scopeCurrent: true,
  }), false);
  // Simula refs do consumidor após A→novo create com leitura ainda pendente.
  const refsB = {
    view: undefined,
    baseline: undefined,
    owned: false,
    draft: [{ ...baseEndereco, apelido: 'Local-B1' }],
  };
  const gate = { clienteId: stampA, allow: true, surfaceKey: 1 };
  const publish = canPublishClienteLocaisPartialReconcile({
    stampClienteId: stampA,
    liveFormClienteId: null,
    catalogClientId: null,
    stampGateClienteId: gate.clienteId,
    stampGateAllow: gate.allow,
    stampGateSurfaceKey: gate.surfaceKey,
    liveSurfaceKey: 2,
    scopeCurrent: true,
  });
  assert.equal(publish, false);
  // Sem publish: view/baseline/owned/draft B intactos (não recebem mapped/IDs de A).
  assert.equal(refsB.view, undefined);
  assert.equal(refsB.baseline, undefined);
  assert.equal(refsB.owned, false);
  assert.ok(!isClienteLocalCanonicalId(refsB.draft[0].id));
  // Casa #6882444389: callback revisão A após superfície B — não aplicar local A.
  const sessionA = { token: 'tok-a', actorId: 'actor', groupId: 'g1', empresaId: 'e1' };
  const sessionB = { token: 'tok-a', actorId: 'actor', groupId: 'g1', empresaId: 'e1' };
  assert.equal(canApplyClienteLocalReviewDraftToForm({
    reviewClienteId: stampA,
    liveFormClienteId: stampA,
    reviewGroupId: 'g1',
    liveGroupId: 'g1',
    reviewEmpresaId: 'e1',
    liveEmpresaId: 'e1',
    reviewSession: sessionA,
    liveSession: sessionA,
    localClienteId: stampA,
  }), true);
  assert.equal(canApplyClienteLocalReviewDraftToForm({
    reviewClienteId: stampA,
    liveFormClienteId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    reviewGroupId: 'g1',
    liveGroupId: 'g1',
    reviewEmpresaId: 'e1',
    liveEmpresaId: 'e1',
    reviewSession: sessionA,
    liveSession: sessionB,
    localClienteId: stampA,
  }), false);
  assert.equal(canApplyClienteLocalReviewDraftToForm({
    reviewClienteId: stampA,
    liveFormClienteId: stampA,
    reviewGroupId: 'g1',
    liveGroupId: 'g1',
    reviewEmpresaId: 'e1',
    liveEmpresaId: 'e1',
    reviewSession: sessionA,
    liveSession: { ...sessionA, token: 'tok-renewed' },
  }), false);
  const draftA = [
    { ...baseEndereco, apelido: 'Local-A1' },
    { ...baseEndereco, apelido: 'Local-A2-pendente' },
  ];
  const stampedA = reconcileClienteLocaisDraftAfterPartial(
    draftA,
    null,
    { ops: [{ op: 'create', localId: uuidA }] },
  );
  assert.equal(stampedA[0].id, uuidA);

  // Live = save + rascunho aberto durante sync: carimba create OK e preserva extra.
  const liveDuringSync = [
    { ...baseEndereco, apelido: 'Novo-A' },
    { ...baseEndereco, apelido: 'Novo-B-pendente' },
    { ...baseEndereco, apelido: 'Revisao-durante-sync', _rascunho_revisao: true },
  ];
  const stampedLive = reconcileClienteLocaisDraftAfterPartial(
    liveDuringSync,
    null,
    { ops: [{ op: 'create', localId: uuidA }] },
  );
  assert.equal(stampedLive[0].id, uuidA);
  assert.equal(stampedLive[2].apelido, 'Revisao-durante-sync');
  assert.equal(stampedLive[2]._rascunho_revisao, true);
  assert.ok(!isClienteLocalCanonicalId(stampedLive[1].id));
  assert.ok(!isClienteLocalCanonicalId(stampedLive[2].id));
  // Create da cópia de revisão: carimbo remove _rascunho_revisao (retry não omite/inativa).
  assert.equal(stampedLive[0]._rascunho_revisao, undefined);
  assert.equal(stampedLive[0]._fonte, 'cliente_locais');

  // Create ok + create falha: carimba id do 1º; 2º permanece sem id para retry.
  const draftPending = [
    { ...baseEndereco, apelido: 'Novo-A' },
    { ...baseEndereco, apelido: 'Novo-B-pendente' },
  ];
  let creates = 0;
  let partial;
  try {
    await syncClienteLocaisViaHttp({
      clienteId: 'cli-partial-create',
      draft: draftPending,
      baselineIds: [],
      api: {
        createLocal: async () => {
          creates += 1;
          if (creates > 1) {
            const err = /** @type {Error & { status: number }} */ (new Error('remoto 503'));
            err.status = 503;
            throw err;
          }
          return { id: uuidA, codigo: '00007' };
        },
        updateLocal: async () => {},
        softDeleteLocal: async () => {},
        setFinalidades: async () => {},
      },
    });
  } catch (err) {
    partial = err;
  }
  assert.equal(partial?.code, CLIENTE_LOCAIS_SYNC_PARTIAL);
  assert.equal(partial?.summary?.created, 1);
  assert.equal(partial?.summary?.ops?.[0]?.localId, uuidA);
  const persisted = [
    mapClienteLocalToUiEndereco({
      id: uuidA, nome: 'Novo-A', codigo: '00007', cep: '01310100', logradouro: 'Av Paulista',
      numero: '1000', bairro: 'Bela Vista', cidade: 'São Paulo', uf: 'SP', pais: 'BRASIL',
      ativo: true, finalidades: [{ finalidade: 'ENTREGA', principal: true }],
    }),
  ];
  const reconciled = reconcileClienteLocaisDraftAfterPartial(draftPending, persisted, partial.summary);
  assert.equal(reconciled[0].id, uuidA);
  assert.equal(reconciled[0].codigo, '00007');
  assert.equal(reconciled[0].apelido, 'Novo-A');
  assert.equal(reconciled[1].apelido, 'Novo-B-pendente');
  assert.ok(!isClienteLocalCanonicalId(reconciled[1].id));
  // Retry keptIds incluiria uuidA — não soft-deleta o create já gravado.
  const retryPlan = buildClienteLocaisSyncOperations(reconciled, [uuidA]);
  assert.equal(retryPlan.operations.filter((op) => op.op === 'inactivate').length, 0);
  assert.equal(retryPlan.operations.filter((op) => op.op === 'create').length, 1);

  // P1 residual: listLocais 503 — carimba id do summary mesmo sem persistedMapped.
  const stampedNoRead = reconcileClienteLocaisDraftAfterPartial(draftPending, null, partial.summary);
  assert.equal(stampedNoRead[0].id, uuidA);
  assert.equal(stampedNoRead[1].apelido, 'Novo-B-pendente');
  assert.ok(!isClienteLocalCanonicalId(stampedNoRead[1].id));
  // Baseline null: sem inactivate; create só do pendente (não recria o confirmado).
  const retryNoBaseline = buildClienteLocaisSyncOperations(stampedNoRead, null);
  assert.equal(retryNoBaseline.operations.filter((op) => op.op === 'inactivate').length, 0);
  assert.equal(retryNoBaseline.operations.filter((op) => op.op === 'create').length, 1);
  assert.equal(retryNoBaseline.operations.filter((op) => op.op === 'update' && op.id === uuidA).length, 1);

  // Cópia Abrir rascunho (sem UUID) + 2º create falha: carimbo limpa revisão; retry update+create.
  // lat/lng com coordinate_source null no rascunho não pode apagar GPS do create (422 no retry).
  const reviewCopyDraft = [
    {
      ...baseEndereco,
      apelido: 'Copia-Revisao',
      principal: false,
      latitude: -23.56,
      longitude: -46.65,
      coordinate_source: null,
      _rascunho_revisao: true,
      _fonte: 'cliente_locais_revisao',
      _finalidades_detalhadas: [{ finalidade: 'ENTREGA', principal: false }],
    },
    { ...baseEndereco, apelido: 'Segundo-Pendente', principal: false },
  ];
  const reviewPersisted = [
    mapClienteLocalToUiEndereco({
      id: uuidA, nome: 'Copia-Revisao', codigo: '00011', cep: '01310100', logradouro: 'Av Paulista',
      numero: '1000', bairro: 'Bela Vista', cidade: 'São Paulo', uf: 'SP', pais: 'BRASIL',
      latitude: -23.561, longitude: -46.655, coordinate_source: 'GPS',
      ativo: true, finalidades: [{ finalidade: 'ENTREGA', principal: false }],
    }),
  ];
  const reviewReconciled = reconcileClienteLocaisDraftAfterPartial(
    reviewCopyDraft,
    reviewPersisted,
    { ops: [{ op: 'create', localId: uuidA }], created: 1 },
  );
  assert.equal(reviewReconciled[0].id, uuidA);
  assert.equal(reviewReconciled[0]._rascunho_revisao, undefined);
  assert.equal(reviewReconciled[0]._fonte, 'cliente_locais');
  assert.equal(reviewReconciled[0].coordinate_source, 'GPS');
  assert.equal(reviewReconciled[0].latitude, -23.561);
  assert.equal(reviewReconciled[0].longitude, -46.655);
  assert.doesNotThrow(() => mapUiEnderecoToClienteLocalCreate(reviewReconciled[0]));
  assert.ok(!isClienteLocalCanonicalId(reviewReconciled[1].id));
  const reviewRetry = buildClienteLocaisSyncOperations(reviewReconciled, [uuidA]);
  assert.equal(reviewRetry.operations.filter((op) => op.op === 'inactivate').length, 0);
  assert.equal(reviewRetry.operations.filter((op) => op.op === 'update' && op.id === uuidA).length, 1);
  assert.equal(reviewRetry.operations.filter((op) => op.op === 'create').length, 1);

  // Sem listLocais: par completo sem origem → MANUAL; par incompleto não inventa origem.
  const stampedCoordsNoRead = reconcileClienteLocaisDraftAfterPartial(
    [{
      ...baseEndereco,
      apelido: 'Create-Coords',
      latitude: -23.5,
      longitude: -46.6,
      coordinate_source: null,
      _rascunho_revisao: true,
      _fonte: 'cliente_locais_revisao',
    }],
    null,
    { ops: [{ op: 'create', localId: uuidA }], created: 1 },
  );
  assert.equal(stampedCoordsNoRead[0].id, uuidA);
  assert.equal(stampedCoordsNoRead[0].coordinate_source, 'MANUAL');
  assert.doesNotThrow(() => mapUiEnderecoToClienteLocalCreate(stampedCoordsNoRead[0]));

  const stampedIncomplete = reconcileClienteLocaisDraftAfterPartial(
    [{
      ...baseEndereco,
      apelido: 'Half-Coords',
      latitude: -23.5,
      longitude: null,
      coordinate_source: null,
      _rascunho_revisao: true,
      _fonte: 'cliente_locais_revisao',
    }],
    null,
    { ops: [{ op: 'create', localId: uuidB }], created: 1 },
  );
  assert.equal(stampedIncomplete[0].id, uuidB);
  assert.equal(stampedIncomplete[0].coordinate_source, undefined);
  assert.equal(stampedIncomplete[0].latitude, undefined);
  assert.equal(stampedIncomplete[0].longitude, undefined);
  assert.doesNotThrow(() => mapUiEnderecoToClienteLocalCreate(stampedIncomplete[0]));

  // API VALIDATION_ERROR no 2º create após 1º gravado → PARTIAL com UUID (não perde progresso).
  const draftValidationAfterWrite = [
    { ...baseEndereco, apelido: 'Primeiro-Ok' },
    { ...baseEndereco, apelido: 'Segundo-Remoto' },
  ];
  let createsAfterWrite = 0;
  let partialValidation;
  try {
    await syncClienteLocaisViaHttp({
      clienteId: 'cli-validation-after-write',
      draft: draftValidationAfterWrite,
      baselineIds: [],
      api: {
        createLocal: async (_cid, body) => {
          createsAfterWrite += 1;
          if (createsAfterWrite === 1) return { id: uuidA, codigo: '00021' };
          const err = /** @type {Error & { code: string, status: number }} */ (
            new Error('pais min 2')
          );
          err.code = 'VALIDATION_ERROR';
          err.status = 400;
          throw err;
        },
        updateLocal: async () => {},
        softDeleteLocal: async () => {},
        setFinalidades: async () => {},
      },
    });
  } catch (err) {
    partialValidation = err;
  }
  assert.equal(partialValidation?.code, CLIENTE_LOCAIS_SYNC_PARTIAL);
  assert.equal(partialValidation?.summary?.created, 1);
  assert.equal(partialValidation?.summary?.ops?.[0]?.localId, uuidA);
  const reconciledAfterValidation = reconcileClienteLocaisDraftAfterPartial(
    draftValidationAfterWrite,
    [
      mapClienteLocalToUiEndereco({
        id: uuidA, nome: 'Primeiro-Ok', codigo: '00021', cep: '01310100', logradouro: 'Av Paulista',
        numero: '1000', bairro: 'Bela Vista', cidade: 'São Paulo', uf: 'SP', pais: 'BRASIL',
        ativo: true, finalidades: [{ finalidade: 'ENTREGA', principal: true }],
      }),
    ],
    partialValidation.summary,
  );
  assert.equal(reconciledAfterValidation[0].id, uuidA);
  assert.ok(!isClienteLocalCanonicalId(reconciledAfterValidation[1].id));
  // Retry: 1º endereço vira update — uma única criação do primeiro no total.
  let retryCreates = 0;
  let retryUpdates = 0;
  await syncClienteLocaisViaHttp({
    clienteId: 'cli-validation-after-write',
    draft: [
      reconciledAfterValidation[0],
      { ...baseEndereco, apelido: 'Segundo-Corrigido', pais: 'BRASIL' },
    ],
    baselineIds: [uuidA],
    api: {
      createLocal: async () => {
        retryCreates += 1;
        return { id: uuidB, codigo: '00022' };
      },
      updateLocal: async () => { retryUpdates += 1; },
      softDeleteLocal: async () => {},
      setFinalidades: async () => {},
    },
  });
  assert.equal(createsAfterWrite, 2, '1ª sync: create A ok + create B rejeitado pela API');
  assert.equal(retryCreates, 1, 'retry cria só o segundo — A não é recriado');
  assert.equal(retryUpdates, 1, 'primeiro endereço vira update (única criação efetiva de A)');
});

test('sync: assertScope CONTEXT_CHANGED no meio do lote', async () => {
  let guards = 0;
  await assert.rejects(
    () => syncClienteLocaisViaHttp({
      clienteId: 'cli-1',
      draft: [
        { ...baseEndereco, apelido: 'A' },
        { ...baseEndereco, apelido: 'B' },
      ],
      baselineIds: [],
      assertScope: () => {
        guards += 1;
        if (guards > 1) {
          const err = /** @type {Error & { code: string }} */ (new Error('sessão trocou'));
          err.code = 'CONTEXT_CHANGED';
          throw err;
        }
      },
      api: {
        createLocal: async () => ({ id: uuidA }),
        updateLocal: async () => {},
        softDeleteLocal: async () => {},
        setFinalidades: async () => {},
      },
    }),
    (err) => err?.code === 'CONTEXT_CHANGED',
  );
});

test('atomic ops: create + update + purposes + inactivate; omit skipped', () => {
  assert.deepEqual(
    buildClienteLocaisSyncOperations(undefined, [uuidDrop]),
    { skipped: true, operations: [], overflow: false },
  );
  const draft = [
    { ...baseEndereco, apelido: 'Novo' },
    {
      ...baseEndereco, id: uuidA, apelido: 'Existente',
      _finalidades_detalhadas: [{ finalidade: 'ENTREGA', principal: true }],
      tipo_endereco: 'Cobrança', principal: false,
    },
  ];
  const built = buildClienteLocaisSyncOperations(draft, [uuidA, uuidDrop]);
  assert.equal(built.skipped, false);
  assert.equal(built.overflow, false);
  assert.equal(built.operations.filter((op) => op.op === 'create').length, 1);
  assert.equal(built.operations.filter((op) => op.op === 'update').length, 1);
  assert.equal(built.operations.filter((op) => op.op === 'purposes').length, 1);
  assert.equal(built.operations.filter((op) => op.op === 'inactivate').length, 1);
  assert.equal(built.operations.find((op) => op.op === 'inactivate')?.id, uuidDrop);
});

test('UUID case: duplicata no rascunho falha antes de escrita; retenção e remoção intencional', async () => {
  assert.equal(
    normalizeClienteLocalCanonicalId(uuidA.toUpperCase()),
    uuidA,
  );

  // Duas grafias do mesmo UUID no rascunho → validação 422, zero writes.
  let writes = 0;
  const api = Object.fromEntries(
    ['createLocal', 'updateLocal', 'setFinalidades', 'softDeleteLocal'].map((k) => [
      k,
      async () => { writes += 1; },
    ]),
  );
  const dupDraft = [
    { ...baseEndereco, id: uuidA, apelido: 'A-min' },
    { ...baseEndereco, id: uuidA.toUpperCase(), apelido: 'A-MAX' },
  ];
  assert.throws(
    () => prepareClienteLocaisHttpDraft(dupDraft),
    (e) => e.status === 422 && e.fields?.includes('id'),
  );
  await assert.rejects(
    syncClienteLocaisViaHttp({
      clienteId: 'synthetic-case',
      draft: dupDraft,
      baselineIds: [uuidA],
      api,
    }),
    (e) => e.status === 422,
  );
  assert.equal(writes, 0);

  // Baseline minúsculo + rascunho maiúsculo → update único, sem inactivate do mesmo UUID.
  const keepDraft = [{
    ...baseEndereco,
    id: uuidA.toUpperCase(),
    apelido: 'Keep-Case',
    _finalidades_detalhadas: [{ finalidade: 'ENTREGA', principal: true }],
    tipo_endereco: 'Entrega',
    _tipo_endereco_original: 'Entrega',
  }];
  const keptPlan = buildClienteLocaisSyncOperations(keepDraft, [uuidA]);
  assert.equal(keptPlan.operations.filter((op) => op.op === 'update').length, 1);
  assert.equal(keptPlan.operations.filter((op) => op.op === 'inactivate').length, 0);
  assert.equal(keptPlan.operations.find((op) => op.op === 'update')?.id, uuidA);

  // Remoção intencional (baseline com casing diferente) continua válida.
  const dropPlan = buildClienteLocaisSyncOperations(
    [{ ...baseEndereco, id: uuidA, apelido: 'Keep' }],
    [uuidA, uuidDrop.toUpperCase()],
  );
  assert.equal(dropPlan.operations.filter((op) => op.op === 'inactivate').length, 1);
  assert.equal(dropPlan.operations.find((op) => op.op === 'inactivate')?.id, uuidDrop);

  // Create maiúsculo + listLocais maiúsculo + 503 no 2º: carimbo preserva codigo/FISCAL+ENTREGA.
  const draftMixed = [
    { ...baseEndereco, apelido: 'Novo-Case', tipo_endereco: 'Fiscal' },
    { ...baseEndereco, apelido: 'Pendente-503' },
  ];
  let createsCase = 0;
  let partialCase;
  try {
    await syncClienteLocaisViaHttp({
      clienteId: 'synthetic-case-partial',
      draft: draftMixed,
      baselineIds: [],
      api: {
        createLocal: async () => {
          createsCase += 1;
          if (createsCase > 1) {
            const err = /** @type {Error & { status: number }} */ (new Error('remoto 503'));
            err.status = 503;
            throw err;
          }
          return { id: uuidA.toUpperCase(), codigo: '00042' };
        },
        updateLocal: async () => {},
        softDeleteLocal: async () => {},
        setFinalidades: async () => {},
      },
    });
  } catch (err) {
    partialCase = err;
  }
  assert.equal(partialCase?.code, CLIENTE_LOCAIS_SYNC_PARTIAL);
  assert.equal(partialCase?.summary?.ops?.[0]?.localId, uuidA);
  const persistedUpper = [
    mapClienteLocalToUiEndereco({
      id: uuidA.toUpperCase(),
      nome: 'Novo-Case',
      codigo: '00042',
      cep: '01310100',
      logradouro: 'Av Paulista',
      numero: '1000',
      bairro: 'Bela Vista',
      cidade: 'São Paulo',
      uf: 'SP',
      pais: 'BRASIL',
      ativo: true,
      finalidades: [
        { finalidade: 'FISCAL', principal: true },
        { finalidade: 'ENTREGA', principal: false },
      ],
    }),
  ];
  const reconciledCase = reconcileClienteLocaisDraftAfterPartial(
    draftMixed,
    persistedUpper,
    partialCase.summary,
  );
  assert.equal(reconciledCase[0].id, uuidA);
  assert.equal(reconciledCase[0].codigo, '00042');
  assert.deepEqual(
    reconciledCase[0]._finalidades_detalhadas?.map((f) => f.finalidade).sort(),
    ['ENTREGA', 'FISCAL'],
  );
  // tipo/principal alinhados ao envelope persistido — sem forçar Fiscal do create.
  assert.equal(reconciledCase[0].tipo_endereco, reconciledCase[0]._tipo_endereco_original);
  assert.equal(
    reconciledCase[0].principal,
    reconciledCase[0]._finalidades_detalhadas.some(
      (f) => f.finalidade === 'ENTREGA' && f.principal === true,
    ),
  );
  // Reenvio do rascunho reconciliado direto: 1 update + 1 create; FISCAL+ENTREGA intactos.
  const retryCase = buildClienteLocaisSyncOperations(reconciledCase, [uuidA.toUpperCase()]);
  assert.equal(retryCase.operations.filter((op) => op.op === 'inactivate').length, 0);
  assert.equal(retryCase.operations.filter((op) => op.op === 'create').length, 1);
  assert.equal(retryCase.operations.filter((op) => op.op === 'update').length, 1);
  const purposes = retryCase.operations.find((op) => op.op === 'purposes');
  const fins = purposes?.finalidades ?? reconciledCase[0]._finalidades_detalhadas;
  assert.deepEqual(fins.map((f) => f.finalidade).sort(), ['ENTREGA', 'FISCAL']);
  assert.equal(fins.filter((f) => f.principal === true).length, 1);
  assert.equal(fins.find((f) => f.finalidade === 'FISCAL')?.principal, true);

  // Preflight de permissão: edit com UUID maiúsculo encontra original (não exige principal/inativar).
  const formSrc = readFileSync(new URL('../src/components/cadastros/CadastroClienteCompleto.jsx', import.meta.url), 'utf8');
  assert.match(formSrc, /normalizeClienteLocalCanonicalId\(row\?\.id\) === step\.localId/);
  assert.match(formSrc, /normalizeClienteLocalCanonicalId\(\/\*\* @type \{\{id\?: unknown\}\} \*\/ \(row\)\.id\)/);
  const editDraft = [{
    ...baseEndereco,
    id: uuidA.toUpperCase(),
    apelido: 'Edit-Case',
    tipo_endereco: 'Entrega',
    _tipo_endereco_original: 'Entrega',
    _finalidades_detalhadas: [{ finalidade: 'ENTREGA', principal: true }],
  }];
  const editPlan = prepareClienteLocaisHttpDraft(editDraft);
  const original = editDraft.find(
    (row) => normalizeClienteLocalCanonicalId(row?.id) === editPlan[0].localId,
  );
  assert.ok(original);
  const previous = original._finalidades_detalhadas;
  const nextFins = editPlan[0].fins;
  const needsPrincipal = !Array.isArray(previous)
    || nextFins.some((row) => !previous.some((before) => before.finalidade === row.finalidade && before.principal === row.principal))
    || previous.some((before) => before.principal && !nextFins.some((row) => row.finalidade === before.finalidade));
  assert.equal(needsPrincipal, false);
  const kept = new Set(editPlan.map((s) => s.localId).filter(Boolean));
  const baselineUpper = [{ id: uuidA.toUpperCase() }];
  const needsInativar = baselineUpper.some((row) => {
    const id = normalizeClienteLocalCanonicalId(row.id);
    return Boolean(id) && !kept.has(id);
  });
  assert.equal(needsInativar, false);

  // Cópia de revisão com UUID: omite do lote (não bloqueia MASTER/outros ativos).
  const inactiveReview = [{
    ...baseEndereco,
    id: uuidB,
    apelido: 'Inativo-Revisao',
    _rascunho_revisao: true,
    _fonte: 'cliente_locais_revisao',
  }, {
    ...baseEndereco,
    id: uuidA,
    apelido: 'Ativo-OK',
  }];
  const beforeReview = structuredClone(inactiveReview);
  const omittedPlan = assertClienteLocaisOperationalDraft(inactiveReview, [uuidA]);
  assert.equal(omittedPlan.length, 1);
  assert.equal(omittedPlan[0].kind, 'update');
  assert.equal(omittedPlan[0].localId, uuidA);
  const builtOmit = buildClienteLocaisSyncOperations(inactiveReview, [uuidA]);
  assert.equal(builtOmit.operations.filter((op) => op.op === 'update').length, 1);
  assert.equal(builtOmit.operations.filter((op) => op.id === uuidB).length, 0);
  assert.deepEqual(inactiveReview, beforeReview);

  // Create carimbado fora do baseline (PARTIAL): update permitido no retry.
  const stampedRetry = assertClienteLocaisOperationalDraft(
    [{ ...baseEndereco, id: uuidB, apelido: 'Carimbado' }],
    [uuidA],
  );
  assert.equal(stampedRetry[0].kind, 'update');
  assert.equal(stampedRetry[0].localId, uuidB);

  // Cópia sem UUID (Abrir rascunho) → create.
  const copyCreate = prepareClienteLocaisHttpDraft([{
    ...baseEndereco,
    apelido: 'Copia-Nova',
    _rascunho_revisao: true,
    _fonte: 'cliente_locais_revisao',
  }]);
  assert.equal(copyCreate[0].kind, 'create');

  assert.match(formSrc, /assertClienteLocaisOperationalDraft\(locaisDraft, baselineIdsPlan\)/);
  assert.match(formSrc, /_omitInactiveId/);
  assert.match(formSrc, /withoutPriorReviewCopies/);
  assert.match(formSrc, /principal: false/);
  assert.match(formSrc, /_finalidades_detalhadas: \[\{ finalidade: 'ENTREGA', principal: false \}\]/);
  assert.match(formSrc, /Cópia sem identidade\/principal do inativo/);
});

function locaisComFinalidadeAlterada(length) {
  return Array.from({ length }, (_, i) => ({
    ...baseEndereco,
    id: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
    apelido: `L${i}`,
    tipo_endereco: 'Entrega',
    _tipo_endereco_original: 'Entrega',
    principal: false,
    _finalidades_detalhadas: [{ finalidade: 'ENTREGA', principal: true }],
  }));
}

test('atomic sync: 25 edições e 25 mudanças de finalidade seguem em um único lote versionado', async () => {
  const draft = locaisComFinalidadeAlterada(25);
  const before = structuredClone(draft);
  const baselineIds = draft.map(row => row.id);
  const version = 'c'.repeat(64);
  const calls = [];
  const summary = await syncClienteLocaisAtomicViaHttp({
    clienteId: 'cli-1', draft, baselineIds,
    api: {
      snapshotLocais: async id => {
        calls.push(['snapshot', id]);
        return { version };
      },
      syncLocais: async (id, body) => {
        calls.push(['sync', id]);
        assert.equal(body.version, version);
        assert.equal(body.operations.length, 50);
        const updates = body.operations.filter(op => op.op === 'update');
        const purposes = body.operations.filter(op => op.op === 'purposes');
        assert.deepEqual(updates.map(op => [op.id, op.data.nome]), before.map(row => [row.id, row.apelido]));
        assert.deepEqual(purposes.map(op => [op.id, op.finalidades]),
          before.map(row => [row.id, [{ finalidade: 'ENTREGA', principal: false }]]));
        return { batchAtomic: true };
      },
    },
  });
  assert.deepEqual(calls, [['snapshot', 'cli-1'], ['sync', 'cli-1']]);
  assert.equal(summary.batchAtomic, true);
  assert.equal(summary.updated, 25);
  assert.deepEqual(draft, before);
  assert.deepEqual(baselineIds, before.map(row => row.id));
});

test('atomic sync: uma inativação eleva o lote a 51 e bloqueia até o snapshot sem alterar o rascunho', async () => {
  const draft = locaisComFinalidadeAlterada(25);
  const baselineIds = [...draft.map(row => row.id), uuidDrop];
  const before = structuredClone({ draft, baselineIds });
  const built = buildClienteLocaisSyncOperations(draft, baselineIds);
  assert.equal(built.operations.length, 51);
  assert.deepEqual(built.operations.filter(op => op.op === 'inactivate'), [{ op: 'inactivate', id: uuidDrop }]);
  let calls = 0;
  await assert.rejects(syncClienteLocaisAtomicViaHttp({
    clienteId: 'cli-1', draft, baselineIds,
    api: {
      snapshotLocais: async () => { calls++; return { version: 'c'.repeat(64) }; },
      syncLocais: async () => { calls++; return { batchAtomic: true }; },
    },
  }), { code: 'CLIENTE_LOCAIS_ATOMIC_OVERFLOW', status: 422 });
  assert.equal(calls, 0);
  assert.deepEqual({ draft, baselineIds }, before);
});

test('atomic ops: overflow >50 retorna flag sem lançar (legado pré-MASTER)', () => {
  // 26 updates + 26 purposes (fins mudam) = 52 > 50 — sem chamar snapshot.
  const many = locaisComFinalidadeAlterada(26);
  const built = buildClienteLocaisSyncOperations(many, many.map((r) => r.id));
  assert.equal(built.skipped, false);
  assert.equal(built.overflow, true);
  assert.ok(built.operations.length > 50);
});

test('atomic sync: overflow lança CLIENTE_LOCAIS_ATOMIC_OVERFLOW (não VALIDATION genérico)', async () => {
  const many = locaisComFinalidadeAlterada(26);
  await assert.rejects(
    () => syncClienteLocaisAtomicViaHttp({
      clienteId: 'cli-1',
      draft: many,
      baselineIds: many.map((r) => r.id),
      api: {
        snapshotLocais: async () => {
          throw new Error('snapshot não deve ser chamado em overflow');
        },
        syncLocais: async () => {
          throw new Error('sync não deve ser chamado em overflow');
        },
      },
    }),
    (err) => err?.code === 'CLIENTE_LOCAIS_ATOMIC_OVERFLOW',
  );
});

test('atomic sync: snapshot+syncLocais batchAtomic true; conflito não parcial', async () => {
  const version = 'a'.repeat(64);
  let syncBody;
  const summary = await syncClienteLocaisAtomicViaHttp({
    clienteId: 'cli-1',
    draft: [{ ...baseEndereco, apelido: 'Novo' }],
    baselineIds: [],
    api: {
      snapshotLocais: async () => ({ version, data: [] }),
      syncLocais: async (_id, body) => {
        syncBody = body;
        return { version: 'b'.repeat(64), batchAtomic: true, data: [{ id: uuidA }] };
      },
    },
  });
  assert.equal(summary.batchAtomic, true);
  assert.equal(summary.created, 1);
  assert.equal(syncBody.version, version);
  assert.equal(syncBody.operations[0].op, 'create');

  await assert.rejects(
    () => syncClienteLocaisAtomicViaHttp({
      clienteId: 'cli-1',
      draft: [{ ...baseEndereco, apelido: 'X' }],
      baselineIds: [],
      api: {
        snapshotLocais: async () => ({ version }),
        syncLocais: async () => {
          const err = /** @type {Error & { code: string, status: number }} */ (new Error('conflict'));
          err.code = 'CLIENTE_LOCAIS_VERSION_CONFLICT';
          err.status = 409;
          throw err;
        },
      },
    }),
    (err) => err?.code === 'CLIENTE_LOCAIS_VERSION_CONFLICT',
  );
});
