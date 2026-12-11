import type { DbClient } from '../db/client.js';

type HistoricalPriceRow = Readonly<{
  codigo_tabela: string;
  codigo_material: string;
  sequencia: string;
  unidade_sigla: string;
  produto_id: string;
  unidade_id: string;
  tipo_alteracao: string;
  conteudo_anterior: string;
  conteudo_atual: string;
}>;

// The recovered NDJSON stores the native triplet as integers. Literal manifests
// already using HistoricalPriceRow do not pass through this adapter.
export function projectHistoricalPriceNumericSource(
  source: Readonly<Record<
    'CODIGOTABELA' | 'CODIGOMATERIAL' | 'SEQUENCIA' | 'TIPOALTERACAO' |
    'CONTEUDOANTERIOR' | 'CONTEUDOATUAL', unknown
  >>,
  link: Pick<HistoricalPriceRow, 'produto_id' | 'unidade_id' | 'unidade_sigla'>,
): HistoricalPriceRow {
  const decimal = (value: unknown) => {
    if (typeof value !== 'number' || !Number.isSafeInteger(value)) {
      throw new Error('HISTORICO_PRECO_CHAVE_NUMERICA_INVALIDA');
    }
    return String(value);
  };
  const { TIPOALTERACAO, CONTEUDOANTERIOR, CONTEUDOATUAL } = source;
  if (typeof TIPOALTERACAO !== 'string' || TIPOALTERACAO.trim() === '' ||
      typeof CONTEUDOANTERIOR !== 'string' || typeof CONTEUDOATUAL !== 'string') {
    throw new Error('HISTORICO_PRECO_INVALIDO');
  }
  return {
    ...link,
    codigo_tabela: decimal(source.CODIGOTABELA),
    codigo_material: decimal(source.CODIGOMATERIAL),
    sequencia: decimal(source.SEQUENCIA),
    tipo_alteracao: TIPOALTERACAO,
    conteudo_anterior: CONTEUDOANTERIOR,
    conteudo_atual: CONTEUDOATUAL,
  };
}

// Internal candidate for an already reconciled manifest. The executor supplies the official scope.
export async function importHistoricalPriceCandidate(
  db: Pick<DbClient, 'withTransaction'>,
  scope: Readonly<{ groupId: string; empresaId: string; origem: string }>,
  rows: readonly HistoricalPriceRow[],
) {
  const keys = new Set<string>();
  const prepared = rows.map((row) => {
    const nativeKey = [row.codigo_tabela, row.codigo_material, row.sequencia];
    if ([...nativeKey, row.unidade_sigla, row.tipo_alteracao].some(
      (value) => typeof value !== 'string' || value.trim() === '',
    ) || typeof row.conteudo_anterior !== 'string' || typeof row.conteudo_atual !== 'string') {
      throw new Error('HISTORICO_PRECO_INVALIDO');
    }
    const key = JSON.stringify(nativeKey);
    if (keys.has(key)) throw new Error('HISTORICO_PRECO_CHAVE_REPETIDA');
    keys.add(key);
    return { row, key };
  });

  return db.withTransaction(async (tx) => {
    let criados = 0;
    for (const { row, key } of prepared) {
      const params = [
        scope.groupId, scope.empresaId, scope.origem, key, row.produto_id, row.unidade_id,
        row.tipo_alteracao, row.conteudo_anterior, row.conteudo_atual,
      ];
      const eligible = await tx.query(`
        SELECT 1
        FROM produtos p
        JOIN unidades_medida u ON u.id = p.unidade_medida_id AND u.group_id = p.group_id
        WHERE p.group_id = $1 AND p.id = $2 AND p.ativo AND p.codigo = $3
          AND (p.empresa_id IS NULL OR p.empresa_id = $4)
          AND u.ativo AND u.id = $5 AND u.sigla = $6
          AND (u.empresa_id IS NULL OR u.empresa_id = $4)
      `, [scope.groupId, row.produto_id, row.codigo_material, scope.empresaId, row.unidade_id, row.unidade_sigla]);
      if (eligible.rows.length !== 1) throw new Error('HISTORICO_PRECO_VINCULO_INVALIDO');

      const inserted = await tx.query(`
        INSERT INTO ajustes_historicos_preco (
          group_id, empresa_id, origem, chave_legada, produto_id, unidade_medida_id,
          tipo_alteracao, conteudo_anterior, conteudo_atual
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        ON CONFLICT (group_id, empresa_id, origem, chave_legada) DO NOTHING
        RETURNING 1
      `, params);
      if (inserted.rows.length) {
        criados += 1;
      } else {
        const matching = await tx.query(`
          SELECT 1 FROM ajustes_historicos_preco
          WHERE group_id = $1 AND empresa_id = $2 AND origem = $3 AND chave_legada = $4
            AND produto_id = $5 AND unidade_medida_id = $6 AND tipo_alteracao = $7
            AND conteudo_anterior = $8 AND conteudo_atual = $9
        `, params);
        if (matching.rows.length !== 1) throw new Error('HISTORICO_PRECO_REPLAY_DIVERGENTE');
      }
    }
    return { esperados: prepared.length, criados, existentes: prepared.length - criados };
  });
}
