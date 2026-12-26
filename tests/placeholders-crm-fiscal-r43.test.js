/**
 * Recorte 43 — placeholders … em lote + CRM/Fiscal/Painel/Compras buscas tipadas.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

test('CRM listas + Fiscal plano + Painel logístico + FiltrosCompras tipados', () => {
  const opp = readFileSync('src/components/crm/OportunidadesLista.jsx', 'utf8');
  const inter = readFileSync('src/components/crm/InteracoesLista.jsx', 'utf8');
  const camp = readFileSync('src/components/crm/CampanhasLista.jsx', 'utf8');
  const plano = readFileSync('src/components/fiscal/PlanoDeContasTree.jsx', 'utf8');
  const painel = readFileSync('src/components/expedicao/painel-logistico/ControlsBar.jsx', 'utf8');
  const filtros = readFileSync('src/components/compras/compras-launchpad/FiltrosCompras.jsx', 'utf8');
  const ger = readFileSync('src/components/chatbot/GerenciadorTemplates.jsx', 'utf8');
  assert.match(opp, /type="search"/);
  assert.match(opp, /aria-label="Buscar oportunidades por título, cliente ou código"/);
  assert.match(inter, /aria-label="Buscar interações do CRM"/);
  assert.match(camp, /aria-label="Buscar campanhas do CRM"/);
  assert.match(plano, /aria-label="Buscar conta no plano de contas"/);
  assert.match(painel, /aria-label="Buscar no painel logístico por cliente ou pedido"/);
  assert.match(filtros, /aria-label="Buscar no launchpad de compras"/);
  assert.match(ger, /aria-label="Buscar templates por nome, categoria ou conteúdo"/);
});

test('src (exceto V24/Relatorios/Expedicao pages): zero placeholder ASCII ...', () => {
  const skip = new Set([
    'VisualizadorUniversalEntidadeV24.jsx',
    'Relatorios.jsx',
    'Expedicao.jsx',
  ]);
  const offenders = [];
  const walk = (dir) => {
    for (const ent of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, ent.name);
      if (ent.isDirectory()) walk(p);
      else if (ent.name.endsWith('.jsx') && !skip.has(ent.name)) {
        let src;
        try {
          src = readFileSync(p, 'utf8');
        } catch {
          continue;
        }
        const re = /placeholder=(["'`])(.*?)\1/gs;
        let m;
        while ((m = re.exec(src))) {
          if (m[2].includes('...')) offenders.push(`${p} => ${m[2].slice(0, 50)}`);
        }
      }
    }
  };
  walk('src');
  assert.equal(offenders.length, 0, offenders.slice(0, 10).join('\n'));
});
