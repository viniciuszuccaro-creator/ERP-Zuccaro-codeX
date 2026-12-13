import assert from 'node:assert/strict';

const CENTRAL = 'src/components/comercial/CentralAprovacoesManager.jsx';

/** Peel #724 persistSort:false → stage54 sequester (hash browser 600b80cf). */
const CURRENT = `  // Filtrar status_aprovacao no servidor antes do limite 500 (pendente após 500 aprovados não some).
  // Aprovados/negados: ordenar por data_aprovacao no servidor — pedido antigo com decisão recente não some no teto 500.
  // Sem persistir sort: consultas paralelas + finally de restore sequestravam sort_Pedido (usePersistedSort).
  const pedidoScopeFilter = empresaContextoId ? { empresa_id: empresaContextoId } : {};
  const filterPedidoSemPersistirSort = (criterios, order, limit) =>
    filterInContext('Pedido', criterios, order, limit, 'empresa_id', { persistSort: false });
  const { data: pedidosPendentes = [] } = useQuery({
    queryKey: ["pedidos-aprovacoes-contexto", "pendente", empresaContextoId, groupId, contexto],
    queryFn: () => filterPedidoSemPersistirSort({ ...pedidoScopeFilter, status_aprovacao: "pendente" }, "-created_date", 500),
    enabled: consultaHabilitada,
  });
  const { data: pedidosAprovados = [] } = useQuery({
    queryKey: ["pedidos-aprovacoes-contexto", "aprovado", empresaContextoId, groupId, contexto],
    queryFn: () => filterPedidoSemPersistirSort({ ...pedidoScopeFilter, status_aprovacao: "aprovado" }, "-data_aprovacao", 500),
    enabled: consultaHabilitada,
  });
  const { data: pedidosNegados = [] } = useQuery({
    queryKey: ["pedidos-aprovacoes-contexto", "negado", empresaContextoId, groupId, contexto],
    queryFn: () => filterPedidoSemPersistirSort({ ...pedidoScopeFilter, status_aprovacao: "negado" }, "-data_aprovacao", 500),
    enabled: consultaHabilitada,
  });
`;

const STAGE54 = `  // Filtrar status_aprovacao no servidor antes do limite 500 (pendente após 500 aprovados não some).
  // Aprovados/negados: ordenar por data_aprovacao no servidor — pedido antigo com decisão recente não some no teto 500.
  // filterInContext persiste sort_Pedido; restaurar para não sequestrar PedidosTab (usePersistedSort).
  const pedidoScopeFilter = empresaContextoId ? { empresa_id: empresaContextoId } : {};
  const filterPedidoSemSequestrarSort = async (criterios, order, limit) => {
    const sortKey = 'sort_Pedido';
    let previous = null;
    try {
      previous = localStorage.getItem(sortKey);
    } catch {
      previous = null;
    }
    try {
      return await filterInContext('Pedido', criterios, order, limit);
    } finally {
      try {
        if (previous == null) localStorage.removeItem(sortKey);
        else localStorage.setItem(sortKey, previous);
      } catch {
        // Persistência local é opcional.
      }
    }
  };
  const { data: pedidosPendentes = [] } = useQuery({
    queryKey: ["pedidos-aprovacoes-contexto", "pendente", empresaContextoId, groupId, contexto],
    queryFn: () => filterPedidoSemSequestrarSort({ ...pedidoScopeFilter, status_aprovacao: "pendente" }, "-created_date", 500),
    enabled: consultaHabilitada,
  });
  const { data: pedidosAprovados = [] } = useQuery({
    queryKey: ["pedidos-aprovacoes-contexto", "aprovado", empresaContextoId, groupId, contexto],
    queryFn: () => filterPedidoSemSequestrarSort({ ...pedidoScopeFilter, status_aprovacao: "aprovado" }, "-data_aprovacao", 500),
    enabled: consultaHabilitada,
  });
  const { data: pedidosNegados = [] } = useQuery({
    queryKey: ["pedidos-aprovacoes-contexto", "negado", empresaContextoId, groupId, contexto],
    queryFn: () => filterPedidoSemSequestrarSort({ ...pedidoScopeFilter, status_aprovacao: "negado" }, "-data_aprovacao", 500),
    enabled: consultaHabilitada,
  });
`;

export function centralAprovacoesPersistSortRemainder(file, text) {
  if (file !== CENTRAL && !file.endsWith('/CentralAprovacoesManager.jsx')) return text;
  let source = text.replace(/\r\n/g, '\n');
  assert.equal(source.split(CURRENT).length - 1, 1, `${CENTRAL}: exact persistSort stage54 hunk`);
  source = source.replace(CURRENT, STAGE54);
  return text.includes('\r\n') ? source.replace(/\n/g, '\r\n') : source;
}
