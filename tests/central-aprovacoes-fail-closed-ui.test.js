/**
 * Central de Aprovações: ações sensíveis ausentes sem contexto/permissão (fail-closed UI).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

test('CentralAprovacoesManager: Analisar / Aprovar+Fechar só renderizam com contexto e permissão', () => {
  const src = read('src/components/comercial/CentralAprovacoesManager.jsx');
  assert.match(src, /data-block="central-aprovacoes-acoes-sensiveis"/);
  assert.match(
    src,
    /contextoValido && podeEditarAprovacoes \? \(/,
    'gate de renderização obrigatório',
  );
  assert.match(src, /data-action="analisar-aprovacao-desconto"/);
  assert.match(src, /data-action="aprovar-e-fechar-pedido"/);
  assert.match(src, /data-sensitive="true"/);

  // Não deixar botões sensíveis só disabled (visível) sem o gate de render.
  const acoesBlock = src.match(
    /data-block="central-aprovacoes-acoes-sensiveis"[\s\S]*?<\/div>\n\s*<\/TableCell>/,
  );
  assert.ok(acoesBlock, 'bloco de ações sensíveis localizado');
  assert.doesNotMatch(
    acoesBlock[0],
    /disabled=\{!contextoValido \|\| !podeEditarAprovacoes\}/,
    'fail-closed: ausente, não apenas disabled',
  );

  // Mutações continuam protegidas no handler (backend/UI).
  assert.match(src, /if \(!contextoValido \|\| !podeEditarAprovacoes\)/);
});
