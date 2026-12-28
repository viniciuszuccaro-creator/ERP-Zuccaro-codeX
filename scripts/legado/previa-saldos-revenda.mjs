// Entradas internas já verificadas pelo coletor, não um layout de export.
// A lista de origem não determina Empresa, local ou unidade do saldo.
// Comparar o universo sem filtrar colisões antes de conferir o recorte.
const literal = v => typeof v === 'string' && v.length > 0 && v === v.trim();
const sha = v => literal(v) && /^[a-f0-9]{64}$/i.test(v) ? v.toLowerCase() : null;

function indexar(linhas, chave) {
  const mapa = new Map();
  for (const linha of linhas) {
    const k = chave(linha);
    if (!mapa.has(k)) mapa.set(k, []);
    mapa.get(k).push(linha);
  }
  return mapa;
}

// Apenas concordância das chaves. Não compara quantidades, converte unidades,
// aprova Produto–Empresa nem produz movimentos ou instruções de escrita.
export function preverChavesSaldoRevenda(origem, { conferencia = [], inventario = [], empresa, corte } = {}) {
  const codigo = linha => linha.codigoMaterial;
  const hashes = indexar(origem, linha => sha(linha.hashOrigem));
  const materiais = indexar(origem, codigo);
  const relatorios = [conferencia, inventario].map(rows => indexar(rows, codigo));
  const linhas = origem.map(({ codigoMaterial, hashOrigem }) => {
    const resultado = situacao => ({ codigoMaterial, hashOrigem, situacao });
    if (!literal(codigoMaterial) || !sha(hashOrigem)) return resultado('origem_invalida');
    if (hashes.get(sha(hashOrigem)).length !== 1 || materiais.get(codigoMaterial).length !== 1)
      return resultado('origem_ambigua');
    const pares = relatorios.map(mapa => mapa.get(codigoMaterial) ?? []);
    if (pares.some(rows => rows.length > 1)) return resultado('relatorio_ambiguo');
    if (pares.some(rows => !rows.length)) return resultado('relatorio_ausente');
    const [[a], [b]] = pares;
    if (![empresa, corte, a.local, a.unidade, b.local, b.unidade].every(literal)
        || [a,b].some(r => r.empresa !== empresa || r.corte !== corte || r.titularidadeComprovada !== true))
      return resultado('escopo_pendente');
    if (a.local !== b.local || a.unidade !== b.unidade) return resultado('chaves_divergentes');
    return { ...resultado('chaves_coincidentes'), empresa, corte, local: a.local, unidade: a.unidade };
  });
  return { linhas, importado_operacional: false };
}
