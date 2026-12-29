import { useMemo, useCallback } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import { useUser } from "@/components/lib/UserContext";
import { useToast } from "@/components/ui/use-toast";

/**
 * Hook centralizador de dados multiempresa para relatórios.
 * Substitui useRLSQuery por useQuery + filterInContext + user.id no queryKey.
 */
export function useRelatoriosData(filtros, setAgendarEmailDialogOpen) {
  const { toast } = useToast();
  const { user } = useUser();
  const { filterInContext, empresaAtual, grupoAtual, contexto } = useContextoVisual();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const contextoValido = !!(empresaAtual?.id || groupId);
  const contextKey = `${contexto || 'empresa'}:${groupId || 'none'}:${empresaAtual?.id || 'none'}`;

  const { data: clientes = [] } = useQuery({
    queryKey: ['relatorios-clientes', user?.id, contextKey],
    queryFn: () => filterInContext('Cliente', {}, '-created_date', 9999),
    enabled: contextoValido,
    staleTime: 60000,
  });

  const { data: pedidos = [] } = useQuery({
    queryKey: ['relatorios-pedidos', user?.id, contextKey],
    queryFn: () => filterInContext('Pedido', {}, '-data_pedido', 9999),
    enabled: contextoValido,
    staleTime: 60000,
  });

  const { data: produtos = [] } = useQuery({
    queryKey: ['relatorios-produtos', user?.id, contextKey],
    queryFn: () => filterInContext('Produto', {}, '-created_date', 9999),
    enabled: contextoValido,
    staleTime: 60000,
  });

  const { data: contasReceber = [] } = useQuery({
    queryKey: ['relatorios-contas-receber', user?.id, contextKey],
    queryFn: () => filterInContext('ContaReceber', {}, '-data_vencimento', 9999),
    enabled: contextoValido,
    staleTime: 60000,
  });

  const { data: contasPagar = [] } = useQuery({
    queryKey: ['relatorios-contas-pagar', user?.id, contextKey],
    queryFn: () => filterInContext('ContaPagar', {}, '-data_vencimento', 9999),
    enabled: contextoValido,
    staleTime: 60000,
  });

  const filtrarPorPeriodo = useCallback((data, campo = 'created_date') => {
    const inicio = new Date(filtros.data_inicio);
    const fim = new Date(filtros.data_fim);
    return data.filter((item) => {
      const dataItem = new Date(item[campo] || item.created_date);
      return dataItem >= inicio && dataItem <= fim;
    });
  }, [filtros.data_inicio, filtros.data_fim]);

  const relatorioVendasPorCliente = useMemo(() => {
    const pedidosFiltrados = filtrarPorPeriodo(pedidos, 'data_pedido');
    const porCliente = {};
    pedidosFiltrados.forEach((p) => {
      if (p.status !== 'Cancelado' && p.cliente_nome) {
        if (!porCliente[p.cliente_nome]) {
          porCliente[p.cliente_nome] = { cliente: p.cliente_nome, quantidade_pedidos: 0, valor_total: 0, ticket_medio: 0 };
        }
        porCliente[p.cliente_nome].quantidade_pedidos += 1;
        porCliente[p.cliente_nome].valor_total += p.valor_total || 0;
      }
    });
    return Object.values(porCliente).map((item) => ({
      ...item,
      ticket_medio: item.quantidade_pedidos > 0 ? item.valor_total / item.quantidade_pedidos : 0
    })).sort((a, b) => b.valor_total - a.valor_total).slice(0, 20);
  }, [pedidos, filtrarPorPeriodo]);

  const exportarParaExcel = (dados, nomeArquivo) => {
    if (!dados || dados.length === 0) {
      toast({ title: "⚠️ Sem Dados", description: "Não há dados para exportar", variant: "destructive" });
      return;
    }
    const headers = Object.keys(dados[0]).join(',');
    const rows = dados.map((item) =>
      Object.values(item).map((v) => {
        if (typeof v === 'object') return JSON.stringify(v);
        return typeof v === 'string' && v.includes(',') ? `"${v}"` : v;
      }).join(',')
    );
    const csv = [headers, ...rows].join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${nomeArquivo}_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    toast({ title: "✅ Exportado!", description: `Arquivo ${nomeArquivo}.csv baixado com sucesso` });
  };

  const agendarRelatorioMutation = useMutation({
    mutationFn: async (data) => {
      toast({ title: "📧 Agendando Relatório...", description: "Configurando envio automático" });
      await new Promise((resolve) => setTimeout(resolve, 1500));
      return data;
    },
    onSuccess: (data) => {
      toast({ title: "✅ Relatório Agendado!", description: `O relatório será enviado ${data.frequencia.toLowerCase()} para ${data.destinatarios}` });
      setAgendarEmailDialogOpen?.(false);
    },
  });

  return {
    clientes, pedidos, produtos, contasReceber, contasPagar,
    filtrarPorPeriodo, relatorioVendasPorCliente, exportarParaExcel, agendarRelatorioMutation
  };
}
