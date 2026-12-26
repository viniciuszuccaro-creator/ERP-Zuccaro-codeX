import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) {
      if (name === 'ui') continue;
      walk(p, acc);
    } else if (/\.(jsx|tsx)$/.test(name)) acc.push(p);
  }
  return acc;
}

describe('Recorte 103 — RBAC/compras/financeiro pt-BR', () => {
  test('amostras de mensagens acentuadas', () => {
    const samples = [
      ['src/components/portal/DashboardCliente.jsx', /Sessão do portal indisponível/],
      ['src/components/ProtectedAction.jsx', /Guard indisponível; ação protegida bloqueada/],
      ['src/components/compras/SolicitacoesCompraTab.jsx', /criar solicitação/],
      ['src/components/compras/SolicitacoesCompraTab.jsx', /solicitação\(ões\) selecionada/],
      ['src/components/compras/OrdensCompraTab.jsx', /Auditoria obrigatória falhou para ordem de compra/],
      ['src/components/comercial/CentralAprovacoesManager.jsx', /Sem contexto ou permissão para aprovar pedido/],
      ['src/components/comercial/CentralAprovacoesManager.jsx', /Nenhum pedido pendente de aprovação de desconto/],
      ['src/components/sistema/GerenciamentoAcessosCompleto.jsx', /Permissão por Empresa/],
      ['src/components/administracao-sistema/gestao-acessos/UsuariosTab.jsx', /Convidar Usuário/],
      ['src/components/administracao-sistema/gestao-acessos/UsuariosTab.jsx', /E-mail inválido para convite/],
      ['src/components/estoque/ImportadorProdutosPlanilha.jsx', /Grupo obrigatório para migração/],
      ['src/components/financeiro/ContasReceberTab.jsx', /Valor total inválido para enviar ao Caixa/],
      ['src/components/financeiro/ContasPagarTab.jsx', /pagamento múltiplo/],
    ];
    for (const [file, re] of samples) {
      assert.match(readFileSync(file, 'utf8'), re, file);
    }
  });

  test('SolicitacoesCompraTab sem bytes nulos', () => {
    const buf = readFileSync('src/components/compras/SolicitacoesCompraTab.jsx');
    assert.equal(buf.includes(0), false);
  });

  test('nenhum src com injeção aria-label em seta de handler', () => {
    const files = [...walk('src/components'), ...walk('src/pages')];
    const bad = [];
    for (const f of files) {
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
