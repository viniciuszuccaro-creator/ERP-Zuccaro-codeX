/**
 * Recorte 77 — AdminTabs mobile + toasts/alertas com acentuação.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('AdminTabs nomeia lista e abas icon-only no mobile', () => {
  const src = readFileSync('src/components/administracao-sistema/AdminTabs.jsx', 'utf8');
  assert.match(src, /aria-label="Navegação da administração do sistema"/);
  assert.match(src, /aria-label=\{label\}/);
  assert.match(src, /aria-label=\{FERRAMENTAS_TAB\.label\}/);
  assert.match(src, /min-h-11 min-w-11/);
  assert.match(src, /className=\{triggerClass\(color\)\}/);
  assert.match(src, /className=\{triggerClass\("orange"\)\}/);
  assert.match(src, /<Icon className="w-4 h-4 shrink-0" aria-hidden \/>/);
  assert.match(src, /<Wrench className="w-4 h-4 shrink-0" aria-hidden \/>/);
});

test('toasts de inventário/portal/entrega com acentuação', () => {
  const inv = readFileSync('src/components/estoque/InventarioForm.jsx', 'utf8');
  const docs = readFileSync('src/components/portal/DocumentosCliente.jsx', 'utf8');
  const cartoes = readFileSync('src/components/financeiro/CartoesACompensar.jsx', 'utf8');
  const rel = readFileSync('src/components/relatorios/RelatorioPersonalizado.jsx', 'utf8');
  const op = readFileSync('src/components/producao/FormularioOrdemProducao.jsx', 'utf8');
  const ped = readFileSync('src/components/comercial/PedidosEntregaTab.jsx', 'utf8');
  const log = readFileSync('src/components/comercial/LogisticaEntregaTab.jsx', 'utf8');
  const app = readFileSync('src/components/mobile/AppEntregasMotorista.jsx', 'utf8');

  assert.match(inv, /Sem permissão para salvar inventário\./);
  assert.match(inv, /Inventário salvo/);
  assert.doesNotMatch(inv, /Sem permissao para salvar inventario/);
  assert.match(docs, /XML não disponível/);
  assert.match(docs, /PIX não disponível/);
  assert.match(cartoes, /confirme permissão para conciliar/);
  assert.match(rel, /Exportação não concluída\. Verifique autorização/);
  assert.match(op, /Sem permissão para concluir ou liberar OP\./);
  assert.match(ped, /Contexto e permissão são obrigatórios para esta ação\./);
  assert.match(log, /Sem permissão para criar etapa de entrega\./);
  assert.match(app, /Não foi possível capturar a assinatura\./);
});
