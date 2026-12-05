import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';

describe('Recorte 83 — aria-label em Button size=icon', () => {
  test('amostras de botões ícone nomeados', () => {
    const samples = [
      ['src/components/comercial/OrcamentosTab.jsx', /size="icon"[^>]*aria-label="/],
      ['src/components/expedicao/EntregasListagem.jsx', /aria-label="(Excluir|Editar|Visualizar|Pacote|Reverter)"/],
      ['src/components/chatbot/TemplatesMensagens.jsx', /size="icon"[^>]*aria-label="/],
      ['src/components/financeiro/contas-pagar/TabelaPagar.jsx', /aria-label="Aprovar"/],
      ['src/components/sistema/HistoricoBackups.jsx', /size="icon"[^>]*aria-label="/],
      ['src/pages/HubAtendimento.jsx', /aria-label="(Anexar|Mensagem)"/],
    ];
    for (const [file, re] of samples) {
      assert.match(readFileSync(file, 'utf8'), re, file);
    }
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
