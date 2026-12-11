import { readHistoricalPriceInputs } from './precosHistoricosInputs.js';

async function main() {
  const [sourcePath, mapPath, ...extra] = process.argv.slice(2);
  if (!sourcePath || !mapPath || extra.length) {
    throw new Error('HISTORICO_PRECO_ARQUIVOS_OBRIGATORIOS');
  }
  const { source, map, projected } = await readHistoricalPriceInputs(sourcePath, mapPath);
  console.log(JSON.stringify({
    exportados: source.length,
    mapeados: map.length,
    chaves_distintas_conciliadas: projected.length,
  }));
}

main().catch((error: unknown) => {
  const code = error instanceof Error && /^HISTORICO_PRECO_[A-Z_]+$/.test(error.message)
    ? error.message
    : 'HISTORICO_PRECO_LEITURA_INVALIDA';
  console.error(JSON.stringify({ erro: code }));
  process.exitCode = 1;
});
