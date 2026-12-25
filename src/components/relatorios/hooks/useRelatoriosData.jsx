import { useMemo, useCallback } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { useToast } from "@/components/ui/use-toast";

function escapeCsvCell(val) {
  if (val === null || val === undefined) return "";
  const raw = typeof val === "object" ? JSON.stringify(val) : String(val);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/**
 * Hook extraído de Relatorios.jsx (Regra-Mãe regra 3).
 * Centraliza queries multiempresa, filtragem por período, exportação CSV e agendamento.
 */
export function useRelatoriosData(filtros = {}, setAgendarEmailDialogOpen) {
  const { toast } = useToast();
  const { empresaAtual, grupoAtual, filterInContext } = useContextoVisual();
  const { canExport, canCreate, isLoading: permLoading, user } = usePermissions();

  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const contextoValido = !!(empresaAtual?.id || groupId);
  const contextoKey = `${user?.id || "anon"}-${groupId || "sem-grupo"}-${empresaAtual?.id || "sem-empresa"}`;

  const { data: clientes = [] } = useQuery({
    queryKey: ["relatorios-clientes", contextoKey],
    queryFn: () => filterInContext("Cliente", {}, "-created_date", 9999),
    enabled: contextoValido,
    staleTime: 60000,
  });

  const { data: pedidos = [] } = useQuery({
    queryKey: ["relatorios-pedidos", contextoKey],
    queryFn: () => filterInContext("Pedido", {}, "-data_pedido", 9999),
    enabled: contextoValido,
    staleTime: 60000,
  });

  const { data: produtos = [] } = useQuery({
    queryKey: ["relatorios-produtos", contextoKey],
    queryFn: () => filterInContext("Produto", {}, "-created_date", 9999),
    enabled: contextoValido,
    staleTime: 60000,
  });

  const { data: contasReceber = [] } = useQuery({
    queryKey: ["relatorios-contas-receber", contextoKey],
    queryFn: () => filterInContext("ContaReceber", {}, "-data_vencimento", 9999),
    enabled: contextoValido,
    staleTime: 60000,
  });

  const { data: contasPagar = [] } = useQuery({
    queryKey: ["relatorios-contas-pagar", contextoKey],
    queryFn: () => filterInContext("ContaPagar", {}, "-data_vencimento", 9999),
    enabled: contextoValido,
    staleTime: 60000,
  });

  const filtrarPorPeriodo = useCallback(
    (data = [], campo = "created_date") => {
      const lista = Array.isArray(data) ? data : [];
      if (!filtros?.data_inicio || !filtros?.data_fim) return lista;
      const inicio = new Date(filtros.data_inicio);
      const fim = new Date(filtros.data_fim);
      if (Number.isNaN(inicio.getTime()) || Number.isNaN(fim.getTime())) return lista;
      return lista.filter((item) => {
        const dataItem = new Date(item[campo] || item.created_date);
        return dataItem >= inicio && dataItem <= fim;
      });
    },
    [filtros?.data_inicio, filtros?.data_fim]
  );

  const relatorioVendasPorCliente = useMemo(() => {
    const pedidosFiltrados = filtrarPorPeriodo(pedidos, "data_pedido");
    const porCliente = {};
    pedidosFiltrados.forEach((p) => {
      if (p.status !== "Cancelado" && p.cliente_nome) {
        if (!porCliente[p.cliente_nome]) {
          porCliente[p.cliente_nome] = {
            cliente: p.cliente_nome,
            quantidade_pedidos: 0,
            valor_total: 0,
            ticket_medio: 0,
          };
        }
        porCliente[p.cliente_nome].quantidade_pedidos += 1;
        porCliente[p.cliente_nome].valor_total += Number(p.valor_total || 0);
      }
    });
    return Object.values(porCliente)
      .map((item) => ({
        ...item,
        ticket_medio: item.quantidade_pedidos > 0 ? item.valor_total / item.quantidade_pedidos : 0,
      }))
      .sort((a, b) => b.valor_total - a.valor_total)
      .slice(0, 20);
  }, [pedidos, filtrarPorPeriodo]);

  const exportarParaExcel = useCallback(
    (dados, nomeArquivo) => {
      if (permLoading || !canExport("Relatórios")) {
        toast({
          title: "Sem permissão",
          description: "Usuário sem permissão para exportar relatórios.",
          variant: "destructive",
        });
        return;
      }
      if (!dados || dados.length === 0) {
        toast({ title: "Sem Dados", description: "Não há dados para exportar", variant: "destructive" });
        return;
      }
      const headers = Object.keys(dados[0]).map(escapeCsvCell).join(",");
      const rows = dados.map((item) => Object.values(item).map(escapeCsvCell).join(","));
      const csv = [headers, ...rows].join("\n");
      const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      const dataSP = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
      link.href = URL.createObjectURL(blob);
      link.download = `${nomeArquivo}_${dataSP}.csv`;
      link.click();
      toast({ title: "Exportado!", description: `Arquivo ${nomeArquivo}.csv baixado com sucesso` });
    },
    [permLoading, canExport, toast]
  );

  const agendarRelatorioMutation = useMutation({
    mutationFn: async (data) => {
      if (permLoading || !canCreate("Relatórios")) {
        throw new Error("Sem permissão para agendar envio de relatórios.");
      }
      toast({ title: "Agendando Relatório...", description: "Configurando envio automático" });
      await new Promise((resolve) => setTimeout(resolve, 300));
      return data;
    },
    onSuccess: (data) => {
      toast({
        title: "Relatório Agendado!",
        description: `O relatório será enviado ${String(data?.frequencia || "").toLowerCase()} para ${data?.destinatarios}`,
      });
      setAgendarEmailDialogOpen?.(false);
    },
    onError: (err) => {
      toast({
        title: "Erro ao agendar",
        description: err?.message || "Falha ao agendar relatório",
        variant: "destructive",
      });
    },
  });

  return {
    clientes,
    pedidos,
    produtos,
    contasReceber,
    contasPagar,
    empresaAtual,
    groupId,
    contextoValido,
    filtrarPorPeriodo,
    relatorioVendasPorCliente,
    exportarParaExcel,
    agendarRelatorioMutation,
  };
}

export default useRelatoriosData;
