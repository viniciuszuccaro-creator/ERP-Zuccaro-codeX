import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isMeaningfulEnderecoPrincipal,
  pickCadastralLocalForMirror,
  resolveEnderecoPrincipalMirrorFromLocais,
  resolveEnderecoPrincipalForDisplay,
} from '../src/components/cadastros/clienteEnderecoPrincipalMirror.js';

const cadastral = {
  id: 'loc-cad-1',
  tipo_endereco: 'Cadastral',
  cep: '01001-000',
  logradouro: 'Rua Cadastral Sintetica',
  numero: '10',
  bairro: 'Centro',
  cidade: 'São Paulo',
  estado: 'SP',
  _finalidades: ['CADASTRAL'],
  _finalidades_detalhadas: [{ finalidade: 'CADASTRAL', principal: true }],
};

const entrega = {
  id: 'loc-ent-1',
  tipo_endereco: 'Entrega',
  cep: '04011-000',
  logradouro: 'Rua Entrega Operacional',
  numero: '450',
  bairro: 'Moema',
  cidade: 'São Paulo',
  estado: 'SP',
  _finalidades: ['ENTREGA'],
  _finalidades_detalhadas: [{ finalidade: 'ENTREGA', principal: true }],
};

const fiscal = {
  id: 'loc-fis-1',
  tipo_endereco: 'Fiscal',
  cep: '01310-100',
  logradouro: 'Av. Fiscal Sintetica',
  numero: '900',
  bairro: 'Bela Vista',
  cidade: 'São Paulo',
  uf: 'SP',
  finalidades: [{ finalidade: 'FISCAL', principal: true }],
};

test('isMeaningfulEnderecoPrincipal: vazio ≠ significativo', () => {
  assert.equal(isMeaningfulEnderecoPrincipal(null), false);
  assert.equal(isMeaningfulEnderecoPrincipal({}), false);
  assert.equal(isMeaningfulEnderecoPrincipal({ cep: '   ', logradouro: '' }), false);
  assert.equal(isMeaningfulEnderecoPrincipal({ cep: '01001000' }), true);
});

test('pickCadastralLocalForMirror: CADASTRAL vence ENTREGA; FISCAL é fallback', () => {
  assert.equal(pickCadastralLocalForMirror([entrega, cadastral])?.id, 'loc-cad-1');
  assert.equal(pickCadastralLocalForMirror([entrega, fiscal])?.id, 'loc-fis-1');
  assert.equal(pickCadastralLocalForMirror([entrega]), null);
});

test('resolveEnderecoPrincipalMirrorFromLocais: não sobrescreve MASTER significativo; ENTREGA ≠ espelho', () => {
  const mirror = resolveEnderecoPrincipalMirrorFromLocais([entrega, cadastral], {});
  assert.equal(mirror?.cep, '01001-000');
  assert.equal(mirror?.logradouro, 'Rua Cadastral Sintetica');
  assert.equal(mirror?._fonte, 'cliente_locais_cadastral_mirror');
  assert.equal(mirror?._local_id, 'loc-cad-1');

  assert.equal(
    resolveEnderecoPrincipalMirrorFromLocais([cadastral], { cep: '99999-999', logradouro: 'Ja preenchido' }),
    null,
  );
  assert.equal(resolveEnderecoPrincipalMirrorFromLocais([entrega], {}), null);
});

test('resolveEnderecoPrincipalForDisplay: HTTP espelha; legado mantém form', () => {
  const http = resolveEnderecoPrincipalForDisplay({
    isHttp: true,
    formPrincipal: { cep: '', logradouro: '' },
    locais: [entrega, cadastral],
  });
  assert.equal(http.cep, '01001-000');
  assert.equal(http._fonte, 'cliente_locais_cadastral_mirror');

  const legacy = resolveEnderecoPrincipalForDisplay({
    isHttp: false,
    formPrincipal: { cep: '11111-111', logradouro: 'Legado' },
    locais: [cadastral],
  });
  assert.equal(legacy.cep, '11111-111');
  assert.equal(legacy._fonte, undefined);
});
