import { useQuery } from '@tanstack/react-query';
import useContextoVisual from '@/components/lib/useContextoVisual';
import { useUser } from '@/components/lib/UserContext';
import usePermissions from '@/components/lib/usePermissions';

export default function useAnaliseFormasPagamento({ dataInicio = "", maxPages = 2 } = {}) {
  const { user } = useUser();
  const { filterInContext, contextoCanonico, contextoValido, isLoading, filtroEmpresa } = useContextoVisual();
  const { hasPermission } = usePermissions();
  const { groupId, empresaId, scopeType } = contextoCanonico;
  const contextKey = [user?.id, groupId, empresaId, scopeType, filtroEmpresa];
  const analysisKey = [...contextKey, dataInicio, maxPages];
  const canViewDashboard = hasPermission('Financeiro', 'Formas de Pagamento', 'visualizar') ||
    hasPermission('Financeiro', 'Relatorios', 'visualizar') ||
    hasPermission('Financeiro', null, 'visualizar');
  const podeLerCatalogo = hasPermission('Cadastros', 'Financeiro', 'visualizar');
  const podeConsultar = Boolean(user?.id && contextoValido && !isLoading && canViewDashboard && podeLerCatalogo);
  const podeVerPedidos = hasPermission('Comercial', 'pedido', 'visualizar');
  const podeVerReceber = hasPermission('Financeiro', 'ContaReceber', 'visualizar');
  const podeVerCaixa = hasPermission('Financeiro', 'Caixa', 'visualizar') &&
    hasPermission('Financeiro', 'Caixa', 'dados-sensiveis.visualizar');
  const podeVerAnalise = podeConsultar && podeVerPedidos && podeVerReceber && podeVerCaixa;

  async function consultarAmostra(entity, order, dateField) {
    const pageSize = 500;
    const criteria = dataInicio ? { [dateField]: { $gte: dataInicio } } : {};
    const rows = [];
    for (let page = 0; page < maxPages; page++) {
      const next = await filterInContext(entity, criteria, order, pageSize, 'empresa_id', page * pageSize);
      rows.push(...next);
      if (next.length < pageSize) break;
    }
    return rows;
  }

  const consultaFormas = useQuery({
    queryKey: ['formas-pagamento', ...contextKey],
    queryFn: () => filterInContext('FormaPagamento', {}, 'descricao', 500),
    enabled: podeConsultar,
  });

  const consultaPedidos = useQuery({
    queryKey: ['pedidos-analytics-formas', ...analysisKey],
    queryFn: () => consultarAmostra('Pedido', '-created_date', 'data_pedido'),
    enabled: podeVerAnalise,
  });

  const consultaReceber = useQuery({
    queryKey: ['contas-receber-analytics-formas', ...analysisKey],
    queryFn: () => consultarAmostra('ContaReceber', '-created_date', 'data_emissao'),
    enabled: podeVerAnalise,
  });

  const consultaCaixa = useQuery({
    queryKey: ['movimentos-caixa-analytics', ...analysisKey],
    queryFn: () => consultarAmostra('CaixaMovimento', '-data_movimento', 'data_movimento'),
    enabled: podeVerAnalise,
  });

  const consultas = [consultaFormas, consultaPedidos, consultaReceber, consultaCaixa];
  const analiseDisponivel = podeVerAnalise && consultas.every(consulta => consulta.isSuccess);
  const catalogoDisponivel = podeConsultar && consultaFormas.isSuccess;
  const formasPagamento = catalogoDisponivel ? consultaFormas.data ?? [] : [];
  const pedidos = analiseDisponivel ? consultaPedidos.data ?? [] : [];
  const contasReceber = analiseDisponivel ? consultaReceber.data ?? [] : [];
  const movimentosCaixa = analiseDisponivel ? consultaCaixa.data ?? [] : [];

  const canExport = analiseDisponivel && hasPermission('Financeiro', 'Relatorios', 'exportar');
  const carregando = isLoading || (podeConsultar && consultaFormas.isPending) ||
    (podeVerAnalise && consultas.some(consulta => consulta.isPending));
  const falha = podeConsultar && (consultaFormas.isError ||
    (podeVerAnalise && consultas.some(consulta => consulta.isError)));

  return {
    podeConsultar, podeVerAnalise, analiseDisponivel, canExport, carregando, falha, catalogoDisponivel,
    formasPagamento, pedidos, contasReceber, movimentosCaixa,
  };
}
