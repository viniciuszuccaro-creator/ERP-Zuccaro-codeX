import { readFile } from 'node:fs/promises';
import { reconcileHistoricalPriceNumericSource } from '../src/services/precosHistoricosImportCandidate.js';

async function readRows<T>(path: string): Promise<T[]> {
  const text = await readFile(path, 'utf8');
  return text.split(/\r?\n/).filter((line) => line.trim() !== '').map((line) => {
    const value: unknown = JSON.parse(line);
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error('HISTORICO_PRECO_NDJSON_INVALIDO');
    }
    return value as T;
  });
}

export async function readHistoricalPriceInputs(sourcePath: string, mapPath: string) {
  // Both files are private NDJSON for the same Empresa. The map projection
  // contains the native numeric triplet and produto_id, unidade_id, unidade_sigla.
  type ReconcileInputs = Parameters<typeof reconcileHistoricalPriceNumericSource>;
  const [source, map] = await Promise.all([
    readRows<ReconcileInputs[0][number]>(sourcePath),
    readRows<ReconcileInputs[1][number]>(mapPath),
  ]);
  if (!source.length) throw new Error('HISTORICO_PRECO_LOTE_VAZIO');
  const projected = reconcileHistoricalPriceNumericSource(source, map);
  return { source, map, projected };
}
