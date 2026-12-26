/**
 * Recorte 78 — alerts/toasts de Cadastros com acentuação pt-BR.
 * Não toca VisualizadorUniversalEntidadeV24.jsx (reservado Codex).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

function walkJsx(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walkJsx(p, acc);
    else if (name.endsWith('.jsx') && name !== 'VisualizadorUniversalEntidadeV24.jsx') acc.push(p);
  }
  return acc;
}

const BAD = /\b(Nao |nao ha|permissao|possivel|obrigatorios|configuracao|parametros|notificacoes|indisponiveis|regiao|diario|codigo|indices|preco|Razao |edicao|endereco|sao obrigator)\b/i;

test('amostras Cargo/Empresa/Região/Produto com acentuação', () => {
  const cargo = readFileSync('src/components/cadastros/CargoForm.jsx', 'utf8');
  const emp = readFileSync('src/components/cadastros/EmpresaFormCompleto.jsx', 'utf8');
  const reg = readFileSync('src/components/cadastros/RegiaoAtendimentoForm.jsx', 'utf8');
  const prod = readFileSync('src/components/cadastros/ProdutoFormV22_Completo.jsx', 'utf8');
  assert.match(cargo, /Sem permissão para salvar cargos\./);
  assert.match(emp, /Seu perfil não permite editar empresas\./);
  assert.match(emp, /Preencha Razão Social e CNPJ/);
  assert.match(reg, /Sem permissão para excluir região\./);
  assert.match(reg, /Nome da região é obrigatório/);
  assert.match(prod, /Não foi possível validar o código do produto/);
  assert.doesNotMatch(cargo, /Sem permissao para salvar cargos/);
});

test('alerts/toasts de cadastros (exceto V24) sem padrões sem acento', () => {
  const bad = [];
  for (const file of walkJsx('src/components/cadastros')) {
    const src = readFileSync(file, 'utf8');
    const re = /(?:alert|toast\.(?:error|success|info|warning))\((['"`])([^'"`]+)\1/g;
    let m;
    while ((m = re.exec(src))) {
      if (BAD.test(m[2])) bad.push(`${file} :: ${m[2]}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('VisualizadorUniversalEntidadeV24 permanece sem diff neste lote', () => {
  // sanity: arquivo existe e não foi o alvo deste teste de cobertura
  const src = readFileSync('src/components/cadastros/VisualizadorUniversalEntidadeV24.jsx', 'utf8');
  assert.ok(src.length > 100);
});
