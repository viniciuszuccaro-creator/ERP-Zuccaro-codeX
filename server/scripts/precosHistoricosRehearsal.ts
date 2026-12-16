import { readFile } from 'node:fs/promises';
import pg from 'pg';
import { rehearseHistoricalPriceImport } from '../src/services/precosHistoricosImportCandidate.js';
import { readHistoricalPriceInputs } from './precosHistoricosInputs.js';

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

async function main() {
  const [sourcePath, mapPath, scopePath, ...extra] = process.argv.slice(2);
  const host = process.env.PGHOST;
  const database = process.env.PGDATABASE;
  if (!sourcePath || !mapPath || !scopePath || extra.length ||
      !host?.startsWith('/') || !database || !/^erp_clone_[a-z0-9_]+$/.test(database)) {
    throw new Error('HISTORICO_PRECO_CLONE_LOCAL_OBRIGATORIO');
  }
  const scope = JSON.parse(await readFile(scopePath, 'utf8'));
  if (!scope || !uuid.test(scope.groupId) || !uuid.test(scope.empresaId) ||
      typeof scope.origem !== 'string' || scope.origem.trim() === '' ||
      typeof scope.schema !== 'string' || !/^[a-z_][a-z0-9_]{0,62}$/.test(scope.schema)) {
    throw new Error('HISTORICO_PRECO_ESCOPO_INVALIDO');
  }

  const { projected } = await readHistoricalPriceInputs(sourcePath, mapPath);
  const client = new pg.Client({ host, database, connectionTimeoutMillis: 5000 });
  await client.connect();
  try {
    const identity = await client.query(
      'SELECT current_database() AS database, inet_client_addr() IS NULL AS local',
    );
    if (identity.rows[0].database !== database || identity.rows[0].local !== true) {
      throw new Error('HISTORICO_PRECO_CLONE_LOCAL_OBRIGATORIO');
    }
    const target = await client.query(`
      SELECT set_config('search_path', format('%I, pg_catalog', $1::text), false) AS path
      WHERE EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = $1)
    `, [scope.schema]);
    if (target.rowCount !== 1) throw new Error('HISTORICO_PRECO_SCHEMA_INCONSISTENTE');

    const countBatch = async () => {
      const result = await client.query(`
        SELECT count(*)::int AS total FROM ajustes_historicos_preco
        WHERE group_id = $1 AND empresa_id = $2 AND origem = $3
      `, [scope.groupId, scope.empresaId, scope.origem]);
      return result.rows[0].total;
    };
    if (await countBatch() !== 0) throw new Error('HISTORICO_PRECO_CLONE_LOTE_JA_PRESENTE');

    const receipt = await rehearseHistoricalPriceImport({
      async withTransaction(run) {
        await client.query('BEGIN');
        try {
          return await run(client);
        } finally {
          await client.query('ROLLBACK');
        }
      },
    }, scope, projected);

    const persistidos = await countBatch();
    if (persistidos !== 0 || receipt.primeira.criados !== projected.length) {
      throw new Error('HISTORICO_PRECO_ENSAIO_INCONSISTENTE');
    }
    console.log(JSON.stringify({ ...receipt, persistidos }));
  } finally {
    await client.end();
  }
}

main().catch((error: unknown) => {
  const code = error instanceof Error && /^HISTORICO_PRECO_[A-Z_]+$/.test(error.message)
    ? error.message : 'HISTORICO_PRECO_ENSAIO_FALHOU';
  console.error(JSON.stringify({ erro: code }));
  process.exitCode = 1;
});
