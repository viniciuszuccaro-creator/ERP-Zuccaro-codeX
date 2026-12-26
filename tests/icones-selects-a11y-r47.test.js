/**
 * Recorte 47 — ícones restantes + selects Financeiro/Expedição/Relatórios.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

function walkJsx(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) {
      if (name === 'node_modules') continue;
      walkJsx(p, acc);
    } else if (name.endsWith('.jsx')) {
      acc.push(p);
    }
  }
  return acc;
}

function openingTagAttrs(src, start) {
  let i = start + 1;
  let depth = 0;
  let inS = null;
  while (i < src.length) {
    const ch = src[i];
    if (inS) {
      if (ch === inS && src[i - 1] !== '\\') inS = null;
    } else if (ch === '"' || ch === "'") {
      inS = ch;
    } else if (ch === '{') depth += 1;
    else if (ch === '}') depth = Math.max(0, depth - 1);
    else if (ch === '>' && depth === 0) return src.slice(start + 1, i);
    i += 1;
  }
  return null;
}

test('nenhum Button size=icon sem aria-label (exceto sidebar/reservados)', () => {
  const files = walkJsx('src');
  const missing = [];
  for (const file of files) {
    if (
      file.includes('VisualizadorUniversalEntidadeV24') ||
      file.endsWith('Relatorios.jsx') ||
      file.endsWith('Expedicao.jsx') ||
      file.includes('/ui/sidebar')
    ) {
      continue;
    }
    const src = readFileSync(file, 'utf8');
    let idx = 0;
    while (true) {
      const m = src.indexOf('<Button', idx);
      if (m < 0) break;
      const attrs = openingTagAttrs(src, m);
      idx = m + 7;
      if (!attrs || !attrs.includes('size="icon"')) continue;
      if (!attrs.includes('aria-label')) missing.push(file);
    }
  }
  assert.deepEqual(missing, []);
});

test('fechar detalhes / upload / ponto / remove item', () => {
  const wizard = readFileSync('src/components/comercial/WizardPedidoLateral.jsx', 'utf8');
  const upload = readFileSync('src/components/ui/drag-drop-upload.jsx', 'utf8');
  const ponto = readFileSync('src/components/rh/PontoTab.jsx', 'utf8');
  const cot = readFileSync('src/components/compras/CotacoesTab.jsx', 'utf8');
  assert.match(wizard, /aria-label="Fechar wizard do pedido"/);
  assert.match(upload, /aria-label="Remover arquivo"/);
  assert.match(ponto, /aria-label="Aprovar ponto"/);
  assert.match(ponto, /aria-label="Rejeitar ponto"/);
  assert.match(cot, /aria-label="Remover item da cotação"/);
});

test('selects Contas / Roteirização / Rentabilidade', () => {
  const pagar = readFileSync('src/components/financeiro/ContasPagarTab.jsx', 'utf8');
  const receber = readFileSync('src/components/financeiro/ContasReceberTab.jsx', 'utf8');
  const rota = readFileSync('src/components/expedicao/RoteirizacaoInteligente.jsx', 'utf8');
  const rent = readFileSync('src/components/relatorios/RentabilidadeProduto.jsx', 'utf8');
  assert.match(pagar, /aria-label="Registros por página em contas a pagar"/);
  assert.match(receber, /aria-label="Registros por página em contas a receber"/);
  assert.match(rota, /aria-label="Selecionar motorista da rota"/);
  assert.match(rota, /aria-label="Selecionar veículo da rota"/);
  assert.match(rent, /aria-label="Período da rentabilidade por produto"/);
  assert.match(rent, /aria-label="Ordenação da rentabilidade por produto"/);
});
