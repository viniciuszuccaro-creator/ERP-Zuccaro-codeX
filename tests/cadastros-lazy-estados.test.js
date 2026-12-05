import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';

import {
  resolveCadastroTileState,
  resolveCadastroListGateState,
  cadastroTileButtonText,
  cadastroTileBodyHint,
  cadastroTileAriaLabel,
} from '../src/components/cadastros/cadastrosSearchFilter.js';
import {
  openCadastroEntityWindow,
  recordCadastroOpenTiming,
  resetCadastroOpenTiming,
} from '../src/components/cadastros/openCadastroWindow.js';

test('resolveCadastroTileState: carregando tem prioridade e não vira sem_permissao', () => {
  assert.equal(resolveCadastroTileState({
    contextoCarregando: true,
    contextoValido: false,
    permitido: false,
  }), 'carregando');
  assert.equal(resolveCadastroTileState({
    contextoCarregando: false,
    contextoValido: false,
    permitido: true,
  }), 'sem_contexto');
  assert.equal(resolveCadastroTileState({
    contextoCarregando: false,
    contextoValido: true,
    permitido: false,
  }), 'sem_permissao');
  assert.equal(resolveCadastroTileState({
    contextoCarregando: false,
    contextoValido: true,
    permitido: true,
  }), 'liberado');
});

test('textos/aria do tile distinguem carregando, contexto e permissão', () => {
  assert.equal(cadastroTileButtonText('carregando'), 'Carregando…');
  assert.equal(cadastroTileButtonText('liberado'), 'Abrir');
  assert.match(cadastroTileBodyHint('carregando'), /sincronização/i);
  assert.match(cadastroTileBodyHint('sem_contexto'), /Selecione grupo/i);
  assert.match(cadastroTileBodyHint('sem_permissao'), /Sem permissão/i);
  assert.match(cadastroTileAriaLabel('Clientes', 'carregando'), /aguardando contexto/i);
  assert.match(cadastroTileAriaLabel('Clientes', 'liberado'), /abrir cadastro/i);
});

test('resolveCadastroListGateState: idle ≠ sem_permissao ≠ vazio ≠ erro', () => {
  assert.equal(resolveCadastroListGateState({}), 'idle');
  assert.equal(resolveCadastroListGateState({
    activated: true,
    contextoValido: false,
    permitido: true,
  }), 'sem_contexto');
  assert.equal(resolveCadastroListGateState({
    activated: true,
    contextoValido: true,
    permitido: false,
    isLoading: true,
  }), 'carregando');
  assert.equal(resolveCadastroListGateState({
    activated: true,
    contextoValido: true,
    permitido: false,
  }), 'sem_permissao');
  assert.equal(resolveCadastroListGateState({
    activated: true,
    contextoValido: true,
    permitido: true,
    isLoading: true,
  }), 'carregando');
  assert.equal(resolveCadastroListGateState({
    activated: true,
    contextoValido: true,
    permitido: true,
    isError: true,
  }), 'erro');
  assert.equal(resolveCadastroListGateState({
    activated: true,
    contextoValido: true,
    permitido: true,
    itemCount: 0,
  }), 'vazio');
  assert.equal(resolveCadastroListGateState({
    activated: true,
    contextoValido: true,
    permitido: true,
    itemCount: 3,
  }), 'ok');
});

test('openTiming: primeira vs reabertura com openCount e openTimingMs', () => {
  resetCadastroOpenTiming();
  const key = 'Cadastros.Marca.visualizador';
  const first = recordCadastroOpenTiming(key);
  assert.equal(first.kind, 'primeira');
  assert.equal(first.openCount, 1);
  assert.equal(first.openTimingMs, 0);

  const second = recordCadastroOpenTiming(key);
  assert.equal(second.kind, 'reabertura');
  assert.equal(second.openCount, 2);
  assert.ok(second.openTimingMs >= 0);

  const calls = [];
  openCadastroEntityWindow((c, props, options) => {
    calls.push({ props, options });
    return 'w';
  }, {
    component: 'X',
    entityName: 'Marca',
    title: 'Marcas',
    props: { nomeEntidade: 'Marca' },
  });
  assert.equal(calls[0].props.openTimingKind, 'reabertura');
  assert.equal(calls[0].props.openCount, 3);
  assert.equal(calls[0].options.uniqueKey, key);
  resetCadastroOpenTiming();
});

test('Blocos Cadastros usam resolveCadastroTileState e data-tile-state', async () => {
  for (const name of [
    'Bloco1Pessoas.jsx',
    'Bloco2Produtos.jsx',
    'Bloco3Financeiro.jsx',
    'Bloco4Logistica.jsx',
    'Bloco5Organizacional.jsx',
    'Bloco6Tecnologia.jsx',
  ]) {
    const src = await readFile(new URL(`../src/components/cadastros/blocks/${name}`, import.meta.url), 'utf8');
    assert.match(src, /resolveCadastroTileState/, name);
    assert.match(src, /data-tile-state/, name);
    assert.match(src, /cadastroTileButtonText/, name);
    assert.match(src, /contextoCarregando/, name);
  }
});

test('CadastrosTableUniversal só consulta após activated e distingue estados', async () => {
  const src = await readFile(new URL('../src/components/cadastros/CadastrosTableUniversal.jsx', import.meta.url), 'utf8');
  assert.match(src, /activated/);
  assert.match(src, /resolveCadastroListGateState/);
  assert.match(src, /data-list-state/);
  assert.match(src, /enabled:\s*canFetch/);
  assert.match(src, /removeQueries/);
});
