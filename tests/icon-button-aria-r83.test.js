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
      ['src/components/comercial/OrcamentosTab.jsx', /aria-label="Visualizar"/],
      ['src/components/expedicao/EntregasListagem.jsx', /size="icon"[\s\S]*?aria-label=/],
      ['src/components/chatbot/TemplatesMensagens.jsx', /aria-label="(Copiar|Editar|Excluir)"/],
      ['src/components/chatbot/CriarPedidoChat.jsx', /aria-label="(Remover|Adicionar|Excluir)"/],
      ['src/components/financeiro/contas-pagar/TabelaPagar.jsx', /aria-label="Aprovar"/],
      ['src/components/sistema/HistoricoBackups.jsx', /size="icon"[\s\S]*?aria-label=/],
      ['src/pages/HubAtendimento.jsx', /aria-label="(Anexar arquivo|Mensagem do atendente|Abrir respostas rápidas)"/],
    ];
    for (const [file, re] of samples) {
      const src = readFileSync(file, 'utf8');
      assert.doesNotMatch(src, /\(\)\s*=\s*aria-label/, `${file} corrompido`);
      assert.doesNotMatch(src, /async\s*\(\)\s*=\s*aria-label/, `${file} corrompido async`);
      assert.match(src, re, file);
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
