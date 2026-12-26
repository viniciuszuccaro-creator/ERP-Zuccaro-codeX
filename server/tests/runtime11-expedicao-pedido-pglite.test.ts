import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import type { DbClient, DbQueryExecutor } from '../src/db/client.ts';
import { PostgresPedidoRepository } from '../src/repositories/postgresPedidoRepository.ts';
import { PostgresExpedicaoPedidoPort } from '../src/integrations/expedicaoPersistentPorts.ts';
import { linkedPedidoItems } from '../src/services/expedicaoService.ts';

test('PostgreSQL efemero: leitura de Pedido para Expedição trava linha e isola Empresa', async () => {
  const pg = new PGlite();
  const groupId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const empresaId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const pedidoId = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
  try {
    await pg.exec(`
      CREATE TABLE pedidos (
        id uuid PRIMARY KEY, group_id uuid NOT NULL, empresa_id uuid NOT NULL,
        numero text NOT NULL, status text NOT NULL, ativo boolean NOT NULL,
        cliente_empresa_id uuid NOT NULL, cliente_local_id uuid, obra_id uuid,
        tabela_preco_id uuid, condicao_pagamento_id uuid NOT NULL, orcamento_id uuid,
        vendedor_id uuid NOT NULL, tipo_operacao text NOT NULL, data_entrega_solicitada timestamptz NOT NULL,
        observacoes text, subtotal numeric NOT NULL, desconto numeric NOT NULL, total numeric NOT NULL,
        created_at timestamptz NOT NULL, updated_at timestamptz NOT NULL
      );
      CREATE TABLE pedido_itens (
        id uuid PRIMARY KEY, pedido_id uuid NOT NULL, group_id uuid NOT NULL, empresa_id uuid NOT NULL,
        produto_id uuid NOT NULL, unidade_id uuid NOT NULL, descricao_snapshot text NOT NULL,
        unidade_snapshot text NOT NULL, quantidade numeric NOT NULL, preco_unitario numeric NOT NULL,
        desconto numeric NOT NULL, subtotal numeric NOT NULL, total numeric NOT NULL,
        requer_producao boolean NOT NULL, created_at timestamptz NOT NULL
      );
    `);
    await pg.query(`INSERT INTO pedidos VALUES
      ($1,$2,$3,'00000042','PRONTO_ENTREGA',true,$4,null,null,null,$5,null,$6,
       'ENTREGA','2027-04-01T12:00:00Z',null,10,0,10,now(),now())`,
    [pedidoId, groupId, empresaId, '11111111-1111-4111-8111-111111111111',
      '22222222-2222-4222-8222-222222222222', '33333333-3333-4333-8333-333333333333']);
    const repo = new PostgresPedidoRepository(pg as unknown as DbClient);
    const executor = pg as unknown as DbQueryExecutor;
    const own = await repo.getForExpedicao({ groupId, empresaId }, pedidoId, executor);
    assert.equal(own?.numero, '00000042');
    assert.equal(own?.status, 'PRONTO_ENTREGA');
    assert.equal(await repo.getForExpedicao({ groupId, empresaId: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee' }, pedidoId, executor), null);
    assert.equal(await repo.getForExpedicao({ groupId: 'ffffffff-ffff-4fff-8fff-ffffffffffff', empresaId }, pedidoId, executor), null);
  } finally {
    await pg.close();
  }
});

test('Despacho registra cada entrega do Pedido no romaneio e preserva replay e escopo', async () => {
  const pg = new PGlite();
  try {
    await pg.exec(`
      CREATE TABLE pedidos (id text, group_id text, empresa_id text, status text);
      CREATE TABLE entregas (id text, group_id text, empresa_id text, pedido_id text, romaneio_id text);
      CREATE TABLE expedicao_pedido_eventos (
        id serial, group_id text, empresa_id text, pedido_id text, entrega_id text,
        romaneio_id text, tipo text, actor_id text,
        UNIQUE (group_id, empresa_id, pedido_id, entrega_id, tipo)
      );
      CREATE TABLE audit_logs (
        group_id text, empresa_id text, actor_id text, entity text,
        entity_id text, action text, after_data jsonb
      );
      INSERT INTO pedidos VALUES ('p1', 'g1', 'cpa', 'PRONTO_ENTREGA');
      INSERT INTO entregas VALUES
        ('e1', 'g1', 'cpa', 'p1', 'r1'), ('e2', 'g1', 'cpa', 'p1', 'r1'),
        ('e3', 'g1', '3z', 'p1', 'r1'), ('e4', 'g1', 'cpa', 'p1', 'r2');
    `);
    const port = new PostgresExpedicaoPedidoPort();
    const input = { groupId: 'g1', empresaId: 'cpa', actorId: 'a1', pedidoIds: ['p1', 'p1'], romaneioId: 'r1' };
    for (let attempt = 0; attempt < 2; attempt++) {
      await pg.transaction(tx => port.onDespacho(input, tx as unknown as DbQueryExecutor));
    }
    assert.deepEqual((await pg.query('SELECT entrega_id FROM expedicao_pedido_eventos ORDER BY entrega_id')).rows,
      [{ entrega_id: 'e1' }, { entrega_id: 'e2' }]);
    assert.equal((await pg.query('SELECT count(*)::int AS count FROM audit_logs')).rows[0].count, 2);
  } finally {
    await pg.close();
  }
});

test('Candidata SQL permite duas entregas e mantém vínculo, idempotência e entrega avulsa', async () => {
  const pg = new PGlite();
  try {
    await pg.exec(`
      CREATE SCHEMA trial;
      SET search_path TO trial, pg_catalog;
      CREATE TABLE pedidos (id text, group_id text, empresa_id text, UNIQUE(id, group_id, empresa_id));
      CREATE TABLE entregas (
        pedido_id text, group_id text, empresa_id text, idempotency_key text,
        UNIQUE (empresa_id, pedido_id), UNIQUE (empresa_id, idempotency_key)
      );
      INSERT INTO pedidos VALUES ('p1', 'g1', 'cpa');
      INSERT INTO entregas VALUES ('p1', 'g1', 'cpa', 'e1');
    `);
    const second = "INSERT INTO entregas VALUES ('p1', 'g1', 'cpa', 'e2')";
    await assert.rejects(pg.exec(second), { code: '23505' });
    const sql = readFileSync(new URL('../schema-candidates/expedicao_entregas_por_pedido.sql', import.meta.url), 'utf8');
    await pg.transaction(tx => tx.exec(sql));
    await pg.exec(second);
    await assert.rejects(pg.exec(second), { code: '23505' });
    await assert.rejects(pg.exec("INSERT INTO entregas VALUES ('p1', 'g1', '3z', 'e3')"), { code: '23503' });
    await assert.rejects(pg.exec("INSERT INTO entregas VALUES ('p1', 'g2', 'cpa', 'e3')"), { code: '23503' });
    await pg.exec("INSERT INTO entregas VALUES (NULL, 'g1', 'cpa', 'avulsa')");
  } finally {
    await pg.close();
  }
});

test('Fracionamento desconta a quantidade alocada e usa descrição e unidade do Pedido', () => {
  type Pedido = Parameters<typeof linkedPedidoItems>[0];
  type Entrega = Parameters<typeof linkedPedidoItems>[1];
  const pedido = { itens: [
    { produto_id: 'p1', unidade_sigla: 'UN', quantidade: '0.300001', descricao: 'Oficial' },
  ] } as Pedido;
  const entrega = (quantidade: string, unidade = 'un'): Entrega => ({ itens: [
    { produto_id: 'p1', unidade_sigla: unidade, quantidade_pedida: quantidade, descricao: 'Informada' },
  ] }) as Entrega;
  const primeira = linkedPedidoItems(pedido, entrega('0.1'), []);
  assert.equal(primeira[0].descricao, 'Oficial');
  assert.equal(primeira[0].unidade_sigla, 'UN');
  assert.equal(linkedPedidoItems(pedido, entrega('0.200001'), primeira)[0].quantidade_pedida, '0.200001');
  assert.throws(() => linkedPedidoItems(pedido, entrega('0.200002'), primeira), { code: 'ENTREGA_PEDIDO_ITENS_DIVERGENTES' });
  assert.throws(() => linkedPedidoItems(pedido, entrega('0.1', 'KG'), primeira), { code: 'ENTREGA_PEDIDO_ITENS_DIVERGENTES' });
  assert.throws(() => linkedPedidoItems(pedido, entrega('0.1')), { code: 'ENTREGA_PEDIDO_ITENS_DIVERGENTES' });
});
