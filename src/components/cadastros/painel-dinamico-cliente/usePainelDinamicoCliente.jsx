import { useQuery } from "@tanstack/react-query";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";

/**
 * Hook extraído do PainelDinamicoCliente (Regra-Mãe P1).
 * Centraliza queries multi-tenant (filterInContext) e cálculos derivados.
 */
export default function usePainelDinamicoCliente(cliente, isOpen = true) {
  const { filterInContext, empresaAtual, grupoAtual } = useContextoVisual();
  const { user } = usePermissions();

  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = empresaAtual?.id || null;
  const userId = user?.id || null;
  const enabled = Boolean(cliente?.id && isOpen && (groupId || empresaId || userId));

  const { data: pedidos = [] } = useQuery({
    queryKey: ["painel-cliente", "pedidos", userId, groupId, empresaId, cliente?.id],
    queryFn: () =>
      filterInContext("Pedido", { cliente_id: cliente.id }, "-data_pedido", 10),
    enabled,
  });

  const { data: entregas = [] } = useQuery({
    queryKey: ["painel-cliente", "entregas", userId, groupId, empresaId, cliente?.id],
    queryFn: () =>
      filterInContext("Entrega", { cliente_id: cliente.id }, "-created_date", 5),
    enabled,
  });

  const { data: contasReceber = [] } = useQuery({
    queryKey: ["painel-cliente", "contas-receber", userId, groupId, empresaId, cliente?.id],
    queryFn: () =>
      filterInContext("ContaReceber", { cliente_id: cliente.id }, "-data_vencimento", 5),
    enabled,
  });

  const totalEmAberto = contasReceber
    .filter((c) => c.status === "Pendente" || c.status === "Atrasado")
    .reduce((sum, c) => sum + (Number(c.valor) || 0), 0);

  const totalVendas = pedidos
    .filter((p) => p.status !== "Cancelado")
    .reduce((sum, p) => sum + (Number(p.valor_total) || 0), 0);

  return {
    pedidos,
    entregas,
    contasReceber,
    totalEmAberto,
    totalVendas,
  };
}
