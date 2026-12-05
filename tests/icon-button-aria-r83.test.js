import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, acc);
    else if (/\.(jsx|tsx)$/.test(name)) acc.push(p);
  }
  return acc;
}

describe('Recorte 83 — aria-label em Button size=icon (corrigido)', () => {
  test('amostras de botões ícone nomeados sem corromper onClick', () => {
    const samples = [
      'src/components/comercial/OrcamentosTab.jsx',
      'src/components/expedicao/EntregasListagem.jsx',
      'src/components/chatbot/TemplatesMensagens.jsx',
      'src/components/chatbot/CriarPedidoChat.jsx',
      'src/components/financeiro/contas-pagar/TabelaPagar.jsx',
      'src/components/sistema/HistoricoBackups.jsx',
      'src/pages/HubAtendimento.jsx',
    ];
    for (const file of samples) {
      const src = readFileSync(file, 'utf8');
      assert.doesNotMatch(src, /\(\)\s*=\s*aria-label/, `${file} corrompido`);
      assert.doesNotMatch(src, /async\s*\(\)\s*=\s*aria-label/, `${file} corrompido async`);
      assert.match(src, /size="icon"[\s\S]{0,400}aria-label=/, file);
    }
  });

  test('nenhum src com injeção aria-label em seta de onClick', () => {
    const files = [...walk('src/components'), ...walk('src/pages')];
    const bad = [];
    for (const f of files) {
      if (f.includes('VisualizadorUniversalEntidadeV24')) continue;
      if (f.endsWith('/Relatorios.jsx') || f.endsWith('/Expedicao.jsx')) continue;
      const src = readFileSync(f, 'utf8');
      if (/\(\)\s*=\s*aria-label/.test(src) || /async\s*\(\)\s*=\s*aria-label/.test(src)) {
        bad.push(f);
      }
    }
    assert.deepEqual(bad, []);
  });

  test('lote não toca caminhos reservados', () => {
    const files = execSync('git diff --name-only HEAD', { encoding: 'utf8' })
      .split('\n')
      .filter(Boolean);
    const banned = [
      /^server\//,
      /^src\/api\//,
      /VisualizadorUniversalEntidadeV24\.jsx$/,
      /\/Relatorios\.jsx$/,
      /\/Expedicao\.jsx$/,
    ];
    for (const f of files) {
      for (const re of banned) {
        assert.equal(re.test(f), false, `reservado tocado: ${f}`);
      }
    }
  });
});
