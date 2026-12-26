/**
 * Recorte 23 — tile Abrir com estado `carregando` na troca de empresa (não confundir com RBAC).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  resolveCadastroTileState,
  cadastroTileButtonText,
  cadastroTileBodyHint,
  cadastroTileAriaLabel,
} from '../src/components/cadastros/cadastrosSearchFilter.js';

test('resolveCadastroTileState prioriza carregando sobre sem_contexto/sem_permissao', () => {
  assert.equal(resolveCadastroTileState({ contextoCarregando: true, contextoValido: false, permitido: false }), 'carregando');
  assert.equal(resolveCadastroTileState({ contextoCarregando: true, contextoValido: true, permitido: true }), 'carregando');
  assert.equal(resolveCadastroTileState({ contextoCarregando: false, contextoValido: false, permitido: true }), 'sem_contexto');
  assert.equal(resolveCadastroTileState({ contextoCarregando: false, contextoValido: true, permitido: false }), 'sem_permissao');
  assert.equal(resolveCadastroTileState({ contextoCarregando: false, contextoValido: true, permitido: true }), 'liberado');
});

test('labels do tile carregando usam Carregando… e não Acesso negado', () => {
  assert.equal(cadastroTileButtonText('carregando'), 'Carregando…');
  assert.equal(cadastroTileButtonText('liberado'), 'Abrir');
  assert.match(cadastroTileBodyHint('carregando'), /sincronização/i);
  assert.match(cadastroTileAriaLabel('Clientes', 'carregando'), /aguardando contexto/i);
  assert.match(cadastroTileAriaLabel('Clientes', 'liberado'), /abrir cadastro/i);
});

test('Cadastros propaga contextoCarregando; blocos 1–6 usam resolveCadastroTileState', () => {
  const page = readFileSync('src/pages/Cadastros.jsx', 'utf8');
  assert.match(page, /contextoCarregando=\{contextoCarregando\}/);
  for (const file of [
    'src/components/cadastros/blocks/Bloco1Pessoas.jsx',
    'src/components/cadastros/blocks/Bloco2Produtos.jsx',
    'src/components/cadastros/blocks/Bloco3Financeiro.jsx',
    'src/components/cadastros/blocks/Bloco4Logistica.jsx',
    'src/components/cadastros/blocks/Bloco5Organizacional.jsx',
    'src/components/cadastros/blocks/Bloco6Tecnologia.jsx',
  ]) {
    const src = readFileSync(file, 'utf8');
    assert.match(src, /contextoCarregando = false/, file);
    assert.match(src, /resolveCadastroTileState/, file);
    assert.match(src, /cadastroTileButtonText\(tileState\)/, file);
    assert.match(src, /data-tile-state=\{tileState\}/, file);
    assert.match(src, /Carregando…|cadastroTileButtonText/, file);
  }
});
