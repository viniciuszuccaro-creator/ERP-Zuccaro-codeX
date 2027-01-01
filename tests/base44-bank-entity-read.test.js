import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const compiled = await build({
  entryPoints: ['base44/functions/_lib/security/entityReadPolicy/entry.ts'],
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'neutral',
});
const { authorizeEntityRead } = await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`);

test('leitura de entidades bancárias exige a seção financeira e o escopo da empresa', async () => {
  const user = { id: 'operador', perfil_acesso_id: 'perfil', grupo_atual_id: 'grupo', empresa_atual_id: 'empresa-a' };
  const section = ['visualizar', 'dados-sensiveis.visualizar'];
  const permissions = {};
  const base44 = { asServiceRole: { entities: {
    PerfilAcesso: { get: async () => ({ permissoes: permissions }) },
    GrupoEmpresarial: { filter: async () => [{ id: 'grupo' }] },
    Empresa: { filter: async ({ id }) => [{ id, group_id: 'grupo' }] },
  } } };
  for (const [entityName, owner] of [
    ['CaixaMovimento', 'Caixa'],
    ['ContaBancariaEmpresa', 'ContaBancariaEmpresa'],
    ['ExtratoBancario', 'conciliacao'],
    ['ConciliacaoBancaria', 'conciliacao'],
  ]) {
    const query = { entityName, filter: { group_id: 'grupo', empresa_id: 'empresa-a' } };
    permissions.Cadastros = { [entityName]: section };
    permissions.Financeiro = { [owner]: ['visualizar'] };
    await assert.rejects(authorizeEntityRead(base44, user, query), { status: 403 });
    permissions.Financeiro = { [owner]: section };
    const access = await authorizeEntityRead(base44, user, query);
    assert.deepEqual(access.filter.$and[1].$and[1], { empresa_id: { $in: ['empresa-a'] } });
    assert.deepEqual(access.project({ id: 'registro', token: 'valor-sintetico' }), { id: 'registro' });
    await assert.rejects(authorizeEntityRead(base44, user, {
      ...query, filter: { ...query.filter, empresa_id: 'empresa-b' },
    }), { status: 403 });
  }
});
