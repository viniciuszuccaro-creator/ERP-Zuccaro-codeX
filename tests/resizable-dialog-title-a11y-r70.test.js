/**
 * Recorte 70 — ResizableHandle nomeado + DialogContent com DialogTitle.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, basename } from 'node:path';

const RESERVED = new Set([
  'VisualizadorUniversalEntidadeV24.jsx',
  'Relatorios.jsx',
  'Expedicao.jsx',
]);

function walkJsx(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) {
      if (name === 'node_modules' || name === 'api') continue;
      walkJsx(p, acc);
    } else if (name.endsWith('.jsx') && !name.startsWith('README_')) {
      acc.push(p);
    }
  }
  return acc;
}

test('ResizableHandle tem aria-label padrão e role=separator', () => {
  const src = readFileSync('src/components/ui/resizable.jsx', 'utf8');
  assert.match(src, /role="separator"/);
  assert.match(src, /aria-label=\{ariaLabel \?\? "Redimensionar painéis"\}/);
  assert.doesNotMatch(src, /aria-orientation="horizontal"/);
});

test('Dialog close button usa Fechar (pt-BR)', () => {
  const src = readFileSync('src/components/ui/dialog.jsx', 'utf8');
  assert.match(src, /sr-only">Fechar</);
});

test('DialogContent (não reservados / README) têm DialogTitle >= content', () => {
  const gaps = [];
  for (const file of walkJsx('src')) {
    if (RESERVED.has(basename(file))) continue;
    const src = readFileSync(file, 'utf8');
    const dc = (src.match(/<DialogContent\b/g) || []).length;
    const dt = (src.match(/<DialogTitle\b/g) || []).length;
    if (dc > dt) gaps.push(`${file} content=${dc} title=${dt}`);
  }
  assert.deepEqual(gaps, []);
});

test('amostras PesquisaUniversal / ControlsBar / Performance / PedidosEntrega / Command', () => {
  const pesquisa = readFileSync('src/components/PesquisaUniversal.jsx', 'utf8');
  const controls = readFileSync('src/components/expedicao/painel-logistico/ControlsBar.jsx', 'utf8');
  const perf = readFileSync('src/components/expedicao/painel-logistico/PerformanceReportDialog.jsx', 'utf8');
  const entrega = readFileSync('src/components/comercial/PedidosEntregaTab.jsx', 'utf8');
  const command = readFileSync('src/components/ui/command.jsx', 'utf8');

  assert.match(pesquisa, /DialogTitle className="sr-only">Pesquisa universal</);
  assert.match(controls, /DialogTitle>Configurar regras do painel logístico</);
  assert.match(controls, /DialogTitle className="sr-only">Simular cenário logístico</);
  assert.match(perf, /DialogTitle className="text-lg font-semibold">Relatório de Performance Logística</);
  assert.match(entrega, /DialogTitle className="sr-only">Notificação automática de entrega</);
  assert.match(entrega, /DialogTitle className="sr-only">Comprovante digital de entrega</);
  assert.match(entrega, /DialogTitle className="sr-only">Registro de ocorrência logística</);
  assert.match(entrega, /DialogTitle className="sr-only">Integração de romaneio</);
  assert.match(command, /DialogTitle className="sr-only">Paleta de comandos</);
});
