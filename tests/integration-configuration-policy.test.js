import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { normalizeIdentifier } from '../src/components/lib/contextoMultiempresaPolicy.js';
import { inspectIntegrationConfig, readOwnedIntegrationRecord } from '../src/components/lib/integrationConfigurationPolicy.js';

for (const [kind, key] of [
  ['NFe', 'integracao_nfe'], ['Boletos', 'integracao_boletos'], ['WhatsApp', 'integracao_whatsapp'],
]) {
  test(`${kind} uses the shared activation and credential policy on the owned company record`, async () => {
    const file = `src/components/lib/integracao${kind}.jsx`;
    const ast = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
    const verifier = ast.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === 'verificarConfiguracao');
    assert.ok(verifier);
    const config = { ativo: true, api_key: 'fixture', instance_id: 'fixture' };
    const record = { id: 'config-record', group_id: 'group', empresa_id: 'EMP01', [key]: config };
    let rows = [record];
    let queried = 0;
    const base44 = { entities: { ConfiguracaoSistema: { filter: async (criteria, _order, limit) => {
      queried += 1;
      assert.deepEqual(criteria, { chave: 'integracoes_EMP01', categoria: 'Integracoes', empresa_id: 'EMP01', group_id: 'group' });
      assert.equal(limit, 1);
      return rows;
    } } } };
    const run = new Function('base44', 'normalizeIdentifier', 'inspectIntegrationConfig', 'readOwnedIntegrationRecord',
      verifier.getText(ast) + '\nreturn verificarConfiguracao;')(base44, normalizeIdentifier, inspectIntegrationConfig, readOwnedIntegrationRecord);
    assert.equal((await run('EMP01', null)).configurado, false);
    assert.equal(queried, 0);
    assert.equal((await run('EMP01', 'group')).configurado, true);
    config.api_key = ' ';
    assert.equal((await run('EMP01', 'group')).configurado, false);
    config.api_key = 'fixture';
    config.ativo = false;
    assert.equal((await run('EMP01', 'group')).configurado, false);
    if (kind === 'WhatsApp') {
      config.ativo = true;
      config.instance_id = ' ';
      assert.equal((await run('EMP01', 'group')).configurado, false);
    }
    rows = [{ ...record, empresa_id: 'EMP03' }];
    await assert.rejects(run('EMP01', 'group'), /fora do contexto/);
    rows = [{ ...record, group_id: 'other-group' }];
    await assert.rejects(run('EMP01', 'group'), /fora do contexto/);
    rows = [];
    assert.equal((await run('EMP01', 'group')).configurado, false);
  });
}
