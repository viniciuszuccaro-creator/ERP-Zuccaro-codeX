import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import type { DbClient, DbQueryExecutor } from '../src/db/client.js';
import type { Romaneio } from '../src/repositories/expedicaoTypes.js';
import { PostgresExpedicaoRepository } from '../src/repositories/postgresExpedicaoRepository.js';

test('repositório de romaneio revalida a chave sob bloqueio antes de gravar', async () => {
  const scope = { groupId: 'grupo', empresaId: 'empresa' };
  const existente = { id: 'romaneio', entregas_key: 'entrega-a', data_saida: null } as Romaneio;
  const chamadas: string[] = [];
  const executor = {
    query: async (sql: string) => {
      assert.match(sql, /pg_advisory_xact_lock/);
      chamadas.push('bloqueio');
      return { rows: [] };
    },
  } as DbQueryExecutor;
  const repo = new PostgresExpedicaoRepository(executor as DbClient);
  repo.getRomaneioByIdempotency = async () => {
    chamadas.push('consulta');
    return existente;
  };
  const data = {
    confirmed: true as const, motorista_nome: 'Motorista', veiculo: 'Veículo', placa: 'ABC1D23',
    checklist_saida: { documentos_ok: true, veiculo_ok: true, carga_conferida: true, combustivel_ok: true },
    entregas_ids: ['entrega-b'], entregas_key: 'entrega-b', idempotency_key: 'chave-romaneio', despachar: false,
  };
  await assert.rejects(
    () => repo.createRomaneio(scope, data, 'operador', executor),
    { code: 'ROMANEIO_IDEMPOTENCY_CONFLICT' },
  );
  assert.deepEqual(chamadas, ['bloqueio', 'consulta']);
  assert.equal(await repo.createRomaneio(scope, {
    ...data, entregas_ids: ['entrega-a'], entregas_key: 'entrega-a',
  }, 'operador', executor), existente);
});

test('migration 036 preserva tenant RLS historico romaneio e evita conflito 025-035 comercial', async () => {
  const source = await readFile(new URL('../migrations/036_expedicao_entregas_romaneios.sql', import.meta.url), 'utf8');
  for (const required of [
    'assert_entrega_same_tenant',
    'assert_entrega_item_same_tenant',
    'assert_romaneio_same_tenant',
    'assert_separacao_same_tenant',
    'UNIQUE (empresa_id, numero)',
    'UNIQUE (empresa_id, pedido_id)',
    'UNIQUE (empresa_id, entregas_key)',
    'FOREIGN KEY (entrega_id,group_id,empresa_id)',
    'entrega_historico',
    'romaneio_entregas',
    'FORCE ROW LEVEL SECURITY',
    'REVOKE ALL ON TABLE entregas FROM PUBLIC',
    'REVOKE ALL ON TABLE romaneios FROM PUBLIC',
    "'PRONTO_EXPEDIR'",
    "'SAIU_ENTREGA'",
    'Pedido soft/nullable',
    'Rollback somente com backup/gate',
    'Sem aplicacao operacional',
    'Numeracao 036',
    '025–035',
  ]) assert.ok(source.includes(required), required);
  assert.doesNotMatch(source, /count\s*\(\s*\*\s*\)\s*\+\s*1/i);
});

test('repositorio PostgreSQL Expedicao preserva lock sequencia tenant e executor', async () => {
  const source = await readFile(new URL('../src/repositories/postgresExpedicaoRepository.ts', import.meta.url), 'utf8');
  assert.match(source, /implements ExpedicaoRepository/);
  assert.match(source, /pg_advisory_xact_lock/);
  assert.match(source, /MAX\(numero::int\)/);
  assert.match(source, /group_id=\$1 AND empresa_id=\$2/);
  assert.match(source, /executor \? fn\(executor\) : this\.db\.withTransaction\(fn\)/);
  assert.doesNotMatch(source, /count\s*\(\s*\*\s*\)\s*\+\s*1/i);
});

test('ExpedicaoService mantem portas Pedido/estoque reserved por default', async () => {
  const source = await readFile(new URL('../src/services/expedicaoService.ts', import.meta.url), 'utf8');
  assert.match(source, /reservedPedidoPort/);
  assert.match(source, /reservedEstoquePort/);
  assert.match(source, /pedidoSideEffect/);
  assert.match(source, /ESTOQUE_SIDE_EFFECT_FAILED/);
  assert.match(source, /allowGlobalWildcard: false/);
});
